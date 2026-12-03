import { useState, useEffect, useMemo } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Sparkles,
  Target,
  Zap,
  FileText,
  Clock,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cn } from '../../lib/utils'
import { api, type RevisionQueueData } from '../../lib/apiClient'
import { PageHeader, type ToastItem } from '../reusable'
import { RevisionExportToolbar } from './RevisionExportToolbar'

export function RevisionHubPage({ addToast: _addToast }: { addToast?: (title: string, description: string, type?: ToastItem['type']) => void }) {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'queue' | 'formulas' | 'weakness'>('queue')
  const [queueData, setQueueData] = useState<RevisionQueueData>({ dueFlashcards: [], weakConcepts: [], totalDue: 0 })

  // Formula Sheet State
  const [activeSubject, setActiveSubject] = useState<'os' | 'dbms' | 'cn' | 'dsa'>('os')

  useEffect(() => {
    loadQueue()
  }, [])

  const loadQueue = async () => {
    try {
      const data = await api.getRevisionQueue()
      setQueueData(data)
    } catch (e) {
      console.error(e)
    }
  }

  // Curated 1-Day Pre-Exam Formula & High-Yield Sheets
  const FORMULA_SHEETS: Record<string, { title: string; formulas: Array<{ name: string; formula: string; explanation: string; weight: string }>; traps: string[] }> = {
    os: {
      title: 'Operating Systems (OS) Rapid Formula Sheet',
      formulas: [
        { name: 'Average Turnaround Time', formula: '\\text{TAT} = \\text{Completion Time} - \\text{Arrival Time}', explanation: 'Total time elapsed between process arrival and completion.', weight: 'High (PYQ)' },
        { name: 'Average Waiting Time', formula: '\\text{WT} = \\text{Turnaround Time} - \\text{Burst Time}', explanation: 'Total time spent waiting in ready queue.', weight: 'High (PYQ)' },
        { name: 'Effective Memory Access Time (EMAT)', formula: '\\text{EMAT} = h \\cdot (t + m) + (1-h) \\cdot (t + 2m)', explanation: 'Where h = TLB hit ratio, t = TLB access time, m = Main memory access time.', weight: 'Very High' },
        { name: 'Banker\'s Safety Condition', formula: '\\text{Need}[i][j] = \\text{Max}[i][j] - \\text{Allocation}[i][j]', explanation: 'Determines if request can be granted without deadlock.', weight: 'Guaranteed Numerical' },
        { name: 'Belady\'s Anomaly Metric', formula: '\\text{Page Faults with } N_2 > \\text{Page Faults with } N_1 \\quad (N_2 > N_1)', explanation: 'FIFO anomaly where increasing page frames causes MORE page faults.', weight: 'Concept Theory' },
      ],
      traps: [
        'Do not confuse Preemptive vs Non-preemptive scheduling in Gantt charts — check arrival times for each second!',
        'In Paging EMAT, if Page Fault rate (p) is involved, secondary storage access is in MILLISECONDS (10^6 ns). Never forget unit conversion!',
        'In Counting Semaphores, negative value (-k) indicates exactly k processes are waiting in the blocked queue.',
      ],
    },
    dbms: {
      title: 'Database Management Systems (DBMS) Rapid Formula Sheet',
      formulas: [
        { name: 'Maximum Keys in B+ Tree Node', formula: 'p \\cdot \\text{block\\_ptr} + (p - 1) \\cdot \\text{key\\_size} \\le \\text{Block Size}', explanation: 'Calculates the order (p) of an internal B+ tree node.', weight: 'High' },
        { name: 'Relational Algebra Natural Join', formula: 'R \\bowtie S = \\Pi_{\\text{Attr}(R) \\cup \\text{Attr}(S)}(\\sigma_{R.A = S.A}(R \\times S))', explanation: 'Cross product followed by equality selection and projection.', weight: 'Core Theory' },
        { name: 'Conflict Serializability Rule', formula: '\\text{Precedence Graph has NO directed cycle} \\iff \\text{Conflict Serializable}', explanation: 'Check for Read-Write, Write-Read, or Write-Write on same item by different transactions.', weight: 'Guaranteed' },
      ],
      traps: [
        'In 2-Phase Locking (2PL), once a transaction releases its FIRST lock, it can NEVER acquire any new locks (Shrinking phase).',
        '3NF allows RHS to be a prime attribute, whereas BCNF strictly requires LHS to be a super key for EVERY functional dependency!',
      ],
    },
    cn: {
      title: 'Computer Networks (CN) Rapid Formula Sheet',
      formulas: [
        { name: 'Bandwidth-Delay Product (BDP)', formula: '\\text{BDP} = \\text{Bandwidth} \\times \\text{Round Trip Time (RTT)}', explanation: 'Maximum volume of unacknowledged data in transit.', weight: 'High' },
        { name: 'Stop-and-Wait Efficiency', formula: '\\eta = \\frac{T_t}{T_t + 2T_p} = \\frac{1}{1 + 2a} \\quad \\left(a = \\frac{T_p}{T_t}\\right)', explanation: 'Efficiency where T_t = transmission time, T_p = propagation time.', weight: 'Very High' },
        { name: 'Sliding Window Window Size', formula: 'W \\ge 1 + 2a \\implies \\text{Efficiency} = 100\\%', explanation: 'Optimal sender window size for Go-Back-N and Selective Repeat.', weight: 'Numerical' },
      ],
      traps: [
        'Propagation time depends on DISTANCE and SPEED of light (d/v), whereas Transmission time depends on FRAME SIZE and BANDWIDTH (L/B).',
        'In Go-Back-N, sender window is 2^k - 1, while receiver window is strictly 1! In Selective Repeat, both sender and receiver are 2^(k-1).',
      ],
    },
    dsa: {
      title: 'Data Structures & Algorithms (DSA) Complexity Sheet',
      formulas: [
        { name: 'Master Theorem (Divide & Conquer)', formula: 'T(n) = aT(n/b) + \\Theta(n^k \\log^p n)', explanation: 'Determines asymptotic recurrence complexity across 3 primary cases.', weight: 'Core Exam' },
        { name: 'Binary Heap Height', formula: 'h = \\lfloor \\log_2 n \\rfloor', explanation: 'Max comparison depth for Heapify and Priority Queue operations.', weight: 'Medium' },
        { name: 'Hash Table Expected Lookup', formula: 'O(1 + \\alpha) \\quad \\left(\\alpha = \\frac{n}{m} = \\text{Load Factor}\\right)', explanation: 'Average lookup time with uniform hashing chaining.', weight: 'Theory' },
      ],
      traps: [
        'QuickSort worst case is O(N^2) when the pivot chosen is consistently the minimum or maximum element (e.g. already sorted array).',
        'Dijkstra\'s algorithm FAILS with negative edge weights! Use Bellman-Ford (O(VE)) instead.',
      ],
    },
  }

  const currentSheet = FORMULA_SHEETS[activeSubject]

  const exportPayload = useMemo(() => {
    if (activeTab === 'formulas') {
      return {
        topicTitle: currentSheet.title,
        takeaways: currentSheet.traps,
        notesMarkdown: currentSheet.formulas
          .map(
            (f) =>
              `### ${f.name} (${f.weight})\n\n\`\`\`\n${f.formula}\n\`\`\`\n\n${f.explanation}`,
          )
          .join('\n\n'),
      }
    }

    if (activeTab === 'weakness') {
      return {
        topicTitle: 'Weak-Topic Blitz',
        takeaways: queueData.weakConcepts.map(
          (w) => `${w.subjectName} — ${w.chapterName} (${Math.round(w.masteryScore)}% Mastery)`,
        ),
        notesMarkdown:
          queueData.weakConcepts.length > 0
            ? queueData.weakConcepts
                .map(
                  (w) =>
                    `### ${w.subjectName}: ${w.chapterName} (${Math.round(w.masteryScore)}% Mastery)\n\n${w.recommendation || 'Focus on fundamental definitions and practice 3-5 numericals to boost accuracy.'}`,
                )
                .join('\n\n')
            : 'No weak topics flagged right now.',
      }
    }

    return {
      topicTitle: 'Daily Spaced Repetition Revision Queue',
      takeaways: [
        `${queueData.dueFlashcards.length} spaced repetition ${queueData.dueFlashcards.length === 1 ? 'card' : 'cards'} due for review today.`,
      ],
      notesMarkdown:
        queueData.dueFlashcards.length > 0
          ? queueData.dueFlashcards
              .map(
                (card, idx) =>
                  `### ${idx + 1}. ${card.subject} (${card.difficulty})\n\n**Q:** ${card.front}\n\n**A:** ${card.back}`,
              )
              .join('\n\n')
          : 'No spaced repetition cards are currently due.',
    }
  }, [activeTab, currentSheet, queueData])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="SuperMemo SM-2 & Forgetting Curve"
        title="Revision Hub & Formula Lab"
        description="Daily spaced repetition queues, 1-day pre-exam formula sheets, and targeted weakness blitz."
        action={
          <button
            type="button"
            onClick={() => navigate('/flashcards')}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
          >
            <Zap size={14} />
            <span>Launch Active Recall</span>
          </button>
        }
      />

      {/* Segmented Control & Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200/60 dark:border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
              activeTab === 'queue'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <Clock size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>Daily Revision Queue ({queueData.dueFlashcards.length} Due)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('formulas')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
              activeTab === 'formulas'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <FileText size={14} className="text-amber-500" />
            <span>1-Day Before Exam Sheets</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('weakness')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
              activeTab === 'weakness'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <Target size={14} className="text-rose-500" />
            <span>Weak-Topic Blitz</span>
          </button>
        </div>

        <RevisionExportToolbar
          topicTitle={exportPayload.topicTitle}
          takeaways={exportPayload.takeaways}
          notesMarkdown={exportPayload.notesMarkdown}
          className="self-end lg:self-auto shrink-0"
        />
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* TAB 1: DAILY REVISION QUEUE */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'queue' && (
        <div className="space-y-6">
          {/* Spaced Repetition Overview Banner */}
          <div className="rounded-3xl border border-indigo-200/80 dark:border-indigo-900/40 bg-gradient-to-r from-indigo-50/80 via-violet-50/40 to-transparent dark:from-indigo-950/30 dark:via-purple-950/10 dark:to-transparent p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/60 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                <Sparkles size={12} />
                <span>SuperMemo SM-2 Interval Engine</span>
              </span>
              <h4 className="font-bold text-slate-900 dark:text-white text-base">
                {queueData.dueFlashcards.length} Spaced Repetition Cards Ready for Review Today
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                Reviewing these items today resets your forgetting curve and locks concepts into long-term biological memory.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/flashcards')}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-700 transition-all shrink-0"
            >
              <span>Review All {queueData.dueFlashcards.length} Cards</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Cards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {queueData.dueFlashcards.slice(0, 8).map((card) => (
              <div
                key={card.id}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-xs space-y-2 hover:border-indigo-300 dark:hover:border-white/20 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 text-[10px] font-bold">
                    {card.subject}
                  </span>
                  <span className="text-[10px] text-slate-400">Difficulty: {card.difficulty}</span>
                </div>
                <h5 className="font-bold text-slate-900 dark:text-white text-xs line-clamp-2">{card.front}</h5>
                <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-2.5 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-3">
                  {card.back}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* TAB 2: 1-DAY BEFORE EXAM FORMULA SHEETS */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'formulas' && (
        <div className="space-y-6">
          {/* Subject Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'os', label: 'Operating Systems' },
              { id: 'dbms', label: 'Database Systems' },
              { id: 'cn', label: 'Computer Networks' },
              { id: 'dsa', label: 'Data Structures & Algorithms' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSubject(s.id as any)}
                className={cn(
                  'rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all',
                  activeSubject === s.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Formulas Table */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 dark:border-white/5">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{currentSheet.title}</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">High-yield mathematical laws & exam numericals</p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {currentSheet.formulas.map((f, i) => (
                <div key={i} className="p-4 space-y-2 hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-indigo-600 dark:text-indigo-400">{f.name}</span>
                    <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold px-2 py-0.5">
                      {f.weight}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200/60 dark:border-white/10 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 overflow-x-auto">
                    {f.formula}
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{f.explanation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Exam Traps Warning Card */}
          <div className="rounded-2xl border border-rose-200/80 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/15 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-300">
              <AlertTriangle size={15} />
              <span>3 Critical Pre-Exam Traps (Where Students Lose Marks)</span>
            </div>
            <ul className="space-y-1.5 text-xs text-rose-900 dark:text-rose-200">
              {currentSheet.traps.map((t, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-bold shrink-0">{idx + 1}.</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* TAB 3: WEAK-TOPIC BLITZ */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'weakness' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {queueData.weakConcepts.map((w, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-rose-200/70 dark:border-rose-900/30 bg-white dark:bg-[#111827] p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      {w.subjectName}
                    </span>
                    <h5 className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{w.chapterName}</h5>
                  </div>
                  <span className="rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 px-2.5 py-0.5 text-xs font-bold">
                    {Math.round(w.masteryScore)}% Mastery
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-xs text-slate-600 dark:text-slate-300">
                  {w.recommendation || 'Focus on fundamental definitions and practice 3-5 numericals to boost accuracy.'}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => navigate('/assessment')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <span>Remediate in Assessment Hub</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
