import { AICredential, AIProviderType as PrismaAIProviderType } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { decrypt, encrypt, generateKeyHash } from '@/lib/encryption'
import type { SearchResult } from '@/lib/rag/vector-search'

export type AIProviderType = PrismaAIProviderType | 'MOCK'

export type AITaskType = 'chat' | 'embeddings' | 'reasoning' | 'vision' | 'structured' | 'summarization'

export interface TokenUsage {
  prompt: number
  completion: number
  total: number
  [key: string]: unknown
}

export interface ProviderMetadata {
  id: PrismaAIProviderType
  name: string
  defaultChatModel: string
  defaultEmbeddingModel?: string
  models: string[]
  embeddingModels: string[]
  capabilities: AITaskType[]
  envKey: string
  baseUrlEnv: string
  defaultBaseUrl: string
  keyPrefixHint?: string
}

export const SUPPORTED_AI_PROVIDERS: Record<PrismaAIProviderType, ProviderMetadata> = {
  OPENAI: {
    id: 'OPENAI',
    name: 'OpenAI',
    defaultChatModel: process.env.OPENAI_DEFAULT_MODEL || 'gpt-4o-mini',
    defaultEmbeddingModel: 'text-embedding-3-small',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo', 'o1-mini', 'o3-mini'],
    embeddingModels: ['text-embedding-3-small', 'text-embedding-3-large', 'text-embedding-ada-002'],
    capabilities: ['chat', 'embeddings', 'reasoning', 'vision', 'structured', 'summarization'],
    envKey: 'OPENAI_API_KEY',
    baseUrlEnv: 'OPENAI_BASE_URL',
    defaultBaseUrl: 'https://api.openai.com/v1',
    keyPrefixHint: 'sk-',
  },
  GOOGLE_GEMINI: {
    id: 'GOOGLE_GEMINI',
    name: 'Google Gemini',
    defaultChatModel: process.env.GOOGLE_GEMINI_DEFAULT_MODEL || 'gemini-2.5-flash',
    defaultEmbeddingModel: 'gemini-embedding-001',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-3.8-flash'],
    embeddingModels: ['gemini-embedding-001', 'text-embedding-004', 'embedding-001'],
    capabilities: ['chat', 'embeddings', 'reasoning', 'vision', 'structured', 'summarization'],
    envKey: 'GOOGLE_GEMINI_API_KEY',
    baseUrlEnv: 'GOOGLE_GEMINI_BASE_URL',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  },
  ANTHROPIC: {
    id: 'ANTHROPIC',
    name: 'Anthropic',
    defaultChatModel: process.env.ANTHROPIC_DEFAULT_MODEL || 'claude-3-5-sonnet-20241022',
    models: [
      'claude-3-5-sonnet-20241022',
      'claude-3-5-sonnet',
      'claude-3-opus-20240229',
      'claude-3-opus',
      'claude-3-haiku-20240307',
      'claude-3-5-haiku-20241022',
      'claude-sonnet-4-5-20250219',
      'claude-haiku-4-5-20251001',
    ],
    embeddingModels: [],
    capabilities: ['chat', 'reasoning', 'vision', 'structured', 'summarization'],
    envKey: 'ANTHROPIC_API_KEY',
    baseUrlEnv: 'ANTHROPIC_BASE_URL',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    keyPrefixHint: 'sk-ant-',
  },
  NVIDIA_NEMOTRON: {
    id: 'NVIDIA_NEMOTRON',
    name: 'NVIDIA Nemotron',
    defaultChatModel: process.env.NVIDIA_NEMOTRON_DEFAULT_MODEL || 'nvidia/nemotron-3-ultra',
    models: [
      'nvidia/nemotron-3-ultra',
      'nvidia/nemotron-3-ultra-550b-a55b',
      'nvidia/nemotron-3-large',
      'nvidia/llama-3.1-nemotron-70b-instruct',
      'nemotron-3-ultra',
    ],
    embeddingModels: [],
    capabilities: ['chat', 'reasoning', 'structured', 'summarization'],
    envKey: 'NVIDIA_NEMOTRON_API_KEY',
    baseUrlEnv: 'NVIDIA_NEMOTRON_BASE_URL',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    keyPrefixHint: 'nvapi-',
  },
  GROQ: {
    id: 'GROQ',
    name: 'Groq',
    defaultChatModel: process.env.GROQ_DEFAULT_MODEL || 'openai/gpt-oss-120b',
    models: [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.6-27b',
      'llama-3.1-70b-versatile',
      'mixtral-8x7b-32768',
      'gemma2-9b-it',
    ],
    embeddingModels: [],
    capabilities: ['chat', 'reasoning', 'structured', 'summarization'],
    envKey: 'GROQ_API_KEY',
    baseUrlEnv: 'GROQ_BASE_URL',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    keyPrefixHint: 'gsk_',
  },
  MISTRAL: {
    id: 'MISTRAL',
    name: 'Mistral AI',
    defaultChatModel: process.env.MISTRAL_DEFAULT_MODEL || 'mistral-small-latest',
    defaultEmbeddingModel: 'mistral-embed',
    models: [
      'mistral-large-latest',
      'mistral-small-latest',
      'mistral-medium-latest',
      'open-mistral-7b',
      'mistral-large',
      'mistral-medium',
      'codestral-latest',
    ],
    embeddingModels: ['mistral-embed'],
    capabilities: ['chat', 'embeddings', 'reasoning', 'structured', 'summarization'],
    envKey: 'MISTRAL_API_KEY',
    baseUrlEnv: 'MISTRAL_BASE_URL',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
  },
  OPENROUTER: {
    id: 'OPENROUTER',
    name: 'OpenRouter',
    defaultChatModel: process.env.OPENROUTER_DEFAULT_MODEL || 'openrouter/auto',
    models: [
      'openrouter/auto',
      'openrouter/auto-code',
      'anthropic/claude-3.5-sonnet',
      'google/gemini-2.5-flash',
      'meta-llama/llama-3.3-70b-instruct',
      'openai/gpt-4o-mini',
    ],
    embeddingModels: [],
    capabilities: ['chat', 'reasoning', 'vision', 'structured', 'summarization'],
    envKey: 'OPENROUTER_API_KEY',
    baseUrlEnv: 'OPENROUTER_BASE_URL',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    keyPrefixHint: 'sk-or-',
  },
  TOGETHER_AI: {
    id: 'TOGETHER_AI',
    name: 'Together AI',
    defaultChatModel: process.env.TOGETHER_AI_DEFAULT_MODEL || 'meta-llama/Meta-Llama-3.3-70B-Instruct-Turbo',
    models: [
      'meta-llama/Meta-Llama-3.3-70B-Instruct-Turbo',
      'meta-llama/Meta-Llama-3.2-90B-Vision-Instruct-Turbo',
      'meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo',
      'mistralai/Mixtral-8x7B-Instruct-v0.1',
      'mistralai/Mixtral-8x7B',
      'Qwen/Qwen2.5-72B-Instruct-Turbo',
    ],
    embeddingModels: [],
    capabilities: ['chat', 'reasoning', 'structured', 'summarization'],
    envKey: 'TOGETHER_AI_API_KEY',
    baseUrlEnv: 'TOGETHER_AI_BASE_URL',
    defaultBaseUrl: 'https://api.together.xyz/v1',
  },
  FREELLM: {
    id: 'FREELLM',
    name: 'FreeLLM',
    defaultChatModel: process.env.FREELLM_DEFAULT_MODEL || 'openai/gpt-oss-120b',
    models: [
      'auto',
      'fusion',
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.6-27b',
    ],
    embeddingModels: [],
    capabilities: ['chat', 'reasoning', 'structured', 'summarization'],
    envKey: 'FREELLM_API_KEY',
    baseUrlEnv: 'FREELLM_BASE_URL',
    defaultBaseUrl: 'http://localhost:3001/v1',
    keyPrefixHint: 'flm_',
  },
  OTHER: {
    id: 'OTHER',
    name: 'Custom OpenAI-Compatible Provider',
    defaultChatModel: 'default',
    models: ['default'],
    embeddingModels: [],
    capabilities: ['chat', 'structured', 'summarization'],
    envKey: 'CUSTOM_AI_API_KEY',
    baseUrlEnv: 'CUSTOM_AI_BASE_URL',
    defaultBaseUrl: 'http://localhost:11434/v1',
  },
}

// ============================================================================
// Structured Error Hierarchy
// ============================================================================

export class AIServiceError extends Error {
  public readonly statusCode: number
  public readonly code: string
  public readonly provider?: string
  public readonly model?: string

