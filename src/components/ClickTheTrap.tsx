import { useRef, useState } from 'react'
import ReportCard from './ReportCard'
import { ArrowRight, CircleCheck, Lightbulb, MousePointerClick } from 'lucide-react'
import type { Attempt, UrlSegment } from '../core/types'
import { grade, quizzes, rules } from '../core/assessment'
import type { Question } from '../core/assessment'
import type { QuizState } from '../useAttempts'
import { Confidence, QuizAddress } from './QuizControls'

const items = quizzes.post

function reminder(item: Question) {
  const { flags, tld } = item.parsed
  if (flags.hasHomograph) return rules['Homograph Blindness']
  if (flags.hasUserinfoAt) return rules['@ Userinfo Blindness']
  if (flags.brandInPath) return rules['Path Mimicry']
  if (flags.brandInSubdomain) return rules['Subdomain Trust Fallacy']
  return `Keep .${tld} and the name immediately to its left together, then ignore any prefix.`
}

function Feedback({ item, answer }: { item: Question, answer: Attempt }) {
  const Icon = answer.correct ? CircleCheck : Lightbulb
  return (
    <div role="status" className={'feedback ' + (answer.correct ? 'right' : 'missed')}>
      <Icon className="shrink-0" size={23} />
      <div>
        <h3>{answer.misconceptionTag ?? 'Correct! You found the owner.'}</h3>
        {answer.misconceptionTag ? <p>{rules[answer.misconceptionTag]}</p>
          : answer.confidence <= 60 && <p>{reminder(item)}</p>}
        <p className="mt-2">Real Owner Domain <mark><bdi>{item.owner}</bdi></mark></p>
        {item.verifyBrand && <p className="mt-2">This is a lookalike. The browser reads <code>{item.parsed.punycodeHost}</code>.</p>}
      </div>
    </div>
  )
}

interface Props {
  post: QuizState
  pre: Attempt[]
  resetAll: () => void
}

export default function ClickTheTrap({ post, pre, resetAll }: Props) {
  const { answers, save, sessionOnly } = post
  const [selected, select] = useState<UrlSegment | null>(null)
  const [isReal, setIsReal] = useState<boolean>()
  const [confidence, setConfidence] = useState(60)
  const [needsAnswer, setNeedsAnswer] = useState(false)
  const [locked, setLocked] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const index = answers.length - Number(locked)
  const item = items[index]
  const answer = locked ? answers[index] : undefined

  function lock() {
    if (!selected || (item.verifyBrand && isReal === undefined)) {
      setNeedsAnswer(true)
      return
    }
    save([...answers, grade('post', index, selected, confidence, new Date().toISOString(), isReal)])
    setLocked(true)
    setNeedsAnswer(false)
  }

  function advance() {
    select(null)
    setConfidence(60)
    setIsReal(undefined)
    setLocked(false)
    panel.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  function retake() {
    save([])
    advance()
  }

  return (
    <article className="lab post">
      <div className="lab-heading flex items-center gap-4">
        <span className="tag eyebrow">Lab 3</span>
        <h1>Click-the-Trap</h1>
      </div>
      {!item ? <ReportCard pre={pre} post={answers} retake={retake} resetAll={resetAll} /> : (
        <section className="panel quiz" ref={panel} tabIndex={-1} aria-label="Post-Check">
          <div className="quiz-top flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-bold"><MousePointerClick size={18} /> Post-Check</div>
            <div className="progress flex items-center gap-4">
              <span aria-live="polite">Question {index + 1} of {items.length}</span>
              <span className="flex gap-1.5" aria-hidden="true">
                {items.map(({ id }, i) => <i key={id} className={i <= index ? 'filled' : ''} />)}
              </span>
            </div>
          </div>
          <h2 id="post-question">Click the part of this URL that identifies who actually owns the server.</h2>
          <QuizAddress key={item.id} labelId="post-question" parts={item.parts} selected={selected}
            onSelect={select} locked={locked} />
          {item.verifyBrand && (
            <div className="identity-check flex flex-wrap items-center gap-2" role="group" aria-labelledby="identity-title">
              <strong id="identity-title" className="mr-3">Is this the real {item.verifyBrand.name} site?</strong>
              {[true, false].map(value => (
                <button key={String(value)} type="button" className="step" disabled={locked}
                  aria-pressed={isReal === value} onClick={() => setIsReal(value)}>{value ? 'Yes' : 'No'}</button>
              ))}
            </div>
          )}
          {answer ? (
            <>
              <Feedback item={item} answer={answer} />
              <div className="quiz-actions flex items-center justify-between">
                <p className="text-muted text-sm">Your confidence was <strong>{answer.confidence}%</strong>.</p>
                <button type="button" className="primary lock-in" onClick={advance}>
                  {answers.length === items.length ? 'View report card' : 'Next question'} <ArrowRight size={20} />
                </button>
              </div>
            </>
          ) : (
            <>
              {needsAnswer && (!selected || (item.verifyBrand && isReal === undefined)) && (
                <p role="alert" className="mt-4 font-semibold text-red-800">
                  {!selected ? 'Choose a part of the URL first.' : 'Choose Yes or No to finish your answer.'}
                </p>
              )}
              <div className="quiz-actions flex items-center justify-between">
                <Confidence id="post-confidence" value={confidence} onChange={setConfidence} />
                <button type="button" className="primary lock-in" onClick={lock}>Lock Answer <ArrowRight size={20} /></button>
              </div>
            </>
          )}
        </section>
      )}
      {sessionOnly && <p role="status" className="mt-4 text-sm">Browser storage is unavailable. Progress may be lost on reload.</p>}
    </article>
  )
}
