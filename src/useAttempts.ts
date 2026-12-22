import { useState } from 'react'
import { restoreAttempts } from './core/assessment'
import type { Attempt } from './core/types'

export function useAttempts(phase: Attempt['phase']) {
  const key = `linklens:${phase}:v1`
  const [answers, setAnswers] = useState(() => {
    try {
      return restoreAttempts(phase, localStorage.getItem(key))
    } catch {
      return []
    }
  })
  const [sessionOnly, setSessionOnly] = useState(false)

  function save(next: Attempt[]) {
    setAnswers(next)
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next))
      else localStorage.removeItem(key)
      setSessionOnly(false)
    } catch {
      setSessionOnly(true)
    }
  }

  return { answers, save, sessionOnly }
}

export type QuizState = ReturnType<typeof useAttempts>
