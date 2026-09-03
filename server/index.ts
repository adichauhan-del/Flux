import express from 'express'
import cors from 'cors'
import { apiRouter } from './api.ts'

export const app = express()

app.use(cors())
app.use(express.json({ limit: '30mb' }))
app.use(express.urlencoded({ extended: true, limit: '30mb' }))

// Mount the study assistant API routes
app.use('/api', apiRouter)

// Standalone execution if launched directly
const PORT = process.env.PORT || 3001
if (process.env.STANDALONE === 'true') {
  app.listen(PORT, () => {
    console.log(`[AI Study Assistant API] listening on http://localhost:${PORT}`)
  })
}
