/**
 * Real Indian Standard Time (IST, UTC+5:30) Engine
 * Ensures reliable India timezone calculations regardless of user device timezone.
 */

const IST_TIMEZONE = 'Asia/Kolkata'

/**
 * Parses any incoming date string, timestamp, or Date object safely
 */
function parseToDate(input?: Date | string | number | null): Date {
  if (!input) return new Date()
  if (input instanceof Date) return isNaN(input.getTime()) ? new Date() : input
  const d = new Date(input)
  return isNaN(d.getTime()) ? new Date() : d
}

/**
 * Formats a date into a standard IST string: e.g. "19 Sep 2026, 01:30 AM IST"
 */
export function formatISTDateTime(input?: Date | string | number | null): string {
  const date = parseToDate(input)
  try {
    const formatter = new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    return `${formatter.format(date)} IST`
  } catch {
    return `${date.toLocaleString('en-IN')} IST`
  }
}

/**
 * Formats a date with full day and seconds: e.g. "Saturday, 19 Sep 2026 · 01:30:15 AM IST"
 */
export function formatISTFull(input?: Date | string | number | null): string {
  const date = parseToDate(input)
  try {
    const dayFormatter = new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    const timeFormatter = new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
    return `${dayFormatter.format(date)} · ${timeFormatter.format(date)} IST`
  } catch {
    return `${date.toLocaleString('en-IN')} IST`
  }
}

/**
 * Formats time only: e.g. "01:30 AM IST"
 */
export function formatISTTime(input?: Date | string | number | null, includeSeconds = false): string {
  const date = parseToDate(input)
  try {
    const formatter = new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: includeSeconds ? '2-digit' : undefined,
      hour12: true,
    })
    return `${formatter.format(date)} IST`
  } catch {
    return `${date.toLocaleTimeString('en-IN')} IST`
  }
}

/**
 * Formats date only: e.g. "19 Sep 2026"
 */
export function formatISTDateOnly(input?: Date | string | number | null): string {
  const date = parseToDate(input)
  try {
    const formatter = new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    return formatter.format(date)
  } catch {
    return date.toLocaleDateString('en-IN')
  }
}

/**
 * Returns current live IST components for real-time clocks
 */
export function getLiveIST(): {
  dateStr: string
  timeStr: string
  fullStr: string
  iso: string
} {
  const now = new Date()
  return {
    dateStr: formatISTDateOnly(now),
    timeStr: formatISTTime(now, true),
    fullStr: formatISTDateTime(now),
    iso: now.toISOString(),
  }
}
