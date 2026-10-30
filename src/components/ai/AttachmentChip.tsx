import { FileText, Globe, Image as ImageIcon, Mic, X } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ClientAttachment {
  id: string
  type: 'image' | 'doc' | 'pdf' | 'url' | 'voice_note'
  name: string
  file?: File
  url?: string
  size?: number
  extractedText?: string
  summary?: string
}

interface AttachmentChipProps {
  attachment: ClientAttachment
  onRemove?: (id: string) => void
  onView?: (attachment: ClientAttachment) => void
  readOnly?: boolean
  className?: string
}

export function AttachmentChip({
  attachment,
  onRemove,
  onView,
  readOnly = false,
  className,
}: AttachmentChipProps) {
  const getIcon = () => {
    switch (attachment.type) {
      case 'image':
        return <ImageIcon size={14} className="text-amber-500" />
      case 'pdf':
        return <FileText size={14} className="text-rose-500" />
      case 'doc':
        return <FileText size={14} className="text-blue-500" />
      case 'url':
        return <Globe size={14} className="text-emerald-500" />
      case 'voice_note':
        return <Mic size={14} className="text-violet-500" />
      default:
        return <FileText size={14} className="text-slate-500" />
    }
  }

  const getTypeLabel = () => {
    switch (attachment.type) {
      case 'image':
        return 'Photo'
      case 'pdf':
        return 'PDF'
      case 'doc':
        return 'Doc'
      case 'url':
        return 'Link'
      case 'voice_note':
        return 'Voice Note'
      default:
        return 'File'
    }
  }

  return (
    <div
      onClick={() => {
        if (onView && attachment.type === 'pdf') {
          onView(attachment)
        }
      }}
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/90 py-1 pl-2.5 pr-2 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-xs transition-all hover:border-slate-300 hover:bg-white',
        onView && attachment.type === 'pdf' && 'cursor-pointer hover:border-rose-300 hover:bg-rose-50/50',
        className,
      )}
    >
      <span className="flex items-center gap-1">
        {getIcon()}
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{getTypeLabel()}:</span>
      </span>

      <span
        className="max-w-[140px] truncate text-slate-800 md:max-w-[200px]"
        title={onView && attachment.type === 'pdf' ? `Click to open ${attachment.name} in Full-Screen Reader` : (attachment.name || attachment.url)}
      >
        {attachment.name || attachment.url}
      </span>

      {!readOnly && onRemove && (
        <button
          type="button"
          onClick={() => onRemove(attachment.id)}
          className="ml-0.5 rounded-full p-0.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
          aria-label={`Remove ${attachment.name}`}
        >
          <X size={12} />
        </button>
      )}
    </div>
  )
}
