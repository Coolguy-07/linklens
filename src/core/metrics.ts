import type { Attempt, Misconception } from './types'

export function summarizeAttempts(attempts: readonly Attempt[]) {
  const total = attempts.length
  let correctCount = 0
  let confidenceSum = 0
  let squaredError = 0
  const counts = new Map<Misconception, number>()
  for (const { correct, confidence, misconceptionTag } of attempts) {
    const outcome = Number(correct)
    correctCount += outcome
    confidenceSum += confidence
    squaredError += (confidence / 100 - outcome) ** 2
    if (!correct && misconceptionTag) {
      counts.set(misconceptionTag, (counts.get(misconceptionTag) ?? 0) + 1)
    }
  }
  const accuracy = total ? correctCount / total : 0
  const meanConfidence = total ? confidenceSum / (100 * total) : 0
  // Compare integer percentage-point totals to avoid rounding at exactly ±5%.
  const difference = confidenceSum - 100 * correctCount
  const calibrationGap = total ? difference / (100 * total) : 0
  const calibrationVerdict = total === 0 ? 'No attempts'
    : Math.abs(difference) <= 5 * total ? 'Well-calibrated'
    : difference > 0 ? 'Overconfident' : 'Underconfident'
  const misconceptions = Array.from(counts, ([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)

  return {
    total, correctCount, accuracy, meanConfidence, calibrationGap,
    brierScore: total ? squaredError / total : 0, calibrationVerdict, misconceptions,
  }
}

const header = 'timestamp,phase,url_id,clicked_segment,correct,confidence,misconception_tag'

function csvCell(value: string | boolean | number | null | undefined) {
  if (value == null) return ''
  if (typeof value !== 'string') return String(value)
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/u.test(value) ? "'" + value : value
  return /[",\r\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe
}

export function attemptsToCsv(attempts: readonly Attempt[]) {
  const rows = attempts.map(a => [
    a.timestamp, a.phase, a.urlId, a.clickedSegment, a.correct, a.confidence, a.misconceptionTag,
  ].map(csvCell).join(','))
  return [header, ...rows].join('\r\n') + '\r\n'
}
