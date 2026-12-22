import { useState } from 'react'
import { Download, RotateCcw, Trash2 } from 'lucide-react'
import { attemptsToCsv, summarizeAttempts } from '../core/metrics'
import { quizzes, rules } from '../core/assessment'
import type { Attempt } from '../core/types'

const percent = (ratio: number) => Math.round(ratio * 100) + '%'

function downloadSession(attempts: Attempt[]) {
  const blob = new Blob([attemptsToCsv(attempts)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'linklens-session.csv'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Scores({ attempts, after }: { attempts: Attempt[], after?: boolean }) {
  const stats = summarizeAttempts(attempts)
  const gap = Number((stats.calibrationGap * 100).toFixed(1))
  return (
    <section className={after ? 'panel scores after' : 'panel scores'}>
      <h3>{after ? 'After · Lab 3' : 'Before · Pre-Check'}</h3>
      <div className="my-4 flex flex-wrap items-center justify-between gap-2">
        <p><strong>{stats.correctCount}/{stats.total}</strong> correct</p>
        <span className="verdict">{stats.calibrationVerdict}</span>
      </div>
      <dl>
        <div><dt>Accuracy</dt><dd>{percent(stats.accuracy)}</dd></div>
        <div><dt>Mean confidence</dt><dd>{percent(stats.meanConfidence)}</dd></div>
        <div><dt>Calibration gap</dt><dd>{gap > 0 ? '+' : ''}{gap} pp</dd></div>
        <div><dt>Brier score</dt><dd>{stats.brierScore.toFixed(3)}</dd></div>
      </dl>
    </section>
  )
}

interface Props {
  pre: Attempt[]
  post: Attempt[]
  retake: () => void
  resetAll: () => void
}

export default function ReportCard({ pre, post, retake, resetAll }: Props) {
  const [confirming, setConfirming] = useState(false)
  const baseline = pre.length === quizzes.pre.length
  const baselineTime = pre.at(-1)?.timestamp
  const postStart = post[0]?.timestamp
  const all = [...pre, ...post]
  const { misconceptions } = summarizeAttempts(all)
  return (
    <section className="report">
      <h2>Your report card</h2>
      {!baseline && <p className="mt-2 text-muted">
        {pre.length ? 'Your Pre-Check is incomplete.' : 'You skipped the Pre-Check.'} Only Lab 3 has a complete score.
      </p>}
      {baseline && baselineTime && postStart && baselineTime > postStart && (
        <p className="warning mt-3">You finished this Pre-Check after starting Lab 3. Retake Lab 3 to compare your scores in order.</p>
      )}
      <div className={baseline ? 'stats-grid' : 'mt-4'}>
        {baseline && <Scores attempts={pre} />}
        <Scores attempts={post} after />
      </div>
      <div className="metric-key">
        <p><strong>Calibration gap</strong> measures confidence minus accuracy in percentage points (pp). Within five points counts as well-calibrated.</p>
        <p><strong>Brier score</strong> measures how close your confidence was to each outcome. Lower is better, with zero for perfect predictions.</p>
      </div>
      <section className="panel blind-spots">
        <h2>Your Blind Spots &amp; Browser Rules</h2>
        {misconceptions.length ? (
          <ul className="divide-y divide-stone-200">
            {misconceptions.map(({ tag, count }) => {
              const before = pre.filter(a => a.misconceptionTag === tag).length
              return (
                <li key={tag}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong>{tag}</strong>
                    <span>{pre.length > 0 && `Pre-Check ${before} · `}Lab 3 {count - before}</span>
                  </div>
                  <p>{rules[tag]}</p>
                </li>
              )
            })}
          </ul>
        ) : <p className="mt-2">All your answers were correct. Keep isolating the host and checking its spelling before you trust a link.</p>}
      </section>
      <div className="report-actions">
        <button type="button" className="primary" onClick={() => downloadSession(all)}>
          <Download size={18} /> Download Session CSV
        </button>
        <button type="button" className="step" onClick={retake}><RotateCcw size={17} /> Retake Lab 3</button>
        <button type="button" className="reset" onClick={() => setConfirming(true)} aria-expanded={confirming}>
          <Trash2 size={16} /> Reset All Progress
        </button>
      </div>
      {confirming && (
        <div className="warning mt-4 flex flex-wrap items-center gap-3" role="group" aria-label="Confirm reset">
          <strong className="mr-auto">Clear both quizzes and all lab progress on this device?</strong>
          <button type="button" className="step" onClick={() => setConfirming(false)}>Cancel</button>
          <button type="button" className="step bg-white" onClick={resetAll}>Clear all progress</button>
        </div>
      )}
    </section>
  )
}