  constructor(
    message: string,
    statusCode = 500,
    code = 'AI_SERVICE_ERROR',
    provider?: string,
    model?: string
  ) {
    super(message)
    this.name = 'AIServiceError'
    this.statusCode = statusCode
    this.code = code
    this.provider = provider
    this.model = model
  }
}

export class AIConfigError extends AIServiceError {
  constructor(message: string, provider?: string, model?: string) {
    super(message, 422, 'MISSING_API_KEY', provider, model)
    this.name = 'AIConfigError'
  }
}

export class AIAuthError extends AIServiceError {
  constructor(message: string, provider?: string, statusCode = 401, code = 'INVALID_API_KEY') {
    super(message, statusCode, code, provider)
    this.name = 'AIAuthError'
  }
}

export class AIRateLimitError extends AIServiceError {
  constructor(message: string, provider?: string, model?: string) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED', provider, model)
    this.name = 'AIRateLimitError'
  }
}

export class AIModelNotSupportedError extends AIServiceError {
  constructor(message: string, provider?: string, model?: string) {
    super(message, 400, 'UNSUPPORTED_MODEL', provider, model)
    this.name = 'AIModelNotSupportedError'
  }
}

export class AITimeoutError extends AIServiceError {
  constructor(message: string, provider?: string, model?: string) {
    super(message, 504, 'AI_TIMEOUT', provider, model)
    this.name = 'AITimeoutError'
  }
}

export class AINetworkError extends AIServiceError {
  constructor(message: string, provider?: string, model?: string, statusCode = 502) {
    super(message, statusCode, 'UPSTREAM_ERROR', provider, model)
    this.name = 'AINetworkError'
  }
}

// ============================================================================
// Validation & Normalization Helpers
// ============================================================================

const PROVIDER_ALIASES: Record<string, PrismaAIProviderType> = {
  openai: 'OPENAI',
  google: 'GOOGLE_GEMINI',
  google_gemini: 'GOOGLE_GEMINI',
  gemini: 'GOOGLE_GEMINI',
  anthropic: 'ANTHROPIC',
  claude: 'ANTHROPIC',
  nvidia: 'NVIDIA_NEMOTRON',
  nvidia_nemotron: 'NVIDIA_NEMOTRON',
  nemotron: 'NVIDIA_NEMOTRON',
  groq: 'GROQ',
  mistral: 'MISTRAL',
  openrouter: 'OPENROUTER',
  together: 'TOGETHER_AI',
  together_ai: 'TOGETHER_AI',
  freellm: 'FREELLM',
  free_llm: 'FREELLM',
  freellmapi: 'FREELLM',
  other: 'OTHER',
}

export function normalizeProvider(input: string): PrismaAIProviderType {
  if (!input || typeof input !== 'string') {
    throw new AIModelNotSupportedError('AI provider is required')
  }
  const trimmed = input.trim()
  const upper = trimmed.toUpperCase() as PrismaAIProviderType
  if (SUPPORTED_AI_PROVIDERS[upper]) {
    return upper
  }
  const alias = PROVIDER_ALIASES[trimmed.toLowerCase()]
  if (alias) {
    return alias
  }
  throw new AIModelNotSupportedError(`Unsupported AI provider: ${input}`, input)
}

export function validateApiKeyFormat(provider: string, apiKey: string): string {
  if (!apiKey || typeof apiKey !== 'string') {
    throw new AIAuthError('API key is required', provider, 400, 'INVALID_API_KEY_FORMAT')
  }
  const trimmed = apiKey.trim()
  if (trimmed.length < 8) {
    throw new AIAuthError(
      'API key is too short (must be at least 8 characters)',
      provider,
      400,
      'INVALID_API_KEY_FORMAT'
    )
  }
  if (/\s/.test(trimmed)) {
    throw new AIAuthError(
      'API key must not contain spaces or whitespace',
      provider,
      400,
      'INVALID_API_KEY_FORMAT'
    )
  }
  if (/^(\*+|your[-_]?api[-_]?key|placeholder|insert[-_]?key)$/i.test(trimmed)) {
    throw new AIAuthError(
      'Please provide a real API key rather than a placeholder',
      provider,
      400,
      'INVALID_API_KEY_FORMAT'
    )
  }
  return trimmed
}

export function maskApiKey(apiKey: string): string {
  if (!apiKey || apiKey.length <= 8) return '••••••••'
  return `${apiKey.slice(0, 4)}••••${apiKey.slice(-4)}`
}

export function validateProviderModel(
  provider: PrismaAIProviderType,
  model?: string,
  taskType: AITaskType = 'chat',
  customAllowedModels: string[] = [],
  allowCustomModels: boolean = true
): string {
  const meta = SUPPORTED_AI_PROVIDERS[provider]
  if (!meta) {
    throw new AIModelNotSupportedError(`Unsupported AI provider: ${provider}`, provider, model)
  }

  if (!meta.capabilities.includes(taskType)) {
    throw new AIModelNotSupportedError(
      `Provider ${meta.name} (${provider}) does not support task type "${taskType}"`,
      provider,
      model
    )
  }

  const defaultModel =
    taskType === 'embeddings'
      ? meta.defaultEmbeddingModel || meta.defaultChatModel
      : meta.defaultChatModel

  if (!model || !model.trim()) {
    return defaultModel
  }

  const requested = model.trim()

  // Reject cross-provider model mistakes (e.g., passing claude-* to OPENAI or gpt-* to ANTHROPIC)
  if (provider === 'OPENAI' && /^(claude-|gemini-|mistral-|nvidia\/)/i.test(requested)) {
    throw new AIModelNotSupportedError(
      `Model "${requested}" is not supported by OpenAI`,
      provider,
      requested
    )
  }
  if (provider === 'ANTHROPIC' && /^(gpt-|text-embedding-|gemini-|mistral-|nvidia\/|llama-)/i.test(requested)) {
    throw new AIModelNotSupportedError(
      `Model "${requested}" is not supported by Anthropic`,
      provider,
      requested
    )
  }
  if (provider === 'GOOGLE_GEMINI' && /^(gpt-|claude-|mistral-|nvidia\/|llama-)/i.test(requested)) {
    throw new AIModelNotSupportedError(
      `Model "${requested}" is not supported by Google Gemini`,
      provider,
      requested
    )
  }

  const knownModels =
    taskType === 'embeddings'
      ? [...meta.embeddingModels, ...customAllowedModels]
      : [...meta.models, ...customAllowedModels]

  if (knownModels.includes(requested)) {
    return requested
  }

  // Allow provider-prefixed or valid model identifiers for extensible providers
  if (
    (provider === 'OPENROUTER' && requested.includes('/')) ||
    (provider === 'TOGETHER_AI' && requested.includes('/')) ||
    (provider === 'NVIDIA_NEMOTRON' && requested.startsWith('nvidia/')) ||
    (provider === 'OPENAI' && /^(gpt-|o1|o3|ft:|text-embedding-)/.test(requested)) ||
    (provider === 'GOOGLE_GEMINI' && /^(gemini-|text-embedding-|embedding-)/.test(requested)) ||
    (provider === 'ANTHROPIC' && /^claude-/.test(requested)) ||
    (provider === 'MISTRAL' && /^(mistral-|open-mistral|codestral|pixtral)/.test(requested)) ||
    (provider === 'GROQ' && /^(llama|mixtral|gemma|qwen|deepseek)/.test(requested)) ||
    provider === 'FREELLM' ||
    provider === 'OTHER'
  ) {
    return requested
  }

  // If custom models are allowed and format looks valid, accept it
  // This allows users to use newly released models or fine-tuned models
  if (allowCustomModels && /^[a-zA-Z0-9_\-./]+$/.test(requested)) {
    return requested
  }

  throw new AIModelNotSupportedError(
    `Model "${requested}" is not supported for provider ${meta.name} (${provider}). Supported models: ${knownModels.join(', ')}. You can also use a custom model ID if your provider supports it.`,
    provider,
    requested
  )
}

/**
 * Returns the configured per-attempt timeout for AI requests.
 * Can be overridden by AI_REQUEST_TIMEOUT_MS environment variable.
 * Default: 60000ms (60 seconds) - allows time for slow providers like Nemotron.
 * For structured output tasks, use 90000ms (90 seconds).
 */
