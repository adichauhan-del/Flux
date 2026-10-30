import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Sparkles,
} from 'lucide-react'
import {
  api,
  type StudyBuddyProfile,
  type StudyBuddyGreetingResponse,
} from '../../lib/apiClient'
import { StudyBuddyChatModal } from './StudyBuddyChatModal'

export function StudyBuddyFloating() {
  const [profile, setProfile] = useState<StudyBuddyProfile | null>(null)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [greeting, setGreeting] = useState<StudyBuddyGreetingResponse | null>(null)
  const [farewell, setFarewell] = useState<string | null>(null)
  const [levelUpCelebration, setLevelUpCelebration] = useState<{
    newLevel: number
    message: string
  } | null>(null)

  // Auto-dismiss countdown & pause on hover for Morning Briefing
  const [greetingProgress, setGreetingProgress] = useState(100)
  const [isGreetingHovered, setIsGreetingHovered] = useState(false)

  useEffect(() => {
    if (!greeting) {
      setGreetingProgress(100)
      return
    }

    const DURATION = 8000
    const INTERVAL = 50
    const decrement = (INTERVAL / DURATION) * 100

    const timer = setInterval(() => {
      if (isGreetingHovered) return // Pause countdown when hovering

      setGreetingProgress((prev) => {
        if (prev <= decrement) {
          clearInterval(timer)
          setGreeting(null)
          return 0
        }
        return prev - decrement
      })
    }, INTERVAL)

    return () => clearInterval(timer)
  }, [greeting, isGreetingHovered])

  // Position & Drag State
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem('study_buddy_pos')
      if (saved) return JSON.parse(saved)
    } catch {}
    return { x: window.innerWidth - 88, y: window.innerHeight - 100 }
  })

  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef<{ startX: number; startY: number; mouseX: number; mouseY: number }>({
    startX: 0,
    startY: 0,
    mouseX: 0,
    mouseY: 0,
  })
  const hasDraggedRef = useRef(false)

  // Load buddy profile and process daily login greeting
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)

    api
      .getStudyBuddy()
      .then((data) => {
        setProfile(data)

        // Check if enabled
        const isEnabled = data.studyBuddyEnabled !== 0
        const nudgesEnabled = data.proactiveNudgesEnabled !== 0

        if (!isEnabled) return

        // Process daily login on first load
        api
          .processStudyBuddyLogin()
          .then((loginRes) => {
            setProfile(loginRes)

            if (loginRes.leveledUp && loginRes.celebrationMessage) {
              setLevelUpCelebration({
                newLevel: loginRes.newLevel || loginRes.level,
                message: loginRes.celebrationMessage,
              })
            }

            // Proactive login greeting if not shown today
            const lastGreeting = localStorage.getItem('study_buddy_last_greeting')
            if (nudgesEnabled && lastGreeting !== today) {
              api
                .getStudyBuddyGreeting()
                .then((greet) => {
                  setGreeting(greet)
                  localStorage.setItem('study_buddy_last_greeting', today)
                })
                .catch(() => {})
            }
          })
          .catch(() => {})
      })
      .catch(() => {})
  }, [])

  // Auto-dismiss greeting after 18 seconds
  useEffect(() => {
    if (greeting) {
      const t = setTimeout(() => setGreeting(null), 18000)
      return () => clearTimeout(t)
    }
  }, [greeting])

  // Auto-dismiss farewell after 8 seconds
  useEffect(() => {
    if (farewell) {
      const t = setTimeout(() => setFarewell(null), 8000)
      return () => clearTimeout(t)
    }
  }, [farewell])

  // Exit intent listener (mouseleave towards the top bar / window edge)
  useEffect(() => {
    let triggered = false
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0 && !triggered && profile?.proactiveNudgesEnabled !== 0) {
        triggered = true
        api
          .getStudyBuddyFarewell('Session active')
          .then((res) => setFarewell(res.message))
          .catch(() => setFarewell('Great focus today! See you tomorrow to protect our streak! 🐾'))
      }
    }

    document.addEventListener('mouseleave', handleMouseLeave)
    return () => document.removeEventListener('mouseleave', handleMouseLeave)
  }, [profile])

  // Listen for window resize to keep buddy inside viewport
  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => ({
        x: Math.min(Math.max(16, prev.x), window.innerWidth - 80),
        y: Math.min(Math.max(16, prev.y), window.innerHeight - 80),
      }))
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    hasDraggedRef.current = false
    dragStartRef.current = {
      startX: pos.x,
      startY: pos.y,
      mouseX: e.clientX,
      mouseY: e.clientY,
    }
  }

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return
      const dx = e.clientX - dragStartRef.current.mouseX
      const dy = e.clientY - dragStartRef.current.mouseY

      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        hasDraggedRef.current = true
      }

      const nextX = Math.min(Math.max(16, dragStartRef.current.startX + dx), window.innerWidth - 80)
      const nextY = Math.min(Math.max(16, dragStartRef.current.startY + dy), window.innerHeight - 80)
      setPos({ x: nextX, y: nextY })
    }

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false)
        try {
          localStorage.setItem('study_buddy_pos', JSON.stringify(pos))
        } catch {}
      }
    }

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, pos])

  const handleClick = () => {
    if (!hasDraggedRef.current) {
      setGreeting(null)
      setFarewell(null)
      setLevelUpCelebration(null)
      setIsChatOpen(true)
    }
  }

  // If disabled in settings, return null
  if (profile && profile.studyBuddyEnabled === 0) {
    return null
  }

  const level = profile?.level || 1
  const streak = profile?.loginStreak || 1
  const progressPercent = profile?.progressPercent || 0

  // Circular progress ring calculation
  const radius = 28
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference

  return (
    <>
      {/* FLOATING DRAGGABLE CHARACTER */}
      <div
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          touchAction: 'none',
        }}
        className="fixed top-0 left-0 z-40 transition-transform duration-75 select-none"
      >
        {/* PROACTIVE TOAST NOTIFICATION (MORNING BRIEFING) */}
        <AnimatePresence>
          {greeting && !isChatOpen && (
            <motion.div
              key="morning-briefing-toast"
              initial={{ opacity: 0, y: 24, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.9, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              onMouseEnter={() => setIsGreetingHovered(true)}
              onMouseLeave={() => setIsGreetingHovered(false)}
              className="absolute bottom-full right-0 mb-3 w-72 sm:w-80 rounded-3xl border border-indigo-200/90 bg-white/95 dark:bg-slate-900/95 p-4 shadow-2xl backdrop-blur-md overflow-hidden z-50 select-none"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-400">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400/20 text-amber-500">
                    <Sparkles size={13} />
                  </span>
                  <span>Flux's Morning Briefing</span>
                </div>
                <motion.button
                  whileHover={{ rotate: 90, scale: 1.15 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setGreeting(null)
                  }}
                  className="rounded-full p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  aria-label="Close Morning Briefing"
                >
                  <X size={14} />
                </motion.button>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                {greeting.message}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 dark:border-white/10 pt-2.5 text-[11px]">
                <motion.span
                  key={`briefing-streak-${level}-${streak}`}
                  animate={{ scale: [1, 0.9, 1.12, 1] }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                  className="font-semibold tracking-y2k text-slate-600 dark:text-slate-300"
                >
                  Level {level} · {streak} day streak
                </motion.span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setGreeting(null)
                    setIsChatOpen(true)
                  }}
                  className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <span>Reply to Flux</span>
                  <span>➔</span>
                </button>
              </div>

              {/* Animated Progress Bar (Auto-Dismiss Indicator) */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 transition-all duration-75"
                  style={{ width: `${greetingProgress}%` }}
                />
              </div>

              {/* Pointer arrow */}
              <div className="absolute -bottom-2 right-6 h-3 w-3 rotate-45 border-r border-b border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-slate-900" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* PROACTIVE SPEECH BUBBLE (FAREWELL) */}
        {farewell && !greeting && !isChatOpen && (
          <div className="absolute bottom-full right-0 mb-3 w-64 rounded-2xl border border-emerald-200/80 bg-white p-3 shadow-xl animate-pop-spring">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-bold text-emerald-700">Flux says...</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setFarewell(null)
                }}
                className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>
            <p className="text-xs text-slate-700">{farewell}</p>
            <div className="absolute -bottom-2 right-6 h-3 w-3 rotate-45 border-r border-b border-emerald-200 bg-white" />
          </div>
        )}

        {/* LEVEL-UP CELEBRATORY POPUP */}
        {levelUpCelebration && !isChatOpen && (
          <div className="absolute bottom-full right-0 mb-3 w-72 rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 to-white p-4 shadow-2xl animate-pop-spring">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-2xl animate-bounce">🎉</span>
                <span className="text-sm font-black text-amber-900">LEVEL UP! (Lvl {levelUpCelebration.newLevel})</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setLevelUpCelebration(null)
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            <p className="mt-2 text-xs text-amber-900/90 font-medium leading-relaxed">
              {levelUpCelebration.message}
            </p>
            <div className="absolute -bottom-2 right-6 h-3 w-3 rotate-45 border-r border-b border-amber-400 bg-white" />
          </div>
        )}

        {/* PET AVATAR BUTTON WITH XP RING & LEVEL BADGE */}
        <div
          onMouseDown={handleMouseDown}
          onClick={handleClick}
          title={`Flux · Level ${level} · ${streak}-day streak · Click to Chat`}
          className="group relative flex h-16 w-16 items-center justify-center cursor-pointer active:scale-95 transition-transform animate-buddy-float"
        >
          {/* Circular SVG XP Progress Ring */}
          <svg className="absolute inset-0 h-16 w-16 -rotate-90 transform" viewBox="0 0 64 64">
            {/* Background ring */}
            <circle
              cx="32"
              cy="32"
              r={radius}
              className="text-slate-200/80"
              strokeWidth="4"
              stroke="currentColor"
              fill="transparent"
            />
            {/* Progress ring */}
            <circle
              cx="32"
              cy="32"
              r={radius}
              style={{ stroke: 'var(--theme-accent)' }}
              className="transition-all duration-500"
              strokeWidth="4"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          {/* Character Avatar Inside Ring */}
          <div
            className="relative flex h-12 w-12 items-center justify-center rounded-full shadow-lg group-hover:scale-105 transition-transform"
            style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))' }}
          >
            <span className="text-2xl transition-transform group-hover:rotate-12 duration-200">
              🐾
            </span>

            {/* Online Pulse */}
            <div className="absolute top-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white">
              <div className="h-full w-full rounded-full bg-emerald-400 animate-ping opacity-75" />
            </div>
          </div>

          {/* Level Badge Pill with Anticipatory Charge-up Bounce */}
          <motion.div
            key={`buddy-lvl-${level}`}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: [1, 0.88, 1.15, 1], opacity: 1 }}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="badge-glow-pulse absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[9px] font-black tracking-y2k text-white ring-1 ring-white/40 shadow-sm cursor-pointer"
            style={{ backgroundColor: 'var(--theme-primary)' }}
          >
            Level {level}
          </motion.div>

          {/* Hover Tooltip */}
          <div className="pointer-events-none absolute bottom-full mb-2 hidden -translate-x-1/2 left-1/2 whitespace-nowrap rounded-xl bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs group-hover:block transition-all shadow-md">
            Flux · Level {level} · {streak}d streak 🔥
          </div>
        </div>
      </div>

      {/* CHAT MODAL */}
      <StudyBuddyChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        buddyProfile={profile}
        onBuddyUpdate={(updated) => setProfile(updated)}
      />
    </>
  )
}
