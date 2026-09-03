import React, { useEffect, useState } from 'react'
import { AlertCircle, Check, GraduationCap, HeartHandshake, Loader2, Zap } from 'lucide-react'
import { api } from '../../lib/apiClient'
import { useTheme, type AIPersonality } from '../../context/useTheme'
import { cn } from '../../lib/utils'

interface PersonalityOption {
  id: AIPersonality
  title: string
  subtitle: string
  icon: React.ElementType
  badge: string
  description: string
  sampleQuote: string
}

const PERSONALITIES: PersonalityOption[] = [
  {
    id: 'professional',
    title: 'Professional',
    subtitle: 'Formal Academic Scholar',
    icon: GraduationCap,
    badge: 'Formal',
    description:
      'Rigorous scholarly clarity, structured analytical headings, and formal mathematical/engineering precision.',
    sampleQuote:
      '“The Memory Management Unit (MMU) translates virtual pages to physical frames by verifying page table valid bits.”',
  },
  {
    id: 'friendly',
    title: 'Friendly',
    subtitle: 'Warm & Encouraging Tutor',
    icon: HeartHandshake,
    badge: 'Supportive',
    description:
      'Supportive study-buddy energy, relatable everyday analogies, patient breakdowns, and gentle positive reinforcement.',
    sampleQuote:
      '“Think of virtual memory like an organized bookshelf — if a book isn’t in your hands, the OS smoothly grabs it for you!”',
  },
  {
    id: 'genz',
    title: 'Gen-Z Slang',
    subtitle: 'Hype College Study Friend',
    icon: Zap,
    badge: 'High Energy',
    description:
      'Modern collegiate slang (“no cap”, “fr fr”, “W concept”, “hits different”) while keeping academic facts 100% accurate.',
    sampleQuote:
      '“Virtual memory is lowkey a lifesaver fr fr. The MMU handles address translation so your process never crashes, huge W!”',
  },
]

