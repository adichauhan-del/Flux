import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { getLiveIST } from '../../lib/istTime'
import { cn } from '../../lib/utils'

interface ISTClockBadgeProps {
  className?: string
  compact?: boolean
  showSeconds?: boolean
}

export function ISTClockBadge({ className, compact = false, showSeconds = true }: ISTClockBadgeProps) {
  const [ist, setIst] = useState(getLiveIST())

  useEffect(() => {
    const timer = setInterval(() => {
      setIst(getLiveIST())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div
      title={`Real Indian Standard Time (UTC+5:30) · ${ist.dateStr}`}
      className={cn(
        'group inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-md transition-all hover:border-indigo-300 hover:bg-white dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200',
        className,
      )}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>

      <Clock size={12} className="text-slate-400 dark:text-slate-500 group-hover:text-indigo-500 transition-colors" />

      <span className="font-mono font-bold tracking-tight text-slate-800 dark:text-slate-100">
        {showSeconds ? ist.timeStr : ist.timeStr.replace(/:\d{2}\s/, ' ')}
      </span>

      {!compact && (
        <span className="hidden sm:inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/50 dark:border-indigo-800/50 px-1.5 py-0.2 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
          {ist.dateStr}
        </span>
      )}
    </div>
  )
}
