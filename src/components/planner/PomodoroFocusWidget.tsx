import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Clock, Flame, Pause, Play, RotateCcw, Sparkles, Target, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { PlannerTask } from '../../lib/apiClient'

type PomodoroMode = 'focus' | 'short_break' | 'long_break'

const MODE_CONFIG: Record<
  PomodoroMode,
  { label: string; durationSec: number; badge: string }
> = {
  focus: {
    label: 'Focus (25m)',
    durationSec: 25 * 60,
    badge: 'Deep Focus',
  },
  short_break: {
    label: 'Short Break (5m)',
    durationSec: 5 * 60,
    badge: 'Short Break',
  },
  long_break: {
    label: 'Long Break (15m)',
    durationSec: 15 * 60,
    badge: 'Long Break',
  },
}

/**
 * Plays a subtle, pleasant two-tone chime using the Web Audio API.
 * Safe no-op if AudioContext is unavailable or blocked.
 */
function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99] // C5, E5, G5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.12)

      gain.gain.setValueAtTime(0.0001, now + idx * 0.12)
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.12 + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.55)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now + idx * 0.12)
      osc.stop(now + idx * 0.12 + 0.6)
    })

    window.setTimeout(() => {
      ctx.close().catch(() => {})
    }, 1200)
  } catch {
    // Ignore audio errors if browser autoplay policy blocks playback
  }
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

interface PomodoroFocusWidgetProps {
  tasks: PlannerTask[]
}

export function PomodoroFocusWidget({ tasks }: PomodoroFocusWidgetProps) {
  const [mode, setMode] = useState<PomodoroMode>('focus')
  const [timeLeft, setTimeLeft] = useState<number>(MODE_CONFIG.focus.durationSec)
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')
  const [completedSessions, setCompletedSessions] = useState<number>(0)
  const [completedBannerMode, setCompletedBannerMode] = useState<PomodoroMode | null>(null)
  const remainingRef = useRef<number>(MODE_CONFIG.focus.durationSec)

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed))
  }, [tasks])

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )
  const effectiveTaskId = activeTask ? selectedTaskId : ''

  useEffect(() => {
    if (!isRunning) return

    const intervalId = window.setInterval(() => {
      remainingRef.current -= 1
      if (remainingRef.current <= 0) {
        window.clearInterval(intervalId)
        remainingRef.current = 0
        setTimeLeft(0)
        setIsRunning(false)
        setCompletedSessions((count) => count + 1)
        setCompletedBannerMode(mode)
        playCompletionChime()
      } else {
        setTimeLeft(remainingRef.current)
      }
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [isRunning, mode])

  const handleSelectMode = (nextMode: PomodoroMode) => {
    const nextDuration = MODE_CONFIG[nextMode].durationSec
    remainingRef.current = nextDuration
    setIsRunning(false)
    setMode(nextMode)
    setTimeLeft(nextDuration)
    setCompletedBannerMode(null)
  }

  const handleToggleRun = () => {
    if (timeLeft === 0) {
      const nextDuration = MODE_CONFIG[mode].durationSec
      remainingRef.current = nextDuration
      setTimeLeft(nextDuration)
    } else {
      remainingRef.current = timeLeft
    }
    setCompletedBannerMode(null)
    setIsRunning((prev) => !prev)
  }

  const handleReset = () => {
    const nextDuration = MODE_CONFIG[mode].durationSec
    remainingRef.current = nextDuration
    setIsRunning(false)
    setTimeLeft(nextDuration)
    setCompletedBannerMode(null)
  }

  const totalDuration = MODE_CONFIG[mode].durationSec
  const progressPct = Math.min(
    100,
    Math.max(0, ((totalDuration - timeLeft) / totalDuration) * 100),
  )

  return (
    <section
      aria-label="Pomodoro Focus Timer"
      className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-4 sm:p-5 shadow-xs space-y-4"
    >
      {/* Completion Banner */}
      {completedBannerMode && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/90 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="font-semibold truncate">
              {MODE_CONFIG[completedBannerMode].badge} session complete!
              {activeTask ? ` Great work on "${activeTask.title}".` : ' Time to recharge or start your next block.'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleSelectMode(completedBannerMode === 'focus' ? 'short_break' : 'focus')
              }
              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              {completedBannerMode === 'focus' ? 'Start 5m Break' : 'Start 25m Focus'}
            </button>
            <button
              type="button"
              onClick={() => setCompletedBannerMode(null)}
              aria-label="Dismiss completion banner"
              className="rounded-md p-1 text-emerald-700/70 hover:text-emerald-900 dark:text-emerald-300/70 dark:hover:text-emerald-100"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
            style={{ backgroundColor: 'var(--theme-primary)' }}
          >
            <Clock size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pomodoro Focus Timer
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <Flame size={12} className="text-amber-500" />
                <span>{completedSessions} {completedSessions === 1 ? 'session' : 'sessions'}</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Stay locked in with 25/5/15 intervals and an active task target.
            </p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 dark:bg-white/5 p-1 border border-slate-200/60 dark:border-white/10 self-start lg:self-auto">
          {(Object.keys(MODE_CONFIG) as PomodoroMode[]).map((m) => {
            const active = mode === m
            return (
              <button
                key={m}
                type="button"
                onClick={() => handleSelectMode(m)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                  active
                    ? 'text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
                )}
                style={active ? { backgroundColor: 'var(--theme-primary)' } : undefined}
              >
                {MODE_CONFIG[m].label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Timer Row: Digits + Active Focus Task + Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
        {/* Timer Display */}
        <div className="md:col-span-4 flex items-center gap-3">
          <div className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
            {formatTimer(timeLeft)}
          </div>
          <div className="flex flex-col gap-1">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                isRunning
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400',
                )}
              />
              {isRunning ? 'Running' : timeLeft === 0 ? 'Finished' : 'Paused'}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {MODE_CONFIG[mode].badge}
            </span>
          </div>
        </div>

        {/* Active Focus Task Selector */}
        <div className="md:col-span-5 space-y-1">
          <label
            htmlFor="active-focus-task-select"
            className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            <Target size={12} style={{ color: 'var(--theme-primary)' }} />
            <span>Active Focus Task</span>
          </label>
          <select
            id="active-focus-task-select"
            value={effectiveTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
              Free Focus (no specific task selected)
            </option>
            {sortedTasks.map((task) => (
              <option
                key={task.id}
                value={task.id}
                className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                {task.completed ? `[Done] ${task.title}` : task.title} — {task.subject}
              </option>
            ))}
          </select>
          {activeTask && (
            <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
              <Sparkles size={11} className="shrink-0 text-amber-500" />
              <span className="truncate">
                Focusing on: <strong className="text-slate-700 dark:text-slate-200">{activeTask.title}</strong>
              </span>
            </p>
          )}
        </div>

        {/* Start / Pause / Reset Controls */}
        <div className="md:col-span-3 flex items-center md:justify-end gap-2">
          <button
            type="button"
            onClick={handleToggleRun}
            className="inline-flex flex-1 md:flex-initial items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.98]"
            style={{ backgroundColor: 'var(--theme-primary)' }}
          >
            {isRunning ? (
              <>
                <Pause size={15} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={15} />
                <span>Start</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            title="Reset timer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Subtle Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${progressPct}%`,
            backgroundColor: 'var(--theme-primary)',
          }}
        />
      </div>
    </section>
  )
}
