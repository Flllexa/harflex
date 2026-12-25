import { requestOf } from '../features/workbench/continuation'

/** A chat's title from what the person wrote, or nothing when the text is data rather than words. */
export function plainTitle(content: unknown): string | undefined {
  if (typeof content !== 'string' || !content.trim()) return undefined
  // A continued conversation carries the old one's context after the person's words; the title is the words.
  const text = requestOf(content).trim()
  try { const parsed: unknown = JSON.parse(text); if (parsed && typeof parsed === 'object') return undefined } catch { /* Plain user text is expected. */ }
  if (/^\{\s*"|^```(?:json)?\s*[\[{]/i.test(text)) return undefined
  const normalized = text.replace(/\s+/g, ' ').trim()
  return normalized.length > 72 ? `${normalized.slice(0, 69).trimEnd()}…` : normalized
}
