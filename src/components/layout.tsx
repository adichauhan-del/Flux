import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Bell,
  BookOpenText,
  BrainCircuit,
  CalendarDays,
  ChartNoAxesColumn,
  ClipboardCheck,
  Code2,
  GraduationCap,
  Keyboard,
  LayoutGrid,
  Loader2,
  LogOut,
  Search,
  Sliders,
  Target,
  UserCircle2,
  X,
  Zap,
} from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'

import { cn } from '../lib/utils'
import { useAuth } from '../context/useAuth'
import { useTheme } from '../context/useTheme'
import { api, type NoteItem, type QuizItem, type SubjectItem } from '../lib/apiClient'
import { ISTClockBadge } from './common/ISTClockBadge'
import { KeyboardShortcutsModal } from './common/KeyboardShortcutsModal'

const navGroups = [
  {
    title: 'Core Workspace',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
      { label: 'My Subjects', to: '/subjects', icon: BookOpenText },
      { label: 'Smart Notes', to: '/notes', icon: ClipboardCheck },
      { label: 'Assessment Hub', to: '/assessment', icon: BrainCircuit },
      { label: 'Flashcards', to: '/flashcards', icon: Target },
    ],
  },
  {
    title: 'Student Toolkit',
    items: [
      { label: 'Study Planner', to: '/planner', icon: CalendarDays },
      { label: 'Revision Hub', to: '/revision', icon: Zap },
      { label: 'College Suite (75%)', to: '/college', icon: GraduationCap },
      { label: 'Coding Tutor', to: '/coding', icon: Code2 },
    ],
  },
  {
    title: 'Insights & Account',
    items: [
      { label: 'Analytics', to: '/analytics', icon: ChartNoAxesColumn },
      { label: 'Weaknesses', to: '/weaknesses', icon: Target },
      { label: 'Profile', to: '/profile', icon: UserCircle2 },
      { label: 'Settings', to: '/settings', icon: Sliders },
    ],
  },
]

