import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  Hourglass,
  ListTodo,
  Play,
  Pause,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  X,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { api, type PlannerTask, type SubjectItem } from '../../lib/apiClient'
import { PageHeader, type ToastItem } from '../reusable'
import { PomodoroFocusWidget } from './PomodoroFocusWidget'

export function StudyPlannerPage({ addToast }: { addToast?: (title: string, description: string, type?: ToastItem['type']) => void }) {
  const [activeTab, setActiveTab] = useState<'planner' | 'pomodoro'>('planner')
  const [tasks, setTasks] = useState<PlannerTask[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])

  // Add Task Modal
  const [modalOpen, setModalOpen] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskSubject, setTaskSubject] = useState('Operating Systems')
  const [taskPriority, setTaskPriority] = useState<'High' | 'Medium' | 'Low'>('High')
  const [taskDueDate, setTaskDueDate] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0])
  const [taskMinutes, setTaskMinutes] = useState(45)

  // Pomodoro Timer State
  const [timerMode, setTimerMode] = useState<'focus' | 'break'>('focus')
  const [timerDuration, setTimerDuration] = useState(50 * 60) // 50 mins default
  const [timeLeft, setTimeLeft] = useState(50 * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [completedSessions, setCompletedSessions] = useState(0)
  const [soundscape, setSoundscape] = useState<'rain' | 'whitenoise' | 'lofi' | 'off'>('rain')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [taskList, subList] = await Promise.all([api.getTasks(), api.getSubjects()])
      setTasks(taskList)
      setSubjects(subList)
      if (subList.length > 0) {
        setTaskSubject(subList[0].name)
      }
    } catch (e) {
      console.error(e)
    }
  }

  // Timer Tick Effect
  useEffect(() => {
    let interval: any = null
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1)
      }, 1000)
    } else if (isRunning && timeLeft === 0) {
      if (timerMode === 'focus') {
        setCompletedSessions((c) => c + 1)
        addToast?.('Session Complete! 🔥', 'High-focus flow block finished! +25 XP awarded. Take a 10-min breather.', 'success')
        // Award XP to Study Buddy
        api.sendStudyBuddyMessage('I just completed a 50-minute deep focus flow block!').catch(() => {})
        setTimerMode('break')
        setTimeLeft(10 * 60)
      } else {
        addToast?.('Break Ended', 'Ready to lock in for the next study block?', 'info')
        setTimerMode('focus')
        setTimeLeft(timerDuration)
      }
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isRunning, timeLeft, timerMode, timerDuration, addToast])

  const handleToggleTask = async (id: string) => {
    try {
      const res = await api.toggleTask(id)
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: res.completed } : t)))
      if (res.completed) {
        addToast?.('Task Completed! ✨', 'Great momentum! Keep conquering the syllabus.')
      }
    } catch (e: any) {
      addToast?.('Error', e.message || 'Failed to toggle task', 'warning')
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!taskTitle.trim()) return
    try {
      const created = await api.createTask({
        title: taskTitle.trim(),
        subject: taskSubject,
        priority: taskPriority,
        dueDate: taskDueDate,
        estimatedMinutes: Number(taskMinutes),
      })
      setTasks((prev) => [created, ...prev])
      setModalOpen(false)
      setTaskTitle('')
      addToast?.('Task Scheduled', `${taskTitle} added to your plan`, 'success')
    } catch (e: any) {
      addToast?.('Error', e.message || 'Failed to create task', 'warning')
    }
  }

  const handleDeleteTask = async (id: string) => {
    await api.deleteTask(id)
    setTasks((prev) => prev.filter((t) => t.id !== id))
    addToast?.('Task Removed', 'Task deleted from your schedule', 'info')
  }

  // Format Timer mm:ss
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const s = secs % 60
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  // Exam Countdown Mock
  const upcomingExams = subjects.map((sub, idx) => ({
    name: sub.name,
    code: sub.code,
    daysLeft: sub.nextExam.includes('Nov') ? 8 : (idx + 1) * 6,
    examDate: sub.nextExam || 'Upcoming',
  }))

  const completedCount = tasks.filter((t) => t.completed).length
  const totalMinutes = tasks.reduce((sum, t) => sum + (t.estimatedMinutes || 45), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Autonomous Workflow"
        title="AI Study Planner & Focus Hub"
        description="Dynamic exam countdowns, daily workload priorities, and Pomodoro deep flow blocks."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
          >
            <Plus size={14} />
            <span>Add Task</span>
          </button>
        }
      />

      {/* Top Pomodoro Focus Timer Widget */}
      <PomodoroFocusWidget tasks={tasks} />

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-3">
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200/60 dark:border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('planner')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
              activeTab === 'planner'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <ListTodo size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>Daily Schedule & Countdowns</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pomodoro')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
              activeTab === 'pomodoro'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <Clock size={14} className="text-rose-500" />
            <span>Pomodoro Flow Block</span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Completed: <strong className="text-slate-900 dark:text-white">{completedCount}/{tasks.length}</strong>
          </span>
          <span className="h-3 w-px bg-slate-200 dark:bg-white/10" />
          <span>Estimated: <strong className="text-indigo-600 dark:text-indigo-400">{totalMinutes}m</strong></span>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* TAB 1: PLANNER & EXAM COUNTDOWNS */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'planner' && (
        <div className="space-y-6">
          {/* Exam Countdowns Grid */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Hourglass size={14} className="text-amber-500" />
                <span>Upcoming Exam Deadlines</span>
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {upcomingExams.slice(0, 4).map((ex, idx) => {
                const isUrgent = ex.daysLeft <= 7
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-xs space-y-2 hover:border-indigo-300 dark:hover:border-white/20 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 text-[10px] font-bold">
                        {ex.code}
                      </span>
                      <span
                        className={cn(
                          'text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full',
                          isUrgent
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 animate-pulse'
                            : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400',
                        )}
                      >
                        {ex.daysLeft} Days Left
                      </span>
                    </div>

                    <h5 className="font-bold text-slate-900 dark:text-white text-sm truncate">{ex.name}</h5>
                    <div className="text-[11px] text-slate-400">Target Date: {ex.examDate}</div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Daily Workload Task List */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">Target Task Checklist</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">High-priority syllabus blocks scheduled for today</p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  {Math.round(tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0)}% Done
                </span>
                <div className="h-2 w-24 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(t.id)}
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all',
                        t.completed
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 dark:border-white/20 hover:border-indigo-500',
                      )}
                    >
                      {t.completed && <CheckCircle2 size={16} />}
                    </button>

                    <div className="min-w-0">
                      <p
                        className={cn(
                          'text-xs font-semibold text-slate-900 dark:text-white truncate',
                          t.completed && 'line-through text-slate-400 dark:text-slate-500',
                        )}
                      >
                        {t.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                        <span>{t.subject}</span>
                        <span>•</span>
                        <span>{t.estimatedMinutes || 45} mins</span>
                        <span>•</span>
                        <span>Due: {t.dueDate}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                        t.priority === 'High'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          : t.priority === 'Medium'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400',
                      )}
                    >
                      {t.priority || 'Normal'}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleDeleteTask(t.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* TAB 2: POMODORO FLOW BLOCK */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'pomodoro' && (
        <div className="max-w-2xl mx-auto space-y-6 text-center">
          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-8 shadow-xl space-y-6">
            {/* Mode Indicator */}
            <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-white/5">
              <span className={cn('h-2 w-2 rounded-full', timerMode === 'focus' ? 'bg-indigo-500 animate-ping' : 'bg-emerald-500')} />
              <span className="uppercase tracking-wider">
                {timerMode === 'focus' ? '🎯 Deep Work Flow Block' : '☕ Recharge Breather'} &middot; {completedSessions} finished
              </span>
            </div>

            {/* Huge Timer Digits */}
            <div className="text-7xl sm:text-8xl font-black tracking-tighter text-slate-900 dark:text-white tabular-nums">
              {formatTime(timeLeft)}
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTimerDuration(50 * 60)
                  setTimeLeft(50 * 60)
                  setTimerMode('focus')
                  setIsRunning(false)
                }}
                className={cn(
                  'rounded-xl px-3 py-1 text-xs font-semibold transition-colors',
                  timerDuration === 50 * 60
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400',
                )}
              >
                50/10 Flow Block
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerDuration(25 * 60)
                  setTimeLeft(25 * 60)
                  setTimerMode('focus')
                  setIsRunning(false)
                }}
                className={cn(
                  'rounded-xl px-3 py-1 text-xs font-semibold transition-colors',
                  timerDuration === 25 * 60
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400',
                )}
              >
                25/5 Pomodoro
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimeLeft(10 * 60)
                  setTimerMode('break')
                  setIsRunning(false)
                }}
                className={cn(
                  'rounded-xl px-3 py-1 text-xs font-semibold transition-colors',
                  timerMode === 'break'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400',
                )}
              >
                10m Chill Break
              </button>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => setIsRunning(!isRunning)}
                className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 hover:scale-105 active:scale-95 transition-all"
              >
                {isRunning ? <Pause size={24} /> : <Play size={24} className="ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false)
                  setTimeLeft(timerDuration)
                }}
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                title="Reset timer"
              >
                <RotateCcw size={18} />
              </button>
            </div>

            {/* Soundscape selector */}
            <div className="pt-4 border-t border-slate-100 dark:border-white/5 flex items-center justify-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Volume2 size={14} className="text-indigo-500" />
                <span>Ambient Sound:</span>
              </span>
              <div className="flex items-center gap-1.5">
                {(['rain', 'whitenoise', 'lofi', 'off'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSoundscape(s)}
                    className={cn(
                      'capitalize px-2.5 py-1 rounded-lg text-xs font-medium',
                      soundscape === s
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                        : 'hover:bg-slate-100 dark:hover:bg-white/5',
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0F19] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Schedule Study Task</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master Banker's Algorithm Numericals"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white focus:outline-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Associated Subject</label>
                <select
                  value={taskSubject}
                  onChange={(e) => setTaskSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name} className="bg-slate-900 text-white">
                      {s.name} ({s.code})
                    </option>
                  ))}
                  <option value="General Study" className="bg-slate-900 text-white">General Study</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                  >
                    <option value="High" className="bg-slate-900 text-white">High Priority</option>
                    <option value="Medium" className="bg-slate-900 text-white">Medium Priority</option>
                    <option value="Low" className="bg-slate-900 text-white">Low Priority</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Estimated Minutes</label>
                  <input
                    type="number"
                    min={10}
                    step={5}
                    value={taskMinutes}
                    onChange={(e) => setTaskMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Add to Schedule
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
