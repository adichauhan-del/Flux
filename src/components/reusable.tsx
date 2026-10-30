import * as DialogPrimitive from '@radix-ui/react-dialog'
import { type ComponentType, type ReactNode, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, Check, ChevronRight, Clock3, Info, Sparkles, Trash2, TrendingUp, X } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { cn } from '../lib/utils'
import { useCountUp } from '../hooks/useCountUp'
import type { SubjectItem, WeaknessItem } from '../lib/apiClient'

export type StatCardProps = {
  label: string
  value: string
  delta: string
  tone: 'indigo' | 'emerald' | 'violet' | 'sky' | 'amber'
  icon: ComponentType<{ size?: number; className?: string }>
}

export function StatCard({ label, value, delta, tone, icon: Icon }: StatCardProps) {
  const animatedValue = useCountUp(value, 950)

  const palette = {
    indigo: 'bg-indigo-500/10 text-indigo-600 border border-indigo-200/50',
    emerald: 'bg-emerald-500/10 text-emerald-600 border border-emerald-200/50',
    violet: 'bg-violet-500/10 text-violet-600 border border-violet-200/50',
    sky: 'bg-sky-500/10 text-sky-600 border border-sky-200/50',
    amber: 'bg-amber-500/10 text-amber-600 border border-amber-200/50',
  }

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -3 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="glass-stat-card rounded-3xl p-5 select-none"
    >
      <div className="mb-3.5 flex items-center justify-between">
        <motion.span
          whileHover={{ rotate: 10, scale: 1.1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          className={cn('flex h-11 w-11 items-center justify-center rounded-2xl shadow-2xs transition-colors', palette[tone])}
        >
          <Icon size={19} />
        </motion.span>
        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shadow-2xs">
          {delta}
        </span>
      </div>
      <div className="text-xs font-medium tracking-y2k text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-2 text-3xl font-serif font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
        {animatedValue}
      </div>
    </motion.div>
  )
}

export function ProgressCard({ label, value, subtitle }: { label: string; value: string; subtitle: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        <div className="rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700">{subtitle}</div>
      </div>
    </div>
  )
}

export function DifficultyBadge({ difficulty }: { difficulty: 'Easy' | 'Medium' | 'Hard' }) {
  const map = {
    Easy: 'bg-emerald-50 text-emerald-700',
    Medium: 'bg-amber-50 text-amber-700',
    Hard: 'bg-rose-50 text-rose-700',
  }

  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide', map[difficulty])}>{difficulty}</span>
}

export function SubjectCard({
  subject,
  onSelect,
  onChapterClick,
  onEditExamDate,
  onDelete,
}: {
  subject: SubjectItem
  onSelect: (id: string) => void
  onChapterClick?: (chapter: any, subject: SubjectItem) => void
  onEditExamDate?: (e: React.MouseEvent, subject: SubjectItem) => void
  onDelete?: (e: React.MouseEvent, subject: SubjectItem) => void
}) {
  return (
    <div
      onClick={() => onSelect(subject.id)}
      className="glass-stat-card group block w-full rounded-[28px] p-5 text-left transition duration-200 hover:-translate-y-0.5 cursor-pointer select-none"
    >
      <div className={cn('mb-4 h-2 rounded-full bg-gradient-to-r', subject.accent)} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium tracking-y2k text-slate-500">{subject.code}</div>
          <div className="mt-1.5 text-xl font-serif font-bold text-slate-900 dark:text-white leading-snug">{subject.name}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{subject.streak}d streak</div>
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(e, subject)
              }}
              className="rounded-full p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition"
              title="Delete course"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
        <span>Mastery Progress</span>
        <span className="font-semibold text-slate-700">{subject.progress}%</span>
      </div>
      <div className="mt-2 h-2.5 rounded-full bg-slate-100">
        <div className={cn('h-2.5 rounded-full bg-gradient-to-r', subject.accent)} style={{ width: `${subject.progress}%` }} />
      </div>

      <div className="mt-5 grid gap-2 text-sm text-slate-600">
        {subject.chapters.map((chapter: any) => {
          const mastery = chapter.progress
          const tint =
            mastery >= 75
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200/70 hover:bg-emerald-100'
              : mastery >= 50
                ? 'bg-amber-50 text-amber-800 border-amber-200/70 hover:bg-amber-100'
                : 'bg-rose-50 text-rose-800 border-rose-200/70 hover:bg-rose-100'

          return (
            <div
              key={chapter.title}
              onClick={(e) => {
                if (onChapterClick) {
                  e.stopPropagation()
                  onChapterClick(chapter, subject)
                }
              }}
              title="Click to launch adaptive practice quiz"
              className={cn(
                'flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 transition duration-150',
                tint,
              )}
            >
              <div className="flex items-center gap-2 truncate">
                <span className="truncate">{chapter.title}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-xs">{mastery}%</span>
                <span className="rounded-md bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase opacity-75">
                  Quiz
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-5 flex items-center justify-between pt-2 border-t border-slate-100 text-sm">
        <span className="text-slate-500 text-xs">Next exam</span>
        {subject.nextExam ? (
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-800 text-xs">{subject.nextExam}</span>
            {onEditExamDate && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onEditExamDate(e, subject)
                }}
                className="rounded p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                title="Change exam date"
              >
                ✎
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (onEditExamDate) onEditExamDate(e, subject)
            }}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
          >
            <span>+ Set exam date</span>
          </button>
        )}
      </div>
    </div>
  )
}

