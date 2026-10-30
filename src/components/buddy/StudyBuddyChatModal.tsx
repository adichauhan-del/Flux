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
  Target,
  Coffee,
  Brain,
  MessageSquare,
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

  // Initialize friendly welcoming message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const level = buddyProfile?.level || 1
      const streak = buddyProfile?.loginStreak || 1
      setMessages([
        {
          id: 'welcome-1',
          role: 'assistant',
          content: `Hey there! 🐾 I'm Flux, your best friend & personal study companion! (Level ${level} · ${streak}-day streak 🔥)\n\nI'm right here with you to talk about **literally anything**:\n• 🎯 **Study Strategy & Exam Plans:** Need a high-yield timetable, Pomodoro split, or revision roadmap? Just ask!\n• 🧠 **Master Tricky Doubts:** I explain any concept across tech, coding, science, or college subjects with relatable real-life analogies.\n• ☕ **Motivation & Venting:** Feeling tired, stressed, or low on energy? Talk to me anytime.\n• 💬 **Casual Chit-Chat:** How was your day? What are you curious about?\n\nBata, aaj kya baat karein?`,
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
          content: "Arey bhai, connection me thoda issue aaya, but tera progress aur streak 100% safe hai! Chalo ek second me wapas try karte hain.",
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

  // Format assistant text with basic bolding and readable paragraphs
  const renderFormattedText = (text: string) => {
    // Strip [[navigate:...]] tokens
    const cleanText = text.replace(/\[\[navigate:[^|]+\|[^\]]+\]\]/g, '').trim()
    const paragraphs = cleanText.split('\n')

    return (
      <div className="space-y-2 text-sm leading-relaxed">
        {paragraphs.map((para, pIdx) => {
          if (!para.trim()) return <div key={pIdx} className="h-1" />

          // Parse **bold** parts
          const parts = para.split(/(\*\*[^*]+\*\*)/g)
          return (
            <p key={pIdx} className="leading-relaxed">
              {parts.map((part, partIdx) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                  return (
                    <strong key={partIdx} className="font-bold text-slate-900 dark:text-white">
                      {part.slice(2, -2)}
                    </strong>
                  )
                }
                return part
              })}
            </p>
          )
        })}
      </div>
    )
  }

  // Parse message content and attach action navigation chips
  const renderMessageContent = (content: string, navSuggestions?: Array<{ route: string; label: string }>) => {
    return (
      <div className="space-y-3">
        {renderFormattedText(content)}

        {/* Render Interactive Action Navigation Chips */}
        {navSuggestions && navSuggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100 dark:border-white/5">
            {navSuggestions.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleNavigate(item.route)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold shadow-2xs hover:brightness-95 transition-all active:scale-95 cursor-pointer bg-indigo-500/10 dark:bg-white/10 border-indigo-500/20 dark:border-white/15 text-indigo-700 dark:text-indigo-300"
              >
                <Compass size={13} className="text-indigo-600 dark:text-indigo-400" />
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

  const quickPrompts = [
    { icon: MessageSquare, label: "Hey Flux! Kaisa hai tu? Let's chat", prompt: "Hey Flux! Kaisa hai tu? Aaj ka din kaisa chal raha hai?" },
    { icon: Target, label: "Bana de mera practical 7-day study plan", prompt: "Bhai, mera ek practical 7-day study roadmap & daily time-table bana de mere subjects ke according." },
    { icon: Coffee, label: "Mann nahi kar raha padhne ka, motivate kar", prompt: "Bhai sach batau to aaj padhne ka bilkul mann nahi kar raha, bahut thak gaya hu. Kuch motivation aur advice de." },
    { icon: Brain, label: "Explain a tough concept with easy analogies", prompt: "Mujhe ek tough engineering / CS concept (like Virtual Memory or Semaphores) ekdam simple real-life pizza/kitchen analogy se samjha." },
    { icon: Sparkles, label: "How are my weak spots & exam readiness?", prompt: "Meri overall exam readiness aur weak concepts ka review karke bata ki mujhe sabse pehle kispe focus karna chahiye." },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="flex flex-col h-[660px] w-full max-w-2xl rounded-[28px] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0B0F19] shadow-2xl overflow-hidden text-slate-900 dark:text-white transition-colors">
        {/* HEADER */}
        <div
          className="relative border-b border-slate-100 dark:border-white/10 p-4 text-white"
          style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-2 ring-white/20 shadow-inner">
                <span className="text-2xl animate-bounce duration-1000">🐾</span>
                <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0B0F19]">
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
                    {streak}d streak
                  </span>
                </div>
                <p className="text-xs text-indigo-100">Your Friendly Best Friend & Master Study Tutor</p>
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
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full rounded-full bg-white transition-all duration-500 shadow-xs"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* EXPANDABLE BUDDY STATS DRAWER */}
        {statsExpanded && (
          <div className="border-b border-slate-100 dark:border-white/10 bg-slate-50/90 dark:bg-[#0E1526] p-4 animate-in slide-in-from-top-3 duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <History size={13} />
                <span>Companion Experience Breakdown</span>
              </div>
              <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">Total XP: {xp}</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center mb-3">
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-2">
                <div className="text-[10px] uppercase font-bold text-slate-400">Current Level</div>
                <div className="text-sm font-black text-slate-800 dark:text-white">Lvl {level}</div>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-2">
                <div className="text-[10px] uppercase font-bold text-slate-400">Login Streak</div>
                <div className="text-sm font-black text-amber-600 dark:text-amber-400">{streak} Days</div>
              </div>
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-2">
                <div className="text-[10px] uppercase font-bold text-slate-400">To Next Level</div>
                <div className="text-sm font-black text-indigo-600 dark:text-indigo-400">{nextLevelThresholdXp - currentLevelXp} XP</div>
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
                    className="flex items-center justify-between rounded-lg border border-slate-100 dark:border-white/5 bg-white dark:bg-[#111827] px-2.5 py-1 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={12} className="text-emerald-500" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">{log.reason}</span>
                    </div>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">+{log.amount} XP</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* CHAT MESSAGES BODY */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-[#070B14]">
          {messages.map((m) => {
            const isUser = m.role === 'user'
            return (
              <div
                key={m.id}
                className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in duration-200`}
              >
                {!isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-xs text-sm">
                    🐾
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-4 shadow-2xs ${
                    isUser
                      ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 text-white rounded-tr-none'
                      : 'border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 rounded-tl-none'
                  }`}
                >
                  {isUser ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
                  ) : (
                    renderMessageContent(m.content, m.navigationSuggestions)
                  )}
                  <div
                    className={`mt-1.5 text-[10px] ${
                      isUser ? 'text-indigo-200 text-right' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>
              </div>
            )
          })}

          {loading && (
            <div className="flex gap-2.5 justify-start animate-in fade-in duration-150">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-xs text-sm">
                🐾
              </div>
              <div className="rounded-2xl rounded-tl-none border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-2xs">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Sparkles size={14} className="animate-spin text-indigo-500" />
                  <span>Flux is thinking & crafting the best advice for you...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* SUGGESTED QUICK PROMPTS (Always accessible at start or scrollable chips) */}
        {messages.length <= 3 && !loading && (
          <div className="px-4 py-2.5 bg-white dark:bg-[#0B0F19] border-t border-slate-100 dark:border-white/10 overflow-x-auto scrollbar-none flex items-center gap-2">
            {quickPrompts.map((p, idx) => {
              const Icon = p.icon
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(p.prompt)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all cursor-pointer shrink-0 active:scale-95"
                >
                  <Icon size={12} className="text-indigo-500 shrink-0" />
                  <span>{p.label}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* INPUT FOOTER */}
        <div className="p-3.5 border-t border-slate-100 dark:border-white/10 bg-white dark:bg-[#0B0F19]">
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
              placeholder="Talk to Flux about anything — doubts, study strategy, motivation, or just say hi..."
              className="flex-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#111827] px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#151D2E] focus:border-indigo-600 dark:focus:border-indigo-500 focus:outline-hidden transition"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || loading}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-sm hover:brightness-110 transition active:scale-95 disabled:opacity-40 cursor-pointer"
              title="Send to Flux"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