export function getAIRequestTimeoutMs(taskType: AITaskType = 'chat'): number {
  const parsed = Number(process.env.AI_REQUEST_TIMEOUT_MS)
  const baseTimeout = Number.isFinite(parsed) && parsed > 0 ? parsed : 60000
  
  // Structured output tasks need more time
  if (taskType === 'structured') {
    return Math.max(baseTimeout, 120000)
  }
  return baseTimeout
}

/**
 * Returns the total deadline budget for an AI operation including retries.
 * Can be overridden by AI_TOTAL_TIMEOUT_MS environment variable.
 * Default: 180000ms (180 seconds) - allows multiple retries for slow providers.
 * If set to 0 or negative, no total deadline is enforced (uses per-attempt only).
 */
export function getAITotalTimeoutMs(taskType: AITaskType = 'chat'): number {
  const parsed = Number(process.env.AI_TOTAL_TIMEOUT_MS)
  const baseTimeout = Number.isFinite(parsed) && parsed > 0 ? parsed : 180000
  
  // Structured output tasks need more time
  if (taskType === 'structured') {
    return Math.max(baseTimeout, 300000)
  }
  return baseTimeout
}

export async function fetchWithAISafeTimeout(
  url: string,
  init: RequestInit,
  provider: string,
  model: string,
  timeoutMs = getAIRequestTimeoutMs(),
  deadlineMs?: number
): Promise<Response> {
  const controller = new AbortController()
  
  // If a total deadline is provided, use the minimum of per-attempt timeout and remaining deadline
  const effectiveTimeoutMs = deadlineMs ? Math.min(timeoutMs, Math.max(0, deadlineMs - Date.now())) : timeoutMs
  
  if (effectiveTimeoutMs <= 0) {
    throw new AITimeoutError(
      `Total deadline exceeded for ${provider} (${model})`,
      provider,
      model
    )
  }
  
  const timer = setTimeout(() => controller.abort(), effectiveTimeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`[AIService] Request timed out after ${effectiveTimeoutMs}ms (${provider} / ${model})`)
      throw new AITimeoutError(
        `Request to ${provider} (${model}) timed out after ${effectiveTimeoutMs}ms`,
        provider,
        model
      )
    }
    console.error(`[AIService] Network failure calling ${provider} (${model})`)
    throw new AINetworkError(
      `Network error communicating with ${provider}. Check server connectivity and provider status.`,
      provider,
      model,
      502
    )
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Retries only transient provider overload/rate-limit responses. The request body
 * is reused unchanged and each attempt gets its own timeout controller.
 * Respects a total deadline budget to prevent exceeding web request timeouts.
 */
export async function fetchWithAIRetry(
  url: string,
  init: RequestInit,
  provider: string,
  model: string,
  timeoutMs = getAIRequestTimeoutMs(),
  maxRetries = 4,
  taskType: AITaskType = 'chat',
  totalTimeoutMs?: number
): Promise<Response> {
  const retries = Math.max(0, Math.min(4, Math.floor(maxRetries)))
  const totalDeadlineMs = totalTimeoutMs ?? getAITotalTimeoutMs(taskType)
  const deadline = totalDeadlineMs > 0 ? Date.now() + totalDeadlineMs : undefined
  
  for (let attempt = 0; ; attempt++) {
    const response = await fetchWithAISafeTimeout(url, init, provider, model, timeoutMs, deadline)
    if (![429, 503].includes(response.status) || attempt >= retries) {
      return response
    }

    let reason = response.status === 503 ? 'UPSTREAM_UNAVAILABLE' : 'RATE_LIMITED'
    try {
      const body = await response.clone().json()
      const raw = [body?.error?.reason, body?.error?.code, body?.error?.status, body?.error?.message, body?.message]
        .filter((part) => typeof part === 'string')
        .join(' ')
      if (/MODEL_CAPACITY_EXHAUSTED|capacity exhausted|no capacity/i.test(raw)) {
        reason = 'MODEL_CAPACITY_EXHAUSTED'
      } else if (/quota|billing|insufficient/i.test(raw)) {
        // Quota/billing errors are not transient even if the provider uses 429.
        return response
      }
    } catch {
      // Some providers return non-JSON overload responses; status is sufficient.
    }

    // Check total deadline before retrying
    if (deadline && Date.now() >= deadline) {
      console.warn('[AIService] Total deadline exceeded, stopping retries', {
        provider,
        model,
        attempt: attempt + 1,
        maxRetries: retries,
      })
      return response
    }

    const retryAfter = response.headers.get('Retry-After')
    let waitMs = Math.min(4000, 200 * (2 ** attempt))
    if (retryAfter) {
      const seconds = Number(retryAfter)
      const dateMs = Date.parse(retryAfter)
      if (Number.isFinite(seconds) && retryAfter.trim() !== '') {
        waitMs = Math.min(30000, Math.max(0, seconds * 1000))
      } else if (Number.isFinite(dateMs)) {
        waitMs = Math.min(30000, Math.max(0, dateMs - Date.now()))
      }
    }
    
    // Cap wait time to remaining deadline
    if (deadline) {
      const remainingMs = deadline - Date.now()
      waitMs = Math.min(waitMs, Math.max(0, remainingMs))
      if (waitMs <= 0) {
        console.warn('[AIService] No time remaining for retry, stopping', { provider, model })
        return response
      }
    }

    console.warn('[AIService] Transient provider response; retrying', {
      provider,
      model,
      status: response.status,
      reason,
      retry: attempt + 1,
      maxRetries: retries,
    })
    await new Promise((resolve) => setTimeout(resolve, waitMs))
  }
}

export async function classifyProviderHttpError(
  response: Response,
  provider: string,
  model: string
): Promise<never> {
  let detail = response.statusText || `HTTP ${response.status}`
  try {
    const body = await response.json()
    const extracted =
      body?.error?.message ||
      body?.error ||
      body?.message ||
      body?.detail
    if (typeof extracted === 'string' && extracted.trim()) {
      detail = extracted.trim()
    }
  } catch {
    // Ignore JSON parse errors on error body
  }

  if (response.status === 401 || response.status === 403) {
    throw new AIAuthError(
      `${provider} authentication failed (${response.status}): ${detail}`,
      provider,
      response.status === 403 ? 403 : 401,
      'INVALID_API_KEY'
    )
  }

  if (response.status === 429) {
    throw new AIRateLimitError(
      `${provider} rate limit or quota exceeded. Wait before trying again or check your provider quota.`,
      provider,
      model
    )
  }

  if (response.status === 503 || /MODEL_CAPACITY_EXHAUSTED|capacity exhausted|no capacity available/i.test(detail)) {
    throw new AIServiceError(
      `${provider} model "${model}" is temporarily unavailable due to provider capacity. Please retry shortly or select another model.`,
      503,
      'MODEL_TEMPORARILY_UNAVAILABLE',
      provider,
      model
    )
  }

  if (
    response.status === 404 ||
    (response.status === 400 && /model|not found|unsupported|does not exist/i.test(detail))
  ) {
    throw new AIModelNotSupportedError(
      `${provider} rejected model "${model}": ${detail}`,
      provider,
      model
    )
  }

  if (response.status >= 400 && response.status < 500) {
    throw new AIServiceError(
      `${provider} request error (${response.status}): ${detail}`,
      400,
      'AI_BAD_REQUEST',
      provider,
      model
    )
  }

  throw new AINetworkError(
    `${provider} upstream error (${response.status}): ${detail}`,
    provider,
    model,
    502
  )
}

// ============================================================================
// Resolved Provider Configuration & Usage Tracking
// ============================================================================

export interface ResolvedAIConfig {
  provider: PrismaAIProviderType | 'MOCK'
  model: string
  apiKey: string
  baseUrl: string
  credential: AICredential | null
}

export function resolveProviderBaseUrl(
  provider: PrismaAIProviderType,
  customBaseUrl?: string | null
): string {
  const raw = customBaseUrl && customBaseUrl.trim()
    ? customBaseUrl.trim()
    : (() => {
        const meta = SUPPORTED_AI_PROVIDERS[provider]
        return (
          process.env[meta.baseUrlEnv] ||
          (provider === 'OTHER' ? process.env.CUSTOM_AI_BASE_URL || process.env.FREELLM_BASE_URL : undefined) ||
          process.env.AI_BASE_URL ||
          meta.defaultBaseUrl
        )
      })()
  return normalizeResolvedBaseUrl(provider, raw)
}