export function ChapterCard({ chapter, onOpen }: { chapter: { title: string; progress: number; completed: number; total: number; nextTopic: string }; onOpen: () => void }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-lg font-semibold text-slate-900">{chapter.title}</div>
          <div className="mt-1 text-sm text-slate-500">{chapter.completed}/{chapter.total} tasks done</div>
        </div>
        <button type="button" onClick={onOpen} className="flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
          Open <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-4 h-2.5 rounded-full bg-slate-100">
        <div className="h-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${chapter.progress}%` }} />
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-slate-500">Next up</span>
        <span className="font-medium text-slate-800">{chapter.nextTopic}</span>
      </div>
    </div>
  )
}

export function QuizCard({ quiz, onSelect }: { quiz: { id: string; title: string; subjectName: string; chapter: string; difficulty: 'Easy' | 'Medium' | 'Hard'; estimatedMinutes: number; completionRate: number }; onSelect: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(quiz.id)}
      className="w-full rounded-[28px] border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{quiz.subjectName}</div>
        <DifficultyBadge difficulty={quiz.difficulty} />
      </div>
      <div className="mt-3 text-xl font-bold text-slate-900">{quiz.title}</div>
      <div className="mt-1 text-sm text-slate-500">{quiz.chapter}</div>

      <div className="mt-5 flex items-center justify-between text-sm">
        <span className="inline-flex items-center gap-1.5 text-slate-500"><Clock3 size={14} />{quiz.estimatedMinutes} min</span>
        <span className="font-semibold text-slate-700">{quiz.completionRate}% mastered</span>
      </div>

      <div className="mt-3 h-2.5 rounded-full bg-slate-100">
        <div className="h-2.5 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500" style={{ width: `${quiz.completionRate}%` }} />
      </div>
    </button>
  )
}

