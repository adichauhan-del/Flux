import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  X,
  Send,
  Sparkles,
  Award,
  Flame,
  ChevronDown,
  ChevronUp,
  Compass,
  ArrowRight,
  History,
  CheckCircle2,
} from 'lucide-react'
import {
  api,
  type StudyBuddyProfile,
  type StudyBuddyXpLog,
} from '../../lib/apiClient'

export interface StudyBuddyChatModalProps {
  isOpen: boolean
  onClose: () => void
  buddyProfile: StudyBuddyProfile | null
  onBuddyUpdate: (updated: StudyBuddyProfile) => void
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  navigationSuggestions?: Array<{ route: string; label: string }>
}

export function StudyBuddyChatModal({
  isOpen,
  onClose,
  buddyProfile,
  onBuddyUpdate,
}: StudyBuddyChatModalProps) {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [statsExpanded, setStatsExpanded] = useState(false)
  const [xpLogs, setXpLogs] = useState<StudyBuddyXpLog[]>([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Initialize initial message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const level = buddyProfile?.level || 1
      const streak = buddyProfile?.loginStreak || 1
      setMessages([
        {
          id: 'welcome-1',
          role: 'assistant',
          content: `Hey there! 🐾 I'm Flux, your study companion (Level ${level} · ${streak}-day streak). I've got your real-time performance, syllabus goals, and concept map locked in. What can we tackle today?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    }
  }, [isOpen, buddyProfile])

  // Load XP logs when stats expanded
  useEffect(() => {
    if (statsExpanded && xpLogs.length === 0) {
      setLoadingLogs(true)
      api
        .getStudyBuddyXpLogs()
        .then((res) => setXpLogs(res.logs || []))
        .catch(() => {})
        .finally(() => setLoadingLogs(false))
    }
  }, [statsExpanded])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  if (!isOpen) return null

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim()
    if (!text || loading) return

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setLoading(true)

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }))

      const res = await api.sendStudyBuddyMessage(text, historyPayload)

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        navigationSuggestions: res.navigationSuggestions,
      }

      setMessages((prev) => [...prev, assistantMsg])
      if (res.buddy) {
        onBuddyUpdate(res.buddy)
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          content: "I'm having a little trouble connecting right now, but your streak and progress are completely safe! Let's try again in a second.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleNavigate = (route: string) => {
    onClose()
    navigate(route)
  }

  // Parse message content to replace [[navigate:/route|Label]] with interactive chips if inline
  const renderMessageContent = (content: string, navSuggestions?: Array<{ route: string; label: string }>) => {
    // Strip [[navigate:...]] tokens from the text display
    const cleanText = content.replace(/\[\[navigate:[^|]+\|[^\]]+\]\]/g, '').trim()

    return (
      <div className="space-y-2.5">
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{cleanText}</p>

        {/* Render Interactive Action Navigation Chips */}
        {navSuggestions && navSuggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {navSuggestions.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleNavigate(item.route)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold shadow-2xs hover:brightness-95 transition-all active:scale-95 cursor-pointer"
                style={{
                  borderColor: 'var(--theme-border)',
                  backgroundColor: 'color-mix(in srgb, var(--theme-bg-tint) 70%, white 30%)',
                  color: 'var(--theme-primary)',
                }}
              >
                <Compass size={13} style={{ color: 'var(--theme-primary)' }} />
                <span>{item.label}</span>
                <ArrowRight size={12} className="opacity-60" />
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  const level = buddyProfile?.level || 1
  const xp = buddyProfile?.xp || 0
  const currentLevelXp = buddyProfile?.currentLevelXp ?? 0
  const nextLevelThresholdXp = buddyProfile?.nextLevelThresholdXp ?? 150
  const progressPercent = buddyProfile?.progressPercent ?? 0
  const streak = buddyProfile?.loginStreak || 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="flex flex-col h-[640px] w-full max-w-xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl overflow-hidden">
        {/* HEADER */}
        <div
          className="relative border-b border-slate-100 p-4 text-white"
          style={{ background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-accent))' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-2 ring-white/20 shadow-inner">
                <span className="text-2xl animate-bounce duration-1000">🐾</span>
                <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white">
                  <div className="h-1.5 w-1.5 rounded-full bg-white" />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold tracking-tight text-white">Flux</h3>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white">
                    Lvl {level}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                    <Flame size={12} className="text-amber-300" />
                    {streak}d
                  </span>
                </div>
                <p className="text-xs text-white/80">Your AI Study Buddy Companion</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStatsExpanded(!statsExpanded)}
                className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition cursor-pointer"
                title="Buddy Stats & XP History"
              >
                <Award size={14} className="text-amber-300" />
                <span>Stats</span>
                {statsExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white/80 hover:bg-white/25 hover:text-white transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* XP Progress Bar in Header */}
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-white/90">
              <span>Level {level} Progress</span>
              <span>
                {currentLevelXp} / {nextLevelThresholdXp} XP ({progressPercent}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* EXPANDABLE BUDDY STATS DRAWER */}
        {statsExpanded && (
          <div className="border-b border-slate-100 bg-slate-50/90 p-4 animate-in slide-in-from-top-3 duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <History size={13} />
                <span>Companion Experience Breakdown</span>
              </div>
              <span className="text-xs font-extrabold text-indigo-600">Total XP: {xp}</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center mb-3">
              <div className="rounded-xl border border-slate-200/80 bg-white p-2">
                <div className="text-[10px] uppercase font-bold text-slate-400">Current Level</div>
                <div className="text-sm font-black text-slate-800">Lvl {level}</div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-2">
                <div className="text-[10px] uppercase font-bold text-slate-400">Login Streak</div>
                <div className="text-sm font-black text-amber-600">{streak} Days</div>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-2">
                <div className="text-[10px] uppercase font-bold text-slate-400">To Next Level</div>
                <div className="text-sm font-black text-indigo-600">{nextLevelThresholdXp - currentLevelXp} XP</div>
              </div>
            </div>

            <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
              {loadingLogs ? (
                <div className="py-3 text-center text-xs text-slate-400">Loading XP logs...</div>
              ) : xpLogs.length === 0 ? (
                <div className="py-2 text-center text-xs text-slate-400">
                  Earn XP by logging in daily, completing tests, and creating notes!
                </div>
              ) : (
                xpLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-white px-2.5 py-1 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={12} className="text-emerald-500" />
                      <span className="font-medium text-slate-700">{log.reason}</span>
                    </div>
                    <span className="font-bold text-indigo-600">+{log.amount} XP</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* CHAT MESSAGES BODY */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
          {messages.map((m) => {
            const isUser = m.role === 'user'
            return (
              <div
                key={m.id}
                className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in duration-200`}
              >
                {!isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs text-sm">
                    🐾
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl p-3.5 shadow-2xs ${
                    isUser
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'border border-slate-200/80 bg-white text-slate-800 rounded-tl-none'
                  }`}
                >
                  {isUser ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
                  ) : (
                    renderMessageContent(m.content, m.navigationSuggestions)
                  )}
                  <div
                    className={`mt-1 text-[10px] ${
                      isUser ? 'text-indigo-200 text-right' : 'text-slate-400'
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>
              </div>
            )
          })}

          {loading && (
            <div className="flex gap-2.5 justify-start">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs text-sm">
                🐾
              </div>
              <div className="rounded-2xl rounded-tl-none border border-slate-200 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Sparkles size={13} className="animate-spin text-indigo-600" />
                  <span>Flux is analyzing your performance...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* SUGGESTED QUICK PROMPTS (only show if few messages) */}
        {messages.length <= 2 && !loading && (
          <div className="px-4 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
            {[
              'How am I doing in OS?',
              'What should I focus on today?',
              'Am I ready for my exams?',
              'Give me a motivational boost!',
            ].map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(p)}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* INPUT FOOTER */}
        <div className="p-3 border-t border-slate-100 bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSendMessage()
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask Flux about your subjects, weak spots, or study plan..."
              className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:outline-hidden transition"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || loading}
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 transition active:scale-95 disabled:opacity-40 cursor-pointer"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
