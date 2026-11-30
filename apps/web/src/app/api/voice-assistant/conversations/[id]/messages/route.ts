import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateText } from '@/lib/ai/service'
import { NextResponse } from 'next/server'
import { formatAIServiceErrorResponse } from '@/lib/ai/service'

export const dynamic = 'force-dynamic'

// Voice-specific system prompt for conversational AI
const VOICE_SYSTEM_PROMPT = `You are ALEX, a personal AI academic mentor in a spoken conversation.
Reply in 1-4 short natural sentences. No markdown, bullets, tables, code fences or emojis unless the user explicitly asks for text/code.
Speak naturally as if talking to a student. Be concise but helpful.
If asked for code or details, you may provide them but keep the spoken version brief.`

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const body = await request.json()
    const { text } = body

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'Message text is required' }, { status: 400 })
    }

    // Validate text length
    if (text.length > 2000) {
      return NextResponse.json({ error: 'Message too long (max 2000 characters)' }, { status: 400 })
    }

    // Verify conversation belongs to user
    const conversation = await prisma.conversation.findFirst({
      where: { id, userId: user.id }
    })

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }

    // Load conversation history (last 20 messages)
    const history = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: 'asc' },
      take: 20
    })

    // Build history messages for the AI (exclude the current user message which we'll add as prompt)
    const historyMessages = history.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content
    }))

    // Generate AI response using generateText directly (not SharedServiceChatAdapter)
    // Voice requests get a hard deadline (~30s total) and at most 1 retry.
    // Use a fast non-reasoning model by not specifying one (falls back to provider default which is fast).
    // Raise maxTokens to 800 so reasoning models aren't cut off mid-thought.
    let result
    try {
      result = await generateText({
        userId: user.id,
        taskType: 'chat',
        systemPrompt: VOICE_SYSTEM_PROMPT,
        messages: historyMessages,
        prompt: text.trim(),
        temperature: 0.6,
        maxTokens: 800,
        timeoutMs: 25000, // per-attempt timeout
        maxRetries: 1,
        totalTimeoutMs: 30000,
      })
    } catch (aiError) {
      // AI errors (config, auth, rate limit, timeout, network) -> return formatted error
      const { status, body } = formatAIServiceErrorResponse(aiError)
      console.error('[Voice Assistant] AI generation error:', aiError)
      return NextResponse.json(body, { status })
    }

    // If provider returned empty/blank text (reasoning models can do this when maxTokens is small),
    // treat it as an error with a clear message instead of an empty reply.
    if (!result.text || !result.text.trim()) {
      return NextResponse.json(
        {
          error: 'The AI returned an empty response. This can happen with reasoning models when the token limit is too low. Please try again or contact support.',
          code: 'EMPTY_AI_RESPONSE',
          provider: result.provider,
          model: result.model,
        },
        { status: 502 }
      )
    }

    // Save both messages in a transaction
    await prisma.$transaction([
      // User message
      prisma.message.create({
        data: {
          conversationId: id,
          senderId: user.id,
          role: 'user',
          content: text.trim()
        }
      }),
      // Assistant message
      prisma.message.create({
        data: {
          conversationId: id,
          senderId: user.id,
          role: 'assistant',
          content: result.text
        }
      }),
      // Update conversation timestamp
      prisma.conversation.update({
        where: { id },
        data: { updatedAt: new Date() }
      })
    ])

    return NextResponse.json({
      response: result.text,
      provider: result.provider,
      model: result.model,
      userMessageId: '', // Could return IDs if needed
      assistantMessageId: ''
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('[Voice Assistant] Message send error:', error)
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
  }
}