export function QuestionCard({
  question,
  index,
  selected,
  onSelect,
  showResult = false,
}: {
  question: { id: string; question: string; options: string[]; answer: string; explanation: string }
  index: number
  selected: string | null
  onSelect: (option: string) => void
  showResult?: boolean
}) {
  const isCorrect = selected === question.answer
  return (
    <div className="glass-stat-card rounded-3xl p-5 sm:p-6 select-none">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="text-xs font-medium tracking-y2k text-slate-500 dark:text-slate-400">Question {index + 1}</div>
        {showResult && selected ? (
          <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-bold', isCorrect ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300')}>
            {isCorrect ? '✓ Correct' : '✗ Incorrect'}
          </span>
        ) : selected ? (
          <span className="rounded-full bg-indigo-500/15 border border-indigo-500/25 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">Answered</span>
        ) : null}
      </div>

      <div className="text-xl font-serif font-bold text-slate-900 dark:text-white leading-snug">{question.question}</div>

      <div className="mt-5 grid gap-3">
        {question.options.map((option) => {
          const selectedOption = selected === option
          const isAnswer = question.answer === option

          return (
            <motion.button
              key={option}
              type="button"
              disabled={showResult}
              onClick={() => onSelect(option)}
              whileHover={!showResult ? { scale: 1.012, x: 3 } : undefined}
              whileTap={!showResult ? { scale: 0.98 } : undefined}
              animate={!showResult && selectedOption ? { scale: [0.98, 1.012, 1] } : undefined}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className={cn(
                'flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-medium transition cursor-pointer',
                !showResult && selectedOption ? 'border-2 border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-200 font-semibold shadow-xs ring-2 ring-indigo-500/20' : '',
                !showResult && !selectedOption ? 'border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:border-indigo-400/50 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20' : '',
                showResult && isAnswer ? 'border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold' : '',
                showResult && selectedOption && !isAnswer ? 'border-2 border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 font-bold' : '',
                showResult && !selectedOption && !isAnswer ? 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 text-slate-400 opacity-60' : '',
              )}
            >
              <span className="tracking-y2k">{option}</span>
              {showResult && isAnswer ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400"><Check size={16} /> Correct</span>
              ) : showResult && selectedOption && !isAnswer ? (
                <span className="text-xs font-bold text-rose-700 dark:text-rose-400">✗ Your Choice</span>
              ) : !showResult && selectedOption ? (
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 ring-2 ring-indigo-200 dark:ring-indigo-900" />
              ) : null}
            </motion.button>
          )
        })}
      </div>

      {showResult && selected ? (
        <div className={cn("mt-5 rounded-2xl p-4 text-xs sm:text-sm", isCorrect ? "bg-emerald-50 border border-emerald-200 text-emerald-900" : "bg-rose-50 border border-rose-200 text-rose-950")}>
          <div className="mb-1 font-bold flex items-center gap-1.5">
            {isCorrect ? '✅ Explanation:' : '❌ Mistake Explanation:'}
          </div>
          {!isCorrect && (
            <div className="mb-2 text-xs font-medium text-rose-900">
              You selected: <span className="font-bold underline text-rose-700">"{selected}"</span> · Correct answer: <span className="font-bold text-emerald-800">"{question.answer}"</span>
            </div>
          )}
          <p className="leading-relaxed text-slate-700">{question.explanation}</p>
        </div>
      ) : null}
    </div>
  )
}

export function AIInsightCard({ title, text, tag, action }: { title: string; text: string; tag: string; action: string }) {
  return (
    <div className="rounded-[28px] border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 shadow-sm">
      <div className="mb-3 inline-flex rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-700">
        {tag}
      </div>
      <div className="text-lg font-semibold text-slate-900">{title}</div>
      <p className="mt-2 text-sm text-slate-600">{text}</p>
      <button type="button" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500">
        {action} <ArrowRight size={14} />
      </button>
    </div>
  )
}

