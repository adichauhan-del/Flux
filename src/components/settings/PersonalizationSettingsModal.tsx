import { useState } from 'react'
import { RotateCcw, Sliders, X } from 'lucide-react'
import { AIPersonalitySelector } from './AIPersonalitySelector'
import { ThemePaletteSelector } from './ThemePaletteSelector'
import { useTheme } from '../../context/useTheme'

interface PersonalizationSettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export function PersonalizationSettingsModal({ isOpen, onClose }: PersonalizationSettingsModalProps) {
  const { resetToDefaults } = useTheme()
  const [resetting, setResetting] = useState(false)

  if (!isOpen) return null

  const handleReset = async () => {
    setResetting(true)
    try {
      await resetToDefaults()
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 sm:p-6 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-[28px] border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-150 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl shadow-2xs"
              style={{ backgroundColor: 'var(--theme-bg-tint)', color: 'var(--theme-primary)' }}
            >
              <Sliders size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">App-Wide Personalization</h2>
              <p className="text-xs text-slate-500">Customize visual theme palette and Ask Flux AI tone</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Theme Palette */}
          <ThemePaletteSelector />

          <hr className="border-slate-100" />

          {/* AI Personality */}
          <AIPersonalitySelector />
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw size={14} className={resetting ? 'animate-spin' : ''} />
            <span>Reset to Default</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            style={{ backgroundColor: 'var(--theme-primary)' }}
            className="rounded-xl px-5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90 active:scale-95 transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
