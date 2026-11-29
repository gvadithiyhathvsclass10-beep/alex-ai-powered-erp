import { requireAuth } from '@/lib/auth'
import { resolveAIConfig } from '@/lib/ai/service'
import { generateText } from '@/lib/ai/service'
import { formatAIServiceErrorResponse } from '@/lib/ai/service'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await requireAuth()
    const { searchParams } = new URL(request.url)
    const testMode = searchParams.get('test') === '1'

    // Resolve AI config to check if credentials are available
    let config
    let configError: Error | null = null
    try {
      config = await resolveAIConfig({
        userId: user.id,
        taskType: 'chat',
      })
    } catch (err) {
      configError = err instanceof Error ? err : new Error(String(err))
    }

    if (configError) {
      const { body } = formatAIServiceErrorResponse(configError)
      const hint = getHintFromError(configError)
      return NextResponse.json({
        ok: false,
        code: body.code,
        error: body.error,
        hint,
        provider: body.provider,
        model: body.model,
      })
    }

    // Determine source of credentials
    const source = config.credential ? 'saved-credential' : 'environment'

    if (!testMode) {
      return NextResponse.json({
        ok: true,
        provider: config.provider,
        model: config.model,
        source,
      })
    }

    // Test mode: run a tiny generateText
    try {
      const result = await generateText({
        userId: user.id,
        taskType: 'chat',
        prompt: 'Reply with OK',
        maxTokens: 8,
        temperature: 0,
      })

      return NextResponse.json({
        ok: true,
        provider: config.provider,
        model: config.model,
        source,
        test: 'passed',
        testProvider: result.provider,
        testModel: result.model,
      })
    } catch (testError) {
      const { body } = formatAIServiceErrorResponse(testError)
      const hint = getHintFromError(testError)
      return NextResponse.json({
        ok: true,
        provider: config.provider,
        model: config.model,
        source,
        test: 'failed',
        testError: body.error,
        testCode: body.code,
        hint,
      })
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('[Voice Assistant Health] Error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', error: 'Health check failed' },
      { status: 500 }
    )
  }
}

function getHintFromError(error: Error): string {
  const message = error.message.toLowerCase()
  
  if (message.includes('no ai provider api key') || message.includes('no active api key')) {
    return 'Add an API key in AI Settings → Credentials tab, and set a default chat model in AI Settings → Models tab.'
  }
  
  if (message.includes('could not be decrypted') || message.includes('encryption_key')) {
    return 'ENCRYPTION_KEY on Render does not match the key used when this credential was saved. Verify Render ENCRYPTION_KEY matches the original encryption key, or re-save the API key in AI Settings → Credentials.'
  }
  
  if (message.includes('rate limit') || message.includes('quota')) {
    return 'Rate limit reached. Wait a moment or check your provider dashboard for quota limits.'
  }
  
  if (message.includes('invalid') && message.includes('api key')) {
    return 'The API key appears to be invalid. Verify the key in AI Settings → Credentials.'
  }
  
  if (message.includes('model') && (message.includes('not supported') || message.includes('not found'))) {
    return 'The selected model is not supported by this provider. Change the model in AI Settings → Models.'
  }
  
  if (message.includes('timeout') || message.includes('timed out')) {
    return 'The AI request timed out. Try again or check your network connection.'
  }
  
  return 'Check AI Settings for configuration issues.'
}