export function ProgressChart({ data }: { data: Array<{ day: string; score: number }> }) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm text-slate-500">Learning progress</div>
          <div className="text-2xl font-bold text-slate-900">+20.3 pts</div>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <TrendingUp size={12} /> Upward trend
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="progressFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} domain={[60, 100]} />
            <Tooltip contentStyle={{ borderRadius: 16, borderColor: '#e2e8f0' }} />
            <Area
              type="monotone"
              dataKey="score"
              stroke="#4f46e5"
              strokeWidth={3}
              fill="url(#progressFill)"
              isAnimationActive={true}
              animationDuration={900}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function ConceptWeaknessGraph({
  data,
}: {
  data: Array<{ name: string; masteryScore: number; untested?: boolean; isFrequentlyAsked?: boolean }>
}) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 className="text-base font-bold text-slate-900">Concept Mastery Map</h4>
          <p className="text-xs text-slate-500">Cross-assessment performance (MCQ, Viva, Written) across fine-grained concepts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-slate-300 inline-block" /> Untested</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block" /> &lt;50% Critical</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500 inline-block" /> 50-75% Review</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" /> &gt;75% Strong</span>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
            <CartesianGrid stroke="#f1f5f9" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: '#64748b' }}
              interval={0}
              angle={-20}
              textAnchor="end"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: '#64748b' }}
              domain={[0, 100]}
              unit="%"
            />
            <Tooltip
              formatter={(value: any, _name: any, item: any) => {
                const isUntested = item?.payload?.untested
                return [
                  isUntested ? 'Not yet tested (assessment needed)' : `${value}% Mastery`,
                  'Diagnostic Status',
                ]
              }}
              contentStyle={{ borderRadius: 16, borderColor: '#e2e8f0', fontSize: 12 }}
            />
            <Bar
              dataKey="masteryScore"
              radius={[8, 8, 0, 0]}
              isAnimationActive={true}
              animationDuration={850}
              animationEasing="ease-out"
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    entry.untested
                      ? '#cbd5e1'
                      : entry.masteryScore < 50
                      ? '#f43f5e'
                      : entry.masteryScore < 75
                      ? '#f59e0b'
                      : '#10b981'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function WeaknessCard({
  weakness,
  onClick,
}: {
  weakness: WeaknessItem
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      className="group block w-full rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-400 font-semibold">{weakness.subject}</div>
          <div className="mt-1 text-lg font-bold text-slate-900">{weakness.topic}</div>
        </div>
        <div
          className={cn(
            'flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tracking-tight',
            weakness.trend === 'down' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700',
          )}
        >
          <span>{weakness.trend === 'down' ? '▼' : '▲'}</span>
          <span>{weakness.deltaStr || `${weakness.delta}%`}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-500 font-medium">
        <span>Concept Mastery</span>
        <span className="font-bold text-slate-800">{weakness.score}%</span>
      </div>
      <div className="mt-2 h-2.5 rounded-full bg-slate-100">
        <div
          className={cn(
            'h-2.5 rounded-full bg-gradient-to-r transition-all duration-500',
            weakness.score < 50
              ? 'from-rose-500 to-rose-400'
              : weakness.score < 75
                ? 'from-amber-500 to-amber-400'
                : 'from-emerald-500 to-emerald-400',
          )}
          style={{ width: `${weakness.score}%` }}
        />
      </div>

      <div className="mt-4 rounded-2xl bg-gradient-to-r from-slate-50 to-indigo-50/40 p-3.5 border border-slate-100">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-700 uppercase tracking-wide">
          <Sparkles size={13} /> AI Recommendation
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-700 font-medium">
          {weakness.recommendation || `Target practice problems and review core mechanics in ${weakness.topic}.`}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-indigo-600 font-bold group-hover:text-indigo-800">
        <span>Drill Adaptive Practice</span>
        <span className="inline-flex items-center gap-1">Start Quiz ➔</span>
      </div>
    </div>
  )
}

export function Flashcard({ item }: { item: { id: string; front: string; back: string; subject: string; difficulty: 'Easy' | 'Medium' | 'Hard' } }) {
  const [flipped, setFlipped] = useState(false)

  return (
    <button
      type="button"
      onClick={() => setFlipped((current) => !current)}
      className="block w-full rounded-[28px] border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{item.subject}</div>
        <DifficultyBadge difficulty={item.difficulty} />
      </div>

      <div className="mt-5 min-h-36 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-900 p-5 text-white shadow-lg shadow-indigo-200/50">
        <div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-indigo-200">
          <Sparkles size={14} /> {flipped ? 'Answer' : 'Prompt'}
        </div>
        <div className="text-lg font-semibold leading-relaxed">{flipped ? item.back : item.front}</div>
      </div>
    </button>
  )
}