function normalizeResolvedBaseUrl(provider: PrismaAIProviderType, raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '')
  // On some Linux/Docker hosts `localhost` resolves to IPv6 first while the
  // FreeLLM container only answers on IPv4, causing long hangs. The loopback
  // address is equivalent and reliable for the self-hosted gateway.
  if (provider === 'FREELLM') {
    try {
      const parsed = new URL(trimmed)
      if (parsed.hostname === 'localhost') {
        parsed.hostname = '127.0.0.1'
        return parsed.toString().replace(/\/+$/, '')
      }
    } catch {
      // Fall through to the raw value; callers validate user input separately.
    }
  }
  return trimmed
}

/**
 * Validates and normalizes a user-supplied OpenAI-compatible base URL.
 * Returns undefined when no value was supplied so callers can fall back to
 * provider defaults or environment configuration.
 */
export function normalizeProviderBaseUrl(
  provider: string,
  rawBaseUrl: unknown
): string | undefined {
  if (rawBaseUrl === undefined || rawBaseUrl === null) return undefined
  const value = String(rawBaseUrl).trim()
  if (!value) return undefined
  if (value.length > 500) {
    throw new AIConfigError('Base URL is too long (maximum 500 characters).', provider)
  }
  if (/\s/.test(value)) {
    throw new AIConfigError('Base URL must not contain spaces or whitespace.', provider)
  }
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw new AIConfigError(
      'Base URL must be a valid absolute URL, for example http://localhost:3001/v1.',
      provider
    )
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AIConfigError('Base URL must use http:// or https://.', provider)
  }
  if (parsed.username || parsed.password) {
    throw new AIConfigError('Base URL must not contain embedded credentials.', provider)
  }
  const normalized = value.replace(/\/+$/, '')
  if (normalizedProviderSafe(provider) === 'FREELLM' && parsed.hostname === 'localhost') {
    parsed.hostname = '127.0.0.1'
    return parsed.toString().replace(/\/+$/, '')
  }
  return normalized
}

function normalizedProviderSafe(provider: string): string {
  try {
    return normalizeProvider(provider)
  } catch {
    return provider
  }
}

function isMockFallbackAllowed(explicitProvider?: string): boolean {
  if (explicitProvider === 'MOCK') return true
  const aiMode = (process.env.AI_MODE || '').toLowerCase()
  return aiMode === 'mock' && process.env.NODE_ENV !== 'production' && process.env.AI_STRICT_REAL_ONLY !== 'true'
}

export async function resolveAIConfig(options: {
  userId?: string
  provider?: string
  model?: string
  credentialId?: string
  apiKey?: string
  baseUrl?: string
  taskType?: AITaskType
}): Promise<ResolvedAIConfig> {
  const taskType = options.taskType || 'chat'

  // 1. Explicit raw API key + provider (e.g., connection test before saving)
  if (options.apiKey && options.provider) {
    if (options.provider === 'MOCK') {
      return {
        provider: 'MOCK',
        model: 'mock',
        apiKey: 'mock',
        baseUrl: '',
        credential: null,
      }
    }
    const normalizedProvider = normalizeProvider(options.provider)
    const cleanKey = validateApiKeyFormat(normalizedProvider, options.apiKey)
    const validatedModel = validateProviderModel(normalizedProvider, options.model, taskType)
    return {
      provider: normalizedProvider,
      model: validatedModel,
      apiKey: cleanKey,
      baseUrl: resolveProviderBaseUrl(normalizedProvider, options.baseUrl),
      credential: null,
    }
  }

  // 2. Explicit saved credentialId for the user
  if (options.credentialId && options.userId) {
    const cred = await prisma.aICredential.findFirst({
      where: { id: options.credentialId, userId: options.userId, isActive: true },
    })
    if (!cred) {
      throw new AIConfigError('The selected AI credential was not found or is inactive.')
    }
    if (cred.usageLimit && cred.usageCount >= cred.usageLimit) {
      throw new AIRateLimitError(
        `Usage limit (${cred.usageLimit} requests) reached for ${cred.providerName || cred.provider}.`,
        cred.provider
      )
    }
    let apiKey: string
    try {
      apiKey = await decrypt(cred.encryptedKey)
    } catch {
      throw new AIConfigError(
        'The saved API key could not be decrypted. Verify that Render ENCRYPTION_KEY exactly matches the key used when this credential was saved; existing credentials must be re-saved only after confirming the original encryption key.'
      )
    }
    const customModels = Array.isArray(cred.models) ? (cred.models as string[]) : []
    let modelToUse = options.model
    if (!modelToUse) {
      const modelCfg = await prisma.aIModelConfig.findFirst({
        where: { userId: options.userId, provider: cred.provider, taskType, isDefault: true },
      })
      modelToUse = modelCfg?.modelId || customModels[0]
    }
    const validatedModel = validateProviderModel(cred.provider, modelToUse, taskType, customModels)
    return {
      provider: cred.provider,
      model: validatedModel,
      apiKey,
      baseUrl: resolveProviderBaseUrl(cred.provider, options.baseUrl || cred.baseUrl),
      credential: cred,
    }
  }

  const requestedProvider =
    options.provider && options.provider !== 'MOCK'
      ? normalizeProvider(options.provider)
      : undefined

  // 3. Look up user's saved AIModelConfig + AICredential in database
  if (options.userId) {
    let targetProvider = requestedProvider
    let configuredModel = options.model

    if (!targetProvider || !configuredModel) {
      const modelConfig = await prisma.aIModelConfig.findFirst({
        where: {
          userId: options.userId,
          taskType: taskType === "structured" ? "chat" : taskType,
          isDefault: true,
          ...(targetProvider ? { provider: targetProvider } : {}),
        },
        orderBy: { updatedAt: 'desc' },
      })
      if (modelConfig) {
        if (!targetProvider) targetProvider = modelConfig.provider
        if (!configuredModel) configuredModel = modelConfig.modelId
      }
    }

    const capabilityCompatibleProviders = (Object.keys(SUPPORTED_AI_PROVIDERS) as PrismaAIProviderType[]).filter(
      p => SUPPORTED_AI_PROVIDERS[p].capabilities.includes(taskType)
    )

    const cred = await prisma.aICredential.findFirst({
      where: {
        userId: options.userId,
        isActive: true,
        provider: targetProvider
          ? targetProvider
          : { in: capabilityCompatibleProviders },
      },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    })

    if (cred) {
      if (cred.usageLimit && cred.usageCount >= cred.usageLimit) {
        throw new AIRateLimitError(
          `Usage limit (${cred.usageLimit} requests) reached for ${cred.providerName || cred.provider}.`,
          cred.provider
        )
      }
      let apiKey: string
      try {
        apiKey = await decrypt(cred.encryptedKey)
      } catch {
        throw new AIConfigError(
          'The saved API key could not be decrypted. Verify that Render ENCRYPTION_KEY exactly matches the key used when this credential was saved; existing credentials must be re-saved only after confirming the original encryption key.'
        )
      }
      const customModels = Array.isArray(cred.models) ? (cred.models as string[]) : []
      const modelToUse =
        cred.provider === targetProvider
          ? configuredModel || customModels[0]
          : options.model || customModels[0]
      const validatedModel = validateProviderModel(cred.provider, modelToUse, taskType, customModels)
      return {
        provider: cred.provider,
        model: validatedModel,
        apiKey,
baseUrl: resolveProviderBaseUrl(cred.provider, options.baseUrl || cred.baseUrl),
        credential: cred,
      }
    }
  }

  // 4. Environment variable credentials
  const providerOrder: PrismaAIProviderType[] = requestedProvider
    ? [requestedProvider]
    : [
        'FREELLM',
        'OPENAI',
        'GOOGLE_GEMINI',
        'ANTHROPIC',
        'NVIDIA_NEMOTRON',
        'GROQ',
        'MISTRAL',
        'OPENROUTER',
        'TOGETHER_AI',
      ]

  for (const prov of providerOrder) {
    const meta = SUPPORTED_AI_PROVIDERS[prov]
    if (!meta.capabilities.includes(taskType)) continue
    const envVal =
      process.env[meta.envKey] ||
      (prov === 'GOOGLE_GEMINI' ? process.env.GEMINI_API_KEY : undefined)
    if (envVal && envVal.trim().length >= 8) {
      const validatedModel = validateProviderModel(prov, options.model, taskType)
      return {
        provider: prov,
        model: validatedModel,
        apiKey: envVal.trim(),
        baseUrl: resolveProviderBaseUrl(prov, options.baseUrl),
        credential: null,
      }
    }
  }

  // 5. Test-only mock mode if explicitly enabled in non-production test environment
  if (isMockFallbackAllowed(options.provider)) {
    return {
      provider: 'MOCK',
      model: 'mock',
      apiKey: 'mock',
      baseUrl: '',
      credential: null,
    }
  }

  throw new AIConfigError(
    requestedProvider
      ? `No active API key configured for ${SUPPORTED_AI_PROVIDERS[requestedProvider].name}. Please add your API key in AI Settings → Credentials tab, and set a default model in AI Settings → Models tab.`
      : 'No AI provider API key is configured. Please add an API key in AI Settings → Credentials tab, and set a default model in AI Settings → Models tab.'
  )
}

