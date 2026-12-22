import { useRef, useState } from 'react'
import { ArrowRight, Check, Clock3, LockKeyhole, RotateCcw, Star } from 'lucide-react'
import detective from '../assets/detective.webp'
import { parseUrlAnatomy } from '../core/urlParser'
import type { Attempt, UrlSegment } from '../core/types'
import { preCheckItems } from '../data/presets'

const storageKey = 'linklens:pre:v1'
const questions = preCheckItems.map(({ id, url }) => {
  const parsed = parseUrlAnatomy(url)
  return { id, url, parts: parsed.clickableSegments, owner: parsed.registrableDomain }
})

interface PreCheckProps {
  onInspect: (url: string) => void
}

function makeAttempt(index: number, segment: UrlSegment, confidence: number): Attempt {
  return {
    phase: 'pre', urlId: questions[index].id, clickedSegment: segment.text,
    correct: segment.isRealOwner, confidence, misconceptionTag: segment.isRealOwner ? null : segment.role,
  }
}

function restore(): Attempt[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(saved) || saved.length > questions.length) return []
    const answers: Attempt[] = []
    for (const [i, record] of saved.entries()) {
      const part = questions[i].parts.find(s => s.text === record?.clickedSegment)
      const value = record?.confidence
      if (!part || record.phase !== 'pre' || record.urlId !== questions[i].id ||
        !Number.isInteger(value) || value < 33 || value > 100) return []
      answers.push(makeAttempt(i, part, value))
    }
    return answers
  } catch {
    return []
  }
}

function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>Don't guess if a link is safe. <br />Read it like a <span className="underlined">browser.<svg aria-hidden="true" viewBox="0 0 250 23" preserveAspectRatio="none">
          <path d="M3 16Q108 -6 245 6L247 11Q141 8 27 22L31 18L2 21Z" fill="currentColor" />
          <path d="M11 21Q125 3 241 14" stroke="currentColor" strokeWidth="3" fill="none" />
        </svg></span></h1>
        <p><strong>96.8%</strong> of people think they can read URLs, yet median accuracy on disguised links is only <strong>54%</strong> (<a href="https://zanema.com/papers/chi20_urlconfusion.pdf" target="_blank" rel="noreferrer">CHI 2020</a>). Test yourself in 30 seconds, then dissect and build the tricks yourself.</p>
      </div>
      <img className="mascot" src={detective} alt="" fetchPriority="high" width="1536" height="1024" />
    </section>
  )
}

function Results({ answers, restart, onInspect }: PreCheckProps & { answers: Attempt[], restart: () => void }) {
  const score = answers.filter(answer => answer.correct).length
  const total = answers.reduce((sum, a) => sum + a.confidence, 0)
  const average = Math.round(total / answers.length)
  const gap = Math.round((total - 100 * score) / answers.length)
  const firstMiss = answers.findIndex(a => !a.correct)
  return (
    <div className="results text-center">
      <div className="flex items-center justify-center gap-2 font-bold"><Check size={21} /> Pre-Check complete</div>
      <dl className="my-6 grid grid-cols-2 divide-x divide-stone-300">
        <div><dt>Your Score</dt><dd>{score}/{answers.length}</dd></div>
        <div><dt>Your Average Confidence</dt><dd>{average}%</dd></div>
      </dl>
      <p className="mx-auto max-w-xl leading-relaxed">
        {gap > 0
          ? <>Your confidence was <strong>{gap} percentage {gap === 1 ? 'point' : 'points'} higher</strong> than your accuracy. These links can fool anyone. Let’s look at the clues together.</>
          : gap === 0 ? 'Your confidence matched your accuracy. Let’s see which clues made the difference.'
            : 'Your accuracy was higher than your confidence. See which clues you can count on next time.'}
      </p>
      <p className="mt-6 mb-3 font-bold">See how browsers actually read these</p>
      <a className="primary" href="#url-x-ray" onClick={() => onInspect(questions[Math.max(0, firstMiss)].url)}>
        Open Lab 1: URL X-Ray <ArrowRight size={19} />
      </a>
      <details className="mx-auto mt-6 max-w-2xl text-sm">
        <summary className="font-bold">Review your answers</summary>
        <ol className="mt-3 divide-y divide-stone-200 text-left">
          {answers.map((answer, i) => (
            <li key={answer.urlId} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <strong>Question {i + 1} · {answer.correct ? 'Correct' : 'Try again in the lab'}</strong>
                <p className="my-1">You chose <code>{answer.clickedSegment}</code> at {answer.confidence}% confidence.</p>
                <p>Owner domain <code className="bg-yellow-100">{questions[i].owner}</code></p>
              </div>
              <a href="#url-x-ray" className="font-bold underline" onClick={() => onInspect(questions[i].url)}>
                Inspect link {i + 1}
              </a>
            </li>
          ))}
        </ol>
      </details>
      <button className="mx-auto mt-6 flex items-center gap-2 text-sm font-bold hover:underline" onClick={restart}>
        <RotateCcw size={15} /> Retake Pre-Check
      </button>
    </div>
  )
}