export function NoteCard({ note, onOpen }: { note: { id: string; title: string; subjectName: string; chapter: string; duration: string; summary: string; tags: string[]; updatedAt: string }; onOpen: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onOpen(note.id)} className="w-full rounded-[28px] border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{note.subjectName}</div>
        <div className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{note.duration}</div>
      </div>
      <div className="mt-3 text-xl font-bold text-slate-900">{note.title}</div>
      <div className="mt-1 text-sm text-slate-500">{note.chapter}</div>
      <p className="mt-4 text-sm leading-6 text-slate-600">{note.summary}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {note.tags.map((tag) => (
          <span key={tag} className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">{tag}</span>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <span>{note.updatedAt}</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700">Open <ChevronRight size={14} /></span>
      </div>
    </button>
  )
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="rounded-[28px] border border-dashed border-slate-300 bg-slate-50 p-10 text-center shadow-inner">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200 text-slate-500">
        <Sparkles size={22} />
      </div>
      <div className="mt-5 text-xl font-bold text-slate-900">{title}</div>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function LoadingState({ label = 'Loading your study flow...' }: { label?: string }) {
  return (
    <div className="flex min-h-[200px] items-center justify-center rounded-[28px] border border-slate-200 bg-white p-10 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="h-4 w-4 animate-pulse rounded-full bg-indigo-500" />
        <div className="text-sm font-medium text-slate-600">{label}</div>
      </div>
    </div>
  )
}

export type ToastType = 'success' | 'info' | 'warning'

export type ToastItem = {
  id: string
  title: string
  description: string
  type: ToastType
}

export function ToastViewport({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className="pointer-events-none fixed right-5 top-5 z-50 flex w-full max-w-sm flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-xl transition-all duration-200 animate-in slide-in-from-top-3 fade-in duration-200',
            toast.type === 'success' && 'border-emerald-200 bg-emerald-50/95 text-emerald-950',
            toast.type === 'warning' && 'border-amber-200 bg-amber-50/95 text-amber-950',
            toast.type !== 'success' && toast.type !== 'warning' && 'border-slate-200 bg-white/95 text-slate-900',
          )}
        >
          {toast.type === 'success' && (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 animate-pop-spring">
              <Check size={16} />
            </div>
          )}
          {toast.type === 'warning' && (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 animate-shake-gentle">
              <AlertTriangle size={15} />
            </div>
          )}
          {toast.type !== 'success' && toast.type !== 'warning' && (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 animate-pop-spring">
              <Info size={15} />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold leading-snug">{toast.title}</div>
            <p className="mt-0.5 text-xs opacity-90 leading-relaxed">{toast.description}</p>
          </div>
          <div className="rounded-full bg-white/60 p-1 text-slate-400 hover:text-slate-600 transition shrink-0 cursor-pointer">
            <X size={13} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function AiGenerationSkeleton({
  title = 'Gemini AI is generating content...',
  subtitle = 'Analyzing source concepts and crafting structured study materials.',
  step,
}: {
  title?: string
  subtitle?: string
  step?: string
}) {
  return (
    <div className="rounded-[28px] border border-indigo-100 bg-white/95 p-6 sm:p-8 shadow-sm space-y-5 animate-in fade-in duration-300">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200/50 animate-pulse-glow">
          <Sparkles size={22} className="animate-spin duration-700" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-base font-bold text-slate-900 tracking-tight">{title}</h4>
          <p className="text-xs text-slate-500 mt-0.5">{step || subtitle}</p>
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <div className="h-4 w-5/6 rounded-lg skeleton-shimmer" />
        <div className="h-4 w-full rounded-lg skeleton-shimmer" />
        <div className="h-4 w-4/6 rounded-lg skeleton-shimmer" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
        <div className="h-16 rounded-2xl skeleton-shimmer" />
        <div className="h-16 rounded-2xl skeleton-shimmer" />
        <div className="h-16 rounded-2xl skeleton-shimmer hidden sm:block" />
      </div>
    </div>
  )
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  trigger,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  trigger?: ReactNode
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-[28px] border border-slate-200 bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <DialogPrimitive.Title className="text-xl font-bold text-slate-900">{title}</DialogPrimitive.Title>
              {description ? <DialogPrimitive.Description className="mt-1 text-sm text-slate-600">{description}</DialogPrimitive.Description> : null}
            </div>
            <DialogPrimitive.Close className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200">
              <X size={16} />
            </DialogPrimitive.Close>
          </div>
          <div className="mt-5">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow ? <div className="text-xs font-medium uppercase tracking-[0.22em] text-indigo-600">{eyebrow}</div> : null}
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{title}</h2>
        {description ? <p className="mt-2 max-w-2xl text-sm text-slate-600">{description}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  )
}

export function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </div>
  )
}

export function PillButton({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:text-slate-900', className)}
    >
      {children}
    </button>
  )
}

export function SectionBadge({ children }: { children: ReactNode }) {
  return <div className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-700">{children}</div>
}