export function Sidebar() {
  const [coaching, setCoaching] = useState<{ windowText: string; topicSuggestion: string }>({
    windowText: 'Building your pattern — check back after a few more sessions.',
    topicSuggestion: 'Take an assessment in Assessment Hub to pinpoint your highest-yield focus areas.',
  })

  useEffect(() => {
    let active = true
    api.getAiCoaching()
      .then((data) => {
        if (active && data) {
          setCoaching(data)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return (
    <aside className="hidden w-72 shrink-0 border-r border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#0B0F19]/90 p-5 shadow-sm backdrop-blur-xl xl:flex xl:flex-col xl:justify-between overflow-y-auto max-h-screen">
      <div>
        <div className="mb-6 flex items-center gap-3 px-2">
          <div
            style={{ backgroundColor: 'var(--theme-primary)' }}
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-md transition-colors"
          >
            F
          </div>
          <div>
            <div className="text-xs text-slate-400 dark:text-slate-500 font-medium">Student AI OS</div>
            <div className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">FLUX</div>
          </div>
        </div>

        <nav className="space-y-6">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                {group.title}
              </div>
              {group.items.map(({ label, to, icon: Icon }) => (
                <NavLink
                  key={label}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors duration-200 outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--theme-ring)]',
                      isActive
                        ? 'text-[var(--theme-primary)] dark:text-white font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Animated Sliding Active Pill */}
                      {isActive && (
                        <motion.div
                          layoutId="sidebar-active-pill"
                          className="absolute inset-0 rounded-2xl bg-indigo-500/10 dark:bg-white/10 border border-indigo-500/20 dark:border-white/15"
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        />
                      )}

                      {/* Micro-spring icon bounce */}
                      <motion.span
                        whileHover={{ scale: 1.12, rotate: 2 }}
                        whileTap={{ scale: 0.94 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--theme-primary)',
                                color: '#ffffff',
                              }
                            : undefined
                        }
                        className={cn(
                          'relative z-10 flex h-8 w-8 items-center justify-center rounded-xl shadow-2xs transition-colors',
                          !isActive &&
                            'bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 group-hover:bg-slate-200/70 dark:group-hover:bg-white/10 group-hover:text-slate-800 dark:group-hover:text-slate-200',
                        )}
                      >
                        <Icon size={16} />
                      </motion.span>
                      <span className="relative z-10 truncate">{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-8 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 text-white shadow-xl">
        <div className="mb-2 inline-flex rounded-full bg-white/10 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-indigo-100">
          AI Coaching
        </div>
        <p className="text-xs font-semibold leading-snug">{coaching.windowText}</p>
        <p className="mt-1.5 text-[11px] text-indigo-100/80 leading-relaxed">{coaching.topicSuggestion}</p>
      </div>
    </aside>
  )
}

export function Topbar({ title }: { title: string }) {
  const { user, signOutUser } = useAuth()
  const { avatarUrl } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  const photo = avatarUrl || user?.photoURL || null

  // Search State
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<{
    notes: NoteItem[]
    quizzes: QuizItem[]
    subjects: SubjectItem[]
  } | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Global Keyboard Shortcuts (? or Ctrl+/ or Cmd+/)
  useEffect(() => {
    const handleShortcutKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable ||
          target.closest('[contenteditable="true"]')
        ) {
          return
        }
      }

      const isQuestionMark = e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey
      const isCtrlOrCmdSlash = (e.ctrlKey || e.metaKey) && e.key === '/'

      if (isQuestionMark || isCtrlOrCmdSlash) {
        e.preventDefault()
        setShortcutsOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleShortcutKeyDown)
    return () => window.removeEventListener('keydown', handleShortcutKeyDown)
  }, [])

  // Live Debounced Global Search
  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (!trimmed) {
      return
    }

    const timeoutId = setTimeout(async () => {
      setIsSearching(true)
      try {
        const data = await api.searchAll(trimmed)
        setSearchResults(data)
        setSearchOpen(true)
      } catch (err) {
        console.warn('Search query error:', err)
      } finally {
        setIsSearching(false)
      }
    }, 180)

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Click Outside to Dismiss Search Dropdown
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  const handleSelectResult = (path: string) => {
    setSearchOpen(false)
    setSearchQuery('')
    navigate(path)
  }

  const handleSignOut = async () => {
    await signOutUser()
    navigate('/login')
  }

  const initials = user?.displayName
    ? user.displayName
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'V'

  const totalResultsCount =
    (searchResults?.notes.length || 0) +
    (searchResults?.quizzes.length || 0) +
    (searchResults?.subjects.length || 0)

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#090D16]/85 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-6">
        <div className="flex items-center gap-3">
          {location.pathname !== '/dashboard' && (
            <div className="group/tip relative">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go Back"
                className="inline-flex items-center justify-center h-10 w-10 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0 shadow-2xs focus-visible:ring-2 focus-visible:ring-[var(--theme-ring)]"
              >
                <ArrowLeft size={18} />
              </motion.button>
              <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900/90 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 shadow-md z-50">
                Go back
              </span>
            </div>
          )}
          <div>
            <p className="text-xs font-medium tracking-y2k text-slate-500 dark:text-slate-400">Student workspace</p>
            <h1 className="mt-0.5 text-2xl font-serif font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Real Live Global Search Bar */}
          <div ref={searchRef} className="relative">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-[#111827]/80 px-3 py-2 text-sm text-slate-500 transition-all focus-within:border-[var(--theme-primary)] focus-within:bg-white dark:focus-within:bg-[#111827] focus-within:ring-2 focus-within:ring-[var(--theme-primary)]/20">
              {isSearching ? (
                <Loader2 size={16} className="animate-spin shrink-0" style={{ color: 'var(--theme-primary)' }} />
              ) : (
                <Search size={16} className="text-slate-400 shrink-0" />
              )}
              <input
                aria-label="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes, quizzes, or subjects..."
                className="w-48 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none sm:w-64 md:w-80 text-xs sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSearchResults(null)
                    setSearchOpen(false)
                  }}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Debounced Search Results Dropdown Menu */}
            {searchOpen && searchResults && searchQuery.trim() && (
              <div className="absolute left-0 top-full mt-2 w-full min-w-[320px] sm:min-w-[420px] rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-3 shadow-xl z-50 animate-in fade-in-50 zoom-in-95 duration-150">
                <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 dark:border-white/5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span>Results for “{searchQuery}”</span>
                  <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] text-slate-600 dark:text-slate-300 font-bold">
                    {totalResultsCount} found
                  </span>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5 py-1">
                  {totalResultsCount === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      No matching subjects, notes, or quizzes found for this query.
                    </div>
                  ) : null}

                  {/* Notes Matches */}
                  {searchResults.notes.length > 0 && (
                    <div className="py-2">
                      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--theme-primary)]">
                        Smart Notes ({searchResults.notes.length})
                      </div>
                      {searchResults.notes.slice(0, 4).map((note) => (
                        <button
                          key={note.id}
                          type="button"
                          onClick={() => handleSelectResult(`/notes/${note.id}`)}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition group"
                        >
                          <ClipboardCheck size={16} className="mt-0.5 text-[var(--theme-primary)] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-[var(--theme-primary)] truncate">
                              {note.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {note.subjectName} · {note.chapter}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quizzes Matches */}
                  {searchResults.quizzes.length > 0 && (
                    <div className="py-2">
                      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                        Adaptive Quizzes ({searchResults.quizzes.length})
                      </div>
                      {searchResults.quizzes.slice(0, 3).map((quiz) => (
                        <button
                          key={quiz.id}
                          type="button"
                          onClick={() => handleSelectResult(`/quiz/${quiz.id}`)}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-violet-50/60 dark:hover:bg-violet-950/30 transition group"
                        >
                          <BrainCircuit size={16} className="mt-0.5 text-violet-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-violet-700 dark:group-hover:text-violet-300 truncate">
                              {quiz.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {quiz.subjectName} · {quiz.difficulty} difficulty
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Subjects Matches */}
                  {searchResults.subjects.length > 0 && (
                    <div className="py-2">
                      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        Courses & Subjects ({searchResults.subjects.length})
                      </div>
                      {searchResults.subjects.slice(0, 3).map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleSelectResult(`/subjects/${sub.id}`)}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-sky-50/60 dark:hover:bg-sky-950/30 transition group"
                        >
                          <BookOpenText size={16} className="mt-0.5 text-sky-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 truncate">
                              {sub.name} ({sub.code})
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {sub.chapters.length} chapters · {sub.progress}% completed
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Real Indian Standard Time Clock */}
          <div className="hidden sm:block">
            <ISTClockBadge />
          </div>

          {/* Keyboard Shortcuts Trigger */}
          <div className="group/tip relative">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard Shortcuts"
              className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] px-3 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shadow-2xs focus-visible:ring-2 focus-visible:ring-[var(--theme-ring)]"
            >
              <Keyboard size={17} style={{ color: 'var(--theme-primary)' }} />
              <span className="hidden 2xl:inline text-xs font-semibold">Shortcuts</span>
            </motion.button>
            <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900/90 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 shadow-md z-50">
              Shortcuts (?)
            </span>
          </div>

          {/* Notifications Button with Tooltip */}
          <div className="group/tip relative">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              type="button"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shadow-2xs focus-visible:ring-2 focus-visible:ring-[var(--theme-ring)]"
              aria-label="Notifications"
            >
              <Bell size={18} />
              <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-[#111827] animate-pulse" />
            </motion.button>
            <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900/90 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 shadow-md z-50">
              Notifications (1 unread)
            </span>
          </div>

          {/* Interactive User Profile Pill */}
          <div className="group/tip relative">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              type="button"
              onClick={() => navigate('/profile')}
              aria-label="View Student Profile"
              className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-1.5 text-left transition-colors cursor-pointer group shadow-2xs focus-visible:ring-2 focus-visible:ring-[var(--theme-ring)]"
            >
              {photo ? (
                <img
                  src={photo}
                  alt={user?.displayName || 'Student Profile'}
                  className="h-8 w-8 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-black/10 group-hover:scale-105 transition duration-200"
                />
              ) : (
                <div
                  style={{ backgroundColor: 'var(--theme-primary)' }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-xs group-hover:scale-105 transition duration-200"
                >
                  {initials}
                </div>
              )}
              <div className="hidden md:block">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1 group-hover:text-[var(--theme-primary)] transition tracking-y2k">
                  {user?.displayName || 'Vishal'}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 tracking-y2k">
                  {user?.email || 'vishaljais0108@gmail.com'}
                </div>
              </div>
            </motion.button>
            <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900/90 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 shadow-md z-50">
              View Profile & Identity
            </span>
          </div>

          {/* Functional Sign Out Button */}
          <div className="group/tip relative">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              type="button"
              onClick={handleSignOut}
              aria-label="Sign Out"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-500 dark:text-slate-400 transition hover:border-rose-300 dark:hover:border-rose-500/40 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shadow-2xs focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <LogOut size={16} />
            </motion.button>
            <span className="pointer-events-none absolute -bottom-8 right-0 whitespace-nowrap rounded-lg bg-slate-900/90 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 shadow-md z-50">
              Sign Out
            </span>
          </div>
        </div>
      </div>

      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </header>
  )
}
