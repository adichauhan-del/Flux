import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BarChart2,
  BookOpen,
  BrainCircuit,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock3,
  Crown,
  Eye,
  EyeOff,
  Flame,
  FolderOpen,
  HelpCircle,
  Lightbulb,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  User,
  Zap,
} from 'lucide-react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence, type Variants } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { Live3DCanvas } from './components/auth/Live3DCanvas'
import { cn } from './lib/utils'

import { Sidebar, Topbar } from './components/layout'
import { AskFluxButton } from './components/ai/AskFluxButton'
import { AskFluxPanel } from './components/ai/AskFluxPanel'
import { SharedChatPage } from './components/ai/SharedChatPage'
import { FluxLogo } from './components/ai/FluxLogo'
import { AssessmentHubLanding } from './components/assessment/AssessmentHubLanding'
import { McqAssessmentCatalog, McqAssessmentExecution } from './components/assessment/McqAssessment'
import { VivaAssessment } from './components/assessment/VivaAssessment'
import { WrittenExamAssessment } from './components/assessment/WrittenExamAssessment'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import { ThemeProvider } from './context/ThemeContext'
import { useTheme } from './context/useTheme'
import { EditProfileModal } from './components/profile/EditProfileModal'
import { ThemePaletteSelector } from './components/settings/ThemePaletteSelector'
import { AIPersonalitySelector } from './components/settings/AIPersonalitySelector'
import { StudyBuddyFloating } from './components/buddy/StudyBuddyFloating'
import { useStudySessionTracker } from './hooks/useStudySessionTracker'
import {
  api,
  type AdaptiveQuizSubmissionResult,
  type DashboardData,
  type DashboardRecentChat,
  type FlashcardItem,
  type FullAnalyticsData,
  type NoteItem,
  type QuizItem,
  type SubjectItem,
  type UserStats,
  type ConceptWeaknessItem,
} from './lib/apiClient'
import {
  ChapterCard,
  ConceptWeaknessGraph,
  DifficultyBadge,
  Flashcard,
  NoteCard,
  PageHeader,
  ProgressCard,
  ProgressChart,
  StatCard,
  SubjectCard,
  ToastViewport,
  type ToastItem,
} from './components/reusable'
import { SubjectFilesManager } from './components/subjects/SubjectFilesManager'
import { CollegeSuitePage } from './components/college/CollegeSuitePage'
import { StudyPlannerPage } from './components/planner/StudyPlannerPage'
import { RevisionHubPage } from './components/revision/RevisionHubPage'
import { CodingTutorPage } from './components/coding/CodingTutorPage'

