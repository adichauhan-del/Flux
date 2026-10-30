import type { Request, Response, NextFunction } from 'express'

/**
 * Enterprise-grade defense-in-depth HTTP security headers
 * Protects against XSS, clickjacking, MIME sniffing, data exfiltration,
 * and malicious iframe framing.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  // 1. Prevent MIME confusion and force browsers to honor declared Content-Type
  res.setHeader('X-Content-Type-Options', 'nosniff')

  // 2. Prevent clickjacking by forbidding embedding in unauthorized iframes
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')

  // 3. Modern Cross-Origin policies
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin') // Allow assets in app
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')

  // 4. Force browser XSS filter
  res.setHeader('X-XSS-Protection', '1; mode=block')

  // 5. Strict Referrer Policy: sends full URL only to same-origin, origin only on HTTPS cross-origin
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')

  // 6. Strict Transport Security (HSTS) in production
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  }

  // 7. Permissions Policy (Block unauthorized hardware sensor & feature access)
  res.setHeader(
    'Permissions-Policy',
    'accelerometer=(), autoplay=(self), camera=(self), encrypted-media=(self), geolocation=(), gyroscope=(), magnetometer=(), microphone=(self), midi=(), payment=(), usb=()',
  )

  // 8. Content Security Policy (Allow safe self assets, Vite dev server, fonts, and inline data URIs for PDFs/images)
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Needed for Vite dev HMR & modern SPA
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob:",
    "connect-src 'self' ws: wss: http: https:",
    "object-src 'self' blob: data:", // Allow PDF object embedding in ApplePdfViewer
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ]

  res.setHeader('Content-Security-Policy', cspDirectives.join('; '))

  // Remove fingerprinting header
  res.removeHeader('X-Powered-By')

  next()
}
