import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface RevisionExportToolbarProps {
  topicTitle: string
  takeaways?: string[]
  notesMarkdown: string
  className?: string
}

function slugifyTopic(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'revision-notes'
}

export function RevisionExportToolbar({
  topicTitle,
  takeaways = [],
  notesMarkdown,
  className,
}: RevisionExportToolbarProps) {
  const [copied, setCopied] = useState(false)
  const resetTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const formattedMarkdown = useMemo(() => {
    const safeTitle = topicTitle.trim() || 'Revision Notes'
    const sections: string[] = [`# ${safeTitle}`]

    if (takeaways.length > 0) {
      sections.push(
        '## Key Takeaways',
        takeaways.map((item) => `- ${item}`).join('\n'),
      )
    }

    if (notesMarkdown.trim()) {
      sections.push('## Revision Notes', notesMarkdown.trim())
    }

    return sections.join('\n\n') + '\n'
  }, [topicTitle, takeaways, notesMarkdown])

  const handleCopyNotes = async () => {
    try {
      if (!navigator.clipboard?.writeText) return
      await navigator.clipboard.writeText(formattedMarkdown)
      setCopied(true)
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false)
        resetTimerRef.current = null
      }, 2000)
    } catch {
      // Ignore clipboard permission errors in unsupported environments
    }
  }

  const handleDownloadMarkdown = () => {
    const filename = `${slugifyTopic(topicTitle)}-revision.md`
    const blob = new Blob([formattedMarkdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <button
        type="button"
        onClick={handleCopyNotes}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-white/5 transition-all"
      >
        {copied ? (
          <>
            <Check size={14} className="text-emerald-500" />
            <span>Copied!</span>
          </>
        ) : (
          <>
            <Copy size={14} style={{ color: 'var(--theme-primary)' }} />
            <span>Copy Notes</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleDownloadMarkdown}
        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 active:scale-[0.98] transition-all"
        style={{ backgroundColor: 'var(--theme-primary)' }}
      >
        <Download size={14} />
        <span>Download .md</span>
      </button>
    </div>
  )
}
