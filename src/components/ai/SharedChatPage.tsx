import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  Mic,
  Sparkles,
  User,
} from 'lucide-react'
import { AttachmentChip, type ClientAttachment } from './AttachmentChip'

interface SharedMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  attachments?: ClientAttachment[] | null
  created_at: string
  sources?: string[]
}

interface SharedChatData {
  id: string
  user_id: string
  title: string
  created_at: string
  updated_at: string
  messages: SharedMessage[]
}

export function SharedChatPage() {
  const { shareId } = useParams<{ shareId: string }>()
  const navigate = useNavigate()

  const [chat, setChat] = useState<SharedChatData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const fetchSharedChat = async () => {
      if (!shareId) return
      setLoading(true)
      try {
        const res = await fetch(`/api/shared/chat/${shareId}`)
        if (!res.ok) {
          throw new Error('Shared study session not found or link has expired.')
        }
        const data = await res.json()
        setChat(data)
      } catch (err: any) {
        setError(err.message || 'Could not load conversation.')
      } finally {
        setLoading(false)
      }
    }

    fetchSharedChat()
  }, [shareId])

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleWhatsApp = () => {
    const text = encodeURIComponent(`Shared study notes on "${chat?.title || 'Study Session'}": ${window.location.href}`)
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank')
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-3 text-slate-600">
          <Loader2 size={24} className="animate-spin text-indigo-600" />
          <span className="text-sm font-semibold">Loading shared study session...</span>
        </div>
      </div>
    )
  }

  if (error || !chat) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Lock size={28} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">Conversation Unavailable</h2>
          <p className="mt-2 text-xs text-slate-500">{error || 'This conversation does not exist or has been deleted.'}</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-indigo-50/20 to-slate-50 text-slate-900">
      {/* Top Banner */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              title="Return to PR•FLUX Dashboard"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                  <Sparkles size={11} />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Ask Flux Study Assistant</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  Read-Only View
                </span>
              </div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg line-clamp-1">{chat.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span className="hidden sm:inline">{copied ? 'Link Copied' : 'Copy Link'}</span>
            </button>

            <button
              type="button"
              onClick={handleWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition"
            >
              <ExternalLink size={14} />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Conversation Container */}
      <main className="mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
        {chat.messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role !== 'user' && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-blue-500 text-white shadow-xs">
                <Bot size={18} />
              </div>
            )}

            <div
              className={`max-w-[88%] rounded-[24px] p-5 text-xs sm:text-sm leading-relaxed shadow-sm ${
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-br-xs'
                  : 'border border-slate-200 bg-white text-slate-800 rounded-bl-xs'
              }`}
            >
              {/* Attachments if any */}
              {msg.attachments && msg.attachments.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {msg.attachments.map((att) => (
                    <AttachmentChip
                      key={att.id}
                      attachment={att}
                      readOnly
                      className={msg.role === 'user' ? 'border-white/20 bg-white/10 text-white' : ''}
                    />
                  ))}
                </div>
              )}

              {/* Voice Note Lecture Summary Callout */}
              {msg.role === 'assistant' &&
                msg.attachments?.some((a) => a.type === 'voice_note' && a.summary) && (
                  <div className="mb-3 rounded-2xl border border-violet-200 bg-violet-50/80 p-3 text-slate-800">
                    <div className="flex items-center gap-1.5 font-bold text-violet-800 text-xs">
                      <Mic size={14} />
                      <span>Lecture Summary Notes</span>
                    </div>
                    <div className="mt-1 text-xs">
                      {msg.attachments.find((a) => a.type === 'voice_note')?.summary}
                    </div>
                  </div>
                )}

              {/* Message Content */}
              <div className="whitespace-pre-wrap">{msg.content}</div>

              {/* Sources */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-2.5">
                  <div className="text-[11px] font-bold text-slate-400">Sources & Grounding:</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {msg.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.startsWith('http') ? src : `https://google.com/search?q=${encodeURIComponent(src)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50"
                      >
                        <Globe size={10} />
                        <span>{src}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-slate-200 text-slate-600">
                <User size={18} />
              </div>
            )}
          </div>
        ))}

        {/* Read-Only Call to Action */}
        <div className="mt-10 rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-violet-50 to-white p-6 text-center shadow-xs">
          <div className="inline-flex rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-800">
            Adaptive Learning Platform
          </div>
          <h3 className="mt-3 text-lg font-bold text-slate-900">Want to start your own AI study session?</h3>
          <p className="mt-1 text-xs text-slate-600 max-w-md mx-auto">
            Solve problems, practice adaptive quizzes, and convert your course lectures into smart notes.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-200 hover:brightness-110 transition"
          >
            Enter Student Workspace
          </button>
        </div>
      </main>
    </div>
  )
}
