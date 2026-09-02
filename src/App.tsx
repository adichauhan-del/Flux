import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  BookOpenText,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'

import { Sidebar, Topbar } from './components/layout'
import {
  AIInsightCard,
  ChapterCard,
  Dialog,
  DifficultyBadge,
  Flashcard,
  MetricRow,
  NoteCard,
  PageHeader,
  ProgressCard,
  ProgressChart,
  QuestionCard,
  QuizCard,
  StatCard,
  SubjectCard,
  ToastViewport,
  type ToastItem,
  WeaknessCard,
} from './components/reusable'
import { aiRecommendations, analyticsBreakdown, flashcards, notes, progressSeries, quizBank, recentQuizPerformance, studentProfile, studyGoals, subjects, weaknesses } from './data/mockData'

function App() {
  const [loggedIn, setLoggedIn] = useState(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('prflux-logged-in') === 'true'
  })
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    localStorage.setItem('prflux-logged-in', String(loggedIn))
  }, [loggedIn])

  const addToast = (title: string, description: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    setToasts((current) => [...current, { id, title, description, type }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 2800)
  }

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={() => setLoggedIn(true)} />} />

        <Route element={<ProtectedLayout loggedIn={loggedIn} />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage addToast={addToast} />} />
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/subjects/:id" element={<SubjectDetailPage />} />
          <Route path="/notes" element={<NotesPage addToast={addToast} />} />
          <Route path="/notes/:id" element={<NoteDetailPage addToast={addToast} />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/quiz/:id" element={<QuizDetailPage />} />
          <Route path="/quiz/results" element={<QuizResultsPage />} />
          <Route path="/flashcards" element={<FlashcardsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/weaknesses" element={<WeaknessesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Routes>

      <ToastViewport toasts={toasts} />
    </>
  )
}

function ProtectedLayout({ loggedIn }: { loggedIn: boolean }) {
  if (!loggedIn) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex max-w-[1680px]">
        <Sidebar />
        <div className="min-h-screen flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Topbar title={title} />
      <div className="p-4 md:p-6">{children}</div>
    </>
  )
}

