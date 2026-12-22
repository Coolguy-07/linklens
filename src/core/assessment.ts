import type { Attempt, Misconception, UrlSegment } from './types'
import { parseUrlAnatomy } from './urlParser'
import { preCheckItems } from '../data/presets'
import { postCheckItems } from '../data/postCheck'

export const rules: Record<Misconception, string> = {
  'Subdomain Trust Fallacy': 'The domain holder can put a familiar brand in a prefix, so read the registered name at the right end of the host.',
  '@ Userinfo Blindness': 'The browser treats text before the last @ in the sign-in section as user information and reads the host after it.',
  'Path Mimicry': 'The first slash after the host starts the path, so even a full address there cannot choose the initial server.',
  'HTTPS Padlock Myth': 'HTTPS encrypts the connection to whichever site you picked, including a misleading one.',
  'Homograph Blindness': 'The Cyrillic “а” (U+0430) looks like Latin “a” but gives this site a different domain from PayPal.',
  'Left-to-Right Reading Bias': 'Read the host from the right and take the suffix, such as .co.in, plus the name immediately to its left.',
}

interface QuizItem {
  id: string
  url: string
  verifyBrand?: { name: string, genuine: boolean }
}

function question({ id, url, verifyBrand }: QuizItem) {
  const parsed = parseUrlAnatomy(url)
  return { id, url, parsed, verifyBrand, parts: parsed.clickableSegments, owner: parsed.registrableDomain }
}

export const quizzes = { pre: preCheckItems.map(question), post: postCheckItems.map(question) }
export type Question = ReturnType<typeof question>
type Phase = Attempt['phase']

function diagnose(item: Question, part: UrlSegment, isRealBrand?: boolean): Misconception | null {
  // A lookalike flag alone cannot establish whether a brand owns a site.
  if (item.verifyBrand && isRealBrand !== item.verifyBrand.genuine) return 'Homograph Blindness'
  if (part.isRealOwner) return null
  switch (part.role) {
    case 'scheme': return 'HTTPS Padlock Myth'
    case 'userinfo': return '@ Userinfo Blindness'
    case 'subdomain': return item.parsed.flags.brandInSubdomain ? 'Subdomain Trust Fallacy' : 'Left-to-Right Reading Bias'
    default: return 'Path Mimicry'
  }
}

export function grade(phase: Phase, index: number, part: UrlSegment, confidence: number, timestamp: string, isRealBrand?: boolean): Attempt {
  const item = quizzes[phase][index]
  if (item.verifyBrand && typeof isRealBrand !== 'boolean') throw new Error('Answer the identity question first.')
  const misconceptionTag = diagnose(item, part, isRealBrand)
  return {
    timestamp, phase, urlId: item.id, clickedSegment: part.text,
    correct: misconceptionTag === null, confidence, misconceptionTag,
    ...(item.verifyBrand ? { isRealBrand } : {}),
  }
}

// Restore only a valid prefix of this exact quiz. Always re-grade locally.
export function restoreAttempts(phase: Phase, raw: string | null): Attempt[] {
  if (!raw) return []
  try {
    const records: unknown = JSON.parse(raw)
    if (!Array.isArray(records) || records.length > quizzes[phase].length) return []
    const valid: Attempt[] = []
    for (const [index, record] of records.entries()) {
      const item = quizzes[phase][index]
      const part = item.parts.find(s => s.text === record?.clickedSegment)
      if (!part || record.phase !== phase || record.urlId !== item.id ||
        !Number.isInteger(record.confidence) || record.confidence < 25 || record.confidence > 100 ||
        (item.verifyBrand && typeof record.isRealBrand !== 'boolean')) break
      const stamp = record.timestamp
      const timestamp = typeof stamp === 'string' && Number.isFinite(Date.parse(stamp))
        ? new Date(stamp).toISOString() : ''
      valid.push(grade(phase, index, part, record.confidence, timestamp, record.isRealBrand))
    }
    return valid
  } catch {
    return []
  }
}
