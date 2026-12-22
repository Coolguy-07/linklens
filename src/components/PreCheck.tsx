import { useRef, useState } from 'react'
import { ArrowRight, Check, Clock3, RotateCcw } from 'lucide-react'
import { Confidence, QuizAddress } from './QuizControls'
import detective from '../assets/detective.webp'
import { grade, quizzes } from '../core/assessment'
import { summarizeAttempts } from '../core/metrics'
import type { QuizState } from '../useAttempts'
import type { Attempt, UrlSegment } from '../core/types'

const questions = quizzes.pre

interface PreCheckProps {
  pre: QuizState
  onInspect: (url: string) => void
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

function Results({ answers, restart, onInspect }: Pick<PreCheckProps, 'onInspect'> & { answers: Attempt[], restart: () => void }) {
  const { correctCount: score, meanConfidence, calibrationGap } = summarizeAttempts(answers)
  const average = Math.round(100 * meanConfidence)
  const gap = Math.round(100 * calibrationGap)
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
      <button type="button" className="mx-auto mt-6 flex items-center gap-2 text-sm font-bold hover:underline" onClick={restart}>
        <RotateCcw size={15} /> Retake Pre-Check
      </button>
    </div>
  )
}

export default function PreCheck({ pre, onInspect }: PreCheckProps) {
  const { answers, save: saveAnswers, sessionOnly } = pre
  const [selected, select] = useState<UrlSegment | null>(null)
  const [confidence, setConfidence] = useState(60)
  const [needsSelection, setNeedsSelection] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const current = questions[answers.length]

  function save(next: Attempt[]) {
    saveAnswers(next)
    select(null)
    setNeedsSelection(false)
    setConfidence(60)
    panel.current?.focus({ preventScroll: true })
  }

  function lockIn() {
    if (!selected) {
      setNeedsSelection(true)
      return
    }
    save([...answers, grade('pre', answers.length, selected, confidence, new Date().toISOString())])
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
            <QuizAddress key={current.id} labelId="question" parts={current.parts} selected={selected}
              onSelect={part => { select(part); setNeedsSelection(false) }} />
            {needsSelection && <p className="mt-3 font-semibold text-red-800" role="alert">Choose a part of the URL above to lock in your answer.</p>}
            <div className="quiz-actions flex items-center justify-between">
              <Confidence id="confidence" value={confidence} onChange={setConfidence} />
              <button type="button" className="primary lock-in" onClick={lockIn}>Lock in answer <ArrowRight size={21} strokeWidth={2.5} /></button>
            </div>
          </>
        ) : <Results answers={answers} restart={() => save([])} onInspect={onInspect} />}
        {sessionOnly && <p role="status" className="mt-4 text-sm">Storage is unavailable. Progress will last until you reload.</p>}
      </section>
    </>
  )
}
