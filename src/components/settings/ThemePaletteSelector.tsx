import { Check, RotateCcw } from 'lucide-react'
import { PALETTES, useTheme, type ThemePalette } from '../../context/useTheme'
import { cn } from '../../lib/utils'

// Palettes matching the provided images + Midnight Dark:
const PALETTE_ORDER: ThemePalette[] = [
  'dreamy_mauve',
  'forest_sage',
  'royal_purple',
  'deep_ocean',
  'azure_sky',
  'midnight_dark',
]

export function ThemePaletteSelector() {
  const { theme, setTheme } = useTheme()

  const paletteList = PALETTE_ORDER.map((id) => PALETTES[id]).filter(Boolean)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Theme Palette
          </label>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a color theme to immerse the entire web app across page backgrounds, containers, accents, and navigation.
          </p>
        </div>

        {/* Reset to Default Button */}
        {theme !== 'dreamy_mauve' && (
          <button
            type="button"
            onClick={() => setTheme('dreamy_mauve')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-2xs hover:bg-slate-50 transition active:scale-95 cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Reset to default</span>
          </button>
        )}
      </div>

      {/* List of Theme Cards with Capsule Swatches matching provided images */}
      <div className="space-y-3">
        {paletteList.map((p) => {
          const isSelected = theme === p.id

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setTheme(p.id)}
              style={
                isSelected
                  ? {
                      borderColor: p.primary,
                      backgroundColor: p.isDark ? '#161616' : 'color-mix(in srgb, ' + p.lightBg + ' 40%, white 60%)',
                      boxShadow: `0 0 0 2px ${p.primary}40, 0 4px 14px -2px ${p.primary}25`,
                    }
                  : undefined
              }
              className={cn(
                'group flex w-full flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-150 cursor-pointer',
                isSelected
                  ? 'border-2 shadow-xs'
                  : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/90',
              )}
            >
              {/* Left Info: Name & Description */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    style={isSelected ? { color: p.primary } : undefined}
                    className="text-base font-bold text-slate-900 truncate"
                  >
                    {p.name}
                  </span>
                  {p.id === 'dreamy_mauve' && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Default
                    </span>
                  )}
                  {p.isDark && (
                    <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-100">
                      Dark Mode
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                  {p.description}
                </p>

                {/* Stack of Swatch Capsules with Hex Codes matching user images */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {p.swatches.map((hex, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-2xs transition-transform group-hover:scale-105"
                      style={{
                        backgroundColor: hex,
                        color: idx >= 3 && !p.isDark ? '#111827' : '#ffffff',
                        border: '1px solid rgba(0,0,0,0.1)',
                      }}
                    >
                      <span className="font-mono text-[9px] uppercase tracking-wider">{hex}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Selection Checkmark */}
              <div className="shrink-0 self-end sm:self-center">
                {isSelected ? (
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full text-white shadow-xs"
                    style={{ backgroundColor: p.primary }}
                  >
                    <Check size={16} strokeWidth={3} />
                  </div>
                ) : (
                  <div className="h-6 w-6 rounded-full border-2 border-slate-300 group-hover:border-slate-400 transition-colors" />
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