export default function PreCheck({ onInspect }: PreCheckProps) {
  const [answers, setAnswers] = useState(restore)
  const [selected, select] = useState<UrlSegment | null>(null)
  const [confidence, setConfidence] = useState(60)
  const [needsSelection, setNeedsSelection] = useState(false)
  const [sessionOnly, setSessionOnly] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const current = questions[answers.length]

  function save(next: Attempt[]) {
    setAnswers(next)
    select(null)
    setNeedsSelection(false)
    setConfidence(60)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setSessionOnly(false)
    } catch {
      setSessionOnly(true)
    }
    panel.current?.focus({ preventScroll: true })
  }

  function lockIn() {
    if (!selected) {
      setNeedsSelection(true)
      return
    }
    save([...answers, makeAttempt(answers.length, selected, confidence)])
  }

  return (
    <>
      <Hero />
      <section className="panel quiz" aria-label="Pre-Check" tabIndex={-1} ref={panel}>
        {current ? (
          <>
            <div className="quiz-top flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="tag eyebrow">Pre-Check</span>
                <span className="duration inline-flex items-center gap-1.5"><Clock3 size={16} />30 sec</span>
              </div>
              <div className="progress flex items-center gap-4">
                <span aria-live="polite">Question {answers.length + 1} of {questions.length}</span>
                <span className="flex gap-1.5" aria-hidden="true">
                  {questions.map(({ id }, i) => <i key={id} className={i <= answers.length ? 'filled' : ''} />)}
                </span>
              </div>
            </div>
            <h2 id="question">Click the part of this URL that tells you who actually owns the website.</h2>
            <div key={current.id} className="browser-frame flex items-center">
              <div className="window-dots flex gap-1.5" aria-hidden="true"><i /><i /><i /></div>
              <div className="address flex min-w-0 flex-1 items-center">
                <LockKeyhole className="shrink-0" size={19} aria-hidden="true" />
                <div className="tokens flex min-w-0 flex-1 flex-wrap items-center" role="group" aria-labelledby="question">
                  {current.parts.map(part => (
                    <button key={part.id} aria-pressed={selected === part}
                      onClick={() => { select(part); setNeedsSelection(false) }}>
                      {part.text}
                    </button>
                  ))}
                </div>
                <Star className="shrink-0" size={21} aria-hidden="true" />
              </div>
            </div>
            {needsSelection && <p className="mt-3 font-semibold text-red-800" role="alert">Choose a part of the URL above to lock in your answer.</p>}
            <div className="quiz-actions flex items-center justify-between">
              <div className="confidence">
                <div className="flex items-center gap-3">
                  <label htmlFor="confidence">How sure are you?</label>
                  <output htmlFor="confidence">{confidence}%</output>
                </div>
                <input className="w-full" id="confidence" type="range" min={33} max={100} value={confidence}
                  aria-valuetext={confidence + '%'}
                  style={{ backgroundSize: `${(confidence - 33) / 67 * 100}% 100%` }}
                  onChange={event => setConfidence(event.target.valueAsNumber)} />
                <div className="flex justify-between" aria-hidden="true"><span>33%</span><span>100%</span></div>
              </div>
              <button className="primary lock-in" onClick={lockIn}>Lock in answer <ArrowRight size={21} strokeWidth={2.5} /></button>
            </div>
          </>
        ) : <Results answers={answers} restart={() => save([])} onInspect={onInspect} />}
        {sessionOnly && <p role="status" className="mt-4 text-sm">Storage is unavailable. Progress will last until you reload.</p>}
      </section>
    </>
  )
}
