interface RadialProgressRingProps {
  value: number
  max?: number
  label: string
  unit?: string
  subtitle?: string
  color?: string
  trackColor?: string
  size?: number
  strokeWidth?: number
}

export function RadialProgressRing({
  value,
  max = 100,
  label,
  unit = '',
  subtitle,
  color = '#4f46e5',
  trackColor = '#e2e8f0',
  size = 110,
  strokeWidth = 9,
}: RadialProgressRingProps) {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  return (
    <div className="flex flex-col items-center text-center p-3 rounded-2xl bg-slate-50/70 border border-slate-100 transition-all hover:bg-slate-50">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="rotate-[-90deg] transition-all">
          {/* Track Ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Progress Ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-xl font-extrabold text-slate-900 tracking-tight">
            {value}
            <span className="text-xs font-semibold text-slate-500 ml-0.5">{unit}</span>
          </div>
          {subtitle && (
            <span className="text-[10px] font-medium text-slate-400 -mt-0.5 uppercase tracking-wider">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      <div className="mt-2.5 text-xs font-bold text-slate-700">{label}</div>
    </div>
  )
}
