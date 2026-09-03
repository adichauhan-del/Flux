import React from 'react'

interface FluxLogoProps {
  size?: number
  className?: string
  glow?: boolean
}

export function FluxLogo({ size = 20, className = '', glow = false }: FluxLogoProps) {
  const gradientId = React.useId()
  const filterId = React.useId()

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform ${glow ? 'drop-shadow-[0_0_8px_rgba(99,102,241,0.6)]' : ''} ${className}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="2" y1="4" x2="30" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="45%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        {glow && (
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="glow" />
            <feComposite in="SourceGraphic" in2="glow" operator="over" />
          </filter>
        )}
      </defs>

      {/* Stylized Modern Flux Vortex (Dynamic Dual Flow Loops) */}
      <path
        d="M6 16C6 10.4772 10.4772 6 16 6C20.4183 6 24.1667 8.85802 25.4853 12.8787C24.084 12.1896 22.4878 11.8 20.8 11.8C16.3817 11.8 12.8 15.3817 12.8 19.8C12.8 21.4878 13.1896 23.084 13.8787 24.4853C9.85802 23.1667 7 19.4183 7 15"
        stroke={`url(#${gradientId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M26 16C26 21.5228 21.5228 26 16 26C11.5817 26 7.83333 23.142 6.51472 19.1213C7.91599 19.8104 9.51221 20.2 11.2 20.2C15.6183 20.2 19.2 16.6183 19.2 12.2C19.2 10.5122 18.8104 8.91599 18.1213 7.51472C22.142 8.83333 25 12.5817 25 17"
        stroke={`url(#${gradientId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Central Quantum Core Pulse */}
      <circle cx="16" cy="16" r="3" fill={`url(#${gradientId})`} />
      <circle cx="24" cy="9" r="1.5" fill="#38bdf8" className="animate-pulse" />
      <circle cx="8" cy="23" r="1.5" fill="#c084fc" className="animate-pulse" />
    </svg>
  )
}
