import { useEffect, useState } from 'react'

/**
 * Smooth ease-out cubic count-up animation hook for numeric values,
 * percentages ("85%"), deltas ("+15%"), and compound metrics ("7 days", "45m").
 */
export function useCountUp(
  rawValue: string | number,
  duration = 900,
): string {
  const [displayValue, setDisplayValue] = useState<string>(() => String(rawValue))

  useEffect(() => {
    // Respect OS prefers-reduced-motion
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayValue(String(rawValue))
      return
    }

    const str = String(rawValue)
    // Extract leading sign (+/-), number, and trailing suffix
    const match = str.match(/^([+-]?)(\d+(?:\.\d+)?)(.*)$/)

    if (!match) {
      setDisplayValue(str)
      return
    }

    const prefix = match[1] || ''
    const targetNum = parseFloat(match[2])
    const suffix = match[3] || ''

    if (isNaN(targetNum)) {
      setDisplayValue(str)
      return
    }

    const isFloat = match[2].includes('.')
    const decimals = isFloat ? (match[2].split('.')[1]?.length || 1) : 0

    let startTimestamp: number | null = null
    let animationFrameId: number

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp
      const progress = Math.min((timestamp - startTimestamp) / duration, 1)

      // Ease-out cubic: 1 - (1 - t)^3
      const easeOutProgress = 1 - Math.pow(1 - progress, 3)
      const currentNum = targetNum * easeOutProgress

      const formattedNum = isFloat
        ? currentNum.toFixed(decimals)
        : Math.round(currentNum).toString()

      setDisplayValue(`${prefix}${formattedNum}${suffix}`)

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step)
      } else {
        setDisplayValue(`${prefix}${targetNum.toFixed(decimals ? decimals : 0)}${suffix}`)
      }
    }

    animationFrameId = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [rawValue, duration])

  return displayValue
}
