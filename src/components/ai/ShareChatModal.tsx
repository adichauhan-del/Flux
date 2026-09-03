import { useState } from 'react'
import { Check, Copy, ExternalLink, Share2, X } from 'lucide-react'

interface ShareChatModalProps {
  isOpen: boolean
  chatId: string
  chatTitle: string
  onClose: () => void
}

export function ShareChatModal({ isOpen, chatId, chatTitle, onClose }: ShareChatModalProps) {
  const [shareUrl, setShareUrl] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const ensureShareLink = async () => {
    if (shareUrl) return
    setLoading(true)
    setError(null)
    try {
      const resp = await fetch(`/api/chats/${chatId}/share`, { method: 'POST' })
      if (!resp.ok) throw new Error('Failed to generate share link')
      const data = await resp.json()
      setShareUrl(data.shareUrl || `${window.location.origin}/shared/chat/${data.shareId || chatId}`)
    } catch (err: any) {
      setError(err.message || 'Could not create shareable link')
    } finally {
      setLoading(false)
    }
  }

  // Trigger link generation on mount
  if (!shareUrl && !loading && !error) {
    ensureShareLink()
  }

  const handleCopy = () => {
    if (!shareUrl) return
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const handleWhatsAppShare = () => {
    if (!shareUrl) return
    const text = encodeURIComponent(`Check out this Ask Flux study session notes on "${chatTitle}": ${shareUrl}`)
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Share2 size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Share Ask Flux Chat</h3>
              <p className="text-xs text-slate-500">Read-only link for peers & study groups</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Thread Title</div>
            <div className="mt-1 text-sm font-bold text-slate-800 line-clamp-1">{chatTitle}</div>
          </div>

          {loading ? (
            <div className="py-6 text-center text-xs text-slate-500 animate-pulse">Generating shareable link...</div>
          ) : error ? (
            <div className="rounded-2xl bg-rose-50 p-3 text-xs text-rose-600">{error}</div>
          ) : (
            <>
              <div>
                <label className="text-xs font-semibold text-slate-700">Public Link (Read-Only)</label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    readOnly
                    value={shareUrl}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 select-all focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
                >
                  <ExternalLink size={14} />
                  <span>Share via WhatsApp</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-400 text-center">
                Recipients can view the full question, answers, attachments & notes without editing rights.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
