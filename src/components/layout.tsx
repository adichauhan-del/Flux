import { Bell, BookOpenText, BrainCircuit, ChartNoAxesColumn, ClipboardCheck, LayoutGrid, Search, Target, UserCircle2 } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { cn } from '../lib/utils'

const navItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
  { label: 'My Subjects', to: '/subjects', icon: BookOpenText },
  { label: 'Smart Notes', to: '/notes', icon: ClipboardCheck },
  { label: 'Adaptive Quiz', to: '/quiz', icon: BrainCircuit },
  { label: 'Flashcards', to: '/flashcards', icon: Target },
  { label: 'Analytics', to: '/analytics', icon: ChartNoAxesColumn },
  { label: 'Weaknesses', to: '/weaknesses', icon: ChartNoAxesColumn },
  { label: 'Profile', to: '/profile', icon: UserCircle2 },
]

export function Sidebar() {
  return (
    <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur xl:block">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-blue-500 text-lg font-bold text-white shadow-lg shadow-indigo-200">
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
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl',
                    isActive ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100' : 'bg-slate-100 text-slate-500',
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
        <p className="text-base font-semibold">Your best study window is 7:30 PM.</p>
        <p className="mt-2 text-xs text-indigo-100">Focus on graph theory and scheduling for tomorrow’s review cycle.</p>
      </div>
    </aside>
  )
}

export function Topbar({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Student workspace</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 md:flex">
            <Search size={16} />
            <input
              aria-label="Search"
              placeholder="Search notes, quizzes, topics"
              className="w-52 bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            aria-label="Notifications"
          >
            <Bell size={18} />
            <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
          </button>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-2 py-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-500 text-xs font-bold text-white">
              AM
            </div>
            <div className="hidden md:block">
              <div className="text-sm font-semibold text-slate-800">Aarav Mehta</div>
              <div className="text-[11px] text-slate-500">Student</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
