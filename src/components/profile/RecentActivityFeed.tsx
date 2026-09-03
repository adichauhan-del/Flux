import { useEffect, useState } from 'react'
import {
  BrainCircuit,
  ClipboardCheck,
  History,
  Loader2,
  Mic,
  Sparkles,
} from 'lucide-react'
import { api, type UserActivityItem } from '../../lib/apiClient'
import { cn } from '../../lib/utils'

export function RecentActivityFeed() {
  const [activities, setActivities] = useState<UserActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getUserActivity()
      .then((data) => setActivities(data))
      .catch((err) => console.warn('Activity feed error:', err))
      .finally(() => setLoading(false))
  }, [])

  const getIcon = (type: UserActivityItem['type']) => {
    switch (type) {
      case 'quiz':
        return BrainCircuit
      case 'voice':
        return Mic
      case 'note':
        return ClipboardCheck
      case 'chat':
      default:
        return Sparkles
    }
  }

  const getBadgeStyle = (accent: string) => {
    switch (accent) {
      case 'violet':
        return 'bg-violet-50 text-violet-700 border-violet-200'
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200'
      case 'emerald':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200'
      case 'indigo':
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200'
    }
  }

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Live Stream</div>
          <h3 className="mt-0.5 text-base font-bold text-slate-900 flex items-center gap-2">
            <History size={16} className="text-slate-500" />
            <span>Recent Activity</span>
          </h3>
        </div>
      </div>

      {loading ? (
        <div className="py-8 flex justify-center text-slate-400">
          <Loader2 size={20} className="animate-spin text-indigo-600" />
        </div>
      ) : activities.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No recent activity recorded yet. Start a quiz or ask Flux to get going!
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {activities.map((item) => {
            const Icon = getIcon(item.type)

            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-1 transition hover:bg-slate-50/50 rounded-xl px-2"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                      getBadgeStyle(item.accent),
                    )}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </div>

                <span className="shrink-0 text-[11px] font-medium text-slate-400">
                  {item.timestamp}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
