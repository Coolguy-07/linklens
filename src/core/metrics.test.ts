import { describe, expect, it } from 'vitest'
import type { Attempt } from './types'
import { attemptsToCsv, summarizeAttempts } from './metrics'

const base: Attempt = {
  timestamp: '2026-01-01T00:00:00.000Z', phase: 'post', urlId: 'document',
  clickedSegment: 'document-review.co.uk', correct: true, confidence: 90, misconceptionTag: null,
}
const miss: Attempt = {
  ...base, correct: false, clickedSegment: 'https://', confidence: 80, misconceptionTag: 'HTTPS Padlock Myth',
}

describe('summarizeAttempts', () => {
  it('withholds a calibration judgment when there are no attempts', () => {
    expect(summarizeAttempts([]).calibrationVerdict).toBe('No attempts')
  })

  it('uses finite neutral values for an empty session', () => {
    expect(summarizeAttempts([])).toMatchObject({
      total: 0, correctCount: 0, accuracy: 0, meanConfidence: 0,
      calibrationGap: 0, brierScore: 0, misconceptions: [],
    })
  })
  it('uses unrounded per-question probabilities and averages squared errors', () => {
    const s = summarizeAttempts([base, miss, { ...base, confidence: 25 }])
    expect(s.total).toBe(3)
    expect(s.correctCount).toBe(2)
    expect(s.accuracy).toBeCloseTo(2 / 3)
    expect(s.meanConfidence).toBeCloseTo(0.65)
    expect(s.calibrationGap).toBeCloseTo(0.65 - 2 / 3)
    expect(s.brierScore).toBeCloseTo((0.01 + 0.64 + 0.5625) / 3)
    expect(s.calibrationVerdict).toBe('Well-calibrated')
  })
  it.each([
    [44, 'Underconfident'], [45, 'Well-calibrated'], [50, 'Well-calibrated'],
    [55, 'Well-calibrated'], [56, 'Overconfident'],
  ] as const)('classifies %i percent confidence at 50 percent accuracy', (confidence, verdict) => {
    expect(summarizeAttempts([{ ...base, confidence }, { ...miss, confidence }]).calibrationVerdict).toBe(verdict)
  })
  it('separates perfect calibration from perfect prediction', () => {
    expect(summarizeAttempts([{ ...base, confidence: 100 }]).brierScore).toBe(0)
    expect(summarizeAttempts([{ ...miss, confidence: 100 }]).brierScore).toBe(1)
    const s = summarizeAttempts([{ ...miss, confidence: 50 }, { ...base, confidence: 50 }])
    expect(s.calibrationGap).toBe(0)
    expect(s.brierScore).toBe(0.25)
  })
  it('ranks mistakes only, preserving first occurrence on ties and the original input', () => {
    const attempts: readonly Attempt[] = Object.freeze([
      { ...miss, misconceptionTag: 'Path Mimicry' }, miss, miss,
      { ...miss, misconceptionTag: 'Homograph Blindness' }, { ...base, misconceptionTag: 'Path Mimicry' },
    ] as Attempt[])
    expect(summarizeAttempts(attempts).misconceptions).toEqual([
      { tag: 'HTTPS Padlock Myth', count: 2 },
      { tag: 'Path Mimicry', count: 1 },
      { tag: 'Homograph Blindness', count: 1 },
    ])
  })
})

describe('attemptsToCsv', () => {
  const header = 'timestamp,phase,url_id,clicked_segment,correct,confidence,misconception_tag\r\n'
  it('emits just the header for no attempts', () => {
    expect(attemptsToCsv([])).toBe(header)
  })
  it('keeps columns, phase, raw percentage and CRLF stable for current and legacy records', () => {
    expect(attemptsToCsv([{ ...miss, timestamp: undefined, phase: 'pre' }, base])).toBe(
      header + ',pre,document,https://,false,80,HTTPS Padlock Myth\r\n' +
      '2026-01-01T00:00:00.000Z,post,document,document-review.co.uk,true,90,\r\n',
    )
  })
  it('round-trips Unicode data through CSV quoting for delimiters, quotes and line breaks', () => {
    expect(attemptsToCsv([{ ...base, urlId: 'a,b', clickedSegment: 'pаy"pal\r\n.com' }]))
      .toContain(',"a,b","pаy""pal\r\n.com",true,')
  })
  it.each(['=', '+', '-', '@', '  =', '\t+', '\r@'])('neutralizes a leading %j', prefix => {
    expect(attemptsToCsv([{ ...base, clickedSegment: prefix + '1' }])).toContain("'" + prefix + '1')
  })
  it('protects all string fields before quoting, including actual @ misconception tags', () => {
    expect(attemptsToCsv([{
      ...miss, timestamp: '-x', urlId: '+x', clickedSegment: '=SUM(1,2)', misconceptionTag: '@ Userinfo Blindness',
    }])).toBe(header + "'-x,post,'+x,\"'=SUM(1,2)\",false,80,'@ Userinfo Blindness\r\n")
  })
})