async function recordCredentialUsage(credential: AICredential | null): Promise<void> {
  if (!credential?.id) return
  try {
    await prisma.aICredential.update({
      where: { id: credential.id },
      data: {
        usageCount: { increment: 1 },
        lastUsedAt: new Date(),
      },
    })
  } catch (err) {
    console.warn('[AIService] Non-fatal error updating credential usage:', err)
  }
}

// ============================================================================
// Core Execution: Chat / Text Generation / Structured Output / Embeddings
// ============================================================================

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface TextGenerationInput {
  userId?: string
  prompt: string
  systemPrompt?: string
  messages?: ChatMessage[]
  provider?: string
  model?: string
  credentialId?: string
  apiKey?: string
  baseUrl?: string
  temperature?: number
  maxTokens?: number
  taskType?: AITaskType
  jsonMode?: boolean
  timeoutMs?: number
  /** Maximum number of retries for transient errors (429, 503). Default: 4. */
  maxRetries?: number
  /** Total deadline budget in ms for the entire operation including retries. Default: from AI_TOTAL_TIMEOUT_MS env var. */
  totalTimeoutMs?: number
}

export interface TextGenerationOutput {
  text: string
  provider: string
  model: string
  tokenUsage: TokenUsage
  latencyMs: number
  finishReason?: string
}

export async function generateText(input: TextGenerationInput): Promise<TextGenerationOutput> {
  if (!input.prompt || typeof input.prompt !== 'string' || !input.prompt.trim()) {
    throw new AIServiceError('Prompt is required for text generation', 400, 'EMPTY_PROMPT')
  }

  const start = Date.now()
  const config = await resolveAIConfig({
    userId: input.userId,
    provider: input.provider,
    model: input.model,
    credentialId: input.credentialId,
    apiKey: input.apiKey,
    baseUrl: input.baseUrl,
    taskType: input.taskType || 'chat',
  })

  if (config.provider === 'MOCK') {
    const mockText = buildDeterministicTestResponse(input.prompt, input.systemPrompt, input.jsonMode)
    return {
      text: mockText,
      provider: 'MOCK',
      model: 'mock',
      tokenUsage: { prompt: 12, completion: 24, total: 36 },
      latencyMs: Date.now() - start,
    }
  }

  const temperature = input.temperature ?? 0.3
  const maxTokens = input.maxTokens ?? 2048
  const taskType = input.taskType || 'chat'
  const timeoutMs = input.timeoutMs ?? getAIRequestTimeoutMs(taskType)
  const maxRetries = input.maxRetries ?? 4
  const totalTimeoutMs = input.totalTimeoutMs ?? getAITotalTimeoutMs(taskType)

  let text = ''
  let tokenUsage: TokenUsage = { prompt: 0, completion: 0, total: 0 }
  let finishReason: string | undefined

  if (config.provider === 'GOOGLE_GEMINI') {
    const combinedSystem = input.systemPrompt ? `${input.systemPrompt}\n\n` : ''
    const historyText =
      input.messages && input.messages.length > 0
        ? input.messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n') + '\n\n'
        : ''
    const url = `${config.baseUrl}/models/${config.model}:generateContent?key=${encodeURIComponent(config.apiKey)}`
    const generationConfig: Record<string, unknown> = {
      temperature,
      maxOutputTokens: maxTokens,
    }
    if (input.jsonMode) {
      generationConfig.responseMimeType = 'application/json'
    }

    const res = await fetchWithAIRetry(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${combinedSystem}${historyText}${input.prompt}` }],
            },
          ],
          generationConfig,
        }),
      },
      config.provider,
      config.model,
      timeoutMs,
      maxRetries,
      taskType
    )

    if (!res.ok) {
      await classifyProviderHttpError(res, config.provider, config.model)
    }

    const data = await res.json()
    text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    finishReason = data.candidates?.[0]?.finishReason
    tokenUsage = {
      prompt: data.usageMetadata?.promptTokenCount ?? 0,
      completion: data.usageMetadata?.candidatesTokenCount ?? 0,
      total: data.usageMetadata?.totalTokenCount ?? 0,
    }
  } else if (config.provider === 'ANTHROPIC') {
    const url = `${config.baseUrl}/messages`
    const anthropicMessages = [
      ...(input.messages || [])
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      { role: 'user' as const, content: input.prompt },
    ]

    const res = await fetchWithAIRetry(
      url,
      {
        method: 'POST',
        headers: {
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: config.model,
          ...(input.systemPrompt ? { system: input.systemPrompt } : {}),
          messages: anthropicMessages,
          temperature,
          max_tokens: maxTokens,
        }),
      },
      config.provider,
      config.model,
      timeoutMs,
      maxRetries,
      taskType
    )

    if (!res.ok) {
      await classifyProviderHttpError(res, config.provider, config.model)
    }

    const data = await res.json()
    text = data.content?.[0]?.text || ''
    finishReason = data.stop_reason
    const promptTokens = data.usage?.input_tokens ?? 0
    const completionTokens = data.usage?.output_tokens ?? 0
    tokenUsage = {
      prompt: promptTokens,
      completion: completionTokens,
      total: promptTokens + completionTokens,
    }
  } else {
    // OpenAI-compatible protocol: OPENAI, GROQ, MISTRAL, OPENROUTER, TOGETHER_AI, NVIDIA_NEMOTRON, OTHER
    const url = `${config.baseUrl}/chat/completions`
    const extraHeaders: Record<string, string> = {}
    if (config.provider === 'OPENROUTER') {
      extraHeaders['HTTP-Referer'] = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      extraHeaders['X-Title'] = 'ALEX Academic ERP'
    }

    const messages: ChatMessage[] = []
    if (input.systemPrompt) {
      messages.push({ role: 'system', content: input.systemPrompt })
    }
    if (input.messages && input.messages.length > 0) {
      messages.push(...input.messages)
    }
    messages.push({ role: 'user', content: input.prompt })

    const payload: Record<string, unknown> = {
      model: config.model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: false,
    }
    if (input.jsonMode && ['OPENAI', 'GROQ', 'MISTRAL', 'FREELLM'].includes(config.provider)) {
      payload.response_format = { type: 'json_object' }
    }

    const res = await fetchWithAIRetry(
      url,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          ...extraHeaders,
        },
        body: JSON.stringify(payload),
      },
      config.provider,
      config.model,
      timeoutMs,
      maxRetries,
      taskType
    )

    if (!res.ok) {
      await classifyProviderHttpError(res, config.provider, config.model)
    }

    const data = await res.json()
    const content = data.choices?.[0]?.message?.content
    text = typeof content === 'string'
      ? content
      : Array.isArray(content)
        ? content.map((part: any) => typeof part === 'string' ? part : part?.text || '').join('')
        : ''
    finishReason = data.choices?.[0]?.finish_reason
    tokenUsage = {
      prompt: data.usage?.prompt_tokens ?? 0,
      completion: data.usage?.completion_tokens ?? 0,
      total: data.usage?.total_tokens ?? 0,
    }
  }

  if (!text || !text.trim()) {
    throw new AINetworkError(
      `Provider ${config.provider} (${config.model}) returned an empty response`,
      config.provider,
      config.model
    )
  }

  await recordCredentialUsage(config.credential)

  return {
    text,
    provider: config.provider,
    model: config.model,
    tokenUsage,
    latencyMs: Date.now() - start,
    finishReason,
  }
}

// ============================================================================
// Structured JSON Output Generation
// ============================================================================

export interface StructuredOutputInput<T> {
  userId?: string
  prompt: string
  systemPrompt: string
  schemaDescription: string
  provider?: string
  model?: string
  credentialId?: string
  apiKey?: string
  baseUrl?: string
  temperature?: number
  maxTokens?: number
  validate?: (parsed: any) => T
}

export function extractJsonFromModelOutput(rawText: string): any {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Model returned an empty response instead of JSON')
  }

  const text = rawText.replace(/^\uFEFF/, '').trim()
  const candidates: string[] = []
  const addCandidate = (value: string | undefined | null) => {
    const candidate = value?.trim()
    if (candidate && !candidates.includes(candidate)) candidates.push(candidate)
  }

  // Prefer fenced JSON blocks, but also handle a fence the model forgot to close.
  const fencePattern = /```(?:json|JSON)?\s*\r?\n?([\s\S]*?)```/g
  let fenceMatch: RegExpExecArray | null
  while ((fenceMatch = fencePattern.exec(text)) !== null) {
    addCandidate(fenceMatch[1])
  }
  const unclosedFence = text.match(/```(?:json|JSON)?\s*\r?\n?([\s\S]*)$/)
  if (unclosedFence) addCandidate(unclosedFence[1])
  addCandidate(text)

  let lastError: Error | null = null
  for (const candidate of candidates) {
    const parsed = tryParseJsonCandidate(candidate)
    if (parsed.ok) return parsed.value
    lastError = parsed.error || lastError
  }

  throw new Error(
    `Response did not contain valid JSON${lastError?.message ? ` (${lastError.message})` : ''}`
  )
}

interface JsonParseResult {
  ok: boolean
  value?: any
  error?: Error
}

function tryParseJsonCandidate(candidate: string): JsonParseResult {
  const direct = tryParseJsonValue(candidate)
  if (direct.ok) return direct

  const cleaned = cleanJsonCandidate(candidate)
  const cleanedDirect = tryParseJsonValue(cleaned)
  if (cleanedDirect.ok) return cleanedDirect

  const start = findJsonStart(cleaned)
  if (start === -1) return cleanedDirect

  const source = cleaned.slice(start)
  const matchingEnd = findMatchingJsonEnd(source)
  const balanced = matchingEnd === -1 ? source : source.slice(0, matchingEnd + 1)

  const balancedParse = tryParseJsonValue(balanced)
  if (balancedParse.ok) return balancedParse

  // The model may have been cut off by the token limit. Close open strings and
  // containers, then progressively drop an incomplete trailing property.
  let truncated = balanced
  for (let attempt = 0; attempt < 12; attempt++) {
    const repaired = closeOpenJson(truncated)
    const repairedParse = tryParseJsonValue(repaired)
    if (repairedParse.ok) return repairedParse

    const cut = Math.max(
      truncated.lastIndexOf(','),
      truncated.lastIndexOf('{'),
      truncated.lastIndexOf('[')
    )
    if (cut <= 0) break
    truncated = truncated.slice(0, cut).replace(/,\s*$/, '')
  }

  return balancedParse
}

function tryParseJsonValue(text: string): JsonParseResult {
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
    }
  }
}

