import { describe, expect, it } from 'vitest'
import { grade, quizzes, restoreAttempts } from './assessment'
import { attemptsToCsv, summarizeAttempts } from './metrics'
import type { SegmentRole } from './types'

function answer(i: number, role: SegmentRole, isRealBrand?: boolean) {
  const part = quizzes.post[i].parts.find(p => p.role === role)!
  return grade('post', i, part, 25, '2026-07-01T10:00:00.000Z', isRealBrand)
}

describe('diagnostic questions', () => {
  it('uses six distinct new URLs with the expected destinations', () => {
    expect(new Set([...quizzes.pre, ...quizzes.post].map(q => q.url)).size).toBe(9)
    expect(quizzes.post.map(q => q.owner)).toEqual([
      'document-review.co.uk', 'auth-relay.net', 'pаypal.com', 'cloud-verify.org', 'sbi.co.in', 'netflix.com',
    ])
    expect(quizzes.post[2].parsed.punycodeHost).toBe('xn--pypal-4ve.com')
    expect(quizzes.pre.every(q => q.parts.length === 4)).toBe(true)
  })

  it('requires both the owner and a correct identity answer for PayPal', () => {
    expect(() => answer(2, 'registrableDomain')).toThrow()
    expect(answer(2, 'registrableDomain', false).correct).toBe(true)
    expect(answer(2, 'registrableDomain', true).misconceptionTag).toBe('Homograph Blindness')
    expect(answer(2, 'path', false).correct).toBe(false)
  })

  it('distinguishes the reason for each wrong answer', () => {
    expect(answer(0, 'subdomain').misconceptionTag).toBe('Subdomain Trust Fallacy')
    expect(answer(1, 'userinfo').misconceptionTag).toBe('@ Userinfo Blindness')
    expect(answer(3, 'path').misconceptionTag).toBe('Path Mimicry')
    expect(answer(4, 'subdomain').misconceptionTag).toBe('Left-to-Right Reading Bias')
    expect(answer(5, 'scheme').misconceptionTag).toBe('HTTPS Padlock Myth')
  })

  it('round-trips all correct attempts, including a false identity response', () => {
    const answers = quizzes.post.map((_, i) => answer(i, 'registrableDomain', false))
    expect(answers.every(a => a.correct)).toBe(true)
    expect(restoreAttempts('post', JSON.stringify(answers))).toEqual(answers)
    expect(restoreAttempts('post', JSON.stringify(answers.slice(1)))).toEqual([])
  })

  it('exports a complete pilot with one row per URL, including the two-part question', () => {
    const pre = quizzes.pre.map((item, index) =>
      grade('pre', index, item.parts[0], 25, '2026-07-01T09:59:00.000Z'))
    const post = quizzes.post.map((_, i) => answer(i, 'registrableDomain', i === 2))
    const restored = restoreAttempts('post', JSON.stringify(post))
    expect(summarizeAttempts(pre).correctCount).toBe(0)
    expect(summarizeAttempts(restored).correctCount).toBe(5)
    const rows = attemptsToCsv([...pre, ...restored]).trimEnd().split('\r\n')
    expect(rows).toHaveLength(10)
    expect(rows[6]).toContain(',post,dispute,pаypal.com,false,25,Homograph Blindness')
  })

  it('re-grades old answers and enforces both ends of the confidence range', () => {
    const old = { phase: 'pre', urlId: 'google', clickedSegment: 'https://', correct: true }
    for (const confidence of [25, 100]) {
      expect(restoreAttempts('pre', JSON.stringify([{ ...old, confidence }]))[0]).toMatchObject({
        correct: false, misconceptionTag: 'HTTPS Padlock Myth', timestamp: '',
      })
    }
    for (const confidence of [24, 101, 42.5, null, '70']) {
      expect(restoreAttempts('pre', JSON.stringify([{ ...old, confidence }]))).toEqual([])
    }
    expect(restoreAttempts('post', 'malformed')).toEqual([])
  })
})
