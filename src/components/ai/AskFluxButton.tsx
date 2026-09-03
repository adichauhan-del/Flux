import { FluxLogo } from './FluxLogo'
import { cn } from '../../lib/utils'

export interface AskFluxButtonProps {
  onClick: () => void
  className?: string
}

export function AskFluxButton({ onClick, className }: AskFluxButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Ask Flux AI Assistant"
      className={cn(
        'group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-white px-5 py-2.5 text-sm font-bold text-indigo-700 shadow-lg shadow-indigo-950/15 transition-all duration-300 hover:scale-[1.03] hover:bg-white hover:text-indigo-800 hover:shadow-indigo-950/25 active:scale-[0.98]',
        className,
      )}
    >
      <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white shadow-xs transition-transform duration-300 group-hover:rotate-45">
        <FluxLogo size={16} glow />
      </span>
      <span className="tracking-tight">Ask Flux</span>
      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 group-hover:bg-indigo-100">
        AI
      </span>
    </button>
  )
}
