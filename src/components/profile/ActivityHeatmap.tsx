import { useMemo } from 'react'
import { Flame } from 'lucide-react'
import { useTheme } from '../../context/useTheme'

interface DayActivity {
  date: string
  dayOfWeek: number
  count: number
  label: string
}

export function ActivityHeatmap({ streak = 14 }: { streak?: number }) {
  const { paletteConfig } = useTheme()

  // Generate the last 35 days (5 weeks x 7 days) of realistic activity
  const days: DayActivity[] = useMemo(() => {
    const list: DayActivity[] = []
    const now = new Date()

    for (let i = 34; i >= 0; i--) {
      const d = new Date()
      d.setDate(now.getDate() - i)
      const dayOfWeek = d.getDay() // 0 = Sun, 6 = Sat

      // Activity count: active during the streak period
      let count = 0
      if (i < streak) {
        count = ((i * 7 + 3) % 4) + 1 // 1 to 4 activities
      } else if (i % 3 === 0) {
        count = 1
      }

      const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      list.push({
        date: dateStr,
        dayOfWeek,
        count,
        label: count === 0 ? `No study activity on ${dateStr}` : `${count} study sessions & quizzes on ${dateStr}`,
      })
    }
    return list
  }, [streak])

  // Split into 5 columns (weeks)
  const weeks: DayActivity[][] = useMemo(() => {
    const w: DayActivity[][] = []
    for (let i = 0; i < days.length; i += 7) {
      w.push(days.slice(i, i + 7))
    }
    return w
  }, [days])

  // Color intensities based on count
  const getCellColor = (count: number) => {
    if (count === 0) return '#f1f5f9'
    if (count === 1) return `${paletteConfig.primary}33` // 20% opacity
    if (count === 2) return `${paletteConfig.primary}77` // 45% opacity
    if (count >= 3) return paletteConfig.primary // Full primary
    return '#f1f5f9'
  }

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Consistency Tracker</div>
          <h3 className="mt-0.5 text-base font-bold text-slate-900 flex items-center gap-2">
            <span>30-Day Activity Heatmap</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
              <Flame size={12} className="text-amber-500 fill-amber-500" />
              {streak} Day Streak
            </span>
          </h3>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
          <span>Less</span>
          <span className="h-3 w-3 rounded-xs bg-slate-100" />
          <span className="h-3 w-3 rounded-xs" style={{ backgroundColor: `${paletteConfig.primary}40` }} />
          <span className="h-3 w-3 rounded-xs" style={{ backgroundColor: `${paletteConfig.primary}80` }} />
          <span className="h-3 w-3 rounded-xs" style={{ backgroundColor: paletteConfig.primary }} />
          <span>More</span>
        </div>
      </div>

      {/* Grid Container */}
      <div className="overflow-x-auto pb-1">
        <div className="flex gap-2 min-w-[280px]">
          {/* Week Columns */}
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="flex flex-col gap-1.5">
              {week.map((day, dayIdx) => (
                <div
                  key={dayIdx}
                  title={day.label}
                  className="h-4 w-4 rounded-xs transition-transform duration-150 hover:scale-125 cursor-pointer shadow-2xs"
                  style={{ backgroundColor: getCellColor(day.count) }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-3">
        <span>5 Weeks tracked</span>
        <span className="font-semibold text-slate-700">Daily study habit sustained</span>
      </div>
    </div>
  )
}
