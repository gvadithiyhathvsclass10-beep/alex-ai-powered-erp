import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { generateText } from '@/lib/ai/service'
import { formatAIServiceErrorResponse } from '@/lib/ai/service'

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
      return new Response(JSON.stringify({ error: 'Message text is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Verify conversation belongs to user
    const conversation = await prisma.conversation.findFirst({
      where: { id, userId: user.id }
    })

    if (!conversation) {
      return new Response(JSON.stringify({ error: 'Conversation not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Save user message
    const userMessage = await prisma.message.create({
      data: {
        conversationId: id,
        senderId: user.id,
        role: 'user',
        content: text.trim()
      }
    })

    // Get conversation history for context
    const history = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: 'asc' },
      take: 20
    })

    const historyMessages = history.slice(0, -1).map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content
    }))

    // Voice-specific system prompt: conversational, short, no markdown
    const systemPrompt = `You are ALEX, a personal AI academic mentor for a student.
You are in a voice conversation. Keep responses conversational, brief (1-4 sentences), and natural.
No markdown, no bullet points, no code fences, no emojis, no special formatting.
Speak naturally as if talking to a student. Be concise but helpful.
If asked for code or details, you may provide them but keep the spoken version brief.`

    // Create a ReadableStream for SSE
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        let fullResponse = ''

        const sendEvent = (data: object) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
        }

        const sendError = (errorMessage: string, code: string, provider?: string, model?: string, status = 502) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errorMessage, code, provider, model })}\n\n`))
        }

        try {
          // Generate AI response with hard deadline (~30s total) and at most 1 retry
          let result
          try {
            result = await generateText({
              userId: user.id,
              taskType: 'chat',
              systemPrompt,
              messages: historyMessages,
              prompt: text.trim(),
              temperature: 0.6,
              maxTokens: 800,
              timeoutMs: 25000, // per-attempt timeout
              maxRetries: 1,
              totalTimeoutMs: 30000,
            })
          } catch (aiError) {
            const { status, body } = formatAIServiceErrorResponse(aiError)
            sendError(body.error, body.code, body.provider, body.model, status)
            return
          }

          // If provider returned empty/blank text, treat as error
          if (!result.text || !result.text.trim()) {
            sendError(
              'The AI returned an empty response. This can happen with reasoning models when the token limit is too low. Please try again or contact support.',
              'EMPTY_AI_RESPONSE',
              result.provider,
              result.model,
              502
            )
            return
          }

          fullResponse = result.text

          // Send the response in sentence chunks for better UX
          const sentences = fullResponse.match(/[^.!?]+[.!?]+/g) || [fullResponse]
          for (const sentence of sentences) {
            sendEvent({ delta: sentence.trim() + ' ' })
            await new Promise(resolve => setTimeout(resolve, 30))
          }

          // Save assistant response
          await prisma.message.create({
            data: {
              conversationId: id,
              senderId: user.id,
              role: 'assistant',
              content: fullResponse
            }
          })

          sendEvent({ done: true, provider: result.provider, model: result.model })
        } catch (error) {
          console.error('[Voice Assistant Stream] Error:', error)
          const errorMessage = error instanceof Error ? error.message : 'Failed to generate response'
          sendError(errorMessage, 'INTERNAL_AI_ERROR')
        } finally {
          controller.close()
        }
      }
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    }
    console.error('[Voice Assistant Stream] Error:', error)
    return new Response(JSON.stringify({ error: 'Failed to start stream' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}