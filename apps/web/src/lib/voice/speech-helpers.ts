/**
 * Voice helper utilities for speech processing
 * Pure functions for splitting text into sentences and stripping markdown
 */

// Split text into sentences, respecting abbreviations and punctuation
export function splitIntoSentences(text: string): string[] {
  if (!text.trim()) return []

  // Split on sentence-ending punctuation followed by whitespace or end of string
  // but avoid splitting on common abbreviations
  const abbreviations = new Set([
    'dr', 'mr', 'mrs', 'ms', 'prof', 'dr.', 'mr.', 'mrs.', 'ms.', 'prof.',
    'e.g', 'i.e', 'etc', 'vs', 'etc.', 'e.g.', 'i.e.', 'vs.',
    'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
    'jan.', 'feb.', 'mar.', 'apr.', 'jun.', 'jul.', 'aug.', 'sep.', 'oct.', 'nov.', 'dec.',
    'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun',
    'mon.', 'tue.', 'wed.', 'thu.', 'fri.', 'sat.', 'sun.',
    'st', 'nd', 'rd', 'th', 'st.', 'nd.', 'rd.', 'th.',
    'am', 'pm', 'a.m', 'p.m', 'a.m.', 'p.m.',
    'fig', 'fig.', 'eq', 'eq.', 'ch', 'ch.', 'sec', 'sec.',
    'vol', 'vol.', 'no', 'no.', 'pp', 'pp.', 'ed', 'ed.',
    'cf', 'cf.', 'et al', 'et al.', 'ibid', 'ibid.',
    'phd', 'ph.d', 'md', 'm.d', 'ba', 'b.a', 'ma', 'm.a', 'ms', 'm.s', 'bs', 'b.s'
  ])

  // First, protect abbreviations by temporarily replacing periods
  let protectedText = text
  const protectedAbbreviations: string[] = []

  for (const abbr of abbreviations) {
    const regex = new RegExp(`\\b${abbr.replace(/\./g, '\\.')}\\b`, 'gi')
    protectedText = protectedText.replace(regex, (match) => {
      const placeholder = `__ABBR_${protectedAbbreviations.length}__`
      protectedAbbreviations.push(match)
      return placeholder
    })
  }

  // Split on sentence boundaries
  const sentences = protectedText
    .split(/(?<=[.!?])\s+(?=[A-Z])|(?<=[.!?])$/gm)
    .map(s => s.trim())
    .filter(s => s.length > 0)

  // Restore abbreviations in each sentence
  return sentences.map(sentence => {
    let restored = sentence
    protectedAbbreviations.forEach((abbr, index) => {
      restored = restored.replace(new RegExp(`__ABBR_${index}__`, 'g'), abbr)
    })
    return restored
  })
}

// Split text into speech-friendly chunks (max ~200 chars, break at sentence boundaries)
export function splitIntoSpeechChunks(text: string, maxChunkLength = 200): string[] {
  const sentences = splitIntoSentences(text)
  const chunks: string[] = []
  let currentChunk = ''

  for (const sentence of sentences) {
    if (currentChunk.length + sentence.length + 1 <= maxChunkLength) {
      currentChunk += (currentChunk ? ' ' : '') + sentence
    } else {
      if (currentChunk) chunks.push(currentChunk)
      currentChunk = sentence
    }
  }

  if (currentChunk) chunks.push(currentChunk)
  return chunks
}

// Strip markdown formatting for speech synthesis
export function stripMarkdownForSpeech(text: string): string {
  if (!text) return ''

  return text
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    // Remove inline code
    .replace(/`([^`]+)`/g, '$1')
    // Remove markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove markdown images ![alt](url) -> alt
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    // Remove bold/italic markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    // Remove strikethrough
    .replace(/~~([^~]+)~~/g, '$1')
    // Remove headers
    .replace(/^#{1,6}\s+/gm, '')
    // Remove horizontal rules
    .replace(/^---+$/gm, '')
    // Remove blockquotes
    .replace(/^>\s*/gm, '')
    // Remove list markers
    .replace(/^[\s]*[-*+]\s+/gm, '')
    .replace(/^[\s]*\d+\.\s+/gm, '')
    // Remove table syntax
    .replace(/\|/g, ' ')
    .replace(/^[\s]*:?---+:?[\s]*\|/gm, '')
    // Remove footnotes
    .replace(/\[\^\d+\]/g, '')
    // Clean up multiple spaces
    .replace(/\s{2,}/g, ' ')
    // Clean up multiple newlines
    .replace(/\n{3,}/g, '\n\n')
    // Trim
    .trim()
}

// Check if text is likely code/technical content that shouldn't be spoken literally
export function isTechnicalContent(text: string): boolean {
  const codePatterns = [
    /```/,
    /`[^`]+`/,
    /\bfunction\s+\w+\s*\(/,
    /\bconst\s+\w+\s*=/,
    /\blet\s+\w+\s*=/,
    /\bvar\s+\w+\s*=/,
    /\{[\s\S]*\}/,
    /\[[\s\S]*\]/,
    /import\s+.*\s+from\s+/,
    /export\s+(default\s+)?/,
    /class\s+\w+/,
    /interface\s+\w+/,
    /type\s+\w+\s*=/,
    /<\w+[\s\S]*>/,
    /SELECT\s+/i,
    /INSERT\s+/i,
    /UPDATE\s+/i,
    /DELETE\s+/i,
  ]
  return codePatterns.some(pattern => pattern.test(text))
}

// Summarize technical content for speech
export function summarizeForSpeech(text: string): string {
  if (isTechnicalContent(text)) {
    return "I've provided a code example or technical details. Would you like me to explain the key concepts instead?"
  }
  return text
}