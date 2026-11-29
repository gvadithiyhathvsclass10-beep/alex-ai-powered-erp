import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getUserChatProvider } from '@/lib/rag/generation'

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

    // Get AI provider
    const chatProvider = await getUserChatProvider(user.id)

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

    // Check if provider supports streaming
    const provider = await getUserChatProvider(user.id)
    const hasStream = typeof (provider as any).generateStream === 'function'

    // Create a ReadableStream for SSE
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        let fullResponse = ''

        const sendEvent = (data: object) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
        }

        try {
          // Save user message is already done above

          if (hasStream) {
            // Stream the response
            for await (const delta of (provider as any).generateStream({
              query: text.trim(),
              context: [],
              systemPrompt,
              history: historyMessages
            })) {
              fullResponse += delta
              sendEvent({ delta })
            }
          } else {
            // Fallback to non-streaming
            const response = await provider.generate({
              query: text.trim(),
              context: [],
              systemPrompt,
              history: historyMessages
            })
            fullResponse = response.answer
            // Simulate streaming by sending in chunks
            const words = fullResponse.split(' ')
            for (const word of words) {
              sendEvent({ delta: word + ' ' })
              await new Promise(resolve => setTimeout(resolve, 30))
            }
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

          sendEvent({ done: true, provider: 'assistant', model: 'unknown' })
        } catch (error) {
          console.error('[Voice Assistant Stream] Error:', error)
          const errorMessage = error instanceof Error ? error.message : 'Failed to generate response'
          controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`))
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