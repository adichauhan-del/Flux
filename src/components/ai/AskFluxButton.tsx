import { motion } from 'framer-motion'
import { FluxLogo } from './FluxLogo'
import { cn } from '../../lib/utils'

export interface AskFluxButtonProps {
  onClick: () => void
  className?: string
}

export function AskFluxButton({ onClick, className }: AskFluxButtonProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 500, damping: 26 }}
      className={cn('relative inline-flex items-center justify-center p-[2px] rounded-full group cursor-pointer select-none', className)}
    >
      {/* Precision Apple Intelligence Iridescent Rim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full animate-spin-conic opacity-80 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: 'conic-gradient(from 0deg, #6366F1, #8B5CF6, #06B6D4, #3B82F6, #A855F7, #6366F1)',
        }}
      />

      {/* Subtle Specular Luminous Halos */}
      <div
        aria-hidden="true"
        className="absolute -inset-1 rounded-full blur-md opacity-40 animate-spin-conic group-hover:opacity-75 transition-opacity duration-300"
        style={{
          background: 'conic-gradient(from 0deg, #6366F1, #8B5CF6, #06B6D4, #3B82F6, #A855F7, #6366F1)',
        }}
      />

      {/* Obsidian Titanium Surface */}
      <motion.button
        type="button"
        onClick={onClick}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 500, damping: 24 }}
        aria-label="Ask Flux AI Assistant"
        className="relative z-10 inline-flex items-center gap-2.5 rounded-full bg-[#090D16] px-5 py-2.5 text-sm font-bold text-white shadow-2xl border border-white/10 backdrop-blur-xl transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 via-violet-500 to-cyan-400 text-white shadow-xs transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
          <FluxLogo size={16} glow />
        </span>
        <span className="tracking-tight text-white font-extrabold text-sm">Ask Flux</span>
        <span className="inline-flex items-center rounded-full bg-indigo-500/20 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-200">
          AI
        </span>
      </motion.button>
    </motion.div>
  )
}
