import { useEffect, useRef } from 'react'
import { api } from '../lib/apiClient'

/**
 * Automatically tracks and logs actual active study time
 * for Smart Notes, Adaptive Quiz, and Flashcards screens.
 */
export function useStudySessionTracker(page: 'notes' | 'quiz' | 'flashcards', subjectId?: string) {
  const accumulatedSecRef = useRef(0)
  const lastFlushTimeRef = useRef(0)

  useEffect(() => {
    lastFlushTimeRef.current = Date.now()
    accumulatedSecRef.current = 0

    // Heartbeat every 30 seconds
    const intervalId = setInterval(() => {
      const now = Date.now()
      const elapsed = Math.round((now - lastFlushTimeRef.current) / 1000)
      if (elapsed >= 5) {
        api.logStudySession(page, elapsed, subjectId)
        lastFlushTimeRef.current = now
        accumulatedSecRef.current += elapsed
      }
    }, 30000)

    // Flush remaining time on unmount or tab close
    const handleUnload = () => {
      const now = Date.now()
      const elapsed = Math.round((now - lastFlushTimeRef.current) / 1000)
      if (elapsed >= 3) {
        api.logStudySession(page, elapsed, subjectId)
        lastFlushTimeRef.current = now
      }
    }

    window.addEventListener('beforeunload', handleUnload)

    return () => {
      clearInterval(intervalId)
      window.removeEventListener('beforeunload', handleUnload)
      handleUnload()
    }
  }, [page, subjectId])
}
