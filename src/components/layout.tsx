import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bell,
  BookOpenText,
  BrainCircuit,
  ChartNoAxesColumn,
  ClipboardCheck,
  LayoutGrid,
  Loader2,
  LogOut,
  Search,
  Sliders,
  Target,
  UserCircle2,
  X,
} from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'

import { cn } from '../lib/utils'
import { useAuth } from '../context/useAuth'
import { useTheme } from '../context/useTheme'
import { api, type NoteItem, type QuizItem, type SubjectItem } from '../lib/apiClient'

const navItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
  { label: 'My Subjects', to: '/subjects', icon: BookOpenText },
  { label: 'Smart Notes', to: '/notes', icon: ClipboardCheck },
  { label: 'Assessment Hub', to: '/assessment', icon: BrainCircuit },
  { label: 'Flashcards', to: '/flashcards', icon: Target },
  { label: 'Analytics', to: '/analytics', icon: ChartNoAxesColumn },
  { label: 'Weaknesses', to: '/weaknesses', icon: ChartNoAxesColumn },
  { label: 'Profile', to: '/profile', icon: UserCircle2 },
  { label: 'Settings', to: '/settings', icon: Sliders },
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
    <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur xl:block">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div
          style={{ backgroundColor: 'var(--theme-primary)' }}
          className="flex h-11 w-11 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-md transition-colors"
        >
          P
        </div>
        <div>
          <div className="text-xs text-slate-400">AI learning hub</div>
          <div className="text-xl font-bold tracking-tight text-slate-900">PR•FLUX</div>
        </div>
      </div>

      <nav className="space-y-2">
        {navItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={label}
            to={to}
            style={({ isActive }) =>
              isActive
                ? {
                    backgroundColor: 'var(--theme-bg-tint)',
                    color: 'var(--theme-primary)',
                    boxShadow: '0 0 0 1px var(--theme-border)',
                  }
                : undefined
            }
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-all duration-200',
                !isActive && 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--theme-card-bg, #ffffff)',
                          color: 'var(--theme-primary)',
                        }
                      : undefined
                  }
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs',
                    !isActive && 'bg-slate-100 text-slate-500',
                  )}
                >
                  <Icon size={18} />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-10 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-900 p-4 text-white shadow-lg shadow-indigo-200/50">
        <div className="mb-2 inline-flex rounded-full bg-white/10 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-indigo-100">
          AI coaching
        </div>
        <p className="text-base font-semibold leading-snug">{coaching.windowText}</p>
        <p className="mt-2 text-xs text-indigo-100 leading-relaxed">{coaching.topicSuggestion}</p>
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
  const searchRef = useRef<HTMLDivElement>(null)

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
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-6">
        <div className="flex items-center gap-3">
          {location.pathname !== '/dashboard' && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              title="Go back"
              aria-label="Go Back"
              className="inline-flex items-center justify-center h-10 w-10 rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900 transition-all active:scale-95 shadow-2xs cursor-pointer shrink-0"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Student workspace</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Real Live Global Search Bar */}
          <div ref={searchRef} className="relative">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 transition-all focus-within:border-[var(--theme-primary)] focus-within:bg-white focus-within:ring-2 focus-within:ring-[var(--theme-bg-tint)]">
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
                className="w-48 bg-transparent text-slate-800 placeholder-slate-400 outline-none sm:w-64 md:w-80 text-xs sm:text-sm"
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
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Debounced Search Results Dropdown Menu */}
            {searchOpen && searchResults && searchQuery.trim() && (
              <div className="absolute left-0 top-full mt-2 w-full min-w-[320px] sm:min-w-[420px] rounded-3xl border border-slate-200 bg-white p-3 shadow-xl z-50 animate-in fade-in-50 zoom-in-95 duration-150">
                <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <span>Results for “{searchQuery}”</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 font-bold">
                    {totalResultsCount} found
                  </span>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 py-1">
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
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-slate-50 transition group"
                        >
                          <ClipboardCheck size={16} className="mt-0.5 text-[var(--theme-primary)] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-[var(--theme-primary)] truncate">
                              {note.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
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
                      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-violet-600">
                        Adaptive Quizzes ({searchResults.quizzes.length})
                      </div>
                      {searchResults.quizzes.slice(0, 3).map((quiz) => (
                        <button
                          key={quiz.id}
                          type="button"
                          onClick={() => handleSelectResult(`/quiz/${quiz.id}`)}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-violet-50/60 transition group"
                        >
                          <BrainCircuit size={16} className="mt-0.5 text-violet-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-violet-700 truncate">
                              {quiz.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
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
                      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-sky-600">
                        Courses & Subjects ({searchResults.subjects.length})
                      </div>
                      {searchResults.subjects.slice(0, 3).map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleSelectResult(`/subjects/${sub.id}`)}
                          className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-sky-50/60 transition group"
                        >
                          <BookOpenText size={16} className="mt-0.5 text-sky-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-sky-700 truncate">
                              {sub.name} ({sub.code})
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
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

          <button
            type="button"
            className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            aria-label="Notifications"
          >
            <Bell size={18} />
            <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
          </button>

          {/* Interactive User Profile Pill -> Navigates to /profile */}
          <button
            type="button"
            onClick={() => navigate('/profile')}
            title="View Student Profile & Identity"
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left transition hover:shadow-xs active:scale-95 group"
          >
            {photo ? (
              <img
                src={photo}
                alt={user?.displayName || 'Student Profile'}
                className="h-8 w-8 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-black/10 group-hover:scale-105 transition"
              />
            ) : (
              <div
                style={{ backgroundColor: 'var(--theme-primary)' }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-xs group-hover:scale-105 transition"
              >
                {initials}
              </div>
            )}
            <div className="hidden md:block">
              <div className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-[var(--theme-primary)] transition">
                {user?.displayName || 'Vishal'}
              </div>
              <div className="text-[10px] text-slate-500 line-clamp-1">
                {user?.email || 'vishaljais0108@gmail.com'}
              </div>
            </div>
          </button>

          {/* Functional Sign Out Button */}
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out of PR•FLUX"
            aria-label="Sign Out"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-95"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  )
}