function findJsonStart(text: string): number {
  const objectStart = text.indexOf('{')
  const arrayStart = text.indexOf('[')
  if (objectStart === -1) return arrayStart
  if (arrayStart === -1) return objectStart
  return Math.min(objectStart, arrayStart)
}

/**
 * Returns the index of the closing brace/bracket matching the JSON value that
 * starts at index 0, or -1 when the value is truncated. Strings and escapes are
 * respected so braces inside labels do not end the scan early.
 */
function findMatchingJsonEnd(text: string): number {
  const stack: string[] = []
  let inString = false
  let escaped = false

  for (let index = 0; index < text.length; index++) {
    const char = text[index]

    if (inString) {
      if (escaped) {
        escaped = false
        continue
      }
      if (char === '\\') {
        escaped = true
        continue
      }
      if (char === '"') inString = false
      continue
    }

    if (char === '"') {
      inString = true
    } else if (char === '{') {
      stack.push('}')
    } else if (char === '[') {
      stack.push(']')
    } else if (char === '}' || char === ']') {
      if (stack[stack.length - 1] !== char) return -1
      stack.pop()
      if (stack.length === 0) return index
    }
  }

  return -1
}

function closeOpenJson(text: string): string {
  let repaired = ''
  const stack: string[] = []
  let inString = false
  let escaped = false

  for (let index = 0; index < text.length; index++) {
    const char = text[index]

    if (inString) {
      if (escaped) {
        repaired += char
        escaped = false
        continue
      }
      if (char === '\\') {
        repaired += char
        escaped = true
        continue
      }
      if (char === '"') {
        repaired += char
        inString = false
        continue
      }
      if (char === '\n') {
        repaired += '\\n'
        continue
      }
      if (char === '\r') {
        repaired += '\\r'
        continue
      }
      if (char === '\t') {
        repaired += '\\t'
        continue
      }
      if (char.charCodeAt(0) < 0x20) {
        repaired += `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
        continue
      }
      repaired += char
      continue
    }

    if (char === '"') {
      inString = true
      repaired += char
      continue
    }
    if (char === '{') {
      stack.push('}')
    } else if (char === '[') {
      stack.push(']')
    } else if (char === '}' || char === ']') {
      if (stack[stack.length - 1] === char) stack.pop()
    }
    repaired += char
  }

  if (inString) repaired += '"'
  repaired = repaired.trimEnd().replace(/,\s*$/, '')
  if (/:\s*$/.test(repaired)) repaired += 'null'

  return repaired + stack.reverse().join('')
}

function cleanJsonCandidate(text: string): string {
  let cleaned = text.trim()

  // Strip a BOM and any complete/unclosed code fence wrappers.
  cleaned = cleaned.replace(/^\uFEFF/, '')
  const fenced = cleaned.match(/```(?:json|JSON)?\s*\r?\n?([\s\S]*?)```/i)
  if (fenced) cleaned = fenced[1].trim()
  cleaned = cleaned.replace(/^```(?:json|JSON)?\s*/i, '').replace(/```\s*$/i, '').trim()

  // Remove prose before/after the JSON payload.
  const start = findJsonStart(cleaned)
  if (start > 0) cleaned = cleaned.slice(start)
  const lastBrace = cleaned.lastIndexOf('}')
  const lastBracket = cleaned.lastIndexOf(']')
  const lastJsonChar = Math.max(lastBrace, lastBracket)
  if (lastJsonChar !== -1 && lastJsonChar < cleaned.length - 1) {
    cleaned = cleaned.slice(0, lastJsonChar + 1)
  }

  cleaned = removeJsonComments(cleaned)
  cleaned = escapeControlCharsInStrings(cleaned)
  cleaned = cleaned
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/([{,]\s*)([A-Za-z_$][\w$.-]*)(\s*:)/g, '$1"$2"$3')

  return cleaned
}

function removeJsonComments(text: string): string {
  let output = ''
  let inString = false
  let escaped = false

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    const next = text[index + 1]

    if (inString) {
      output += char
      if (escaped) {
        escaped = false
      } else if (char === '\\') {
        escaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      output += char
      continue
    }
    if (char === '/' && next === '/') {
      while (index < text.length && text[index] !== '\n') index++
      output += '\n'
      continue
    }
    if (char === '/' && next === '*') {
      index += 2
      while (index < text.length && !(text[index] === '*' && text[index + 1] === '/')) index++
      index++
      continue
    }
    output += char
  }

  return output
}

function escapeControlCharsInStrings(text: string): string {
  let output = ''
  let inString = false
  let escaped = false

  for (let index = 0; index < text.length; index++) {
    const char = text[index]

    if (inString) {
      if (escaped) {
        output += char
        escaped = false
        continue
      }
      if (char === '\\') {
        output += char
        escaped = true
        continue
      }
      if (char === '"') {
        output += char
        inString = false
        continue
      }
      if (char === '\n') {
        output += '\\n'
        continue
      }
      if (char === '\r') {
        output += '\\r'
        continue
      }
      if (char === '\t') {
        output += '\\t'
        continue
      }
      if (char.charCodeAt(0) < 0x20) {
        output += `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
        continue
      }
      output += char
      continue
    }

    if (char === '"') inString = true
    output += char
  }

  return output
}

