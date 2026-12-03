import { useEffect } from 'react'
import { Bot, Code2, Compass, CalendarDays, Keyboard, X } from 'lucide-react'

interface ShortcutItem {
  keys: string[]
  description: string
}

interface ShortcutCategory {
  title: string
  icon: typeof Compass
  items: ShortcutItem[]
}

const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  {
    title: 'Navigation & General',
    icon: Compass,
    items: [
      { keys: ['?'], description: 'Open keyboard shortcuts guide' },
      { keys: ['Ctrl', '/'], description: 'Toggle shortcuts (Cmd + / on Mac)' },
      { keys: ['Esc'], description: 'Close open modal or dialog' },
    ],
  },
  {
    title: 'Study & Planner',
    icon: CalendarDays,
    items: [
      { keys: ['Tab'], description: 'Move between planner & timer controls' },
      { keys: ['Enter'], description: 'Activate focused timer or task control' },
      { keys: ['Space'], description: 'Toggle focused checkbox or button' },
    ],
  },
  {
    title: 'Coding Tutor',
    icon: Code2,
    items: [
      { keys: ['Ctrl', 'S'], description: 'Save active workspace file (Cmd + S on Mac)' },
      { keys: ['Ctrl', 'Enter'], description: 'Compile & run current code (Cmd + Enter)' },
      { keys: ['Tab'], description: 'Insert 4-space indentation in editor' },
    ],
  },
  {
    title: 'AI Assistant',
    icon: Bot,
    items: [
      { keys: ['Enter'], description: 'Send message in Ask Flux' },
      { keys: ['Shift', 'Enter'], description: 'Insert a new line in prompt' },
      { keys: ['Esc'], description: 'Dismiss active AI overlay' },
    ],
  },
]

interface KeyboardShortcutsModalProps {
  open: boolean
  onClose: () => void
}

export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
    >
      <div
        className="w-full max-w-2xl rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ backgroundColor: 'var(--theme-primary)' }}
            >
              <Keyboard size={18} />
            </div>
            <div>
              <h2
                id="keyboard-shortcuts-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Keyboard Shortcuts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Navigate FLUX faster across study, coding, and AI workflows.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Shortcut Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6 max-h-[70vh] overflow-y-auto">
          {SHORTCUT_CATEGORIES.map((category) => {
            const Icon = category.icon
            return (
              <div
                key={category.title}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#0B0F19]/80 p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <Icon size={15} style={{ color: 'var(--theme-primary)' }} />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {category.title}
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {category.items.map((item) => (
                    <div
                      key={item.description}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-600 dark:text-slate-300 leading-snug">
                        {item.description}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.keys.map((keyLabel, idx) => (
                          <span key={`${keyLabel}-${idx}`} className="inline-flex items-center gap-1">
                            {idx > 0 && (
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">+</span>
                            )}
                            <kbd className="inline-flex min-w-[1.5rem] items-center justify-center rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111827] px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-100 shadow-2xs">
                              {keyLabel}
                            </kbd>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer Hint */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-[#0B0F19]/60 px-6 py-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Press <kbd className="rounded border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111827] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200">?</kbd> or <kbd className="rounded border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111827] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200">Ctrl</kbd> + <kbd className="rounded border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111827] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200">/</kbd> anytime
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
            style={{ backgroundColor: 'var(--theme-primary)' }}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
