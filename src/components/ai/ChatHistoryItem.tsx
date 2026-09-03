import { useState } from 'react'
import { MessageSquare, Pin, PinOff, Share2, Trash2 } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ChatHistoryItemData {
  id: string
  title: string
  created_at: string
  updated_at: string
  is_pinned: number
  share_id: string | null
  message_count?: number
}

interface ChatHistoryItemProps {
  chat: ChatHistoryItemData
  isActive: boolean
  onSelect: (chatId: string) => void
  onTogglePin: (chatId: string) => void
  onDelete: (chatId: string) => void
  onShare: (chat: ChatHistoryItemData) => void
}

function formatRelativeTime(isoString: string) {
  try {
    const date = new Date(isoString)
    const diffMs = Date.now() - date.getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  } catch {
    return ''
  }
}

export function ChatHistoryItem({
  chat,
  isActive,
  onSelect,
  onTogglePin,
  onDelete,
  onShare,
}: ChatHistoryItemProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const isPinned = chat.is_pinned === 1

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirmingDelete) {
      onDelete(chat.id)
      setConfirmingDelete(false)
    } else {
      setConfirmingDelete(true)
      setTimeout(() => setConfirmingDelete(false), 4000)
    }
  }

  return (
    <div
      onClick={() => onSelect(chat.id)}
      className={cn(
        'group relative flex cursor-pointer flex-col gap-1.5 rounded-2xl border p-3 transition-all duration-200',
        isActive
          ? 'border-indigo-300 bg-indigo-50/70 shadow-xs ring-1 ring-indigo-200'
          : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/80 hover:shadow-xs',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {isPinned && (
            <span className="shrink-0 text-indigo-600" title="Pinned chat">
              <Pin size={12} className="fill-indigo-600" />
            </span>
          )}
          <h4
            className={cn(
              'truncate text-xs font-semibold',
              isActive ? 'text-indigo-950 font-bold' : 'text-slate-800',
            )}
            title={chat.title}
          >
            {chat.title || 'Untitled study session'}
          </h4>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100">
          {/* Pin toggle button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onTogglePin(chat.id)
            }}
            title={isPinned ? 'Unpin chat' : 'Pin to top'}
            className={cn(
              'rounded-lg p-1 transition hover:bg-slate-200/70',
              isPinned ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-700',
            )}
          >
            {isPinned ? <PinOff size={13} /> : <Pin size={13} />}
          </button>

          {/* Share button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onShare(chat)
            }}
            title="Share read-only link"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <Share2 size={13} />
          </button>

          {/* Delete button */}
          <button
            type="button"
            onClick={handleDeleteClick}
            title={confirmingDelete ? 'Click again to permanently delete' : 'Delete conversation'}
            className={cn(
              'rounded-lg p-1 transition',
              confirmingDelete
                ? 'bg-rose-100 text-rose-600 ring-1 ring-rose-300'
                : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600',
            )}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span className="flex items-center gap-1">
          <MessageSquare size={10} />
          {chat.message_count !== undefined ? `${chat.message_count} messages` : 'Chat thread'}
        </span>
        <span>{formatRelativeTime(chat.updated_at)}</span>
      </div>

      {confirmingDelete && (
        <div className="mt-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 flex items-center justify-between animate-in fade-in">
          <span>Delete forever?</span>
          <span className="underline">Confirm</span>
        </div>
      )}
    </div>
  )
}