export async function generateStructuredOutput<T = any>(
  input: StructuredOutputInput<T>
): Promise<{
  data: T
  rawText: string
  provider: string
  model: string
  tokenUsage: TokenUsage
  latencyMs: number
}> {
  const fullSystemPrompt = `${input.systemPrompt}\n\nYou MUST respond with valid JSON only (no markdown prose outside JSON) matching this schema:\n${input.schemaDescription}`

  // Increase maxTokens for providers known to produce verbose output. FreeLLM
  // routes to reasoning models whose thinking tokens count toward the limit, so
  // structured responses need more headroom before they are cut off.
  let maxTokens = input.maxTokens ?? 4000
  const providerUpper = (input.provider || '').toUpperCase()
  if (providerUpper === 'NVIDIA_NEMOTRON' || providerUpper === 'NEMOTRON') {
    maxTokens = Math.max(maxTokens, 8000)
  }
  if (providerUpper === 'FREELLM' || providerUpper === 'FREELM') {
    maxTokens = Math.max(maxTokens, 8000)
  }

  const generationInput = {
    userId: input.userId,
    systemPrompt: fullSystemPrompt,
    provider: input.provider,
    model: input.model,
    credentialId: input.credentialId,
    apiKey: input.apiKey,
    baseUrl: input.baseUrl,
    temperature: input.temperature ?? 0.2,
    maxTokens,
    taskType: 'structured' as const,
    jsonMode: true,
  }

  const result = await generateText({
    ...generationInput,
    prompt: input.prompt,
  })

  let parsed: any
  let validationError: Error | null = null

  try {
    parsed = extractJsonFromModelOutput(result.text)
    parsed = input.validate ? input.validate(parsed) : parsed
    return {
      data: parsed as T,
      rawText: result.text,
      provider: result.provider,
      model: result.model,
      tokenUsage: result.tokenUsage,
      latencyMs: result.latencyMs,
    }
  } catch (error) {
    validationError = error instanceof Error ? error : new Error(String(error))
  }

  // One bounded repair pass: send the malformed/truncated payload back to the
  // model with the concrete validation error. Never return partially parsed data.
  const repairMaxTokens = Math.min(Math.max(maxTokens * 2, 6000), 16000)
  const truncated = result.finishReason === 'length'
  const repairPrompt = [
    'Your previous response could not be used as valid structured output.',
    truncated ? 'It was cut off before the JSON value was complete.' : '',
    `Validation error: ${(validationError?.message || 'Invalid JSON').slice(0, 2000)}`,
    '',
    'Original task:',
    input.prompt.slice(0, 8000),
    '',
    'Previous response (may be truncated):',
    '"""',
    result.text.slice(0, 12000),
    '"""',
    '',
    'Return the COMPLETE corrected JSON value for the original task. Output only JSON, with no prose or markdown fences.',
  ]
    .filter(Boolean)
    .join('\n')

  let repaired
  try {
    repaired = await generateText({
      ...generationInput,
      prompt: repairPrompt,
      temperature: 0,
      maxTokens: repairMaxTokens,
    })
    parsed = extractJsonFromModelOutput(repaired.text)
    parsed = input.validate ? input.validate(parsed) : parsed
  } catch (repairError) {
    const repairMessage = repairError instanceof Error ? repairError.message : String(repairError)
    throw new AIServiceError(
      `Failed to parse structured JSON output from ${result.provider} (${result.model}) after an automatic repair attempt: ${validationError?.message || 'invalid JSON'}. Repair error: ${repairMessage}`,
      502,
      'INVALID_STRUCTURED_OUTPUT',
      result.provider,
      result.model
    )
  }

  return {
    data: parsed as T,
    rawText: repaired.text,
    provider: repaired.provider,
    model: repaired.model,
    tokenUsage: repaired.tokenUsage,
    latencyMs: result.latencyMs + repaired.latencyMs,
  }
}

// ============================================================================
// Document Analysis & Summarization
// ============================================================================

export type DocumentSummaryType =
  | 'concise'
  | 'detailed'
  | 'exam'
  | 'formulas'
  | 'definitions'
  | 'comparison'

export interface DocumentAnalysisInput {
  userId?: string
  documentTitle: string
  chunks: Array<{ content: string; pageNumber?: number | null; sectionTitle?: string | null }>
  analysisType: DocumentSummaryType
  customInstructions?: string
  provider?: string
  model?: string
}

export async function summarizeAndAnalyzeDocument(
  input: DocumentAnalysisInput
): Promise<{
  title: string
  content: string
  type: DocumentSummaryType
  provider: string
  model: string
  tokenUsage: TokenUsage
}> {
  if (!input.chunks || input.chunks.length === 0) {
    throw new AIServiceError('Document has no extracted text chunks to analyze', 422, 'EMPTY_DOCUMENT')
  }

  const formattedChunks = input.chunks
    .slice(0, 40)
    .map(
      (c, idx) =>
        `[Source ${idx + 1}] (${input.documentTitle}${c.pageNumber ? `, p.${c.pageNumber}` : ''}${c.sectionTitle ? `, ${c.sectionTitle}` : ''}):\n${c.content.trim()}`
    )
    .join('\n\n---\n\n')

  const typeInstructions: Record<DocumentSummaryType, string> = {
    concise:
      'Produce concise, high-signal bullet-point study notes capturing the core thesis, key takeaways, and essential facts. Use clear headings and subheadings. Cite sources as [Source X].',
    detailed:
      'Produce comprehensive, structured study notes with section headings, thorough explanations of every concept, worked examples, and citations [Source X]. Include definitions, formulas, and important theorems.',
    exam:
      'Produce high-yield exam revision notes highlighting testable concepts, common pitfalls, key definitions, likely exam questions with model answers, and memory aids. Cite [Source X]. Focus on what examiners typically test.',
    formulas:
      'Extract ALL mathematical formulas, equations, and identities from the document. For each formula: provide the LaTeX/MathJax formatted equation, define all variables with units, state assumptions/conditions, and give a brief explanation of when to use it. Organize by topic. Cite [Source X].',
    definitions:
      'Compile a structured glossary of key terms, theorems, and technical definitions. For each term: provide the precise definition, mathematical formulation if applicable, context/usage, and a clarifying example. Use alphabetical order with clear headings. Cite [Source X].',
    comparison:
      'Create a detailed Markdown comparison table contrasting the methods, concepts, algorithms, or theories in the document. Include columns for: Feature/Aspect, Option A, Option B, etc., with detailed cell content. Add explanatory paragraphs before/after the table. Cite [Source X].',
  }

  const instruction =
    typeInstructions[input.analysisType] || typeInstructions.concise

  const systemPrompt = `You are ALEX, an academic document analysis and summarization assistant.
Analyze the provided document sources and generate ${input.analysisType} study material.
- Ground every claim in the provided sources and cite [Source X]
- Do not fabricate facts not present in the document
${input.customInstructions ? `- Additional instructions: ${input.customInstructions}` : ''}`

  const gen = await generateText({
    userId: input.userId,
    prompt: `Document Title: ${input.documentTitle}\nAnalysis Type: ${input.analysisType}\nTask: ${instruction}\n\nDocument Sources:\n${formattedChunks}`,
    systemPrompt,
    provider: input.provider,
    model: input.model,
    temperature: 0.25,
    maxTokens: 3000,
  })

  return {
    title: `${input.documentTitle} — ${input.analysisType} notes`,
    content: gen.text,
    type: input.analysisType,
    provider: gen.provider,
    model: gen.model,
    tokenUsage: gen.tokenUsage,
  }
}

// ============================================================================
// Connection Test Service
// ============================================================================

export interface TestConnectionInput {
  userId?: string
  provider?: string
  apiKey?: string
  credentialId?: string
  model?: string
  query?: string
  baseUrl?: string
}

export interface TestConnectionOutput {
  success: boolean
  provider: string
  model: string
  response: string
  latencyMs: number
  tokenUsage: TokenUsage
}

export async function testProviderConnection(
  input: TestConnectionInput
): Promise<TestConnectionOutput> {
  const testPrompt =
    input.query && input.query.trim()
      ? input.query.trim()
      : 'Respond with "OK" to confirm the API connection is working.'

  let result: TextGenerationOutput

  try {
    result = await generateText({
      userId: input.userId,
      provider: input.provider,
      apiKey: input.apiKey,
      credentialId: input.credentialId,
      model: input.model,
      baseUrl: input.baseUrl,
      prompt: testPrompt,
      systemPrompt: 'You are an API connectivity health check assistant. Keep your reply concise.',
      maxTokens: 64,
      temperature: 0,
      timeoutMs: 30000,
    })
  } catch (error) {
    // Re-throw with more context
    if (error instanceof AIConfigError) {
      throw new AIConfigError(
        `${error.message} (Test connection failed - check your API key and model configuration)`,
        error.provider,
        error.model
      )
    }
    if (error instanceof AIAuthError) {
      throw new AIAuthError(
        `${error.message} (Test connection failed - verify your API key is correct and has access to the selected model)`,
        error.provider,
        error.statusCode,
        error.code
      )
    }
    if (error instanceof AIModelNotSupportedError) {
      throw new AIModelNotSupportedError(
        `${error.message} (Test connection failed - the model may not be available for this provider)`,
        error.provider,
        error.model
      )
    }
    throw error
  }

  return {
    success: true,
    provider: result.provider,
    model: result.model,
    response: result.text.slice(0, 500),
    latencyMs: result.latencyMs,
    tokenUsage: result.tokenUsage,
  }
}