function LoginPage({ onLogin }: { onLogin: () => void }) {
  const navigate = useNavigate()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onLogin()
    navigate('/dashboard')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.12),_transparent_30%),linear-gradient(135deg,#eef2ff,#f8fafc_40%,#f1f5f9)] p-6">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.08)] lg:grid-cols-[1.1fr_0.9fr]">
        <div className="bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-900 p-8 text-white md:p-12">
          <div className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-indigo-100">
            Smart learning engine
          </div>
          <h1 className="mt-8 text-4xl font-bold tracking-tight md:text-5xl">Learn smarter. Identify faster. Improve continuously.</h1>
          <p className="mt-5 max-w-lg text-base text-indigo-100">
            PR•FLUX turns your syllabus into adaptive quizzes, AI-powered notes, and chapter-level insight for faster growth.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="text-2xl font-bold">88%</div>
              <div className="mt-1 text-xs text-indigo-100">Avg. score</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="text-2xl font-bold">14d</div>
              <div className="mt-1 text-xs text-indigo-100">Streak</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="text-2xl font-bold">1.2k</div>
              <div className="mt-1 text-xs text-indigo-100">Questions</div>
            </div>
          </div>
        </div>

        <div className="p-8 md:p-12">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-500 text-lg font-bold text-white">
              P
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Welcome back</div>
              <div className="text-2xl font-bold text-slate-900">PR•FLUX</div>
            </div>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">College email</label>
              <input defaultValue="aarav.mehta@campus.edu" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
              <input type="password" defaultValue="password123" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white" />
            </div>

            <div className="flex items-center justify-between text-sm text-slate-500">
              <label className="inline-flex items-center gap-2"><input type="checkbox" defaultChecked className="h-4 w-4 rounded border-slate-300 text-indigo-600" />Keep me signed in</label>
              <button type="button" className="font-medium text-indigo-600">Forgot password?</button>
            </div>

            <button type="submit" className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-200 transition hover:brightness-110">
              Enter dashboard
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            Demo quick access: <span className="font-semibold text-slate-800">Semester 5 · CS Core track</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function DashboardPage({ addToast }: { addToast: (title: string, description: string, type?: ToastItem['type']) => void }) {
  const navigate = useNavigate()

  return (
    <Shell title="Dashboard">
      <div className="space-y-6">
        <div className="flex flex-col gap-5 rounded-[28px] border border-slate-200 bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-500 p-6 text-white shadow-lg shadow-indigo-200/60 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-100"><Sparkles size={16} /> AI study assistant</div>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Welcome back, Aarav.</h2>
            <p className="mt-2 max-w-2xl text-sm text-indigo-100">Your graph reasoning and OS drilling are trending up. Keep the momentum with a 25-minute adaptive session tonight.</p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => navigate('/quiz/q1')} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50">
              Continue quiz <ArrowRight size={16} />
            </button>
            <button type="button" onClick={() => addToast('Study plan updated', 'Your AI dashboard has scheduled a graph review block for tonight.', 'success')} className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15">
              View plan
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <StatCard label="Overall learning score" value="88%" delta="+6.2%" tone="indigo" icon={TrendingUp} />
          <StatCard label="Study streak" value="14 days" delta="+2 days" tone="emerald" icon={Flame} />
          <StatCard label="Questions answered" value="1,284" delta="+118" tone="violet" icon={BrainCircuit} />
          <StatCard label="Accuracy" value="82%" delta="+4.3%" tone="sky" icon={Target} />
          <StatCard label="Study time" value="8h 45m" delta="+1h 12m" tone="amber" icon={Clock3} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm text-slate-500">Continue learning</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">Graphs & Traversal</div>
              </div>
              <button type="button" onClick={() => navigate('/subjects/dsa')} className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                Resume <ChevronRight size={14} />
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-[24px] bg-gradient-to-br from-indigo-500 to-violet-500 text-2xl font-bold text-white shadow-lg shadow-indigo-200">
                DSA
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-sm text-slate-500">
                  <span>Progress</span>
                  <span className="font-semibold text-slate-800">81%</span>
                </div>
                <div className="mt-2 h-2.5 rounded-full bg-slate-100">
                  <div className="h-2.5 w-[81%] rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" />
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1">10/15 tasks</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1">Shortest path drill</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Weakest topics</div>
            <div className="mt-4 space-y-3">
              {weaknesses.slice(0, 3).map((weakness) => (
                <div key={weakness.topic} className="rounded-2xl bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-slate-800">{weakness.topic}</span>
                    <span className="text-xs font-semibold text-rose-600">{weakness.score}%</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-slate-200">
                    <div className="h-2 rounded-full bg-gradient-to-r from-rose-400 to-amber-400" style={{ width: `${weakness.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <ProgressChart data={progressSeries} />

          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Recent quiz performance</div>
            <div className="mt-5 space-y-3">
              {recentQuizPerformance.map((quiz) => (
                <div key={quiz.title} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-2xl ${quiz.color}`} />
                    <div>
                      <div className="font-semibold text-slate-800">{quiz.title}</div>
                      <div className="text-xs text-slate-500">{quiz.date}</div>
                    </div>
                  </div>
                  <div className="text-lg font-bold text-slate-900">{quiz.score}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900">AI recommendations</div>
              <button type="button" onClick={() => addToast('Personalized plan refreshed', 'Recommended study path updated based on your recent scores.', 'info')} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm hover:border-slate-300">
                Refresh <Zap size={12} />
              </button>
            </div>

            <div className="space-y-4">
              {aiRecommendations.map((recommendation) => (
                <AIInsightCard key={recommendation.title} {...recommendation} />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-sm text-slate-500">Upcoming study goals</div>
              <div className="mt-4 space-y-4">
                {studyGoals.map((goal) => (
                  <div key={goal.title} className="rounded-2xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-semibold text-slate-800">{goal.title}</div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{goal.due}</div>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${goal.progress}%` }} />
                    </div>
                    <div className="mt-2 text-xs text-slate-500">{goal.target}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function SubjectsPage() {
  const navigate = useNavigate()

  return (
    <Shell title="My Subjects">
      <PageHeader
        eyebrow="Subject overview"
        title="Study roadmap"
        description="Track each course, chapter momentum, and next recommended revision window."
        action={<button type="button" onClick={() => navigate('/dashboard')} className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">Back to dashboard <ArrowRight size={14} /></button>}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {subjects.map((subject) => (
          <SubjectCard key={subject.id} subject={subject} onSelect={(id) => navigate(`/subjects/${id}`)} />
        ))}
      </div>
    </Shell>
  )
}

function SubjectDetailPage() {
  const { id } = useParams()
  const subject = subjects.find((entry) => entry.id === id) ?? subjects[0]
  const navigate = useNavigate()

  return (
    <Shell title={subject.name}>
      <PageHeader
        eyebrow={subject.code}
        title={subject.name}
        description="Adaptive guidance, chapter review flow, and topic-based preparation for your upcoming assessments."
        action={<button type="button" onClick={() => navigate('/quiz/q1')} className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">Take quiz <ArrowRight size={14} /></button>}
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-4">
          {subject.chapters.map((chapter) => (
            <ChapterCard key={chapter.id} chapter={chapter} onOpen={() => navigate('/notes')} />
          ))}
        </div>

        <div className="space-y-4">
          <ProgressCard label="Current score" value={`${subject.progress}%`} subtitle="Course health" />
          <ProgressCard label="Study streak" value={`${subject.streak} days`} subtitle="Momentum" />
          <ProgressCard label="Next exam" value={subject.nextExam} subtitle="Focus" />
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Smart recommendations</div>
            <div className="mt-4 space-y-3">
              <MetricRow label="Priority topic" value="Shortest path" />
              <MetricRow label="AI review" value="15 min" />
              <MetricRow label="Practice mode" value="Adaptive" />
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function NotesPage({ addToast }: { addToast: (title: string, description: string, type?: ToastItem['type']) => void }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <Shell title="Smart Notes">
      <PageHeader
        eyebrow="AI-generated"
        title="Your study notes"
        description="Generate smart summaries, structured notes, and quick revision references without the manual overhead."
        action={
          <div className="flex gap-2">
            <button type="button" onClick={() => setIsDialogOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">Generate AI summary</button>
          </div>
        }
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen} title="Generate AI summary" description="PR•FLUX is creating a personalized recap from your current study progress." trigger={null}>
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Source topic</span>
              <span>Graphs & Traversal</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="font-semibold text-slate-800">Format</span>
              <span>Exam-ready summary</span>
            </div>
          </div>
          <button type="button" onClick={() => { setIsDialogOpen(false); addToast('AI summary created', 'Graph traversal notes are ready for revision.', 'success') }} className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:brightness-110">
            Generate notes
          </button>
        </div>
      </Dialog>

      <div className="grid gap-5 lg:grid-cols-2">
        {notes.map((note) => (
          <NoteCard key={note.id} note={note} onOpen={(id) => navigate(`/notes/${id}`)} />
        ))}
      </div>
    </Shell>
  )
}

function NoteDetailPage({ addToast }: { addToast: (title: string, description: string, type?: ToastItem['type']) => void }) {
  const { id } = useParams()
  const note = notes.find((entry) => entry.id === id) ?? notes[0]
  const navigate = useNavigate()

  return (
    <Shell title={note.title}>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{note.subjectName}</div>
            <DifficultyBadge difficulty="Medium" />
          </div>

          <h3 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{note.title}</h3>
          <div className="mt-2 text-sm text-slate-500">{note.chapter} · {note.duration}</div>

          <div className="mt-5 flex flex-wrap gap-2">
            {note.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">{tag}</span>
            ))}
          </div>

          <div className="mt-8 space-y-5">
            <div>
              <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">Summary</div>
              <p className="mt-3 text-base leading-7 text-slate-600">{note.summary}</p>
            </div>
            <div>
              <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">Key takeaways</div>
              <ul className="mt-3 space-y-3 text-sm text-slate-600">
                <li className="flex gap-3"><CheckCircle2 className="mt-0.5 text-indigo-600" size={16} /> BFS explores neighbors layer by layer and is optimal for shortest paths in unweighted graphs.</li>
                <li className="flex gap-3"><CheckCircle2 className="mt-0.5 text-indigo-600" size={16} /> DFS is better for connectivity checks, topological ordering, and cycle detection.</li>
                <li className="flex gap-3"><CheckCircle2 className="mt-0.5 text-indigo-600" size={16} /> Use queue-based traversal for distance updates and stack/recursion for path exploration.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Quick actions</div>
            <div className="mt-4 space-y-3">
              <button type="button" onClick={() => navigate('/quiz/q1')} className="flex w-full items-center justify-between rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"><span>Practice this topic</span><ChevronRight size={16} /></button>
              <button type="button" onClick={() => addToast('Note saved', 'This summary was added to your revision queue.', 'success')} className="flex w-full items-center justify-between rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"><span>Save to queue</span><BookOpenText size={16} /></button>
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Revision metadata</div>
            <div className="mt-4 space-y-3">
              <MetricRow label="Updated" value={note.updatedAt} />
              <MetricRow label="Study length" value={note.duration} />
              <MetricRow label="Focus" value="Exam prep" />
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function QuizPage() {
  const navigate = useNavigate()

  return (
    <Shell title="Adaptive Quiz">
      <PageHeader eyebrow="Practice" title="Choose a quiz" description="Tailored quiz sets adapt to your weakness profile and the current syllabus pace." />

      <div className="grid gap-5 lg:grid-cols-3">
        {quizBank.map((quiz) => (
          <QuizCard key={quiz.id} quiz={quiz} onSelect={(id) => navigate(`/quiz/${id}`)} />
        ))}
      </div>
    </Shell>
  )
}

function QuizDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const selectedQuiz = quizBank.find((quiz) => quiz.id === id) ?? quizBank[0]
  const [answers, setAnswers] = useState<Record<string, string>>({})

  const handleAnswer = (questionId: string, option: string) => {
    setAnswers((current) => ({ ...current, [questionId]: option }))
  }

  const answeredCount = Object.keys(answers).length

  return (
    <Shell title={selectedQuiz.title}>
      <div className="mb-6 flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{selectedQuiz.subjectName}</div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{selectedQuiz.chapter}</div>
        </div>

        <div className="flex items-center gap-3">
          <DifficultyBadge difficulty={selectedQuiz.difficulty} />
          <div className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{answeredCount}/{selectedQuiz.questions.length} answered</div>
        </div>
      </div>

      <div className="space-y-5">
        {selectedQuiz.questions.map((question, index) => (
          <QuestionCard key={question.id} question={question} index={index} selected={answers[question.id] ?? null} onSelect={(option) => handleAnswer(question.id, option)} />
        ))}
      </div>

      <div className="mt-8 flex justify-end">
        <button type="button" onClick={() => navigate('/quiz/results', { state: { answers, quiz: selectedQuiz } })} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:brightness-110">
          Submit quiz <ArrowRight size={16} />
        </button>
      </div>
    </Shell>
  )
}

function QuizResultsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { quiz?: (typeof quizBank)[number]; answers?: Record<string, string> } | null
  const quiz = state?.quiz ?? quizBank[0]
  const answers = state?.answers ?? {}

  const total = quiz.questions.length
  const correct = quiz.questions.filter((question) => answers[question.id] === question.answer).length
  const score = Math.round((correct / total) * 100)

  return (
    <Shell title="Quiz Results">
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Assessment result</div>
              <div className="mt-2 text-3xl font-bold text-slate-900">{score}% score</div>
            </div>
            <div className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">{correct}/{total} correct</div>
          </div>

          <div className="mt-6 h-3 rounded-full bg-slate-100">
            <div className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${score}%` }} />
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <ProgressCard label="Accuracy" value={`${score}%`} subtitle="Score" />
            <ProgressCard label="Target" value="82%" subtitle="Goal" />
            <ProgressCard label="Focus" value="Graphs" subtitle="Next" />
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => navigate('/dashboard')} className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500">
              Back to dashboard <ArrowRight size={16} />
            </button>
            <button type="button" onClick={() => navigate(`/quiz/${quiz.id}`)} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300">
              Retry quiz
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">AI analysis</div>
            <div className="mt-3 text-lg font-semibold text-slate-900">You’re close to mastery in graph traversal.</div>
            <p className="mt-2 text-sm leading-6 text-slate-600">Your biggest gains came from BFS and connectivity questions. Spend 15 minutes on shortest path reasoning and dynamic edge cases before your next quiz.</p>
          </div>
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Next recommended action</div>
            <div className="mt-3 rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-800">Review shortest path algorithms before Friday’s mock in DSA.</div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function FlashcardsPage() {
  return (
    <Shell title="Flashcards">
      <PageHeader eyebrow="Active recall" title="Daily recall deck" description="Flip through concept cards for quick retention and high-confidence memory reinforcement." />

      <div className="grid gap-5 lg:grid-cols-3">
        {flashcards.map((card) => (
          <Flashcard key={card.id} item={card} />
        ))}
      </div>
    </Shell>
  )
}

function AnalyticsPage() {
  return (
    <Shell title="Analytics">
      <PageHeader eyebrow="Performance" title="Learning analytics" description="Track your performance trends, speed, and syllabus coverage across the core learning funnel." />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <ProgressChart data={progressSeries} />

        <div className="space-y-4">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Core metrics</div>
            <div className="mt-4 space-y-3">
              {analyticsBreakdown.map((item) => (
                <div key={item.name}>
                  <div className="mb-1 flex items-center justify-between text-sm text-slate-700">
                    <span>{item.name}</span>
                    <span className="font-semibold">{item.value}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100">
                    <div className="h-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function WeaknessesPage() {
  return (
    <Shell title="Weaknesses">
      <PageHeader eyebrow="Focus areas" title="Chapter-wise weakness detection" description="PR•FLUX identifies low-confidence patterns and ranks the exact areas to revisit first." />

      <div className="grid gap-5 lg:grid-cols-3">
        {weaknesses.map((weakness) => (
          <WeaknessCard key={weakness.topic} weakness={weakness} />
        ))}
      </div>
    </Shell>
  )
}

function ProfilePage() {
  const profile = studentProfile

  return (
    <Shell title="Profile">
      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-indigo-600 to-violet-500 text-xl font-bold text-white">
              {profile.avatar}
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">{profile.name}</div>
              <div className="text-sm text-slate-500">{profile.major}</div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <MetricRow label="Cohort" value={profile.cohort} />
            <MetricRow label="Learning score" value={`${profile.learningScore}%`} />
            <MetricRow label="Accuracy" value={`${profile.accuracy}%`} />
            <MetricRow label="Study time" value={profile.studyTime} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm text-slate-500">Goal summary</div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <ProgressCard label="Score" value={`${profile.learningScore}%`} subtitle="Current" />
              <ProgressCard label="Streak" value={`${profile.streak} days`} subtitle="Active" />
              <ProgressCard label="Questions" value={`${profile.questionsAnswered}`} subtitle="Solved" />
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm text-slate-500">Study agreement</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">Performance snapshot</div>
              </div>
              <BadgeCheck className="text-emerald-600" size={24} />
            </div>
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
                <span>Adaptive quiz completion</span>
                <span className="font-semibold">81%</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
                <span>Revision consistency</span>
                <span className="font-semibold">92%</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
                <span>Weakness recovery</span>
                <span className="font-semibold">68%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export default App
