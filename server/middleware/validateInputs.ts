import type { Request, Response, NextFunction } from 'express'

// URL SSRF check helper
function isDisallowedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return true
    }

    const host = parsed.hostname.toLowerCase()

    // Disallow loopback, private networks, and cloud metadata endpoints
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '0' ||
      host === '169.254.169.254' || // AWS/GCP/Azure link-local metadata
      host === 'metadata.google.internal' ||
      host === 'metadata.goog' ||
      host.includes('metadata') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      host.startsWith('127.') ||
      host.startsWith('0177.') || // Octal 127
      host.startsWith('0x7f.') || // Hex 127
      host === '[::1]' ||
      host.startsWith('[fe80:') ||
      host.startsWith('[fd')
    ) {
      return true
    }

    return false
  } catch {
    return true
  }
}

// 1. Ask Flux validation
export function validateAskFlux(req: Request, res: Response, next: NextFunction) {
  const { query, urls } = req.body

  // If there are files attached (e.g. voice note audio or PDF), query can be brief or empty
  const hasFiles = Boolean(
    req.file ||
    (req.files && (Array.isArray(req.files) ? req.files.length > 0 : Object.keys(req.files).length > 0))
  )

  if (!hasFiles) {
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return res.status(400).json({ error: 'Query is required and must be non-empty string.' })
    }
  }

  if (query && typeof query === 'string' && query.length > 4000) {
    return res.status(400).json({
      error: 'Query length exceeds maximum limit of 4,000 characters.',
    })
  }

  if (urls) {
    let parsedUrls: string[] = []
    try {
      parsedUrls = typeof urls === 'string' ? JSON.parse(urls) : Array.isArray(urls) ? urls : [urls]
    } catch {
      return res.status(400).json({ error: 'Invalid URLs format. Must be an array of valid URL strings.' })
    }

    if (parsedUrls.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 URLs may be attached per inquiry.' })
    }

    for (const u of parsedUrls) {
      if (typeof u !== 'string' || isDisallowedUrl(u)) {
        return res.status(400).json({
          error: `Invalid or restricted research URL: "${String(u).slice(0, 50)}". Only public HTTP/HTTPS URLs are allowed.`,
        })
      }
    }
  }

  next()
}

// 2. Note generation validation
export function validateNoteGeneration(req: Request, res: Response, next: NextFunction) {
  const { topic, subject, chapter } = req.body

  if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
    return res.status(400).json({ error: 'Topic is required and must be a non-empty string.' })
  }

  if (topic.length > 250) {
    return res.status(400).json({ error: 'Topic exceeds maximum limit of 250 characters.' })
  }

  if (subject && (typeof subject !== 'string' || subject.length > 150)) {
    return res.status(400).json({ error: 'Subject must be a string under 150 characters.' })
  }

  if (chapter && (typeof chapter !== 'string' || chapter.length > 150)) {
    return res.status(400).json({ error: 'Chapter must be a string under 150 characters.' })
  }

  next()
}

// 3. AI personality validation
export function validatePersonality(req: Request, res: Response, next: NextFunction) {
  const { aiPersonality } = req.body
  const allowed = ['professional', 'friendly', 'genz']

  if (!aiPersonality || typeof aiPersonality !== 'string' || !allowed.includes(aiPersonality.toLowerCase())) {
    return res.status(400).json({
      error: `Invalid aiPersonality. Allowed options are: ${allowed.join(', ')}.`,
    })
  }

  req.body.aiPersonality = aiPersonality.toLowerCase()
  next()
}

// 4. Study buddy chat validation
export function validateBuddyChat(req: Request, res: Response, next: NextFunction) {
  const { message } = req.body

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'Message is required and must be non-empty.' })
  }

  if (message.length > 2000) {
    return res.status(400).json({ error: 'Message exceeds maximum length of 2,000 characters.' })
  }

  next()
}

// 5. Assessment submission validation
export function validateAssessmentSubmission(req: Request, res: Response, next: NextFunction) {
  const answers = req.body.answers || {}

  if (typeof answers !== 'object' || Array.isArray(answers) || answers === null) {
    return res.status(400).json({ error: 'Answers must be a valid key-value object.' })
  }

  const entries = Object.entries(answers)
  if (entries.length > 100) {
    return res.status(400).json({ error: 'Answers object exceeds maximum limit of 100 questions.' })
  }

  for (const [key, val] of entries) {
    if (typeof val === 'string' && val.length > 5000) {
      return res.status(400).json({ error: `Answer for ${key} exceeds maximum length of 5,000 characters.` })
    }
  }

  next()
}
