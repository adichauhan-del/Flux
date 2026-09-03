import 'dotenv/config'
import express, { type Request, type Response, type NextFunction } from 'express'
import cors from 'cors'
import { apiRouter } from './api.ts'
import { globalRateLimiter } from './middleware/rateLimiter.ts'
import { authenticateUser } from './middleware/auth.ts'

export const app = express()

// 1. Production-Grade Domain-Restricted CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:3000',
      process.env.FRONTEND_URL,
    ].filter(Boolean) as string[]

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (such as mobile apps, curl, server-side SSR)
      if (!origin) return callback(null, true)

      // In development or if explicitly allowed, permit request
      if (process.env.NODE_ENV !== 'production' || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }

      return callback(new Error(`CORS policy violation: Origin "${origin}" is not allowed.`))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id'],
    maxAge: 86400, // Cache preflight for 24 hours
  }),
)

// 2. Request body parsing with strict size limits
app.use(express.json({ limit: '30mb' }))
app.use(express.urlencoded({ extended: true, limit: '30mb' }))

// 3. Security Middlewares: Global Rate Limiting & User Authentication
app.use('/api', globalRateLimiter)
app.use('/api', authenticateUser)

// 4. Mount the study assistant API routes
app.use('/api', apiRouter)

// 5. Centralized Error Handler (Never leak stack traces in production)
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const statusCode = err.status || err.statusCode || 500
  const isProd = process.env.NODE_ENV === 'production'

  console.error('[API Server Error]:', err.message || err)

  res.status(statusCode).json({
    error: isProd && statusCode === 500 ? 'An unexpected internal error occurred.' : (err.message || 'Internal Server Error'),
    statusCode,
    ...(isProd ? {} : { stack: err.stack }),
  })
})

// Standalone execution if launched directly
const PORT = Number(process.env.PORT) || 3001
const HOST = process.env.HOST || '0.0.0.0'
if (process.env.STANDALONE === 'true') {
  app.listen(PORT, HOST, () => {
    console.log(`[PR•FLUX AI API] listening securely on http://${HOST}:${PORT}`)
  })
}
