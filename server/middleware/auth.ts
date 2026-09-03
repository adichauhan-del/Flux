import type { Request, Response, NextFunction } from 'express'

// Extend Express Request to include sanitized user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string
      }
    }
  }
}

const USER_ID_REGEX = /^[a-zA-Z0-9_\-\.@]{1,128}$/

export function authenticateUser(req: Request, res: Response, next: NextFunction) {
  // Extract raw user identifier
  let rawUserId =
    (req.headers['x-user-id'] as string) ||
    (req.query.userId as string) ||
    (req.body && typeof req.body === 'object' ? req.body.userId : null)

  // Also support Authorization header
  const authHeader = req.headers['authorization']
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    // If token is a formatted user ID or token
    if (token && !rawUserId) {
      rawUserId = token
    }
  }

  // Fallback to local default user for zero-barrier guest development
  if (!rawUserId || typeof rawUserId !== 'string' || rawUserId.trim() === '') {
    rawUserId = 'aarav-mehta'
  }

  const trimmed = rawUserId.trim()

  // Guard against path traversal, SQL injection, script tags, or shell metacharacters
  if (
    trimmed.includes('..') ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    trimmed.includes('<') ||
    trimmed.includes('>') ||
    trimmed.includes("'") ||
    trimmed.includes('"') ||
    trimmed.includes(';') ||
    !USER_ID_REGEX.test(trimmed)
  ) {
    return res.status(400).json({
      error: 'Invalid or malformed user identification token.',
      code: 'AUTH_INVALID_USER_ID',
    })
  }

  req.user = { id: trimmed }
  next()
}
