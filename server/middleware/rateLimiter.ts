import type { Request, Response, NextFunction } from 'express'

interface RateLimiterOptions {
  windowMs: number
  maxRequests: number
  message?: string
  keyGenerator?: (req: Request) => string
}

interface ClientRecord {
  timestamps: number[]
}

export function createRateLimiter(options: RateLimiterOptions) {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests. Please slow down and try again.',
    keyGenerator = (req: Request) => {
      const forwarded = req.headers['x-forwarded-for']
      const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress || '127.0.0.1'
      const userId = (req.headers['x-user-id'] as string) || ''
      return userId ? `${ip}:${userId}` : ip
    },
  } = options

  const clients = new Map<string, ClientRecord>()

  // Cleanup expired client records every 5 minutes to prevent memory leak
  const cleanupInterval = setInterval(() => {
    const now = Date.now()
    for (const [key, record] of clients.entries()) {
      const valid = record.timestamps.filter((ts) => now - ts < windowMs)
      if (valid.length === 0) {
        clients.delete(key)
      } else {
        record.timestamps = valid
      }
    }
  }, 5 * 60 * 1000)
  cleanupInterval.unref?.()

  const limiter = (req: Request, res: Response, next: NextFunction) => {
    const key = keyGenerator(req)
    const now = Date.now()
    let record = clients.get(key)

    if (!record) {
      record = { timestamps: [] }
      clients.set(key, record)
    }

    // Filter to only timestamps within the sliding window
    record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs)

    const remaining = Math.max(0, maxRequests - record.timestamps.length)
    const oldestTimestamp = record.timestamps[0] || now
    const resetTimeMs = Math.max(0, windowMs - (now - oldestTimestamp))
    const resetSeconds = Math.ceil(resetTimeMs / 1000)

    res.setHeader('RateLimit-Limit', maxRequests.toString())
    res.setHeader('RateLimit-Remaining', remaining.toString())
    res.setHeader('RateLimit-Reset', resetSeconds.toString())

    if (record.timestamps.length >= maxRequests) {
      res.setHeader('Retry-After', resetSeconds.toString())
      return res.status(429).json({
        error: message,
        statusCode: 429,
        retryAfterSeconds: resetSeconds,
      })
    }

    record.timestamps.push(now)
    next()
  }

  limiter.reset = () => {
    clients.clear()
  }

  return limiter
}

// Global API rate limiter: 150 requests per minute per client
export const globalRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 150,
  message: 'API rate limit exceeded. Please wait a moment before sending more requests.',
})

// Strict AI generation rate limiter: 30 requests per minute per client
export const aiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: 'AI request limit reached. Please wait a moment before generating more study content.',
})