export function AIPersonalitySelector() {
  const { personality: contextPersonality, setPersonality: setContextPersonality } = useTheme()

  // Real DB state tracking
  const [selectedPersonality, setSelectedPersonality] = useState<AIPersonality | null>(null)
  const [persistedPersonality, setPersistedPersonality] = useState<AIPersonality | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [savingId, setSavingId] = useState<AIPersonality | null>(null)
  const [savedSuccessId, setSavedSuccessId] = useState<AIPersonality | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // 1. Fetch real saved state from database on page load
  useEffect(() => {
    let isMounted = true

    api
      .getUserSettings()
      .then((settings) => {
        if (!isMounted) return
        const dbTone = settings.ai_personality
        const validatedTone: AIPersonality =
          dbTone && ['professional', 'friendly', 'genz'].includes(dbTone)
            ? (dbTone as AIPersonality)
            : 'professional'

        setSelectedPersonality(validatedTone)
        setPersistedPersonality(validatedTone)
        if (contextPersonality !== validatedTone) {
          setContextPersonality(validatedTone)
        }
      })
      .catch((err) => {
        if (!isMounted) return
        console.warn('Failed to load user settings for personality selector:', err)
        // Fall back to context personality if initial fetch fails
        setSelectedPersonality(contextPersonality || 'professional')
        setPersistedPersonality(contextPersonality || 'professional')
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  // 2. Handle card selection with immediate persistence and revert on failure
  const handleSelect = async (newTone: AIPersonality) => {
    if (savingId || selectedPersonality === newTone) return

    const previousPersisted = persistedPersonality || selectedPersonality || 'professional'

    // (a) Optimistically update UI selection
    setSelectedPersonality(newTone)
    setSavingId(newTone)
    setErrorMessage(null)
    setSavedSuccessId(null)

    try {
      // (b) Persist to database via dedicated PATCH endpoint
      const res = await api.updateAiPersonality(newTone)

      if (res.success && res.ai_personality === newTone) {
        // (c) Confirmed saved in DB
        setPersistedPersonality(newTone)
        setContextPersonality(newTone)
        setSavedSuccessId(newTone)

        // Clear "Saved ✓" indicator after 2.5s
        setTimeout(() => {
          setSavedSuccessId((current) => (current === newTone ? null : current))
        }, 2500)
      } else {
        throw new Error('Database did not confirm the new AI personality.')
      }
    } catch (err: any) {
      console.error('Failed to save AI personality:', err)

      // Revert UI to the last confirmed persisted state
      setSelectedPersonality(previousPersisted)
      setErrorMessage(
        err.message || 'Failed to update AI personality. Reverted selection to your saved preference.',
      )
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Ask Flux AI Tone & Persona
          </label>
          <p className="text-xs text-slate-500 mt-0.5">
            Select the conversational style Ask Flux uses to explain complex concepts in chat, smart notes, and assessments.
          </p>
        </div>

        {/* Real-time Status Indicator */}
        {savingId && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            <Loader2 size={12} className="animate-spin" />
            <span>Saving changes...</span>
          </div>
        )}
        {!savingId && savedSuccessId && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 animate-in fade-in duration-200">
            <Check size={12} strokeWidth={3} />
            <span>Saved to preferences</span>
          </div>
        )}
      </div>

      {/* Error Alert with Revert Notice */}
      {errorMessage && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 animate-in fade-in">
          <AlertCircle size={16} className="shrink-0 text-red-500" />
          <span className="flex-1">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-[11px] font-semibold text-red-800 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading Skeleton during initial load */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 rounded-2xl border-2 border-slate-100 bg-slate-50/60 p-4 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-10 w-10 rounded-xl bg-slate-200" />
                <div className="h-4 w-24 rounded bg-slate-200" />
                <div className="h-3 w-36 rounded bg-slate-100" />
                <div className="h-12 w-full rounded bg-slate-100" />
              </div>
              <div className="h-14 w-full rounded-xl bg-slate-200/50" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {PERSONALITIES.map((item) => {
            const Icon = item.icon
            const isSelected = selectedPersonality === item.id
            const isSavingThis = savingId === item.id
            const isSavedThis = savedSuccessId === item.id

            return (
              <button
                key={item.id}
                type="button"
                disabled={Boolean(savingId)}
                onClick={() => handleSelect(item.id)}
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--theme-primary)',
                        backgroundColor: 'var(--theme-bg-tint)',
                        boxShadow: '0 0 0 1px var(--theme-primary)',
                      }
                    : undefined
                }
                className={cn(
                  'relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all duration-200 cursor-pointer',
                  isSelected
                    ? 'shadow-md ring-1 ring-(--theme-primary)'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                  savingId && !isSavingThis && 'opacity-70 cursor-not-allowed',
                )}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      style={
                        isSelected
                          ? { backgroundColor: 'var(--theme-primary)', color: '#ffffff' }
                          : undefined
                      }
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-xl transition',
                        !isSelected && 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {isSavingThis ? (
                        <Loader2 size={20} className="animate-spin text-slate-500" />
                      ) : (
                        <Icon size={20} />
                      )}
                    </div>

                    {isSavingThis ? (
                      <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Loader2 size={10} className="animate-spin" />
                        Saving...
                      </span>
                    ) : isSavedThis ? (
                      <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 animate-in fade-in">
                        <Check size={10} strokeWidth={3} />
                        Saved ✓
                      </span>
                    ) : isSelected ? (
                      <div className="flex items-center gap-1">
                        <span
                          style={{ color: 'var(--theme-primary)' }}
                          className="text-[10px] font-bold uppercase tracking-wider mr-1 hidden sm:inline"
                        >
                          Active
                        </span>
                        <div
                          style={{ backgroundColor: 'var(--theme-primary)' }}
                          className="flex h-5 w-5 items-center justify-center rounded-full text-white shadow-xs"
                        >
                          <Check size={12} strokeWidth={3} />
                        </div>
                      </div>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                        {item.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-3">
                    <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{item.title}</span>
                      {isSelected && (
                        <span
                          style={{ backgroundColor: 'var(--theme-primary)' }}
                          className="h-1.5 w-1.5 rounded-full"
                        />
                      )}
                    </div>
                    <div
                      style={isSelected ? { color: 'var(--theme-primary)' } : undefined}
                      className="text-[11px] font-medium text-slate-500"
                    >
                      {item.subtitle}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.description}</p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Response Preview:
                  </div>
                  <div className="mt-1 text-[11px] italic leading-snug text-slate-700">
                    {item.sampleQuote}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