// -------------------------------------------------------------
// Root App Entry with AuthProvider
// -------------------------------------------------------------
export function App() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const addToast = (title: string, description: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    setToasts((current) => [...current, { id, title, description, type }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 3000)
  }

  return (
    <AuthProvider>
      <ThemeProvider>
        <Routes>
          <Route path="/login" element={<LoginPage addToast={addToast} />} />
          <Route path="/shared/chat/:shareId" element={<SharedChatPage />} />

          <Route element={<ProtectedLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/subjects" element={<SubjectsPage addToast={addToast} />} />
            <Route path="/subjects/:id" element={<SubjectDetailPage addToast={addToast} />} />
            <Route path="/notes" element={<NotesPage addToast={addToast} />} />
            <Route path="/notes/:id" element={<NoteDetailPage addToast={addToast} />} />
            <Route path="/assessment" element={<AssessmentHubPage />} />
            <Route path="/assessment/mcq" element={<McqAssessmentCatalogPage />} />
            <Route path="/assessment/mcq/:id" element={<McqAssessmentExecutionPage />} />
            <Route path="/assessment/viva" element={<VivaAssessmentPage />} />
            <Route path="/assessment/written-exam" element={<WrittenExamAssessmentPage />} />
            <Route path="/quiz" element={<Navigate to="/assessment" replace />} />
            <Route path="/quiz/results" element={<QuizResultsPage />} />
            <Route path="/quiz/note-practice" element={<NotePracticeQuizPage />} />
            <Route path="/quiz/:id" element={<McqAssessmentExecutionPage />} />
            <Route path="/flashcards" element={<FlashcardsPage addToast={addToast} />} />
            <Route path="/planner" element={<StudyPlannerPage addToast={addToast} />} />
            <Route path="/revision" element={<RevisionHubPage addToast={addToast} />} />
            <Route path="/college" element={<CollegeSuitePage addToast={addToast} />} />
            <Route path="/coding" element={<CodingTutorPage addToast={addToast} />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/weaknesses" element={<WeaknessesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>

        <ToastViewport toasts={toasts} />
      </ThemeProvider>
    </AuthProvider>
  )
}

// -------------------------------------------------------------
// Protected Route Layout with Real Firebase User Session
// -------------------------------------------------------------
function ProtectedLayout() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-mesh-glow"
        style={{ backgroundColor: 'var(--theme-page-bg)', color: 'var(--theme-text-primary)' }}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-purple-600 text-white shadow-2xl shadow-indigo-500/30 animate-pulse">
            <FluxLogo size={32} glow />
            <div className="absolute -inset-2 rounded-3xl border-2 border-indigo-400/30 animate-ping opacity-60" />
          </div>
          <div className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Connecting to student workspace...
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <div
      className="min-h-screen transition-colors duration-260 bg-mesh-glow"
      style={{ backgroundColor: 'var(--theme-page-bg)', color: 'var(--theme-text-primary)' }}
    >
      <div className="mx-auto flex max-w-[1680px]">
        <Sidebar />
        <div className="min-h-screen flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="min-h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <StudyBuddyFloating />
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

// -------------------------------------------------------------
// Real Firebase Login Page (Strictly Google Account Only)
// -------------------------------------------------------------
function LoginPage({ addToast }: { addToast: (title: string, desc: string, type?: ToastItem['type']) => void }) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, user, isConfigured } = useAuth()
  const navigate = useNavigate()

  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)

  // Google Account Selector Fallback Modal
  const [accountModalOpen, setAccountModalOpen] = useState(false)
  const [isTypingAccount, setIsTypingAccount] = useState(false)
  const [customEmail, setCustomEmail] = useState('')
  const [customName, setCustomName] = useState('')

  useEffect(() => {
    if (user) {
      navigate('/dashboard')
    }
  }, [user, navigate])

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setLoading(true)
    try {
      if (!email.trim() || !password) {
        throw new Error('Please fill in both email and password.')
      }
      await signInWithEmail(email, password)
      addToast('Welcome Back', `Signed in successfully as ${email}.`, 'success')
      navigate('/dashboard')
    } catch (err: any) {
      setAuthError(err.message || 'Failed to sign in.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignUpSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setLoading(true)
    try {
      if (!name.trim()) throw new Error('Please enter your full name.')
      if (!email.trim() || !email.includes('@')) throw new Error('Please enter a valid email address.')
      if (password.length < 6) throw new Error('Password must be at least 6 characters long.')
      if (password !== confirmPassword) throw new Error('Passwords do not match. Please re-enter.')

      await signUpWithEmail(name, email, password)
      addToast('Account Created', `Welcome to FLUX, ${name}!`, 'success')
      navigate('/dashboard')
    } catch (err: any) {
      setAuthError(err.message || 'Failed to create account.')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setLoading(true)
    try {
      if (!email.trim() || !email.includes('@')) throw new Error('Please enter a valid email address.')
      await resetPassword(email)
      setResetSent(true)
      addToast('Reset Instructions Sent', `Password reset instructions sent to ${email}.`, 'success')
    } catch (err: any) {
      setAuthError(err.message || 'Failed to send reset email.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignInClick = async () => {
    setAuthError(null)
    if (isConfigured) {
      setLoading(true)
      try {
        await signInWithGoogle()
        addToast('Authenticated with Google', 'Welcome to your verified study workspace.', 'success')
        navigate('/dashboard')
      } catch (err: any) {
        console.error('Google Auth Error:', err)
        if (err.code === 'auth/popup-closed-by-user') {
          setAuthError('Sign-in was cancelled. Please select your Google account to proceed.')
        } else {
          setAuthError(err.message || 'Google authentication failed.')
        }
      } finally {
        setLoading(false)
      }
    } else {
      setAccountModalOpen(true)
    }
  }

  const handleSelectAccount = async (acctEmail: string, acctName: string) => {
    setLoading(true)
    setAuthError(null)
    try {
      if (!acctEmail.toLowerCase().trim().endsWith('@gmail.com') && !acctEmail.toLowerCase().trim().endsWith('@google.com')) {
        throw new Error('Only genuine Google/Gmail (@gmail.com) accounts are permitted.')
      }
      await signInWithGoogle({ email: acctEmail.trim(), name: acctName.trim() })
      setAccountModalOpen(false)
      addToast('Authenticated with Google', `Signed in as ${acctEmail}.`, 'success')
      navigate('/dashboard')
    } catch (err: any) {
      setAuthError(err.message || 'Authentication error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#070913] p-4 sm:p-6 overflow-hidden">
      {/* Background Ambient Glowing Orbs for Glassmorphism Refraction */}
      <div className="absolute top-[-10%] left-[-10%] w-[550px] h-[550px] rounded-full bg-indigo-600/25 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[550px] h-[550px] rounded-full bg-violet-600/25 blur-[140px] pointer-events-none" />
      <div className="absolute top-[35%] left-[25%] w-[380px] h-[380px] rounded-full bg-cyan-500/15 blur-[120px] pointer-events-none" />

      {/* Main Glassmorphic Login Container */}
      <div className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-[36px] border border-white/20 bg-white/[0.04] backdrop-blur-3xl shadow-[0_25px_90px_rgba(0,0,0,0.7)] lg:grid-cols-[0.95fr_1.05fr]">
        {/* Left Box: ONLY Web Name at Top & Full Live 3D Background */}
        <div className="relative flex flex-col justify-between p-8 sm:p-10 min-h-[360px] lg:min-h-[600px] bg-slate-950/70 border-b lg:border-b-0 lg:border-r border-white/10 overflow-hidden">
          {/* Live 3D Interactive Canvas */}
          <Live3DCanvas className="absolute inset-0 z-0" />

          {/* Vignette Overlay for Depth */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40 pointer-events-none z-1" />

          {/* Web Name at Top ONLY */}
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 shadow-lg shadow-indigo-500/50 border border-white/25">
                <FluxLogo size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-md">
                  FLUX
                </h1>
                <span className="block text-[10px] font-bold uppercase tracking-[0.25em] text-indigo-200/90">
                  AI Learning Engine
                </span>
              </div>
            </div>
          </div>

          {/* Clean ambient indicator at bottom */}
          <div className="relative z-10 flex items-center gap-2 text-[11px] font-semibold text-indigo-300/70">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Interactive 3D Study Space</span>
          </div>
        </div>

        {/* Right Box: Glassmorphism Login Panel */}
        <div className="relative z-10 flex flex-col justify-center p-6 sm:p-10 md:p-12 backdrop-blur-2xl bg-black/35 lg:bg-slate-950/30 text-white">
          {/* Mode Switcher Tabs */}
          <div className="flex rounded-2xl bg-white/[0.08] p-1 border border-white/15 mb-6 backdrop-blur-md">
            <button
              type="button"
              onClick={() => { setAuthMode('signin'); setAuthError(null); setResetSent(false); }}
              className={cn(
                'flex-1 rounded-xl py-2 text-xs font-bold transition duration-200 cursor-pointer',
                authMode === 'signin'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setAuthError(null); setResetSent(false); }}
              className={cn(
                'flex-1 rounded-xl py-2 text-xs font-bold transition duration-200 cursor-pointer',
                authMode === 'signup'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              )}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('forgot'); setAuthError(null); }}
              className={cn(
                'flex-1 rounded-xl py-2 text-xs font-bold transition duration-200 cursor-pointer',
                authMode === 'forgot'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              )}
            >
              Forgot
            </button>
          </div>

          {/* Error Banner */}
          {authError && (
            <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/15 p-3.5 text-xs text-rose-200 leading-relaxed backdrop-blur-md flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 text-rose-400 mt-0.5" />
              <div>{authError}</div>
            </div>
          )}

          {/* ----------------- MODE 1: SIGN IN ----------------- */}
          {authMode === 'signin' && (
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Student Sign-In
              </h2>
              <p className="mt-1.5 text-xs text-indigo-200/80">
                Enter your credentials to access your adaptive study hub.
              </p>

              <form onSubmit={handleSignInSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="student@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-3 pl-11 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white/[0.12] focus:outline-none transition backdrop-blur-md"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => { setAuthMode('forgot'); setAuthError(null); }}
                      className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-3 pl-11 pr-11 text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white/[0.12] focus:outline-none transition backdrop-blur-md"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 active:scale-[0.98] transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Signing In...
                    </>
                  ) : (
                    <>
                      <span>Sign In to Study Hub</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">or</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {/* Google 1-Click Auth */}
              <button
                type="button"
                onClick={handleGoogleSignInClick}
                disabled={loading}
                className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.07] py-3 px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-white/[0.14] hover:border-white/25 active:scale-[0.98] transition cursor-pointer backdrop-blur-md"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          )}

          {/* ----------------- MODE 2: SIGN UP ----------------- */}
          {authMode === 'signup' && (
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Create Account
              </h2>
              <p className="mt-1.5 text-xs text-indigo-200/80">
                Join FLUX to start adaptive AI study sessions.
              </p>

              <form onSubmit={handleSignUpSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Alex Morgan"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-2.5 pl-11 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white/[0.12] focus:outline-none transition backdrop-blur-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="alex@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-2.5 pl-11 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white/[0.12] focus:outline-none transition backdrop-blur-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Min 6 chars"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-2.5 pl-10 pr-9 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white/[0.12] focus:outline-none transition backdrop-blur-md"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Repeat password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white/[0.12] focus:outline-none transition backdrop-blur-md"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 w-full rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 active:scale-[0.98] transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Creating Account...
                    </>
                  ) : (
                    <>
                      <span>Create Student Account</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">or</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {/* Google 1-Click Auth */}
              <button
                type="button"
                onClick={handleGoogleSignInClick}
                disabled={loading}
                className="mt-3 flex w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.07] py-2.5 px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-white/[0.14] hover:border-white/25 active:scale-[0.98] transition cursor-pointer backdrop-blur-md"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Sign Up with Google</span>
              </button>
            </div>
          )}

          {/* ----------------- MODE 3: FORGOT PASSWORD ----------------- */}
          {authMode === 'forgot' && (
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Reset Password
              </h2>
              <p className="mt-1.5 text-xs text-indigo-200/80">
                Enter your registered email address and we'll send you recovery instructions.
              </p>

              {resetSent ? (
                <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-5 text-emerald-200 text-xs sm:text-sm backdrop-blur-md">
                  <div className="flex items-center gap-2 font-bold text-emerald-300 text-sm mb-1.5">
                    <CheckCircle2 size={18} /> Reset Instructions Dispatched
                  </div>
                  <p className="leading-relaxed">
                    We've sent a password reset link to <strong className="text-white underline">{email}</strong>. Please check your inbox and spam folder.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('signin'); setResetSent(false); }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/30 hover:bg-emerald-500/40 border border-emerald-400/40 px-4 py-2 text-xs font-bold text-white transition"
                  >
                    Back to Sign In ➔
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Your Registered Email
                    </label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="student@university.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-3 pl-11 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white/[0.12] focus:outline-none transition backdrop-blur-md"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 active:scale-[0.98] transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Sending Link...
                      </>
                    ) : (
                      <>
                        <span>Send Password Reset Link</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => { setAuthMode('signin'); setAuthError(null); }}
                      className="text-xs font-semibold text-slate-400 hover:text-white transition"
                    >
                      ← Remembered your password? Sign in
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Google Account Selector Dialog */}
      {accountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-[28px] border border-white/20 bg-slate-900/95 p-6 shadow-2xl text-white backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="text-center">
              <svg className="mx-auto h-7 w-7" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <h3 className="mt-3 text-lg font-bold text-white">Choose an account</h3>
              <p className="text-xs text-slate-400 mt-0.5">to continue to FLUX</p>
            </div>

            <div className="mt-5 space-y-2 border-y border-white/10 py-3">
              <button
                type="button"
                onClick={() => handleSelectAccount('vishaljais0108@gmail.com', 'Vishal')}
                className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-white/10 active:bg-white/15"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-xs">
                  V
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">Vishal</div>
                  <div className="text-[11px] text-slate-400 truncate">vishaljais0108@gmail.com</div>
                </div>
              </button>

              {!isTypingAccount ? (
                <button
                  type="button"
                  onClick={() => setIsTypingAccount(true)}
                  className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left text-xs font-semibold text-slate-300 transition hover:bg-white/10"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-slate-300">
                    <Plus size={16} />
                  </div>
                  <span>Use another Google account</span>
                </button>
              ) : (
                <div className="mt-2 space-y-2 rounded-2xl bg-white/5 p-3 border border-white/10">
                  <input
                    type="text"
                    placeholder="Your Name (optional)"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                  />
                  <input
                    type="email"
                    placeholder="name@gmail.com"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                  />
                  <button
                    type="button"
                    onClick={() => handleSelectAccount(customEmail, customName || customEmail.split('@')[0])}
                    className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                  >
                    Confirm Gmail Account
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setAccountModalOpen(false)
                  setIsTypingAccount(false)
                }}
                className="rounded-xl px-4 py-1.5 text-xs font-semibold text-slate-400 hover:bg-white/10"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}



// -------------------------------------------------------------
function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return 'Recently'
  try {
    const time = new Date(dateStr).getTime()
    const now = Date.now()
    const diffSec = Math.max(0, Math.floor((now - time) / 1000))
    if (diffSec < 60) return 'Just now'
    const diffMin = Math.floor(diffSec / 60)
    if (diffMin < 60) return `${diffMin}m ago`
    const diffHours = Math.floor(diffMin / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays}d ago`
    return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  } catch {
    return 'Recently'
  }
}

// -------------------------------------------------------------
// Live Dashboard Page (100% Real SQLite Computations & Zero Mock Data)
// -------------------------------------------------------------
function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [isAiOpen, setIsAiOpen] = useState(false)
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null)

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  const reloadDashboard = () => {
    setLoading(true)
    api.getDashboardData()
      .then((data) => setDashboardData(data))
      .catch((err) => console.warn('Dashboard fetch error:', err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    let active = true
    api.getDashboardData()
      .then((data) => {
        if (active) setDashboardData(data)
      })
      .catch((err) => console.warn('Dashboard fetch error:', err))
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const firstName = user?.displayName ? user.displayName.split(' ')[0] : 'Scholar'
  const stats = dashboardData?.stats || {
    learningScore: 0,
    streak: 0,
    questionsAnswered: 0,
    accuracy: 0,
    studyTime: '0m',
    deltas: {
      learningScore: '+0%',
      streak: '0 days',
      questionsAnswered: '0',
      accuracy: '0%',
      studyTime: '0m',
    },
  }

  const studyPlan = dashboardData?.studyPlan || {
    highYield: {
      title: 'No Course Content Enrolled',
      subject: 'Add a Subject',
      chapterId: '',
      quizId: '',
      description: 'Upload a syllabus or create a note to generate your personalized high-yield plan.',
      hasSyllabus: false,
    },
    recallDeck: {
      title: 'No Flashcard Decks Due',
      subject: 'Quick Recall',
      dueCount: 0,
      description: 'Flip flashcards or generate notes to auto-generate spaced repetition decks.',
      hasDueCards: false,
    },
  }

  const recentChats: DashboardRecentChat[] = dashboardData?.recentChats || []

  const handleOpenChat = (chatId?: string) => {
    setSelectedChatId(chatId || null)
    setIsAiOpen(true)
  }

  // Stagger Motion Variants
  const staggerContainer: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.05,
      },
    },
  }

  const staggerItem: Variants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.38,
        ease: 'easeOut',
      },
    },
  }

  return (
    <Shell title="Dashboard">
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Hero Banner with Ask Flux Trigger (The ONE Bold Y2K Moment) */}
        <motion.div
          variants={staggerItem}
          className="relative overflow-hidden flex flex-col gap-5 rounded-[28px] border border-white/20 bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-500 p-6 sm:p-7 text-white shadow-xl shadow-indigo-500/20 lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Specular Ambient Glow Overlays */}
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-16 -bottom-16 h-60 w-60 rounded-full bg-indigo-300/20 blur-2xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-2 text-indigo-100 font-semibold text-xs tracking-y2k">
              <FluxLogo size={18} glow /> Ask Flux AI Study Assistant
            </div>
            <h2 className="mt-3 text-3xl sm:text-4xl font-serif font-bold tracking-tight text-white drop-shadow-xs">
              Welcome back, {firstName}.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100/95 font-medium tracking-y2k">
              Ready to accelerate your learning? Ask Flux to break down tough lecture concepts, solve tricky problems, or craft an exam cheat-sheet in seconds!
            </p>
          </div>
          <div className="relative z-10 flex items-center shrink-0">
            <AskFluxButton onClick={() => handleOpenChat()} />
          </div>
        </motion.div>

        {/* Hairline Divider */}
        <div className="hairline-divider" />

        {/* Real Dynamic Stats Grid — Exactly 4 Evenly Spaced Cards (Zero Mock) */}
        {loading ? (
          <motion.div variants={staggerItem} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="glass-stat-card h-28 rounded-3xl p-4 flex flex-col justify-between overflow-hidden">
                <div className="h-4 w-24 rounded-lg skeleton-shimmer" />
                <div className="h-8 w-20 rounded-lg skeleton-shimmer" />
              </div>
            ))}
          </motion.div>
        ) : (
          <motion.div variants={staggerItem} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Overall learning score"
              value={`${stats.learningScore}%`}
              delta={stats.deltas?.learningScore || '+0%'}
              tone="indigo"
              icon={TrendingUp}
            />
            <StatCard
              label="Study streak"
              value={`${stats.streak} days`}
              delta={stats.deltas?.streak || '0 days'}
              tone="emerald"
              icon={Flame}
            />
            <StatCard
              label="Accuracy"
              value={`${stats.accuracy}%`}
              delta={stats.deltas?.accuracy || '0%'}
              tone="sky"
              icon={Target}
            />
            <StatCard
              label="Study time"
              value={stats.studyTime}
              delta={stats.deltas?.studyTime || '0m'}
              tone="amber"
              icon={Clock3}
            />
          </motion.div>
        )}

        {/* Hairline Divider */}
        <div className="hairline-divider" />

        {/* Main Grid: Asymmetric Editorial Layout: Wide primary content column (~75 char max) + pull-quote recommendations */}
        <motion.div variants={staggerItem} className="grid gap-6 xl:grid-cols-[1.5fr_1fr] items-start">
          {/* Left Column: Recent Tabs Section */}
          <div className="glass-stat-card rounded-[28px] p-5 sm:p-6 flex flex-col justify-between max-w-3xl">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white">Recent tabs</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tracking-y2k">Jump back into your recent conversations.</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenChat()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition cursor-pointer tracking-y2k"
                >
                  <span>View all</span>
                  <ChevronRight size={14} />
                </button>
              </div>

              {loading ? (
                <div className="mt-4 space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-center gap-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-3.5">
                      <div className="h-9 w-9 rounded-xl skeleton-shimmer shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3.5 w-1/3 rounded-lg skeleton-shimmer" />
                        <div className="h-3 w-2/3 rounded-lg skeleton-shimmer" />
                      </div>
                      <div className="h-3 w-12 rounded-lg skeleton-shimmer shrink-0" />
                    </div>
                  ))}
                </div>
              ) : recentChats.length === 0 ? (
                <div className="mt-5 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 bg-white/40 dark:bg-slate-800/30 p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 shadow-2xs">
                    <MessageSquare size={22} />
                  </div>
                  <h4 className="mt-3 text-sm font-bold text-slate-900 dark:text-white tracking-y2k">No recent conversations yet</h4>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto tracking-y2k">
                    Ask Flux anything to get started — your recent conversations will show up here.
                  </p>
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleOpenChat()}
                      className="btn-fill-sweep inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-sm active:scale-95 cursor-pointer tracking-y2k"
                    >
                      <FluxLogo size={14} glow />
                      <span>Start Conversation with Flux</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-100 dark:divide-white/5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-slate-800/20 overflow-hidden">
                  {recentChats.map((chat) => (
                    <button
                      key={chat.id}
                      type="button"
                      onClick={() => handleOpenChat(chat.id)}
                      className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left rounded-xl transition-all duration-200 hover:bg-white dark:hover:bg-slate-800/90 hover:-translate-y-0.5 hover:shadow-xs hover:border-indigo-400/50 active:scale-[0.99] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 shadow-2xs group-hover:border-indigo-400 group-hover:text-indigo-600 text-slate-500 transition-colors">
                          <MessageSquare size={16} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 transition-colors tracking-y2k">
                            {chat.title || 'Untitled Conversation'}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 max-w-md tracking-y2k">
                            {chat.last_message || 'Click to continue conversation...'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-medium text-slate-400 tracking-y2k">
                          {formatRelativeTime(chat.updated_at)}
                        </span>
                        <ChevronRight size={14} className="text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Smart Study Plan (Grounded in Real Data with Editorial Pull-Quote Treatment) */}
          <div className="space-y-6">
            <div className="glass-stat-card rounded-[28px] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs tracking-y2k text-slate-500 dark:text-slate-400 font-medium">Adaptive coaching</p>
                  <h3 className="mt-1 text-xl font-serif font-bold text-slate-900 dark:text-white">Smart Study Plan</h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/assessment')}
                  className="btn-fill-sweep rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-slate-200/80 dark:border-white/10 px-3.5 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-white active:scale-95 transition-all cursor-pointer tracking-y2k"
                >
                  Start Assessment
                </button>
              </div>

              <div className="mt-6 space-y-6">
                {/* High Yield Topic - Editorial Pull-Quote */}
                <div className="editorial-pull-quote pl-4 py-1 space-y-2">
                  <div className="text-xs font-semibold tracking-y2k text-indigo-700 dark:text-indigo-400">High-Yield Priority Topic</div>
                  <div className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug">{studyPlan.highYield.title}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-prose tracking-y2k">{studyPlan.highYield.description}</p>
                  <button
                    type="button"
                    onClick={() => navigate(studyPlan.highYield.quizId ? `/assessment/mcq/${studyPlan.highYield.quizId}` : '/assessment/mcq')}
                    className="btn-fill-sweep mt-2 inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/60 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:text-white active:scale-95 transition-all cursor-pointer tracking-y2k"
                  >
                    <span>Practice {studyPlan.highYield.subject} Assessment</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="hairline-divider" />

                {/* Recall Deck - Editorial Pull-Quote */}
                <div className="editorial-pull-quote pl-4 py-1 space-y-2">
                  <div className="text-xs font-semibold tracking-y2k text-violet-700 dark:text-violet-400">Spaced Recall Deck</div>
                  <div className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug">{studyPlan.recallDeck.title}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-prose tracking-y2k">{studyPlan.recallDeck.description}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/flashcards')}
                    className="btn-fill-sweep mt-2 inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/60 px-3.5 py-1.5 text-xs font-bold text-violet-700 dark:text-violet-300 hover:text-white active:scale-95 transition-all cursor-pointer tracking-y2k"
                  >
                    <span>Flip Flashcards</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

        <AskFluxPanel
          isOpen={isAiOpen}
          onClose={() => {
            setIsAiOpen(false)
            setSelectedChatId(null)
            reloadDashboard()
          }}
          initialChatId={selectedChatId}
        />
    </Shell>
  )
}

// -------------------------------------------------------------
// Subjects Page & Add Course Modal
// -------------------------------------------------------------
// -------------------------------------------------------------
// Subjects Page & Add Course Modal with Gemini Syllabus Extraction
// -------------------------------------------------------------
function SubjectsPage({ addToast }: { addToast: (title: string, desc: string, type?: ToastItem['type']) => void }) {
  const navigate = useNavigate()
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [loading, setLoading] = useState(true)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'manual' | 'ai'>('manual')

  // Manual Form State
  const [newName, setNewName] = useState('')
  const [newCode, setNewCode] = useState('')
  const [newExamDate, setNewExamDate] = useState('')
  const [newChapters, setNewChapters] = useState('Processes & Threads, CPU Scheduling, Virtual Memory')

  // AI Extraction State
  const [syllabusText, setSyllabusText] = useState('')
  const [syllabusFile, setSyllabusFile] = useState<File | null>(null)
  const [extracting, setExtracting] = useState(false)

  useEffect(() => {
    let active = true
    api.getSubjects()
      .then((data) => {
        if (active) setSubjects(data)
      })
      .catch((err) => console.warn(err))
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleAddSubjectManual = async (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim() || !newCode.trim()) return

    const parsedChapters = newChapters
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .map((name) => ({ name, syllabusWeight: 2.0 }))

    try {
      const created = await api.createSubject({
        name: newName,
        code: newCode.toUpperCase(),
        accent: 'indigo',
        nextExamDate: newExamDate.trim() || null,
        chapters: parsedChapters.length > 0 ? parsedChapters : undefined,
      })
      setSubjects((prev) => [...prev, created])
      setNewName('')
      setNewCode('')
      setNewExamDate('')
      setAddModalOpen(false)
      addToast('Course Added', `${created.name} added to your curriculum.`, 'success')
    } catch {
      addToast('Error', 'Could not add course.', 'warning')
    }
  }

  const handleExtractSyllabus = async (e: FormEvent) => {
    e.preventDefault()
    if (!syllabusText.trim() && !syllabusFile) {
      alert('Please paste syllabus text or choose a syllabus file (.pdf/.docx/.txt)')
      return
    }

    setExtracting(true)
    try {
      const created = await api.extractSyllabus({
        text: syllabusText.trim() || undefined,
        file: syllabusFile || undefined,
      })
      setSubjects((prev) => [...prev, created])
      setSyllabusText('')
      setSyllabusFile(null)
      setAddModalOpen(false)
      addToast('Syllabus Extracted!', `${created.name} (${created.code}) created with ${created.chapters.length} chapters.`, 'success')
    } catch (err: any) {
      alert(err.message || 'Failed to extract syllabus. Please try pasting raw text.')
    } finally {
      setExtracting(false)
    }
  }

  return (
    <Shell title="My Subjects">
      <PageHeader
        eyebrow="Subject overview"
        title="Study roadmap"
        description="Track each course, chapter momentum, and next recommended revision window."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-95 transition"
            >
              <Plus size={16} />
              <span>Add Course</span>
            </button>
          </div>
        }
      />

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-2">
            <BookOpen size={28} />
          </div>
          <h3 className="mt-2 text-lg font-bold text-slate-900">Add your first course to get started</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Add a course manually or auto-extract your university syllabus with Gemini AI to track progress, chapters, and raw study materials.
          </p>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Add Course</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {subjects.map((subject, idx) => (
            <div key={subject.id} className="animate-card-enter" style={{ animationDelay: `${idx * 60}ms` }}>
              <SubjectCard
                subject={subject}
                onSelect={(id) => navigate(`/subjects/${id}`)}
              onChapterClick={(chapter) => {
                navigate('/quiz', { state: { selectedChapterId: chapter.id, autoStart: true } })
              }}
              onDelete={async (_e, sub) => {
                if (window.confirm(`Are you sure you want to permanently delete ${sub.name} (${sub.code}) and all its chapters, files, and study records?`)) {
                  try {
                    await api.deleteSubject(sub.id)
                    setSubjects((prev) => prev.filter((s) => s.id !== sub.id))
                    addToast('Course Removed', `${sub.name} deleted successfully.`, 'info')
                  } catch (err: any) {
                    alert(err.message || 'Failed to delete course')
                  }
                }
              }}
              onEditExamDate={async (_e, sub) => {
                const input = prompt(
                  `Enter next exam date for ${sub.name} (e.g. 18 Oct, 25 Nov, or leave empty to clear):`,
                  sub.nextExam || '',
                )
                if (input !== null) {
                  try {
                    const updated = await api.updateSubjectExamDate(sub.id, input.trim() || null)
                    setSubjects((prev) => prev.map((s) => (s.id === sub.id ? updated : s)))
                    addToast('Exam Date Saved', `Updated exam schedule for ${sub.name}.`, 'success')
                  } catch (err: any) {
                    alert(err.message || 'Failed to update exam date')
                  }
                }
              }}
            />
            </div>
          ))}
        </div>
      )}

      {/* Add Course Modal with Gemini Syllabus Extraction */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add University Course</h3>
                <p className="text-xs text-slate-500">Track syllabus chapters, exam date, and quiz performance.</p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="mt-4 flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('manual')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  activeTab === 'manual' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Manual Entry
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  activeTab === 'ai' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles size={13} className="text-indigo-600" />
                <span>Auto-Extract Syllabus (AI)</span>
              </button>
            </div>

            {activeTab === 'manual' ? (
              <form onSubmit={handleAddSubjectManual} className="mt-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Course Name</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Distributed Systems"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Course Code</label>
                    <input
                      type="text"
                      required
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      placeholder="e.g. CS401"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Next Exam Date (optional)</label>
                    <input
                      type="text"
                      value={newExamDate}
                      onChange={(e) => setNewExamDate(e.target.value)}
                      placeholder="e.g. 18 Oct"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Chapters / Modules (comma-separated)</label>
                  <textarea
                    rows={2}
                    value={newChapters}
                    onChange={(e) => setNewChapters(e.target.value)}
                    placeholder="Processes, CPU Scheduling, Virtual Memory, Deadlocks"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    Create Course
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleExtractSyllabus} className="mt-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Upload Syllabus Document (.pdf, .docx, .txt)</label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={(e) => setSyllabusFile(e.target.files?.[0] || null)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700"
                  />
                </div>

                <div className="text-center text-xs text-slate-400 font-semibold">— OR PASTE TEXT BELOW —</div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Syllabus / Course Outline Text</label>
                  <textarea
                    rows={4}
                    value={syllabusText}
                    onChange={(e) => setSyllabusText(e.target.value)}
                    placeholder="Paste your course outline, lecture list, or grading syllabus here. Gemini will auto-extract modules and syllabus exam weights..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={extracting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-110 active:scale-95 transition disabled:opacity-50"
                  >
                    {extracting ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                    <span>{extracting ? 'Gemini Extracting...' : 'Auto-Extract with Gemini'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </Shell>
  )
}

// -------------------------------------------------------------
// Subject Detail Page
// -------------------------------------------------------------
function SubjectDetailPage({ addToast }: { addToast: (title: string, desc: string, type?: ToastItem['type']) => void }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [subject, setSubject] = useState<SubjectItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'roadmap' | 'files'>('roadmap')

  // Ask Flux context integration
  const [isAiOpen, setIsAiOpen] = useState(false)
  const [aiPrompt, setAiPrompt] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    api.getSubject(id)
      .then((data) => setSubject(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <Shell title="Loading Course...">
        <div className="flex justify-center py-20">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      </Shell>
    )
  }

  if (!subject) {
    return (
      <Shell title="Course Not Found">
        <div className="text-center py-12">
          <p className="text-slate-500">Subject does not exist.</p>
          <button onClick={() => navigate('/subjects')} className="mt-3 rounded-full bg-indigo-600 px-4 py-2 text-xs text-white">Back to subjects</button>
        </div>
      </Shell>
    )
  }

  return (
    <Shell title={subject.name}>
      <PageHeader
        eyebrow={subject.code}
        title={subject.name}
        description="Adaptive guidance, chapter review flow, and personal study files library."
        action={
          <button
            type="button"
            onClick={() => navigate('/quiz')}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 shadow-sm transition cursor-pointer"
          >
            Take quiz <ArrowRight size={14} />
          </button>
        }
      />

      {/* Tabs Navigation: Roadmap vs Personal Files */}
      <div className="mb-6 flex rounded-2xl bg-slate-100 p-1.5 max-w-md border border-slate-200/80">
        <button
          type="button"
          onClick={() => setActiveTab('roadmap')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition cursor-pointer',
            activeTab === 'roadmap'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <BookOpen size={14} />
          <span>Roadmap & Chapters</span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[10px] font-extrabold',
              activeTab === 'roadmap' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-200 text-slate-600'
            )}
          >
            {subject.chapters.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('files')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition cursor-pointer',
            activeTab === 'files'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <FolderOpen size={14} />
          <span>Personal Files & AI</span>
        </button>
      </div>

      {activeTab === 'roadmap' ? (
        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-4">
            {subject.chapters.map((chapter) => (
              <ChapterCard
                key={chapter.id}
                chapter={chapter}
                onOpen={() => navigate('/quiz', { state: { selectedChapterId: chapter.id, autoStart: true } })}
              />
            ))}
          </div>

          <div className="space-y-4">
            <ProgressCard label="Course Mastery" value={`${subject.progress}%`} subtitle="Calculated from chapter quizzes" />
            <ProgressCard label="Subject Streak" value={`${subject.streak} days`} subtitle="Active daily study" />
            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Next exam</div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {subject.nextExam || 'Not scheduled'}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const input = prompt('Enter next exam date (e.g. 18 Oct, 25 Nov):', subject.nextExam || '')
                  if (input !== null) {
                    const updated = await api.updateSubjectExamDate(subject.id, input.trim() || null)
                    setSubject(updated)
                  }
                }}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline"
              >
                {subject.nextExam ? 'Change exam date' : '+ Set exam date'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <SubjectFilesManager
          subjectId={subject.id}
          subjectName={subject.name}
          chapters={subject.chapters.map((c) => ({ id: c.id, title: c.title }))}
          onAskFlux={(contextPrompt) => {
            setAiPrompt(contextPrompt)
            setIsAiOpen(true)
          }}
          addToast={addToast}
        />
      )}

      {/* Ask Flux Panel with Preloaded File Context */}
      <AskFluxPanel
        isOpen={isAiOpen}
        onClose={() => {
          setIsAiOpen(false)
          setAiPrompt(null)
        }}
        initialPrompt={aiPrompt}
      />
    </Shell>
  )
}

// -------------------------------------------------------------
// Smart Notes Page with Multi-Input Gemini Generation & Search
// -------------------------------------------------------------
function NotesPage({ addToast }: { addToast: (title: string, desc: string, type?: ToastItem['type']) => void }) {
  const navigate = useNavigate()
  const [notes, setNotes] = useState<NoteItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Create Note Form State
  const [topic, setTopic] = useState('')
  const [subject, setSubject] = useState('')
  const [attachedFile, setAttachedFile] = useState<File | null>(null)
  const [webUrl, setWebUrl] = useState('')
  const [voiceFile, setVoiceFile] = useState<File | null>(null)
  const [additionalText, setAdditionalText] = useState('')
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    let isMounted = true
    api.getNotes()
      .then((d) => {
        if (isMounted) setNotes(d)
      })
      .catch((e) => console.warn(e))
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  const handleGenerateAiNote = async (e: FormEvent) => {
    e.preventDefault()
    if (!topic.trim() && !additionalText.trim() && !attachedFile && !voiceFile && !webUrl.trim()) {
      addToast('Input Required', 'Please enter a topic, text, or attach a document/URL/voice recording.', 'warning')
      return
    }

    setGenerating(true)
    try {
      const formData = new FormData()
      formData.append('topic', topic.trim() || 'Core Lecture Notes')
      formData.append('subjectHint', subject.trim())
      if (additionalText.trim()) formData.append('text', additionalText.trim())
      if (webUrl.trim()) formData.append('url', webUrl.trim())
      if (attachedFile) formData.append('files', attachedFile)
      if (voiceFile) formData.append('voice_note', voiceFile)

      const result = await api.generateStructuredNote(formData)
      if (result?.note) {
        setNotes((prev) => [result.note, ...prev])
        setIsDialogOpen(false)
        setTopic('')
        setSubject('')
        setAdditionalText('')
        setWebUrl('')
        setAttachedFile(null)
        setVoiceFile(null)
        addToast('Smart Note Generated!', `"${result.note.title}" created with summary & tags.`, 'success')
      }
    } catch (err: any) {
      addToast('Generation Failed', err.message || 'Failed to generate study note. Please try again.', 'warning')
      // Modal stays open on error
    } finally {
      setGenerating(false)
    }
  }


  const filteredNotes = notes.filter((n) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      n.title.toLowerCase().includes(q) ||
      n.summary.toLowerCase().includes(q) ||
      n.subjectName.toLowerCase().includes(q) ||
      n.chapter.toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q))
    )
  })

  return (
    <Shell title="Smart Notes">
      <PageHeader
        eyebrow="AI-generated & student notes"
        title="Your study notes"
        description="Structured study notes with automated read-time, chapter tagging, and active recall integration."
        action={
          <button
            type="button"
            onClick={() => setIsDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 active:scale-95 transition"
          >
            <Plus size={16} />
            <span>Create New Note</span>
          </button>
        }
      />

      {/* Search Bar & Filter */}
      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
        <Search size={18} className="text-slate-400 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search notes by title, keyword, subject, or tag chips..."
          className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs text-slate-400 hover:text-slate-600"
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <BookOpen size={28} />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            {searchQuery ? 'No notes matched your search' : 'No Study Notes Found'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery
              ? 'Try searching with a different term or keyword.'
              : 'Upload a lecture slide, document, or audio note to have Gemini generate structured notes.'}
          </p>
          <button
            type="button"
            onClick={() => setIsDialogOpen(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-sm transition"
          >
            <Plus size={15} />
            <span>Create New Note</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredNotes.map((note, idx) => (
            <div key={note.id} className="animate-card-enter" style={{ animationDelay: `${idx * 60}ms` }}>
              <NoteCard note={note} onOpen={(id) => navigate(`/notes/${id}`)} />
            </div>
          ))}
        </div>
      )}

      {/* Multi-Input Create Note Modal */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Create Smart Study Note</h3>
                <p className="text-xs text-slate-500">Gemini AI generates real, structured notes from your topic and attachments.</p>
              </div>
              <button
                type="button"
                onClick={() => !generating && setIsDialogOpen(false)}
                disabled={generating}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 disabled:opacity-30"
              >
                ✕
              </button>
            </div>

            {generating ? (
              <div className="py-8 space-y-4 text-center animate-in fade-in duration-200">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-lg animate-pulse-glow">
                  <Sparkles size={26} className="animate-spin" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">Synthesizing Smart Study Note...</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">Gemini AI is analyzing concepts, structuring takeaways, and crafting self-test recall questions.</p>
                </div>
                <div className="w-full max-w-xs mx-auto h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 animate-pulse w-4/5 rounded-full" />
                </div>
              </div>
            ) : (
              <>
                <div className="mt-3 mb-1 flex items-center gap-2 rounded-xl bg-indigo-50 border border-indigo-100 px-3 py-2">
                  <Sparkles size={14} className="text-indigo-600 shrink-0" />
                  <p className="text-xs text-indigo-800 font-medium">Gemini AI Generator — type a topic and optionally attach a doc, audio, or URL for grounded notes.</p>
                </div>

                <form onSubmit={handleGenerateAiNote} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-700">Topic or Concept Prompt <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Belady Anomaly and LRU Paging Mechanics"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Academic Subject <span className="text-slate-400 font-normal">(type freely — e.g. Operating Systems)</span></label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Operating Systems, DBMS, Data Structures..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Attach Document (PDF, DOCX, TXT, Image)</label>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.txt,image/*"
                  onChange={(e) => setAttachedFile(e.target.files?.[0] || null)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Attach Voice Note / Lecture Audio (.mp3, .wav, .m4a)</label>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setVoiceFile(e.target.files?.[0] || null)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Resource URL (Optional)</label>
                <input
                  type="url"
                  value={webUrl}
                  onChange={(e) => setWebUrl(e.target.value)}
                  placeholder="https://en.wikipedia.org/wiki/..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Lecture Highlights or Additional Context</label>
                <textarea
                  rows={3}
                  value={additionalText}
                  onChange={(e) => setAdditionalText(e.target.value)}
                  placeholder="Paste rough notes, formulas, or specific professor focus areas..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDialogOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-bold text-white hover:brightness-110 shadow-sm disabled:opacity-50"
                >
                  {generating ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Generating with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} />
                      <span>Generate Note with Gemini</span>
                    </>
                  )}
                </button>
              </div>
            </form>
            </>
            )}
          </div>
        </div>
      )}
    </Shell>
  )
}

// -------------------------------------------------------------
// Note Detail Page with Flashcard Generation & Deletion
// -------------------------------------------------------------
function NoteDetailPage({ addToast }: { addToast: (title: string, desc: string, type?: ToastItem['type']) => void }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [note, setNote] = useState<NoteItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [generatingCards, setGeneratingCards] = useState(false)

  // Track active study session duration on Smart Notes page
  useStudySessionTracker('notes', note?.subjectId)

  useEffect(() => {
    if (!id) return
    api.getNotes()
      .then((list) => {
        const found = list.find((n) => n.id === id)
        setNote(found || list[0] || null)
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleGenerateFlashcards = async () => {
    if (!note) return
    setGeneratingCards(true)
    try {
      const res = await api.generateFlashcardsFromNote(note.id)
      addToast('Flashcards Created!', `Generated ${res.count} active recall cards from "${note.title}".`, 'success')
      navigate('/flashcards')
    } catch {
      addToast('Error', 'Failed to generate flashcards.', 'warning')
    } finally {
      setGeneratingCards(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    const confirmed = window.confirm(`Delete "${note?.title}"? This cannot be undone.`)
    if (!confirmed) return
    try {
      await api.deleteNote(id)
      addToast('Note Deleted', 'The note was permanently removed.', 'info')
      navigate('/notes')
    } catch {
      addToast('Error', 'Failed to delete note. Please try again.', 'warning')
    }
  }

  if (loading) {
    return (
      <Shell title="Loading Note...">
        <div className="flex justify-center py-20">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      </Shell>
    )
  }

  if (!note) {
    return (
      <Shell title="Note Not Found">
        <div className="text-center py-12">
          <p className="text-slate-500">Note not found.</p>
          <button onClick={() => navigate('/notes')} className="mt-3 rounded-full bg-indigo-600 px-4 py-2 text-xs text-white">Back to notes</button>
        </div>
      </Shell>
    )
  }

  return (
    <Shell title={note.title}>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] xl:grid-cols-[1.25fr_0.75fr]">
        {/* LEFT COLUMN: THE LARGER DETAILED NOTES */}
        <div className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400 font-bold">{note.subjectName}</div>
            <DifficultyBadge difficulty="Medium" />
          </div>

          <h3 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">{note.title}</h3>
          <div className="mt-2 text-sm text-slate-500">{note.chapter} · {note.duration}</div>

          <div className="mt-5 flex flex-wrap gap-2">
            {note.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">{tag}</span>
            ))}
          </div>

          <div className="mt-8 space-y-5">
            {note.content && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Comprehensive Notes Reader</div>
                  <span className="text-[11px] font-medium text-slate-400">Textbook Format</span>
                </div>
                <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs text-slate-800 text-sm leading-relaxed">
                  <ReactMarkdown
                    components={{
                      h1: ({ children }) => <h1 className="text-xl sm:text-2xl font-bold text-slate-900 border-b border-slate-100 pb-3 mt-6 mb-4 first:mt-0">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-6 mb-3">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-sm sm:text-base font-bold text-indigo-700 uppercase tracking-wide mt-5 mb-2">{children}</h3>,
                      p: ({ children }) => <p className="text-sm sm:text-base leading-7 text-slate-700 my-3 font-normal">{children}</p>,
                      ul: ({ children }) => <ul className="list-disc list-inside space-y-1.5 my-3 text-sm sm:text-base text-slate-700 pl-2">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside space-y-1.5 my-3 text-sm sm:text-base text-slate-700 pl-2">{children}</ol>,
                      li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                      strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-4 border-indigo-500 bg-indigo-50/70 p-4 rounded-r-2xl my-4 text-sm sm:text-base text-slate-700 italic">
                          {children}
                        </blockquote>
                      ),
                      hr: () => <hr className="my-6 border-slate-100" />,
                    }}
                  >
                    {note.content}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: SHORT ANSWERS & SUMMARIZED NOTES BESIDE THE LARGER NOTES */}
        <div className="space-y-5 lg:sticky lg:top-6 self-start">
          {/* 1. SUMMARIZED NOTES CARD */}
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Zap size={15} />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Summarized Notes</h4>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">
                Quick Revision
              </span>
            </div>

            <div className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
              {note.summary}
            </div>

            {note.keyTakeaways && note.keyTakeaways.length > 0 && (
              <div className="mt-4 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Key Concept Takeaways
                </div>
                <div className="space-y-2">
                  {note.keyTakeaways.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 p-2.5 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">✓</span>
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. SHORT ANSWERS CARD */}
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <HelpCircle size={15} />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Short Answers</h4>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-700 uppercase tracking-wider">
                High-Yield
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Rapid recall questions with concise, direct answers for fast exam revision.
            </p>

            <div className="space-y-3">
              {(note.shortAnswers && note.shortAnswers.length > 0
                ? note.shortAnswers
                : [
                    { question: `What is the core focus of ${note.title}?`, answer: note.summary },
                    { question: `Why is this topic essential for exams?`, answer: `Establishes fundamental mechanics and high-yield problem solving rules.` },
                  ]
              ).map((qa, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-1.5 transition hover:border-indigo-200 hover:bg-indigo-50/30">
                  <div className="text-xs font-bold text-slate-900 flex items-start gap-1.5">
                    <span className="text-indigo-600 shrink-0 font-extrabold">Q{idx + 1}:</span>
                    <span>{qa.question}</span>
                  </div>
                  <div className="text-xs text-slate-700 leading-relaxed pl-5 border-l-2 border-indigo-200 mt-1">
                    <span className="font-semibold text-indigo-950 mr-1">Ans:</span>
                    {qa.answer}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. ASSESSMENT HUB INTEGRATION */}
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="text-sm font-bold text-slate-900">Assessment Hub</h4>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">
                Auto-Generated
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              An adaptive assessment has been automatically synthesized from this note. Practice right now in the Assessment Hub.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate(`/assessment/mcq/quiz-note-${note.id}`)}
                className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-md hover:brightness-110 active:scale-95 transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <BrainCircuit size={16} />
                  <span>Take Adaptive Assessment on Note</span>
                </div>
                <ChevronRight size={16} />
              </button>

              <button
                type="button"
                onClick={handleGenerateFlashcards}
                disabled={generatingCards}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-95 disabled:opacity-50 transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Sparkles size={14} className="text-indigo-600" />
                  <span>{generatingCards ? 'Generating Flashcards...' : 'Generate Flashcards from Note'}</span>
                </div>
                <ChevronRight size={14} />
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="flex w-full items-center justify-between rounded-2xl border border-rose-100 bg-rose-50/40 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition cursor-pointer"
              >
                <span>Delete note</span>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

// -------------------------------------------------------------
// Assessment Hub Page Wrappers
// -------------------------------------------------------------
function AssessmentHubPage() {
  return (
    <Shell title="Assessment Hub">
      <AssessmentHubLanding />
    </Shell>
  )
}

function McqAssessmentCatalogPage() {
  return (
    <Shell title="MCQ Assessments">
      <McqAssessmentCatalog />
    </Shell>
  )
}

function McqAssessmentExecutionPage() {
  return (
    <Shell title="MCQ Assessment">
      <McqAssessmentExecution />
    </Shell>
  )
}

function VivaAssessmentPage() {
  return (
    <Shell title="Viva Oral Exam">
      <VivaAssessment />
    </Shell>
  )
}

function WrittenExamAssessmentPage() {
  return (
    <Shell title="Written Exam">
      <WrittenExamAssessment />
    </Shell>
  )
}

// -------------------------------------------------------------
// Live Quiz Results Page (Tier Breakdown & Gemini Mistake Feedback)
// -------------------------------------------------------------
function QuizResultsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as {
    quiz?: QuizItem
    result?: AdaptiveQuizSubmissionResult
  } | null

  const result = state?.result
  const quiz = state?.quiz

  if (!result || !quiz) {
    return (
      <Shell title="Quiz Results">
        <div className="text-center py-12">
          <p className="text-slate-500">No recent submission found.</p>
          <button onClick={() => navigate('/quiz')} className="mt-3 rounded-full bg-indigo-600 px-4 py-2 text-xs text-white">Go to quizzes</button>
        </div>
      </Shell>
    )
  }

  const easyBreakdown = result.tierBreakdown?.Easy || { total: 0, correct: 0 }
  const medBreakdown = result.tierBreakdown?.Medium || { total: 0, correct: 0 }
  const hardBreakdown = result.tierBreakdown?.Hard || { total: 0, correct: 0 }

  return (
    <Shell title="Quiz Results">
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400 font-bold">Assessment result</div>
              <div className="mt-2 text-3xl font-bold text-slate-900">{result.percentage}% score</div>
            </div>
            <div className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-sm font-bold text-emerald-700">
              {result.score}/{result.totalQuestions} correct
            </div>
          </div>

          <div className="mt-6 h-3 rounded-full bg-slate-100">
            <div
              className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700"
              style={{ width: `${result.percentage}%` }}
            />
          </div>

          {/* AI-Generated Mistake Pattern Feedback */}
          {result.feedback && (
            <div className="mt-6 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
                <Sparkles size={14} /> AI Diagnostic Feedback
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-800 font-medium">
                {result.feedback}
              </p>
            </div>
          )}

          {/* Accuracy Breakdown by Difficulty Tier */}
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400 mb-3">
              Session Accuracy by Difficulty Tier
            </h4>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3 text-center">
                <div className="text-xs font-bold text-emerald-800 uppercase">Easy Tier</div>
                <div className="mt-1 text-lg font-bold text-emerald-700">
                  {easyBreakdown.total > 0 ? `${Math.round((easyBreakdown.correct / easyBreakdown.total) * 100)}%` : 'N/A'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {easyBreakdown.correct}/{easyBreakdown.total} correct
                </div>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-3 text-center">
                <div className="text-xs font-bold text-amber-800 uppercase">Medium Tier</div>
                <div className="mt-1 text-lg font-bold text-amber-700">
                  {medBreakdown.total > 0 ? `${Math.round((medBreakdown.correct / medBreakdown.total) * 100)}%` : 'N/A'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {medBreakdown.correct}/{medBreakdown.total} correct
                </div>
              </div>

              <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-3 text-center">
                <div className="text-xs font-bold text-rose-800 uppercase">Hard Tier</div>
                <div className="mt-1 text-lg font-bold text-rose-700">
                  {hardBreakdown.total > 0 ? `${Math.round((hardBreakdown.correct / hardBreakdown.total) * 100)}%` : 'N/A'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {hardBreakdown.correct}/{hardBreakdown.total} correct
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition"
            >
              Back to dashboard <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => navigate(`/quiz/${quiz.id}`)}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:border-slate-300 transition"
            >
              Retry quiz
            </button>
            <button
              type="button"
              onClick={() => navigate('/flashcards')}
              className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-5 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition"
            >
              Review Flashcards
            </button>
          </div>

          {/* Detailed Question by Question Review */}
          <div className="mt-10 border-t border-slate-100 pt-6">
            <h4 className="text-base font-bold text-slate-900 mb-4">Detailed Answers & Explanations</h4>
            <div className="space-y-4">
              {result.detailedResults.map((item: any, idx: number) => (
                <div
                  key={item.questionId}
                  className={`rounded-2xl border p-4 ${
                    item.isCorrect ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span>Question {idx + 1} ({item.difficulty || 'Medium'})</span>
                    <span className={item.isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                      {item.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{item.question}</div>
                  <div className="mt-2 text-xs text-slate-600">
                    <div>Your answer: <span className="font-bold text-slate-800">{item.userAnswer || 'No answer'}</span></div>
                    {!item.isCorrect && (
                      <div className="mt-0.5 text-emerald-700">Correct answer: <span className="font-bold">{item.correctAnswer}</span></div>
                    )}
                  </div>
                  <div className="mt-2 text-xs text-slate-500 italic">
                    💡 {item.explanation}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm font-bold text-slate-800 mb-2">Live Database Synchronization</div>
            <div className="text-xs leading-5 text-slate-600">
              Each answer was written to your <code className="font-mono text-indigo-700">quiz_attempts</code> table. Chapter mastery scores and learning progress deltas recalculate instantly.
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

// -------------------------------------------------------------
// Note Practice Quiz Page (Note-Grounded Interactive Quiz)
// -------------------------------------------------------------
function NotePracticeQuizPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { noteQuiz, noteId, noteTitle } = (location.state || {}) as {
    noteQuiz?: {
      id: string
      title: string
      subject: string
      chapter: string
      source: string
      noteId: string
      questions: Array<{
        question: string
        options: string[]
        answer: string
        explanation: string
        difficulty: string
        conceptTested?: string
      }>
    }
    noteId?: string
    noteTitle?: string
  }

  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [submitted, setSubmitted] = useState(false)

  if (!noteQuiz) {
    return (
      <Shell title="Note Practice Quiz">
        <div className="text-center py-12">
          <p className="text-slate-500">No quiz data found. Please go back to your note.</p>
          <button onClick={() => navigate('/notes')} className="mt-3 rounded-full bg-indigo-600 px-4 py-2 text-xs text-white">Back to Notes</button>
        </div>
      </Shell>
    )
  }

  const questions = noteQuiz.questions
  const answeredCount = Object.keys(answers).length
  const total = questions.length

  const handleSubmit = () => {
    if (answeredCount < total) {
      alert(`Please answer all ${total} questions before submitting (${answeredCount}/${total} answered).`)
      return
    }
    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleRetry = () => {
    setAnswers({})
    setSubmitted(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Calculate score
  const score = questions.reduce((acc, q, i) => acc + (answers[i] === q.answer ? 1 : 0), 0)
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0
  const mistakeCount = total - score

  return (
    <Shell title={`Practice: ${noteTitle || noteQuiz.chapter}`}>
      {/* ----------------- QUIZ IN PROGRESS (BEFORE SUBMIT) ----------------- */}
      {!submitted ? (
        <>
          <div className="mb-6 flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400 font-bold">Note Practice Quiz · {noteQuiz.subject}</div>
              <div className="mt-1 text-xl sm:text-2xl font-bold text-slate-900">{noteTitle || noteQuiz.chapter}</div>
              <div className="mt-0.5 text-xs text-slate-500">Answer all questions, then click Submit to see your score and mistake breakdown.</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-100 px-4 py-1.5 text-xs font-bold text-indigo-700">
                <span>Progress:</span>
                <span className="font-extrabold text-indigo-900">{answeredCount}/{total} answered</span>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {questions.map((q, i) => {
              const isAnswered = Boolean(answers[i])
              return (
                <div key={i} className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="text-sm sm:text-base font-bold text-slate-900">
                      <span className="text-indigo-600 mr-1.5">Q{i + 1}.</span> {q.question}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <DifficultyBadge difficulty={(q.difficulty as 'Easy' | 'Medium' | 'Hard') || 'Medium'} />
                      {isAnswered && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Answered</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-2.5">
                    {q.options.map((opt, j) => {
                      const isSelected = answers[i] === opt
                      return (
                        <button
                          key={j}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [i]: opt }))}
                          className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition flex items-center justify-between ${
                            isSelected
                              ? 'border-2 border-indigo-600 bg-indigo-50/90 text-indigo-950 font-bold shadow-xs'
                              : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-indigo-300 hover:bg-white'
                          }`}
                        >
                          <span>{opt}</span>
                          {isSelected && (
                            <span className="h-3 w-3 rounded-full bg-indigo-600 shrink-0 ml-2" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-8 flex items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => navigate(noteId ? `/notes/${noteId}` : '/notes')}
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Note
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={answeredCount < total}
              className={`rounded-full px-6 py-3 text-sm font-bold text-white shadow-md transition ${
                answeredCount === total
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 active:scale-95 cursor-pointer shadow-indigo-200'
                  : 'bg-slate-300 cursor-not-allowed opacity-60'
              }`}
            >
              {answeredCount === total ? 'Submit Quiz & View Results ➔' : `Answer All Questions to Submit (${answeredCount}/${total})`}
            </button>
          </div>
        </>
      ) : (
        /* ----------------- QUIZ RESULTS (AFTER SUBMISSION) ----------------- */
        <div className="space-y-6">
          {/* SCORE SHOWN PROMINENTLY ABOVE */}
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-md">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`h-20 w-20 rounded-full flex flex-col items-center justify-center font-black shrink-0 shadow-inner ${
                    percentage >= 80
                      ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-300'
                      : percentage >= 50
                        ? 'bg-amber-100 text-amber-700 border-2 border-amber-300'
                        : 'bg-rose-100 text-rose-700 border-2 border-rose-300'
                  }`}
                >
                  <span className="text-2xl leading-none">{percentage}%</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">Score</span>
                </div>
                <div>
                  <div className="text-2xl font-black text-slate-900">{score} of {total} Questions Correct</div>
                  <div className="text-xs sm:text-sm text-slate-500 mt-0.5">Grounded Quiz on "{noteTitle || noteQuiz.chapter}"</div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                      <CheckCircle2 size={13} /> {score} Correct
                    </span>
                    {mistakeCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                        <AlertCircle size={13} /> {mistakeCount} {mistakeCount === 1 ? 'Mistake' : 'Mistakes'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-stretch sm:self-auto">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex-1 sm:flex-initial rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  Retry Quiz
                </button>
                <button
                  type="button"
                  onClick={() => navigate(noteId ? `/notes/${noteId}` : '/notes')}
                  className="flex-1 sm:flex-initial rounded-full bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition"
                >
                  Back to Note
                </button>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">
                {percentage >= 80
                  ? '🎉 Outstanding! You have mastered the core concepts of this note.'
                  : percentage >= 50
                    ? '👍 Good progress! Review the mistakes highlighted in red below to solidify your understanding.'
                    : '📚 Study recommended: Review the explanation below each incorrect question.'}
              </span>
            </div>
          </div>

          {/* QUESTIONS LIST WITH COLOR-CODED OPTIONS & MISTAKE EXPLANATION */}
          <div className="space-y-6">
            {questions.map((q, i) => {
              const userChoice = answers[i]
              const isCorrect = userChoice === q.answer

              return (
                <div
                  key={i}
                  className={`rounded-[24px] border p-5 sm:p-6 shadow-sm transition bg-white ${
                    isCorrect ? 'border-emerald-200' : 'border-rose-200'
                  }`}
                >
                  {/* Question header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="text-sm sm:text-base font-bold text-slate-900">
                      <span className={isCorrect ? 'text-emerald-700 mr-1.5' : 'text-rose-700 mr-1.5'}>
                        Q{i + 1}.
                      </span>
                      {q.question}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <DifficultyBadge difficulty={(q.difficulty as 'Easy' | 'Medium' | 'Hard') || 'Medium'} />
                      {isCorrect ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                          <CheckCircle2 size={14} /> Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 border border-rose-200 px-2.5 py-1 text-xs font-extrabold text-rose-800">
                          <AlertCircle size={14} /> Mistake
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 4 Options: Green if correct, Red if wrong user choice, Green for the right one */}
                  <div className="mt-4 grid gap-2.5">
                    {q.options.map((opt, j) => {
                      const isOptionCorrect = opt === q.answer
                      const isOptionUserChoice = opt === userChoice

                      // Green if right, Red if wrong user choice, neutral otherwise
                      if (isOptionCorrect) {
                        return (
                          <div
                            key={j}
                            className="w-full text-left rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-950 font-bold p-3.5 flex items-center justify-between shadow-xs"
                          >
                            <span className="text-sm">{opt}</span>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800 shrink-0 ml-2">
                              <CheckCircle2 size={15} /> Correct Answer
                            </span>
                          </div>
                        )
                      }

                      if (isOptionUserChoice && !isOptionCorrect) {
                        return (
                          <div
                            key={j}
                            className="w-full text-left rounded-xl border-2 border-rose-500 bg-rose-50 text-rose-950 font-bold p-3.5 flex items-center justify-between shadow-xs"
                          >
                            <span className="text-sm">{opt}</span>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-extrabold text-rose-800 shrink-0 ml-2">
                              <AlertCircle size={15} /> Your Answer
                            </span>
                          </div>
                        )
                      }

                      // Neutral distractor
                      return (
                        <div
                          key={j}
                          className="w-full text-left rounded-xl border border-slate-200 bg-slate-50/40 text-slate-400 opacity-60 p-3.5 flex items-center justify-between text-sm"
                        >
                          <span>{opt}</span>
                        </div>
                      )
                    })}
                  </div>

                  {/* MISTAKE EXPLANATION AT THE BOTTOM IF WRONG */}
                  {!isCorrect ? (
                    <div className="mt-4 rounded-2xl border-2 border-rose-200 bg-rose-50/70 p-4 text-xs sm:text-sm text-rose-950">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800 mb-2">
                        <AlertCircle size={16} className="text-rose-600" /> Mistake Explanation
                      </div>
                      <div className="mb-2 rounded-xl bg-white/80 p-2.5 border border-rose-100 text-xs">
                        <span className="text-slate-500 font-medium">You selected: </span>
                        <span className="font-bold text-rose-700 underline mr-3">"{userChoice || 'No answer'}"</span>
                        <span className="text-slate-500 font-medium">Correct answer: </span>
                        <span className="font-bold text-emerald-700">"{q.answer}"</span>
                      </div>
                      <div className="leading-relaxed text-slate-700 bg-white/70 p-3 rounded-xl border border-rose-100/60">
                        <strong className="text-slate-900 font-semibold">Why: </strong>
                        {q.explanation}
                      </div>
                    </div>
                  ) : (
                    /* CORRECT EXPLANATION */
                    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs sm:text-sm text-emerald-950">
                      <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-800 text-xs mb-1">
                        <CheckCircle2 size={16} className="text-emerald-600" /> Why this is correct:
                      </div>
                      <p className="leading-relaxed text-slate-700">{q.explanation}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => navigate(noteId ? `/notes/${noteId}` : '/notes')}
              className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Back to Note
            </button>
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Retry Quiz
            </button>
            <button
              type="button"
              onClick={() => navigate('/notes')}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              All Notes
            </button>
          </div>
        </div>
      )}
    </Shell>
  )
}

// -------------------------------------------------------------
// Live Flashcards Page (Daily Recall Deck with Spaced Repetition)
// -------------------------------------------------------------
function FlashcardsPage({ addToast }: { addToast: (title: string, desc: string, type?: ToastItem['type']) => void }) {
  const navigate = useNavigate()
  const [cards, setCards] = useState<FlashcardItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [masteredCount, setMasteredCount] = useState(0)
  const [dueCount, setDueCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [activeSubject, setActiveSubject] = useState<string>('All Subjects')

  // Track active study session duration on Flashcards screen
  useStudySessionTracker('flashcards')

  const loadDeck = (subjectFilter?: string) => {
    setLoading(true)
    api.getDueFlashcards(subjectFilter === 'All Subjects' ? undefined : subjectFilter)
      .then((d) => {
        setCards(d.cards)
        setTotalCount(d.totalCount)
        setMasteredCount(d.masteredCount)
        setDueCount(d.dueCount)
      })
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    let isMounted = true
    api.getDueFlashcards()
      .then((d) => {
        if (!isMounted) return
        setCards(d.cards)
        setTotalCount(d.totalCount)
        setMasteredCount(d.masteredCount)
        setDueCount(d.dueCount)
      })
      .catch((e) => console.warn(e))
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  const handleToggleMastery = async (id: string, current: boolean) => {
    try {
      await api.reviewFlashcard(id, !current)
      setCards((prev) =>
        prev.map((c) => (c.id === id ? { ...c, isMastered: !current } : c)),
      )
      setMasteredCount((prev) => (!current ? prev + 1 : Math.max(0, prev - 1)))
      addToast('Flashcard Updated', !current ? 'Marked mastered (interval doubled via SM-2)' : 'Reset to review queue.', 'info')
    } catch {
      addToast('Error', 'Could not update flashcard.', 'warning')
    }
  }

  const subjects = ['All Subjects', ...Array.from(new Set(cards.map((c) => c.subject)))]

  return (
    <Shell title="Flashcards">
      <PageHeader
        eyebrow="Curated High-Yield Retention"
        title="Curated Recall Deck"
        description="Curated from your most important topics and high-yield concept mistakes. Driven by adaptive SM-2 spaced repetition."
        action={
          <div className="flex items-center gap-2">
            <div className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
              {masteredCount}/{totalCount} Mastered
            </div>
            {dueCount > 0 && (
              <div className="rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700">
                {dueCount} Due Now
              </div>
            )}
          </div>
        }
      />

      {/* Subject Filter Pills */}
      {subjects.length > 2 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {subjects.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => {
                setActiveSubject(sub)
                loadDeck(sub)
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                activeSubject === sub ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      ) : cards.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="mt-4 text-xl font-bold text-slate-900">You're All Caught Up!</h3>
          <p className="mt-2 text-xs text-slate-500 max-w-md mx-auto">
            All flashcards are reviewed and mastered for this cycle. Check back tomorrow for scheduled spaced-repetition intervals or generate fresh cards from your Smart Notes.
          </p>
          <button
            type="button"
            onClick={() => navigate('/notes')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-md transition"
          >
            <Sparkles size={14} />
            <span>Generate Flashcards from Notes</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {cards.map((card) => (
            <div key={card.id} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  <Sparkles size={10} /> High-yield
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">{card.subject}</span>
              </div>
              <Flashcard item={card} />
              <button
                type="button"
                onClick={() => handleToggleMastery(card.id, card.isMastered)}
                className={`w-full rounded-2xl py-2.5 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  card.isMastered
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {card.isMastered ? (
                  <>
                    <CheckCircle2 size={14} />
                    <span>Mastered (Click to review again)</span>
                  </>
                ) : (
                  <span>Mark as Mastered (SM-2 Interval)</span>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </Shell>
  )
}

// -------------------------------------------------------------
// Live Analytics Page (Snapshots, Metrics & Difficulty Comparison)
// -------------------------------------------------------------
function AnalyticsPage() {
  const [data, setData] = useState<FullAnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getFullAnalytics()
      .then((d) => setData(d))
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <Shell title="Analytics">
        <div className="flex justify-center py-20">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      </Shell>
    )
  }

  const chartData = (data?.progressSeries || []).map((p: any) => ({ day: p.week, score: p.score }))
  const diffComp = data?.difficultyComparison

  return (
    <Shell title="Analytics">
      <PageHeader
        eyebrow="Performance trends"
        title="Learning Analytics"
        description="Continuous evaluation of study velocity, weekly score snapshots, and cognitive difficulty tiers."
        action={
          data?.delta && (
            <div
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                data.trend === 'up' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              {data.trend === 'up' ? '▲ ' : '▼ '}
              {data.delta} ({data.trend === 'up' ? 'Upward Trend' : 'Review Needed'})
            </div>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <ProgressChart data={chartData} />

          {/* NEW: Difficulty Comparison Chart (Explicitly required) */}
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h4 className="text-base font-bold text-slate-900">Difficulty Tier Accuracy Comparison</h4>
                <p className="text-xs text-slate-500">Grouped analysis of problem-solving success across difficulty tiers.</p>
              </div>
            </div>

            {diffComp ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {/* Easy Tier */}
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-800 uppercase">
                    <span>Easy Tier</span>
                    <span className="text-[10px] text-emerald-600">{diffComp.easy.correct}/{diffComp.easy.total} solved</span>
                  </div>
                  <div className="mt-2 text-2xl font-black text-emerald-700">{diffComp.easy.accuracy}%</div>
                  <div className="mt-2 h-2 rounded-full bg-emerald-200/50">
                    <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${diffComp.easy.accuracy}%` }} />
                  </div>
                </div>

                {/* Medium Tier */}
                <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-800 uppercase">
                    <span>Medium Tier</span>
                    <span className="text-[10px] text-amber-600">{diffComp.medium.correct}/{diffComp.medium.total} solved</span>
                  </div>
                  <div className="mt-2 text-2xl font-black text-amber-700">{diffComp.medium.accuracy}%</div>
                  <div className="mt-2 h-2 rounded-full bg-amber-200/50">
                    <div className="h-2 rounded-full bg-amber-500" style={{ width: `${diffComp.medium.accuracy}%` }} />
                  </div>
                </div>

                {/* Hard Tier */}
                <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-rose-800 uppercase">
                    <span>Hard Tier</span>
                    <span className="text-[10px] text-rose-600">{diffComp.hard.correct}/{diffComp.hard.total} solved</span>
                  </div>
                  <div className="mt-2 text-2xl font-black text-rose-700">{diffComp.hard.accuracy}%</div>
                  <div className="mt-2 h-2 rounded-full bg-rose-200/50">
                    <div className="h-2 rounded-full bg-rose-500" style={{ width: `${diffComp.hard.accuracy}%` }} />
                  </div>
                </div>
              </div>
            ) : null}

            {/* AI-Generated Insight Box */}
            {data?.difficultyInsight && (
              <div className="mt-5 rounded-2xl bg-gradient-to-r from-indigo-50 to-violet-50 p-4 border border-indigo-100">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  <Sparkles size={14} /> Cognitive Tier Diagnostic Insight
                </div>
                <p className="mt-1.5 text-xs font-semibold leading-relaxed text-slate-800">
                  {data.difficultyInsight}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm font-bold text-slate-900 mb-3">Live Metrics</div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Learning Score</span>
                <span className="font-bold text-indigo-600">{data?.stats.learningScore}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Accuracy</span>
                <span className="font-bold text-emerald-600">{data?.stats.accuracy}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Questions Solved</span>
                <span className="font-bold text-slate-800">{data?.stats.questionsAnswered}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Study Streak</span>
                <span className="font-bold text-amber-600">{data?.stats.streak} Days</span>
              </div>

              {/* Assessments Taken Breakdown */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Assessments Taken</div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-xs font-bold text-slate-800">{data?.assessmentCounts?.mcq || 0}</div>
                    <div className="text-[10px] text-slate-400 font-semibold">MCQ</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-xs font-bold text-slate-800">{data?.assessmentCounts?.viva || 0}</div>
                    <div className="text-[10px] text-slate-400 font-semibold">Viva</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-xs font-bold text-slate-800">{data?.assessmentCounts?.written || 0}</div>
                    <div className="text-[10px] text-slate-400 font-semibold">Written</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

// -------------------------------------------------------------
// Live Weaknesses Page (Concept-level graph & AI remediation blueprint)
// -------------------------------------------------------------
function WeaknessesPage() {
  const navigate = useNavigate()
  const [conceptWeaknesses, setConceptWeaknesses] = useState<ConceptWeaknessItem[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedConcept, setExpandedConcept] = useState<string | null>(null)
  const [remediationsLoading, setRemediationsLoading] = useState<Record<string, boolean>>({})

  useEffect(() => {
    api
      .getConceptWeaknesses()
      .then((d) => {
        setConceptWeaknesses(d)
        if (d.length > 0) {
          setExpandedConcept(d[0].id)
        }
      })
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false))
  }, [])

  const toggleExpand = async (c: ConceptWeaknessItem) => {
    if (expandedConcept === c.id) {
      setExpandedConcept(null)
      return
    }
    setExpandedConcept(c.id)
    if (!c.remediation) {
      setRemediationsLoading((prev) => ({ ...prev, [c.id]: true }))
      try {
        const res = await api.getConceptRemediation(c.id)
        if (res.remediation) {
          setConceptWeaknesses((prev) =>
            prev.map((item) => (item.id === c.id ? { ...item, remediation: res.remediation } : item)),
          )
        }
      } catch (err) {
        console.warn('Failed to load remediation:', err)
      } finally {
        setRemediationsLoading((prev) => ({ ...prev, [c.id]: false }))
      }
    }
  }

  const graphData = conceptWeaknesses.slice(0, 8).map((c) => ({
    name: c.name.length > 18 ? c.name.slice(0, 16) + '…' : c.name,
    masteryScore: c.untested ? 12 : c.masteryScore,
    untested: c.untested,
    isFrequentlyAsked: c.isFrequentlyAsked,
  }))

  return (
    <Shell title="Weaknesses">
      <PageHeader
        eyebrow="Diagnostic Engine"
        title="Weakness & Concept Map"
        description="Fine-grained concept tracking synthesized from study notes, real exam performance, and repeated queries."
      />

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      ) : conceptWeaknesses.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Sparkles size={32} />
          </div>
          <h3 className="mt-4 text-xl font-bold text-slate-900">
            No concepts tracked yet — add notes and complete an assessment to build your concept map
          </h3>
          <p className="mt-2 text-xs text-slate-500 max-w-md mx-auto">
            Upload course materials, create Smart Notes, or test yourself in Assessment Hub to automatically
            track fine-grained concept mastery.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/notes')}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs transition cursor-pointer"
            >
              <BookOpen size={14} />
              <span>Add Smart Notes</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/assessment')}
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-sm transition cursor-pointer"
            >
              <span>Explore Assessment Hub</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* WEAKNESS GRAPH */}
          <ConceptWeaknessGraph data={graphData} />

          {/* CONCEPT WEAKNESS CARDS & EXPANDABLE REMEDIATION BLOCKS */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Concepts Requiring Focus</h3>
                <p className="text-xs text-slate-500">
                  Ranked by mastery score across MCQ, oral Viva, written exams, and frequent search inquiries.
                </p>
              </div>
              <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 border border-rose-200">
                {conceptWeaknesses.length} concepts tracked
              </span>
            </div>

            <div className="space-y-4">
              {conceptWeaknesses.map((c, idx) => {
                const isExpanded = expandedConcept === c.id
                const isCritical = !c.untested && c.masteryScore < 50
                const isReview = !c.untested && c.masteryScore >= 50 && c.masteryScore < 75
                const isHighYield = c.importanceScore >= 0.6
                const isLoadingRemediation = Boolean(remediationsLoading[c.id])

                return (
                  <div
                    key={c.id}
                    className="animate-card-enter rounded-[28px] border border-slate-200 bg-white p-5 sm:p-6 shadow-sm hover:shadow-md transition-all"
                    style={{ animationDelay: `${idx * 60}ms` }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            {c.chapterTitle || 'Chapter Topic'}
                          </span>
                          {isHighYield && (
                            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-800">
                              High-Yield
                            </span>
                          )}
                          {c.isFrequentlyAsked && (
                            <span className="rounded-md bg-purple-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-purple-800 flex items-center gap-1">
                              <Sparkles size={10} />
                              {c.frequentlyAskedText || 'Frequently Asked'}
                            </span>
                          )}
                        </div>
                        <h4 className="text-lg font-bold text-slate-900">{c.name}</h4>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          {c.untested ? (
                            <span className="font-semibold text-slate-500">
                              Not yet tested (take quiz to evaluate)
                            </span>
                          ) : (
                            <span>
                              Tested {c.timesTested}x ({c.timesWrong} wrong)
                            </span>
                          )}
                          {c.sourceNoteTitle && (
                            <span className="text-slate-400">· Source: {c.sourceNoteTitle}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-start sm:self-center">
                        <div className="text-right">
                          {c.untested ? (
                            <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 border border-slate-200">
                              Untested
                            </div>
                          ) : (
                            <div
                              className={`rounded-full px-3 py-1 text-xs font-black border ${
                                isCritical
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : isReview
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {c.masteryScore}%
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleExpand(c)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-95 transition cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide Plan' : 'How to cover this'}</span>
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          c.untested
                            ? 'bg-slate-300 w-0'
                            : isCritical
                              ? 'bg-rose-500'
                              : isReview
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                        }`}
                        style={{ width: c.untested ? '0%' : `${c.masteryScore}%` }}
                      />
                    </div>

                    {/* EXPANDABLE AI REMEDIATION TEACHING BLOCK */}
                    {isExpanded && (
                      isLoadingRemediation ? (
                        <div className="mt-5 p-6 rounded-2xl border border-indigo-100 bg-white shadow-xs space-y-3 animate-in fade-in duration-200">
                          <div className="flex items-center gap-2.5 text-xs font-bold text-indigo-700">
                            <Sparkles size={16} className="animate-spin text-indigo-600" />
                            <span>Synthesizing Personalized Remediation Blueprint with Gemini...</span>
                          </div>
                          <div className="h-3.5 w-3/4 rounded-lg skeleton-shimmer" />
                          <div className="h-3.5 w-full rounded-lg skeleton-shimmer" />
                          <div className="h-3.5 w-1/2 rounded-lg skeleton-shimmer" />
                        </div>
                      ) : c.remediation ? (
                        <div className="mt-5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 via-white to-violet-50/50 p-5 space-y-4 animate-in slide-in-from-top-2 duration-200">
                          <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-900 uppercase tracking-wider">
                            <Lightbulb size={16} className="text-indigo-600" />
                            <span>AI Targeted Remediation Blueprint</span>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2 text-xs">
                            <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5 space-y-1">
                              <div className="font-bold text-rose-900">What Specifically Was Missed:</div>
                              <p className="text-slate-700 leading-relaxed">{c.remediation.whatWasMissed}</p>
                            </div>

                            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 space-y-1">
                              <div className="font-bold text-emerald-900">Core Concept Foundation:</div>
                              <p className="text-slate-700 leading-relaxed">{c.remediation.conceptReExplanation}</p>
                            </div>
                          </div>

                          <div className="rounded-xl bg-white p-3.5 border border-slate-200/80 text-xs space-y-1">
                            <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                              <Sparkles size={13} className="text-indigo-600" />
                              <span>Concrete Memory Heuristic / Tip:</span>
                            </div>
                            <p className="text-slate-600 italic leading-relaxed">{c.remediation.concreteTip}</p>
                          </div>

                          {/* DEEP ACTION LINKS */}
                          <div className="pt-2 flex flex-wrap items-center gap-3">
                            {c.sourceNoteId && (
                              <button
                                type="button"
                                onClick={() => navigate(`/notes/${c.sourceNoteId}`)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-indigo-200 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition shadow-xs cursor-pointer"
                              >
                                <BookOpen size={13} />
                                <span>Read your note on {c.sourceNoteTitle || c.name} ➔</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => navigate(`/assessment/mcq/quiz-${c.chapterId}?conceptIds=${c.id}`)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white hover:brightness-110 transition shadow-xs cursor-pointer"
                            >
                              <Sparkles size={13} />
                              <span>Practice "{c.name}" in Assessment Hub ➔</span>
                            </button>
                          </div>
                        </div>
                      ) : null
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}

// -------------------------------------------------------------
// -------------------------------------------------------------
// Profile Page (Matching Screenshot Layout & Fully Functional)
// -------------------------------------------------------------
function ProfilePage() {
  const { user, signOutUser } = useAuth()
  const { bio, avatarUrl, setAvatarUrl } = useTheme()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [stats, setStats] = useState<UserStats>({
    learningScore: 88,
    streak: 14,
    questionsAnswered: 1284,
    accuracy: 82,
    studyTime: '8h 45m',
  })
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [streakDetailsOpen, setStreakDetailsOpen] = useState(false)

  useEffect(() => {
    api.getUserStats().then((s) => setStats(s)).catch(() => {})
  }, [])

  // Handle direct photo selection from the camera icon
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAvatarUrl(reader.result)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const displayName = user?.displayName || 'Vishal'
  const initial = displayName ? displayName[0].toUpperCase() : 'V'
  const majorText = user?.major ? user.major.split('·')[0].trim() : 'Computer science'
  const cohortText = user?.cohort ? user.cohort.replace('Semester', 'Sem') : 'Sem 5'
  const subtitle = `${majorText}, ${cohortText}`

  // Rank points calculation
  const rankProgress = 62
  const rankPointsLeft = 38

  // Recent activity list
  const recentActivities = [
    {
      id: 'act-1',
      title: 'Completed OS quiz — 92%',
      time: '2 hours ago',
      link: '/quiz',
    },
    {
      id: 'act-2',
      title: 'Uploaded voice note: DBMS chapter 4',
      time: 'Yesterday',
      link: '/notes',
    },
    {
      id: 'act-3',
      title: 'Reviewed 6 flashcards in Algorithms',
      time: '2 days ago',
      link: '/flashcards',
    },
  ]

  const handleSignOut = async () => {
    try {
      await signOutUser()
      navigate('/login')
    } catch {
      navigate('/login')
    }
  }

  return (
    <Shell title="Profile">
      {/* Hidden file input for direct avatar upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleAvatarFileChange}
        accept="image/*"
        className="hidden"
      />

      <div className="mx-auto max-w-5xl rounded-[32px] border border-slate-200/70 bg-white p-8 sm:p-12 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[300px_1fr] gap-8 md:gap-14 lg:gap-16">
          {/* ================= LEFT COLUMN ================= */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            {/* Avatar Circle with Camera Overlay */}
            <div className="relative h-28 w-28 rounded-full">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-full w-full rounded-full object-cover shadow-xs"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[#0d5945] text-white text-4xl font-medium shadow-xs">
                  {initial}
                </div>
              )}

              {/* Camera Button Badge */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Change photo"
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:text-slate-900 hover:bg-slate-50 transition active:scale-95 cursor-pointer"
              >
                <Camera size={14} />
              </button>
            </div>

            {/* Name */}
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              {displayName}
            </h2>

            {/* Major / Cohort */}
            <p className="mt-1 text-sm text-slate-500 font-medium">
              {subtitle}
            </p>

            {/* Verified Badge */}
            <div className="mt-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f8f0] px-3.5 py-1 text-xs font-semibold text-[#188a53] border border-emerald-100/60">
                <Check size={12} strokeWidth={2.8} />
                <span>Verified</span>
              </span>
            </div>

            {/* Divider */}
            <div className="my-5 w-full border-t border-slate-100" />

            {/* Bio Section */}
            <div className="w-full">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Bio</div>
              <p className="mt-1 text-sm font-semibold text-slate-700 leading-snug">
                {bio || 'Aiming for a top rank in Semester 5 finals'}
              </p>
            </div>

            {/* Divider */}
            <div className="my-5 w-full border-t border-slate-100" />

            {/* Rank Section */}
            <div className="w-full">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rank</div>
              <div className="mt-1 text-base font-bold" style={{ color: 'var(--theme-primary)' }}>
                Rising scholar
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${rankProgress}%`, backgroundColor: 'var(--theme-primary)' }}
                />
              </div>
              <div className="mt-1.5 text-xs text-slate-400 font-medium">
                {rankPointsLeft} pts to Top scholar
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 w-full space-y-2.5">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-2.5 px-4 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition active:scale-98 cursor-pointer"
              >
                <Pencil size={15} />
                <span>Edit profile</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-2.5 px-4 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition active:scale-98 cursor-pointer"
              >
                <Sliders size={15} />
                <span>Theme & settings</span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/20 py-2.5 px-4 text-sm font-semibold text-rose-600 shadow-xs hover:bg-rose-50/60 transition active:scale-98 cursor-pointer"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          {/* ================= RIGHT COLUMN ================= */}
          <div className="flex flex-col">
            {/* Top Stat Row (Score, Accuracy, Streak) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 pb-4">
              {/* Score */}
              <div>
                <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <BarChart2 size={16} style={{ color: 'var(--theme-primary)' }} />
                  <span>Score</span>
                </div>
                <div className="mt-1 text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                  {stats.learningScore}%
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${stats.learningScore}%`, backgroundColor: 'var(--theme-primary)' }}
                  />
                </div>
              </div>

              {/* Accuracy */}
              <div>
                <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <Target size={16} className="text-emerald-600" />
                  <span>Accuracy</span>
                </div>
                <div className="mt-1 text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                  {stats.accuracy}%
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-1.5 rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${stats.accuracy}%` }}
                  />
                </div>
              </div>

              {/* Streak */}
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
                    <Flame size={16} className="text-amber-600" />
                    <span>Streak</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStreakDetailsOpen(!streakDetailsOpen)}
                    title="Streak options"
                    className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md hover:bg-slate-100 transition cursor-pointer"
                  >
                    <MoreHorizontal size={18} />
                  </button>
                </div>
                <div className="mt-1 text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                  {stats.streak} days
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-1.5 rounded-full bg-[#b86b1b] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.round((stats.streak / 30) * 100))}%` }}
                  />
                </div>
                {streakDetailsOpen && (
                  <div className="mt-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-900 font-medium">
                    🔥 Current Streak: {stats.streak} days · Goal: 30 days
                  </div>
                )}
              </div>
            </div>

            {/* Badges Section */}
            <div className="mt-8">
              <h3 className="text-base font-bold text-slate-900">Badges</h3>
              <div className="mt-4 space-y-3">
                {/* 7-day streak */}
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <Flame size={18} className="text-amber-600 shrink-0" />
                    <span className="text-sm font-semibold text-slate-800">7-day streak</span>
                  </div>
                  {stats.streak >= 7 ? (
                    <span className="text-sm font-semibold text-emerald-600">Earned</span>
                  ) : (
                    <span className="text-sm text-slate-400 font-medium">{7 - stats.streak} days left</span>
                  )}
                </div>

                {/* 100 questions solved */}
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <Target size={18} className="text-emerald-600 shrink-0" />
                    <span className="text-sm font-semibold text-slate-800">100 questions solved</span>
                  </div>
                  {stats.questionsAnswered >= 100 ? (
                    <span className="text-sm font-semibold text-emerald-600">Earned</span>
                  ) : (
                    <span className="text-sm text-slate-400 font-medium">{100 - stats.questionsAnswered} left</span>
                  )}
                </div>

                {/* 90%+ on a quiz */}
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <Trophy size={18} className="text-slate-400 shrink-0" />
                    <span className="text-sm font-semibold text-slate-800">90%+ on a quiz</span>
                  </div>
                  {stats.accuracy >= 90 ? (
                    <span className="text-sm font-semibold text-emerald-600">Earned</span>
                  ) : (
                    <span className="text-sm text-slate-400 font-medium">Locked</span>
                  )}
                </div>

                {/* 30-day streak */}
                <div className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-3">
                    <Crown size={18} className="text-slate-400 shrink-0" />
                    <span className="text-sm font-semibold text-slate-800">30-day streak</span>
                  </div>
                  {stats.streak >= 30 ? (
                    <span className="text-sm font-semibold text-emerald-600">Earned</span>
                  ) : (
                    <span className="text-sm text-slate-500 font-medium">
                      {Math.max(1, 30 - stats.streak)} days left
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Recent activity Section */}
            <div className="mt-8">
              <h3 className="text-base font-bold text-slate-900">Recent activity</h3>
              <div className="mt-4 space-y-4">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    onClick={() => act.link && navigate(act.link)}
                    className="flex items-start gap-3 cursor-pointer group"
                  >
                    <div
                      className="h-2 w-2 rounded-full mt-1.5 shrink-0 group-hover:scale-125 transition-transform"
                      style={{ backgroundColor: 'var(--theme-primary)' }}
                    />
                    <div>
                      <div className="text-sm font-semibold text-slate-800 group-hover:text-theme-primary transition-colors">
                        {act.title}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {act.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scroll Down Action Button */}
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })}
                title="Scroll down"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs hover:bg-slate-50 hover:text-slate-700 transition active:scale-95 cursor-pointer"
              >
                <ArrowDown size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
      />
    </Shell>
  )
}

// -------------------------------------------------------------
// Settings Page (Theme Palette & AI Personalization)
// -------------------------------------------------------------
function SettingsPage() {
  const { resetToDefaults } = useTheme()
  const [resetting, setResetting] = useState(false)
  const [buddyEnabled, setBuddyEnabled] = useState(true)
  const [nudgesEnabled, setNudgesEnabled] = useState(true)

  useEffect(() => {
    api.getStudyBuddy().then((b) => {
      setBuddyEnabled(b.studyBuddyEnabled !== 0)
      setNudgesEnabled(b.proactiveNudgesEnabled !== 0)
    }).catch(() => {})
  }, [])

  const handleReset = async () => {
    setResetting(true)
    try {
      await resetToDefaults()
    } finally {
      setResetting(false)
    }
  }

  const handleToggleBuddy = async (enabled: boolean) => {
    setBuddyEnabled(enabled)
    try {
      await fetch('/api/user/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ study_buddy_enabled: enabled ? 1 : 0 }),
      })
      window.location.reload()
    } catch {}
  }

  const handleToggleNudges = async (enabled: boolean) => {
    setNudgesEnabled(enabled)
    try {
      await fetch('/api/user/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proactive_nudges_enabled: enabled ? 1 : 0 }),
      })
    } catch {}
  }

  const handleResetBuddyPosition = () => {
    localStorage.removeItem('study_buddy_pos')
    window.location.reload()
  }

  return (
    <Shell title="Settings & Personalization">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header Intro Card */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Workspace Customization</div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Theme & AI Personalization</h2>
              <p className="mt-1 text-sm text-slate-500">
                Choose from the 6 official theme palettes and customize your Ask Flux AI personality and companion settings.
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              className="inline-flex items-center gap-2 self-start sm:self-center rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw size={14} className={resetting ? 'animate-spin' : ''} />
              <span>Reset to default</span>
            </button>
          </div>
        </div>

        {/* Theme Palette Section Card */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <ThemePaletteSelector />
        </div>

        {/* AI Personality Section Card */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <AIPersonalitySelector />
        </div>

        {/* Study Buddy Companion Settings Card */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-xl">
                🐾
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900">Study Buddy Companion Preferences</h3>
                <p className="text-xs text-slate-500">
                  Control floating companion visibility, proactive briefings, and screen placement.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 divide-y divide-slate-100">
            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-sm font-semibold text-slate-800">Show Floating Study Buddy</div>
                <div className="text-xs text-slate-500">
                  Display the interactive floating pet on your screen with level ring and quick chat.
                </div>
              </div>
              <input
                type="checkbox"
                checked={buddyEnabled}
                onChange={(e) => handleToggleBuddy(e.target.checked)}
                className="h-5 w-5 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-sm font-semibold text-slate-800">Proactive Morning Briefings & Nudges</div>
                <div className="text-xs text-slate-500">
                  Allow Flux to auto-greet you daily with personalized performance highlights and exam reminders.
                </div>
              </div>
              <input
                type="checkbox"
                checked={nudgesEnabled}
                onChange={(e) => handleToggleNudges(e.target.checked)}
                className="h-5 w-5 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div>
                <div className="text-sm font-semibold text-slate-800">Companion Screen Position</div>
                <div className="text-xs text-slate-500">
                  Drag the character anywhere on your screen. You can reset it to the bottom-right corner here.
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetBuddyPosition}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Reset Position
              </button>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export default App