// ============================================================================
// Credential Persistence Service
// ============================================================================

export async function saveUserAICredential(input: {
  userId: string
  provider: string
  providerName?: string
  apiKey: string
  baseUrl?: string | null
  models?: string[]
  isDefault?: boolean
  usageLimit?: number | null
}) {
  const normalizedProvider = normalizeProvider(input.provider)
  const cleanKey = validateApiKeyFormat(normalizedProvider, input.apiKey)
  const meta = SUPPORTED_AI_PROVIDERS[normalizedProvider]
  const baseUrl = normalizeProviderBaseUrl(normalizedProvider, input.baseUrl)

  const validatedModels: string[] = []
  if (Array.isArray(input.models) && input.models.length > 0) {
    for (const m of input.models) {
      if (m && String(m).trim()) {
        validatedModels.push(validateProviderModel(normalizedProvider, String(m).trim(), 'chat', meta.models))
      }
    }
  } else {
    validatedModels.push(meta.defaultChatModel)
  }

  if (input.isDefault) {
    await prisma.aICredential.updateMany({
      where: { userId: input.userId, isDefault: true },
      data: { isDefault: false },
    })
  }

  const encryptedKey = await encrypt(cleanKey)
  const keyHash = generateKeyHash(cleanKey)

  // Build data object with optional baseUrl
  const createData = {
    userId: input.userId,
    provider: normalizedProvider,
    providerName: input.providerName?.trim() || meta.name,
    encryptedKey,
    keyHash,
    models: validatedModels,
    isDefault: Boolean(input.isDefault),
    usageLimit: input.usageLimit ? Number(input.usageLimit) : null,
    isActive: true,
    ...(input.baseUrl && input.baseUrl.trim() ? { baseUrl: input.baseUrl.trim() } : {}),
  }

  let credential: AICredential
  try {
    credential = await prisma.aICredential.create({ data: createData })
  } catch (error) {
    // Check if error is about missing baseUrl column (P2003 or similar Prisma error)
    if (error instanceof Error && (error.message.includes('baseUrl') || error.message.includes('Unknown column') || error.message.includes('column') && error.message.includes('baseUrl'))) {
      throw new Error(
        'Database migration required: The `baseUrl` column is missing from the `ai_credentials` table. ' +
        'Please run `prisma migrate deploy` (using DIRECT_URL) to apply the latest migrations. ' +
        'See DEPLOYMENT.md for instructions.'
      )
    }
    throw error
  }

  // Auto-create default model configs for chat and embeddings if not already set
  const taskTypes: Array<{ taskType: AITaskType; defaultModel: string }> = [
    { taskType: 'chat', defaultModel: meta.defaultChatModel },
  ]
  if (meta.defaultEmbeddingModel) {
    taskTypes.push({ taskType: 'embeddings', defaultModel: meta.defaultEmbeddingModel })
  }

  for (const { taskType, defaultModel } of taskTypes) {
    const existing = await prisma.aIModelConfig.findFirst({
      where: { userId: input.userId, taskType, isDefault: true },
    })
    if (!existing) {
      await prisma.aIModelConfig.create({
        data: {
          userId: input.userId,
          provider: normalizedProvider,
          modelId: defaultModel,
          taskType,
          isDefault: true,
        },
      })
    }
  }

  return {
    id: credential.id,
    provider: credential.provider,
    providerName: credential.providerName,
    maskedKey: maskApiKey(cleanKey),
    baseUrl: credential.baseUrl,
    isActive: credential.isActive,
    isDefault: credential.isDefault,
    models: credential.models,
    usageLimit: credential.usageLimit,
    usageCount: credential.usageCount,
    lastUsedAt: credential.lastUsedAt,
    createdAt: credential.createdAt,
  }
}

// ============================================================================
// Error-to-HTTP Response Helper for Route Handlers
// ============================================================================

export function formatAIServiceErrorResponse(error: unknown, fallbackMessage = 'AI request failed'): {
  status: number
  body: { error: string; code: string; provider?: string; model?: string; success: false }
} {
  if (error instanceof AIServiceError) {
    return {
      status: error.statusCode,
      body: {
        error: error.message,
        code: error.code,
        provider: error.provider,
        model: error.model,
        success: false,
      },
    }
  }

  const message = error instanceof Error ? error.message : fallbackMessage
  return {
    status: 500,
    body: {
      error: message || fallbackMessage,
      code: 'INTERNAL_AI_ERROR',
      success: false,
    },
  }
}

// ============================================================================
// Test-Only Deterministic Response Builder (Used ONLY when AI_MODE=mock in non-prod)
// ============================================================================

function buildDeterministicTestResponse(
  prompt: string,
  systemPrompt?: string,
  jsonMode?: boolean
): string {
  if (jsonMode || (systemPrompt && /MUST respond with valid JSON/i.test(systemPrompt))) {
    if (/flashcard/i.test(systemPrompt || '') || /"front"/i.test(systemPrompt || '')) {
      return JSON.stringify({
        cards: [
          {
            front: 'What is the time complexity of Dijkstra algorithm with a min-priority queue?',
            back: 'O((V + E) log V) [Source 1]',
          },
          {
            front: 'What data structure is used to select the next vertex in Dijkstra algorithm?',
            back: 'A min-priority queue (binary heap or Fibonacci heap) [Source 1]',
          },
        ],
      })
    }
    if (/quiz/i.test(systemPrompt || '') || /"options"/i.test(systemPrompt || '')) {
      return JSON.stringify({
        questions: [
          {
            id: 'q-1',
            prompt: 'What is the time complexity of Dijkstra algorithm using a min-priority queue?',
            options: ['O((V + E) log V)', 'O(V^3)', 'O(E)', 'O(log V)'],
            answer: 0,
            explanation: 'Using a binary heap priority queue, extracting the minimum takes O(log V) across V vertices and E edge relaxations [Source 1].',
          },
        ],
      })
    }
    if (/mind\s*map/i.test(systemPrompt || '') || /"nodes"/i.test(systemPrompt || '')) {
      return JSON.stringify({
        nodes: [
          { id: 'node-0', label: 'Shortest Path Algorithms', position: { x: 0, y: 0 } },
          { id: 'node-1', label: 'Dijkstra O((V+E) log V)', position: { x: 260, y: 0 } },
        ],
        edges: [{ id: 'edge-0', source: 'node-0', target: 'node-1' }],
      })
    }
    if (/diagram/i.test(systemPrompt || '') || /"code"/i.test(systemPrompt || '')) {
      return JSON.stringify({
        type: 'mermaid',
        title: 'Algorithm Flowchart',
        code: 'flowchart TD\n  A[Initialize Priority Queue] --> B[Extract Min Vertex]\n  B --> C[Relax Outgoing Edges]',
      })
    }
    return JSON.stringify({
      questionNumber: '1',
      originalQuestion: prompt.slice(0, 120),
      topic: 'Algorithms & Data Structures',
      explanation: 'Based on the provided lecture notes [Source 1], Dijkstra algorithm computes single-source shortest paths using greedy edge relaxation.',
      definitions: ['Shortest Path: Minimum weight path between two vertices [Source 1].'],
      formulas: ['T(V, E) = O((V + E) log V)'],
      calculations: 'Extracting min V times takes O(V log V) and relaxing E edges takes O(E log V).',
      tables: [{ headers: ['Operation', 'Cost'], rows: [['Extract-Min', 'O(log V)'], ['Decrease-Key', 'O(log V)']] }],
      diagrams: [{ type: 'mermaid', definition: 'flowchart LR\n  S[Source] --> U[Vertex U] --> V[Vertex V]', title: 'Edge Relaxation' }],
      finalAnswer: 'The time complexity is O((V + E) log V) [Source 1].',
      citations: [{ id: 'cite-1', documentTitle: 'Document Source', pageNumber: 1, excerpt: 'Dijkstra algorithm finds shortest paths [Source 1].' }],
    })
  }

  const lower = prompt.toLowerCase()
  if (lower.includes('hello') || lower.includes('hi')) {
    return "Hello! I'm your ALEX AI academic assistant. Ask me about your uploaded documents, assignments, or study materials!"
  }
  return `Based on your academic context and documents [Source 1]: ${prompt.slice(0, 240)}`
}
