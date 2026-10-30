import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import express, { type Request, type Response, type NextFunction } from 'express'
import multer from 'multer'
import { dbService, uploadsDir, type AttachmentItem } from './db.ts'
import { executeCode } from './codeRunner.ts'
import { dataStore } from './mongoDb.ts'
import {
  extractDocumentText,
  extractUrlContent,
  transcribeAndSummarizeVoiceNote,
  transcribeAudio,
  generateAIAnswer,
  extractFormulasFromText,
  extractDefinitionsFromText,
  parseSyllabusWithGemini,
  analyzeSubjectFile,
  generateStructuredStudyNote,
  generateQuizFromNoteContent,
  generateQuizQuestionsForChapter,
  generateQuizFeedback,
  generateWeaknessRecommendation,
  generateFlashcardsFromNote,
  generateDifficultyInsight,
  generateMcqMistakeTeaching,
  generateVivaQuestion,
  evaluateVivaAnswer,
  generateVivaSummaryFeedback,
  generateWrittenExamPaper,
  gradeWrittenExamWithVision,
  extractCoreConceptsFromNote,
  generateConceptWeaknessRemediation,
  generateFlashcardsForHighImportanceConcept,
  generateStudyBuddyGreeting,
  generateStudyBuddyFarewell,
  generateStudyBuddyChatResponse,
  generateLevelUpCelebration,
} from './aiService.ts'
import { APP_MAP } from './appMap.ts'
import { aiRateLimiter } from './middleware/rateLimiter.ts'
import {
  validateAskFlux,
  validateNoteGeneration,
  validatePersonality,
  validateBuddyChat,
  validateAssessmentSubmission,
} from './middleware/validateInputs.ts'
import { validateUploadedFiles } from './middleware/fileSecurity.ts'

export const apiRouter = express.Router()

// Multer memory storage configuration (up to 200MB per request for lecture recordings)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB
})

const uploadFields = upload.fields([
  { name: 'files', maxCount: 5 },
  { name: 'voice_note', maxCount: 1 },
])

// Dedicated audio upload configuration (supporting lecture-length files up to 200MB)
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      'audio/mp3',
      'audio/mpeg',
      'audio/wav',
      'audio/wave',
      'audio/x-wav',
      'audio/webm',
      'audio/ogg',
      'audio/m4a',
      'audio/x-m4a',
      'audio/mp4',
      'audio/aac',
    ]
    const ext = file.originalname.split('.').pop()?.toLowerCase() || ''
    if (allowedMimes.includes(file.mimetype) || ['mp3', 'wav', 'm4a', 'webm', 'ogg', 'aac'].includes(ext)) {
      cb(null, true)
    } else {
      cb(new Error('Unsupported audio format. Please select an .mp3, .m4a, .wav, or .webm audio file.'))
    }
  },
})

// Error wrapper helper
function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next)
  }
}

// -------------------------------------------------------------
// Core Ask Flux Handler: POST /api/askflux & POST /api/ai/ask
// -------------------------------------------------------------
const handleAskFlux = async (req: Request, res: Response) => {
  const userId = req.user?.id || req.body.userId || 'aarav-mehta'
  const { query = '' } = req.body
  let { chatId } = req.body
  const files = (req.files as { [fieldname: string]: Express.Multer.File[] }) || {}
  const uploadedFiles = files['files'] || []
  const voiceNoteFile = files['voice_note']?.[0]

  // Track query in search_queries for repeated inquiry weak-concept signal
  if (query && typeof query === 'string' && query.trim()) {
    const matchedConceptId = dbService.matchQueryToConcept(userId, query.trim())
    dbService.logSearchQuery(userId, query.trim(), 'ask_flux', matchedConceptId)
  }

  // Parse attached URLs
  let parsedUrls: string[] = []
  if (req.body.urls) {
    try {
      parsedUrls = typeof req.body.urls === 'string' ? JSON.parse(req.body.urls) : req.body.urls
    } catch {
      parsedUrls = [String(req.body.urls)]
    }
  }

  // Process attachments
  const attachments: AttachmentItem[] = []
  const imageFiles: Array<{ buffer: Buffer; mimetype: string; originalname: string }> = []
  const pdfFiles: Array<{ buffer: Buffer; mimetype: string; originalname: string }> = []

  // 1. Process regular files (Images, PDFs, Word docs, TXT)
  for (const file of uploadedFiles) {
    const ext = file.originalname.split('.').pop()?.toLowerCase() || ''
    const isImg = file.mimetype.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)
    const isPdf = ext === 'pdf' || file.mimetype === 'application/pdf'
    const isDoc = ['doc', 'docx', 'txt'].includes(ext) || file.mimetype.includes('word') || file.mimetype.startsWith('text/')

    if (isImg) {
      attachments.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        type: 'image',
        name: file.originalname,
        size: file.size,
      })
      imageFiles.push({
        buffer: file.buffer,
        mimetype: file.mimetype,
        originalname: file.originalname,
      })
    } else if (isPdf) {
      const text = await extractDocumentText(file)
      attachments.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        type: 'pdf',
        name: file.originalname,
        size: file.size,
        extractedText: text,
      })
      pdfFiles.push({
        buffer: file.buffer,
        mimetype: file.mimetype,
        originalname: file.originalname,
      })
    } else if (isDoc) {
      const text = await extractDocumentText(file)
      attachments.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        type: 'doc',
        name: file.originalname,
        size: file.size,
        extractedText: text,
      })
    }
  }

  // 2. Process Voice Note if provided
  if (voiceNoteFile) {
    const userSettings = dbService.getUserSettings(userId)
    const voiceResult = await transcribeAndSummarizeVoiceNote({
      audioBuffer: voiceNoteFile.buffer,
      mimetype: voiceNoteFile.mimetype,
      filename: voiceNoteFile.originalname,
      aiPersonality: userSettings.ai_personality,
      userQuery: query || undefined,
    })

    attachments.push({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type: 'voice_note',
      name: voiceNoteFile.originalname,
      size: voiceNoteFile.size,
      extractedText: voiceResult.transcription,
      summary: voiceResult.summary,
    })

    // Also auto-save as Smart Note so it appears in the Notes section
    try {
      dbService.createNote(userId, {
        title: voiceResult.title,
        subtitle: 'Voice Lecture Note',
        summary: voiceResult.summary,
        tags: ['voice_note', 'lecture'],
        content: `${voiceResult.summary}\n\n---\n## Lecture Audio Transcript\n${voiceResult.transcription}`,
        shortAnswers: voiceResult.shortAnswers,
        keyTakeaways: voiceResult.keyTakeaways,
        sourceType: 'voice_note',
      })
    } catch (noteErr) {
      console.warn('Failed to auto-save voice note to notes table in handleAskFlux:', noteErr)
    }
  }

  // 3. Process URLs
  for (const rawUrl of parsedUrls) {
    if (!rawUrl || typeof rawUrl !== 'string') continue
    const url = rawUrl.trim().startsWith('http') ? rawUrl.trim() : `https://${rawUrl.trim()}`
    const urlData = await extractUrlContent(url)

    attachments.push({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type: 'url',
      name: urlData.title,
      url: urlData.url,
      extractedText: urlData.text,
    })
  }

  // Determine or generate Chat ID & Title
  let chat = chatId ? dbService.getChatById(chatId) : null

  if (!chat) {
    let defaultTitle = query ? query.slice(0, 45).trim() : ''
    if (!defaultTitle) {
      if (attachments.length > 0) {
        defaultTitle = `Ask Flux: ${attachments[0].name}`
      } else {
        defaultTitle = 'Ask Flux Study Session'
      }
    }
    chat = dbService.createChat(userId, defaultTitle, chatId)
    chatId = chat.id
  }

  // Store User Message
  const userMsg = dbService.addMessage(
    chatId,
    'user',
    query || (attachments.length > 0 ? `Please analyze the attached study materials.` : 'Hello Ask Flux!'),
    attachments,
  )

  // Retrieve previous history for context
  const existingHistory = (chat.messages || []).map((m) => ({
    role: m.role,
    content: m.content,
  }))

  // Retrieve user's configured AI Personality & Learning Mode
  const userSettings = dbService.getUserSettings(userId)
  const requestedPersonality = userSettings.ai_personality || req.body.aiPersonality || 'professional'
  const requestedMode = req.body.aiMode || req.query.aiMode || 'tutor'

  // Generate AI response with Google Search Grounding & multimodality via @google/genai
  const aiResult = await generateAIAnswer({
    query: query || 'Analyze and summarize the attached study materials.',
    history: existingHistory,
    attachments,
    imageFiles,
    pdfFiles,
    aiPersonality: requestedPersonality,
    aiMode: requestedMode,
  })

  // Store Assistant Message
  const assistantMsg = dbService.addMessage(chatId, 'assistant', aiResult.answer)

  return res.json({
    chatId,
    userMessage: userMsg,
    assistantMessage: assistantMsg,
    answer: aiResult.answer,
    sources: aiResult.sources || [],
    attachments,
    aiMode: requestedMode,
  })
}

// Route: POST /api/askflux (and /api/ai/ask alias) with file security verification
apiRouter.post('/askflux', aiRateLimiter, uploadFields, validateUploadedFiles, validateAskFlux, asyncHandler(handleAskFlux))
apiRouter.post('/ai/ask', aiRateLimiter, uploadFields, validateUploadedFiles, validateAskFlux, asyncHandler(handleAskFlux))

// -------------------------------------------------------------
// Flux Reference Vault Routes: /api/flux-vault
// -------------------------------------------------------------
apiRouter.get(
  '/flux-vault',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    const items = dbService.getVaultItems(userId)
    return res.json(items)
  }),
)

apiRouter.post(
  '/flux-vault',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || req.body.userId || 'aarav-mehta'
    const {
      title,
      sourceFilename,
      chatId,
      summary,
      contentMarkdown,
      pdfDataUrl,
      sizeBytes,
      pageCount,
      createdAt,
      createdAtIst,
    } = req.body

    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Title is required for vault item.' })
    }

    const saved = dbService.saveVaultItem(userId, {
      title: title.trim(),
      sourceFilename,
      chatId,
      summary,
      contentMarkdown,
      pdfDataUrl,
      sizeBytes: Number(sizeBytes) || 0,
      pageCount: Number(pageCount) || 1,
      createdAt,
      createdAtIst,
    })

    return res.status(201).json(saved)
  }),
)

apiRouter.get(
  '/flux-vault/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const item = dbService.getVaultItemById(String(req.params.id))
    if (!item) {
      return res.status(404).json({ error: 'Vault item not found.' })
    }
    return res.json(item)
  }),
)

apiRouter.delete(
  '/flux-vault/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    dbService.deleteVaultItem(String(req.params.id), userId)
    return res.json({ success: true, id: req.params.id })
  }),
)

// -------------------------------------------------------------
// Student-Only Workflow Endpoints
// -------------------------------------------------------------

// 1. Formula & Definition Extractors
apiRouter.post(
  '/extract/formulas',
  asyncHandler(async (req: Request, res: Response) => {
    const text = req.body.text || ''
    if (!text.trim()) {
      return res.status(400).json({ error: 'Text content is required for formula extraction.' })
    }
    const formulas = await extractFormulasFromText(text)
    return res.json({ formulas })
  }),
)

apiRouter.post(
  '/extract/definitions',
  asyncHandler(async (req: Request, res: Response) => {
    const text = req.body.text || ''
    if (!text.trim()) {
      return res.status(400).json({ error: 'Text content is required for definition extraction.' })
    }
    const definitions = await extractDefinitionsFromText(text)
    return res.json({ definitions })
  }),
)

// 2. Student Attendance API
apiRouter.get(
  '/attendance',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    const records = dbService.getAttendance(userId)
    return res.json(records)
  }),
)

apiRouter.post(
  '/attendance',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || req.body.userId || 'aarav-mehta'
    const { id, subjectName, attendedClasses, totalClasses, targetPercentage } = req.body
    if (!subjectName) {
      return res.status(400).json({ error: 'Subject name is required.' })
    }
    const record = dbService.saveAttendance(userId, {
      id,
      subjectName,
      attendedClasses: Number(attendedClasses) || 0,
      totalClasses: Number(totalClasses) || 0,
      targetPercentage: Number(targetPercentage) || 75,
    })
    return res.json(record)
  }),
)

apiRouter.delete(
  '/attendance/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    dbService.deleteAttendance(String(req.params.id), userId)
    return res.json({ success: true, id: req.params.id })
  }),
)

// 3. Study Planner Tasks API
apiRouter.get(
  '/planner/tasks',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    const tasks = dbService.getTasks(userId)
    return res.json(tasks)
  }),
)

apiRouter.post(
  '/planner/tasks',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || req.body.userId || 'aarav-mehta'
    const { title, subject, dueDate, priority, estimatedMinutes } = req.body
    if (!title) {
      return res.status(400).json({ error: 'Task title is required.' })
    }
    const created = dbService.createTask(userId, {
      title,
      subject,
      dueDate,
      priority,
      estimatedMinutes: Number(estimatedMinutes) || 45,
    })
    return res.status(201).json(created)
  }),
)

apiRouter.patch(
  '/planner/tasks/:id/toggle',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    const result = dbService.toggleTask(String(req.params.id), userId)
    if (!result) return res.status(404).json({ error: 'Task not found' })
    return res.json(result)
  }),
)

apiRouter.delete(
  '/planner/tasks/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    dbService.deleteTask(String(req.params.id), userId)
    return res.json({ success: true, id: req.params.id })
  }),
)

// 4. College GPA & Courses API
apiRouter.get(
  '/college/gpa',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    const courses = dbService.getGpaCourses(userId)
    return res.json(courses)
  }),
)

apiRouter.post(
  '/college/gpa',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || req.body.userId || 'aarav-mehta'
    const { id, semester, courseName, credits, gradePoint } = req.body
    if (!courseName || !semester) {
      return res.status(400).json({ error: 'Course name and semester are required.' })
    }
    const course = dbService.saveGpaCourse(userId, {
      id,
      semester,
      courseName,
      credits: Number(credits) || 3,
      gradePoint: Number(gradePoint) || 8.0,
    })
    return res.json(course)
  }),
)

apiRouter.delete(
  '/college/gpa/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    dbService.deleteGpaCourse(String(req.params.id), userId)
    return res.json({ success: true, id: req.params.id })
  }),
)

// 5. Revision Hub Queue API
apiRouter.get(
  '/revision/queue',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.query.userId as string) || 'aarav-mehta'
    const queue = dbService.getRevisionQueue(userId)
    return res.json(queue)
  }),
)

// -------------------------------------------------------------
// POST /api/ai/transcribe - Real-time Voice / Mic transcription
// -------------------------------------------------------------
apiRouter.post(
  '/ai/transcribe',
  aiRateLimiter,
  upload.single('audio'),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' })
    }

    const transcribed = await transcribeAudio(req.file.buffer, req.file.mimetype)
    return res.json({ text: transcribed })
  }),
)

// -------------------------------------------------------------
// POST /api/voice-notes/process - In-depth Lecture Audio Processing & Smart Note Creation
// -------------------------------------------------------------
apiRouter.post(
  '/voice-notes/process',
  aiRateLimiter,
  (req, res, next) => {
    audioUpload.single('audio')(req, res, (err: any) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            error: 'Audio file exceeds the 200MB size limit. Please upload a smaller or compressed recording.',
          })
        }
        return res.status(400).json({ error: err.message || 'Failed to upload audio recording' })
      }
      next()
    })
  },
  asyncHandler(async (req: Request, res: Response) => {
    const audioFile = req.file
    if (!audioFile) {
      return res.status(400).json({
        error: 'No audio file received. Please record speech or upload an audio file.',
      })
    }

    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const subjectId = req.body.subjectId ? String(req.body.subjectId).trim() : undefined
    const chapterId = req.body.chapterId ? String(req.body.chapterId).trim() : undefined
    const query = req.body.query ? String(req.body.query).trim() : undefined
    let chatId = req.body.chatId ? String(req.body.chatId).trim() : undefined

    const userSettings = dbService.getUserSettings(userId)

    // Lookup subject and chapter names if assigned
    let subjectName = ''
    let chapterName = ''
    if (subjectId) {
      const subjects = dbService.getEnrolledSubjects(userId)
      const sub = subjects.find((s) => s.id === subjectId)
      if (sub) {
        subjectName = sub.name
        if (chapterId) {
          const ch = sub.chapters.find((c) => c.id === chapterId)
          if (ch) chapterName = ch.title
        }
      }
    }

    // 1. Transcribe & Summarize Audio using Gemini native audio understanding & active AI Tone
    const voiceResult = await transcribeAndSummarizeVoiceNote({
      audioBuffer: audioFile.buffer,
      mimetype: audioFile.mimetype,
      filename: audioFile.originalname,
      aiPersonality: userSettings.ai_personality,
      userQuery: query,
    })

    // 2. Persist as an official Note record in SQLite (tagged with source_type: 'voice_note')
    const noteTitle = voiceResult.title || (subjectName ? `${subjectName} Lecture Note` : `Voice Note: ${audioFile.originalname}`)
    const noteSubtitle = chapterName ? `${subjectName} • ${chapterName}` : subjectName ? subjectName : 'Recorded Study Note'

    const note = dbService.createNote(userId, {
      title: noteTitle,
      subtitle: noteSubtitle,
      summary: voiceResult.summary,
      tags: ['voice_note', 'lecture', ...(subjectName ? [subjectName] : [])],
      content: `${voiceResult.summary}\n\n---\n## Lecture Audio Transcript\n${voiceResult.transcription}`,
      subjectId: subjectId || null,
      chapterId: chapterId || null,
      shortAnswers: voiceResult.shortAnswers,
      keyTakeaways: voiceResult.keyTakeaways,
      sourceType: 'voice_note',
    })

    // Background concept extraction and flashcards curation
    processNoteConceptsAndCuratedFlashcards(userId, note).catch((err) =>
      console.warn('[Voice Note] Background concept extraction warning:', err),
    )

    // Award Study Buddy XP for Note Creation (+40 XP)
    const buddyXp = dbService.awardBuddyXp(userId, 40, 'Processed Lecture Voice Note')

    // 3. Log interaction to Chat history
    const finalChat = chatId ? dbService.getChatById(chatId) : null
    const effectiveChat =
      finalChat ||
      dbService.createChat(
        userId,
        query ? query.slice(0, 45).trim() : `Lecture: ${noteTitle.slice(0, 35)}`,
        chatId,
      )
    const finalChatId = effectiveChat.id

    const attachmentItem: AttachmentItem = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type: 'voice_note',
      name: audioFile.originalname,
      size: audioFile.size,
      extractedText: voiceResult.transcription,
      summary: voiceResult.summary,
    }

    const userMessageContent = query ? query : `🎙️ Attached study voice note: ${audioFile.originalname}`
    const userMsg = dbService.addMessage(finalChatId, 'user', userMessageContent, [attachmentItem])

    const assistantContent = voiceResult.queryAnswer
      ? `${voiceResult.queryAnswer}\n\n---\n${voiceResult.summary}`
      : voiceResult.summary

    const assistantMsg = dbService.addMessage(finalChatId, 'assistant', assistantContent)

    return res.json({
      success: true,
      noteId: note.id,
      note,
      chatId: finalChatId,
      chatTitle: effectiveChat.title,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      transcription: voiceResult.transcription,
      summary: voiceResult.summary,
      queryAnswer: voiceResult.queryAnswer,
      buddyXp,
    })
  }),
)

// -------------------------------------------------------------
// Chat History Endpoints
// -------------------------------------------------------------

// GET /api/chats - List chats for user (pinned first, then recent)
apiRouter.get(
  '/chats',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.query.userId as string) || 'aarav-mehta'
    const chats = dbService.getChats(userId)
    return res.json(chats)
  }),
)

// POST /api/chats - Create a new fresh chat
apiRouter.post(
  '/chats',
  asyncHandler(async (req: Request, res: Response) => {
    const { title = 'New Study Thread', userId = 'aarav-mehta' } = req.body
    const chat = dbService.createChat(userId, title)
    return res.json(chat)
  }),
)

// GET /api/chats/:id - Get chat and all messages
apiRouter.get(
  '/chats/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id)
    const chat = dbService.getChatById(id)
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' })
    }
    return res.json(chat)
  }),
)

// DELETE /api/chats/:id - Delete chat permanently
apiRouter.delete(
  '/chats/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id)
    const success = dbService.deleteChat(id)
    return res.json({ success })
  }),
)

// PATCH /api/chats/:id/pin - Toggle pin status
apiRouter.patch(
  '/chats/:id/pin',
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id)
    const isPinned = dbService.togglePin(id)
    return res.json({ is_pinned: isPinned ? 1 : 0 })
  }),
)

// POST /api/chats/:id/share - Generate or get share token
apiRouter.post(
  '/chats/:id/share',
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.id)
    try {
      const shareId = dbService.generateShareId(id)
      const host = req.get('host') || 'localhost:5173'
      const protocol = req.protocol || 'http'
      const shareUrl = `${protocol}://${host}/shared/chat/${shareId}`
      return res.json({ shareId, shareUrl })
    } catch (err: any) {
      return res.status(404).json({ error: err.message || 'Could not generate share link' })
    }
  }),
)

// GET /api/shared/chat/:shareId - Public read-only view of a chat
apiRouter.get(
  '/shared/chat/:shareId',
  asyncHandler(async (req: Request, res: Response) => {
    const shareId = String(req.params.shareId)
    const chat = dbService.getSharedChat(shareId)
    if (!chat) {
      return res.status(404).json({ error: 'Shared conversation not found or link has expired' })
    }
    return res.json(chat)
  }),
)

// -------------------------------------------------------------
// Dashboard Composite & Coaching Endpoints
// -------------------------------------------------------------
apiRouter.get(
  '/dashboard',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const stats = dbService.computeUserStats(userId)
    const coaching = dbService.computeAiCoaching(userId)
    const studyPlan = dbService.computeSmartStudyPlan(userId)
    const recentChats = dbService.getRecentChatsForDashboard(userId, 6)
    const subjects = dbService.getEnrolledSubjects(userId)

    return res.json({
      stats,
      coaching,
      studyPlan,
      recentChats,
      subjects,
    })
  }),
)

apiRouter.get(
  '/dashboard/recent-chats',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const limit = Math.min(Number(req.query.limit) || 6, 20)
    const chats = dbService.getRecentChatsForDashboard(userId, limit)
    return res.json({ chats })
  }),
)

apiRouter.get(
  '/user/profile',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const profile = dbService.getUserProfileData(userId)
    return res.json(profile)
  }),
)

apiRouter.get(
  '/user/activity',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const limit = Math.min(Number(req.query.limit) || 8, 30)
    const activities = dbService.getUserRecentActivity(userId, limit)
    return res.json({ activities })
  }),
)

apiRouter.get(
  '/coaching',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const coaching = dbService.computeAiCoaching(userId)
    return res.json(coaching)
  }),
)

apiRouter.get(
  '/study-plan',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const studyPlan = dbService.computeSmartStudyPlan(userId)
    return res.json(studyPlan)
  }),
)

// -------------------------------------------------------------
// Study Session Logging (Active Page Heartbeats)
// -------------------------------------------------------------
apiRouter.post(
  '/study-sessions',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const { page, durationSeconds, subjectId } = req.body
    const result = dbService.logStudySession({
      userId,
      page: page || 'dashboard',
      durationSeconds: Number(durationSeconds) || 30,
      subjectId,
    })
    return res.json({ success: true, ...result })
  }),
)

// -------------------------------------------------------------
// Subjects Endpoints (SQLite-backed with syllabus extraction)
// -------------------------------------------------------------
apiRouter.get(
  '/subjects',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const subjects = dbService.getEnrolledSubjects(userId)
    return res.json(subjects || [])
  }),
)

apiRouter.delete(
  '/subjects/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const deleted = dbService.deleteSubject(userId, String(req.params.id))
    if (!deleted) return res.status(404).json({ error: 'Subject not found' })
    return res.json({ success: true })
  }),
)

apiRouter.get(
  '/subjects/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const subject = dbService.getSubjectDetail(userId, String(req.params.id))
    if (!subject) return res.status(404).json({ error: 'Subject not found' })
    return res.json(subject)
  }),
)

apiRouter.patch(
  '/subjects/:id/exam-date',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const updated = dbService.updateSubjectExamDate(userId, String(req.params.id), req.body.nextExamDate || null)
    if (!updated) return res.status(404).json({ error: 'Subject not found' })
    return res.json({ success: true, subject: updated })
  }),
)

apiRouter.post(
  '/subjects',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const subject = dbService.createSubject(userId, req.body)
    return res.json(subject)
  }),
)

apiRouter.post(
  '/subjects/seed',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const created = dbService.seedCurriculumForUser(userId)
    return res.json({ success: true, subjects: created })
  }),
)

apiRouter.post(
  '/subjects/extract-syllabus',
  upload.single('file'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    let text = req.body.text || ''

    if (req.file) {
      text = await extractDocumentText({
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        buffer: req.file.buffer,
      })
    }

    if (!text.trim()) {
      return res.status(400).json({ error: 'No readable syllabus text found.' })
    }

    const parsed = await parseSyllabusWithGemini(text)
    const created = dbService.createSubject(userId, {
      name: parsed.name,
      code: parsed.code,
      nextExamDate: parsed.nextExamDate,
      chapters: parsed.chapters,
    })

    return res.json({ success: true, subject: created })
  }),
)

// -------------------------------------------------------------
// Personal Subject Files Endpoints (AI-based Raw Material Manager)
// -------------------------------------------------------------
apiRouter.get(
  '/subjects/:subjectId/files',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const subjectId = String(req.params.subjectId)
    const chapterId = req.query.chapterId as string | undefined
    const q = req.query.q as string | undefined
    const sortBy = req.query.sortBy as string | undefined

    const files = dbService.getSubjectFiles(userId, subjectId, chapterId, q, sortBy)
    return res.json({ success: true, files })
  }),
)

apiRouter.post(
  '/subjects/:subjectId/files',
  upload.single('file'),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const subjectId = String(req.params.subjectId)
    const chapterId = (req.body.chapterId || '').trim() || null

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please select a file.' })
    }

    // 20MB limit check
    const MAX_SIZE = 20 * 1024 * 1024
    if (req.file.size > MAX_SIZE) {
      return res.status(400).json({
        error: `File size (${(req.file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the maximum allowed 20MB limit.`,
      })
    }

    const originalName = req.file.originalname
    const ext = originalName.split('.').pop()?.toLowerCase() || ''
    const allowedExts = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'docx', 'doc', 'txt']

    if (!allowedExts.includes(ext) && !req.file.mimetype.startsWith('image/') && req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({
        error: 'Unsupported file type. Please upload a PDF, image (JPG/PNG/WEBP), DOCX, or TXT file.',
      })
    }

    // Determine normalized type badge
    let fileType = ext.toUpperCase()
    if (['JPG', 'JPEG', 'PNG', 'WEBP'].includes(fileType)) fileType = 'IMAGE'
    if (fileType === 'DOC' || fileType === 'DOCX') fileType = 'DOCX'
    if (!fileType) fileType = 'DOC'

    // Persistent storage on disk in data/uploads/subjects/{subjectId}/
    const targetDir = path.join(uploadsDir, 'subjects', subjectId)
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true })
    }

    const fileUniqueId = `file-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`
    const safeBaseName = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_')
    const fileNameOnDisk = `${fileUniqueId}_${safeBaseName}`
    const absFilePath = path.join(targetDir, fileNameOnDisk)

    fs.writeFileSync(absFilePath, req.file.buffer)

    // Relative storage path stored in DB
    const relativeStoragePath = path.relative(process.cwd(), absFilePath).replace(/\\/g, '/')

    // Image thumbnail: if image and reasonable size (< 600KB), generate data URL thumbnail for instant display
    let thumbnailPath: string | null = null
    if (req.file.mimetype.startsWith('image/') && req.file.buffer.length < 600 * 1024) {
      thumbnailPath = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
    }

    const fileRecord = dbService.createFile(userId, {
      subjectId,
      chapterId,
      fileName: originalName,
      fileType,
      fileSizeBytes: req.file.size,
      storagePath: relativeStoragePath,
      thumbnailPath,
    })

    return res.json({ success: true, file: fileRecord })
  }),
)

apiRouter.get(
  '/files/:id/raw',
  asyncHandler(async (req: Request, res: Response) => {
    const fileId = String(req.params.id)
    const file = dbService.getFileById(fileId)
    if (!file) {
      return res.status(404).send('File not found')
    }

    const absPath = path.isAbsolute(file.storagePath)
      ? file.storagePath
      : path.resolve(process.cwd(), file.storagePath)

    if (!fs.existsSync(absPath)) {
      return res.status(404).send('File binary not found in storage')
    }

    const ext = file.fileName.split('.').pop()?.toLowerCase() || ''
    let mime = 'application/octet-stream'
    if (ext === 'pdf') mime = 'application/pdf'
    else if (['jpg', 'jpeg'].includes(ext)) mime = 'image/jpeg'
    else if (ext === 'png') mime = 'image/png'
    else if (ext === 'webp') mime = 'image/webp'
    else if (ext === 'txt') mime = 'text/plain; charset=utf-8'
    else if (ext === 'docx') mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

    res.setHeader('Content-Type', mime)
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.fileName)}"`)
    return res.sendFile(absPath)
  }),
)

apiRouter.post(
  '/files/:id/analyze',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const fileId = String(req.params.id)
    const forceReanalyze = Boolean(req.body.forceReanalyze)

    const file = dbService.getFileById(fileId, userId)
    if (!file) {
      return res.status(404).json({ error: 'File not found' })
    }

    // Return cached explanation if present and re-analyze not forced
    if (file.aiSummary && file.aiExplanation && !forceReanalyze) {
      return res.json({
        success: true,
        cached: true,
        aiSummary: file.aiSummary,
        aiExplanation: file.aiExplanation,
      })
    }

    // Read file from disk
    const absPath = path.isAbsolute(file.storagePath)
      ? file.storagePath
      : path.resolve(process.cwd(), file.storagePath)

    if (!fs.existsSync(absPath)) {
      return res.status(404).json({ error: 'File binary not found on disk' })
    }

    const fileBuffer = fs.readFileSync(absPath)
    const ext = file.fileName.split('.').pop()?.toLowerCase() || ''
    let mime = 'application/octet-stream'
    if (ext === 'pdf') mime = 'application/pdf'
    else if (['jpg', 'jpeg'].includes(ext)) mime = 'image/jpeg'
    else if (ext === 'png') mime = 'image/png'
    else if (ext === 'webp') mime = 'image/webp'
    else if (ext === 'txt') mime = 'text/plain'
    else if (ext === 'docx') mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

    const userSettings = dbService.getUserSettings(userId)

    const analysis = await analyzeSubjectFile({
      fileBuffer,
      fileName: file.fileName,
      mimeType: mime,
      aiPersonality: userSettings.ai_personality,
    })

    // Cache in database
    const updated = dbService.updateFileAiAnalysis(fileId, userId, analysis.aiSummary, analysis.aiExplanation)

    return res.json({
      success: true,
      cached: false,
      aiSummary: analysis.aiSummary,
      aiExplanation: analysis.aiExplanation,
      file: updated,
    })
  }),
)

apiRouter.delete(
  '/files/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const fileId = String(req.params.id)

    const result = dbService.deleteFile(fileId, userId)
    if (!result.success) {
      return res.status(404).json({ error: 'File not found or unauthorized' })
    }

    return res.json({ success: true, message: 'File deleted permanently' })
  }),
)

// -------------------------------------------------------------
// Smart Notes Endpoints (SQLite-backed with Gemini Generation)
// -------------------------------------------------------------
apiRouter.get(
  '/notes',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const subjectId = req.query.subjectId as string | undefined
    const q = req.query.q as string | undefined
    const notes = dbService.getNotes(userId, subjectId, q)
    return res.json(notes)
  }),
)

apiRouter.get(
  '/notes/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const note = dbService.getNoteById(String(req.params.id), userId)
    if (!note) return res.status(404).json({ error: 'Note not found' })
    return res.json(note)
  }),
)

apiRouter.post(
  '/notes/generate',
  aiRateLimiter,
  uploadFields,
  validateNoteGeneration,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)

    const topic = (req.body.topic || req.body.title || '').trim()
    const subjectInput = (req.body.subjectHint || req.body.subject || '').trim()
    const lectureHighlights = (req.body.text || '').trim()
    let fileText = ''

    // Extract from uploaded document/image if present
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined
    if (files?.files?.[0]) {
      const f = files.files[0]
      const docText = await extractDocumentText({
        originalname: f.originalname,
        mimetype: f.mimetype,
        buffer: f.buffer,
      })
      fileText = `${fileText}\n\n${docText}`.trim()
    }

    // Extract from voice note if present
    if (files?.voice_note?.[0]) {
      const v = files.voice_note[0]
      const voiceResult = await transcribeAndSummarizeVoiceNote(v.buffer, v.mimetype, v.originalname)
      fileText = `${fileText}\n\nLecture Audio Transcription:\n${voiceResult.transcription}`.trim()
    }

    // Extract from URL if present
    if (req.body.url) {
      try {
        const urlContent = await extractUrlContent(req.body.url)
        fileText = `${fileText}\n\nWeb Resource (${req.body.url}):\nTitle: ${urlContent.title}\n${urlContent.text}`.trim()
      } catch {
        // URL extraction failed silently — continue without it
      }
    }

    // Subject matching: case-insensitive match against user's enrolled subjects
    let resolvedSubjectId: string | undefined
    let resolvedSubjectName = subjectInput
    if (subjectInput) {
      try {
        const userSubjects = dbService.getEnrolledSubjects(userId)
        const matchedSubject = userSubjects.find(
          (s: { name: string; id: string }) => s.name.toLowerCase() === subjectInput.toLowerCase()
        )
        if (matchedSubject) {
          resolvedSubjectId = matchedSubject.id
          resolvedSubjectName = matchedSubject.name
        } else {
          // Auto-create lightweight subject entry so note is linkable
          const newSubject = dbService.createSubject(userId, {
            name: subjectInput,
            code: subjectInput.slice(0, 6).toUpperCase().replace(/\s+/g, ''),
          })
          resolvedSubjectId = newSubject?.id
          resolvedSubjectName = subjectInput
        }
      } catch (subErr) {
        console.warn('Subject resolution failed, continuing without subject link:', subErr)
      }
    }

    // Generate Structured Study Note using Gemini
    const generated = await generateStructuredStudyNote(
      {
        topic,
        text: lectureHighlights,
        fileText,
        subjectHint: resolvedSubjectName || topic,
      },
      userSettings.ai_personality,
    )

    // Save to SQLite notes table
    const note = dbService.createNote(userId, {
      title: generated.title,
      subtitle: generated.subtitle,
      summary: generated.summary,
      tags: generated.tags,
      content: generated.fullContent,
      readTimeMinutes: generated.readTimeMinutes,
      subjectId: resolvedSubjectId,
      shortAnswers: generated.shortAnswers,
      keyTakeaways: generated.keyTakeaways,
    })

    if (!note) {
      return res.status(500).json({ error: 'Note generation succeeded but saving to database failed.' })
    }

    // Pipeline: Extract concepts and curate flashcards for high-importance topics
    processNoteConceptsAndCuratedFlashcards(userId, note).catch((err) =>
      console.warn('Background concept extraction failed:', err),
    )

    // Pipeline: Award Study Buddy XP for Note Creation (+40 XP)
    const buddyXp = dbService.awardBuddyXp(userId, 40, 'Created Smart Note')

    return res.json({ success: true, note, buddyXp })
  }),
)

async function processNoteConceptsAndCuratedFlashcards(userId: string, note: any) {
  try {
    const userSettings = dbService.getUserSettings(userId)
    const extracted = await extractCoreConceptsFromNote(note.title, note.summary || '', note.content || '')
    const hasExamTag = (note.tags || []).some((t: string) => /exam|prep|high[\s_-]?yield/i.test(t))

    for (const c of extracted) {
      const importance = dbService.calculateConceptImportance(1.5, hasExamTag || c.isHighYield, 1)
      const conc = dbService.upsertConcept({
        userId,
        subjectId: note.subjectId,
        chapterId: note.chapterId || 'os-vm',
        name: c.name,
        source: 'note',
        importanceScore: c.isHighYield ? Math.max(0.75, importance) : importance,
        masteryScore: 45.0,
      })
      dbService.linkNoteToConcept(note.id, conc.id)

      // Only generate flashcards for high-importance concepts (>= 0.60 threshold)
      if (conc.importance_score >= 0.60) {
        generateFlashcardsForHighImportanceConcept({
          conceptName: conc.name,
          noteContent: note.content || note.summary || '',
          subjectName: note.subjectName || 'Academic Course',
          count: 3,
          aiPersonality: userSettings.ai_personality,
        })
          .then((cards) => {
            dbService.addFlashcards(
              userId,
              cards.map((card) => ({
                ...card,
                subject: note.subjectName || 'Smart Notes',
                subjectId: note.subjectId,
                chapterId: note.chapterId || conc.chapter_id,
                conceptId: conc.id,
                isHighYield: 1,
              })),
            )
          })
          .catch((err) => console.warn('Auto-flashcard generation background error:', err))
      }
    }
  } catch (err) {
    console.warn('Process note concepts error:', err)
  }
}

apiRouter.post(
  '/notes',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const note = dbService.createNote(userId, {
      title: req.body.title,
      subtitle: req.body.subtitle,
      summary: req.body.summary,
      tags: req.body.tags || ['Study Note'],
      content: req.body.content,
      readTimeMinutes: req.body.readTimeMinutes,
      subjectId: req.body.subjectId,
      chapterId: req.body.chapterId,
      shortAnswers: req.body.shortAnswers,
      keyTakeaways: req.body.keyTakeaways,
    })
    if (note) {
      processNoteConceptsAndCuratedFlashcards(userId, note).catch((err) =>
        console.warn('Background concept extraction failed:', err),
      )
      // Pipeline: Award Study Buddy XP for Note Creation (+40 XP)
      dbService.awardBuddyXp(userId, 40, 'Created Smart Note')
    }
    return res.json(note)
  }),
)

apiRouter.delete(
  '/notes/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const success = dbService.deleteNote(String(req.params.id), userId)
    return res.json({ success })
  }),
)

apiRouter.post(
  '/notes/:id/generate-quiz',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const note = dbService.getNoteById(String(req.params.id), userId)
    if (!note) return res.status(404).json({ error: 'Note not found' })

    const questions = await generateQuizFromNoteContent({
      noteTitle: note.title,
      noteContent: note.content || '',
      subjectName: note.subjectName || 'Computer Science',
      chapter: note.chapter || note.title,
    })

    return res.json({
      success: true,
      quiz: {
        id: `note-quiz-${note.id}-${Date.now()}`,
        title: `Practice: ${note.title}`,
        subject: note.subjectName || 'Smart Notes',
        chapter: note.title,
        difficulty: 'Mixed',
        source: 'note_practice',
        noteId: note.id,
        questions,
      },
    })
  }),
)

apiRouter.post(
  '/notes/:id/generate-flashcards',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const note = dbService.getNoteById(String(req.params.id), userId)
    if (!note) return res.status(404).json({ error: 'Note not found' })

    const userSettings = dbService.getUserSettings(userId)
    const generatedCards = await generateFlashcardsFromNote(
      note.content,
      note.subjectName,
      note.chapter,
      userSettings.ai_personality,
    )
    const cardsToInsert = generatedCards.map((c) => ({
      ...c,
      subject: note.subjectName,
      subjectId: note.subjectId,
      chapterId: note.chapter,
    }))

    dbService.addFlashcards(userId, cardsToInsert)
    return res.json({ success: true, count: generatedCards.length, cards: generatedCards })
  }),
)

// -------------------------------------------------------------
// Concepts Shared Data Layer Endpoints
// -------------------------------------------------------------
apiRouter.get(
  '/concepts/chapter/:chapterId',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const chapterId = String(req.params.chapterId)
    const concepts = dbService.getConceptsByChapter(userId, chapterId)
    const notes = dbService.getNotesForChapter(userId, chapterId)

    return res.json({
      chapterId,
      concepts,
      noteCount: notes.length,
      hasNotes: notes.length > 0,
      notes: notes.map((n) => ({ id: n.id, title: n.title })),
    })
  }),
)

apiRouter.get(
  '/concepts/subject/:subjectId',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const subjectId = String(req.params.subjectId)
    const concepts = dbService.getConceptsBySubject(userId, subjectId)

    return res.json({
      subjectId,
      concepts,
    })
  }),
)

// -------------------------------------------------------------
// Adaptive Quizzes & Dynamic Catalog Endpoints
// -------------------------------------------------------------
apiRouter.get(
  '/quizzes',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const catalog = dbService.getAdaptiveQuizCatalog(userId)
    return res.json(catalog)
  }),
)

apiRouter.get(
  '/quizzes/adaptive-catalog',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const catalog = dbService.getAdaptiveQuizCatalog(userId)
    return res.json(catalog)
  }),
)

apiRouter.get(
  '/quizzes/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const quizId = String(req.params.id)

    // 1. Check if this is an adaptive quiz grounded in a Smart Note
    let noteId: string | null = null
    if (quizId.startsWith('quiz-note-')) {
      noteId = quizId.replace('quiz-note-', '')
    } else if (quizId.startsWith('note-')) {
      noteId = quizId
    }

    let matchedNote = noteId ? dbService.getNoteById(noteId, userId) : null
    if (!matchedNote) {
      const allNotes = dbService.getNotes(userId)
      matchedNote = allNotes.find((n) => n.id === quizId || `quiz-note-${n.id}` === quizId || n.id === noteId) || null
    }

    if (matchedNote) {
      const chId = matchedNote.id
      let questions = dbService.getQuestionsForChapter(chId, undefined, 5)

      if (questions.length < 5) {
        const generated = await generateQuizFromNoteContent({
          noteTitle: matchedNote.title,
          noteContent: matchedNote.content,
          subjectName: matchedNote.subjectName || 'Academic Study',
          chapter: matchedNote.chapter || matchedNote.title,
        })
        if (generated && generated.length > 0) {
          dbService.saveQuestionsToBank(matchedNote.subjectId || 'notes', chId, 'Medium', generated)
          questions = dbService.getQuestionsForChapter(chId, undefined, 5)
        }
      }

      return res.json({
        id: quizId,
        quizId,
        title: `${matchedNote.title} Adaptive Quiz`,
        subjectId: matchedNote.subjectId || 'notes',
        subjectName: matchedNote.subjectName || 'Smart Notes',
        chapter: matchedNote.chapter || matchedNote.title,
        chapterId: matchedNote.id,
        difficulty: 'Medium',
        estimatedMinutes: 3,
        completionRate: 0,
        source: 'smart_notes',
        noteId: matchedNote.id,
        questions,
      })
    }

    const chapterId = quizId.replace(/^quiz-/, '')

    // Find chapter info from enrolled subjects
    const subjects = dbService.getEnrolledSubjects(userId)
    let matchedChapter: any = null
    let matchedSubject: any = null

    for (const s of subjects) {
      const ch = s.chapters.find((c) => c.id === chapterId || `quiz-${c.id}` === quizId)
      if (ch) {
        matchedChapter = ch
        matchedSubject = s
        break
      }
    }

    const chapterName = matchedChapter?.title || 'Core Systems Principles'
    const subjectName = matchedSubject?.name || 'Computer Science'
    const subId = matchedSubject?.id || 'cs-core'
    const chId = matchedChapter?.id || chapterId

    // Determine current adaptive difficulty tier based on recent performance
    const catalog = dbService.getAdaptiveQuizCatalog(userId)
    const matchedCatalog = catalog.find((c) => c.chapterId === chId || c.id === quizId)
    const difficulty: 'Easy' | 'Medium' | 'Hard' = matchedCatalog?.difficulty || 'Medium'

    const conceptIdsParam = (req.query.conceptIds as string) || ''
    const conceptIds = conceptIdsParam ? conceptIdsParam.split(',').filter(Boolean) : []

    // Fetch user's actual notes for grounding context
    const relevantNotes = conceptIds.length > 0
      ? dbService.getNotesForConcepts(userId, conceptIds)
      : dbService.getNotesForChapter(userId, chId)

    const concepts = dbService.getConceptsByChapter(userId, chId)
    const selectedConcepts = conceptIds.length > 0
      ? concepts.filter((c) => conceptIds.includes(c.id)).map((c) => c.name)
      : concepts.slice(0, 3).map((c) => c.name)

    // Fetch from question bank or generate fresh questions grounded in student notes
    let questions = conceptIds.length > 0 ? [] : dbService.getQuestionsForChapter(chId, undefined, 5)

    if (questions.length < 5) {
      const needed = 5 - questions.length
      const noteTexts = relevantNotes.map((n) => n.full_content || n.content || n.summary || '')
      const generated = await generateQuizQuestionsForChapter(
        chapterName,
        subjectName,
        difficulty,
        needed,
        noteTexts,
        selectedConcepts,
      )
      if (conceptIds.length === 0) {
        dbService.saveQuestionsToBank(subId, chId, difficulty, generated)
        questions = dbService.getQuestionsForChapter(chId, undefined, 5)
      } else {
        questions = generated.map((g, idx) => ({
          id: `concept-q-${Date.now()}-${idx}`,
          question: g.question,
          options: g.options,
          answer: g.answer,
          explanation: g.explanation,
          difficulty: g.difficulty || difficulty,
        }))
      }
    }

    return res.json({
      id: quizId,
      title: `${chapterName} Adaptive Quiz`,
      subjectId: subId,
      subjectName,
      chapter: chapterName,
      chapterId: chId,
      difficulty,
      estimatedMinutes: 3,
      completionRate: matchedChapter?.progress || 0,
      questions,
      hasNotes: relevantNotes.length > 0,
      noteCount: relevantNotes.length,
      groundingPromptMessage:
        relevantNotes.length === 0
          ? 'Add notes on this chapter for more tailored questions.'
          : `Grounded in ${relevantNotes.length} of your personal study note(s).`,
    })
  }),
)

apiRouter.post(
  '/quizzes/submit-adaptive',
  validateAssessmentSubmission,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const { quizId, chapterId, subjectId, answers = {}, questions = [], timeTaken = 30 } = req.body
    const userSettings = dbService.getUserSettings(userId)

    let correctCount = 0
    const detailedResults: any[] = []
    const missedQuestions: any[] = []

    const tierBreakdown: Record<string, { total: number; correct: number }> = {
      Easy: { total: 0, correct: 0 },
      Medium: { total: 0, correct: 0 },
      Hard: { total: 0, correct: 0 },
    }

    for (const q of questions) {
      const userAns = answers[q.id]
      const isCorrect = userAns === q.answer
      const diff = q.difficulty || 'Medium'

      if (isCorrect) correctCount++
      else {
        missedQuestions.push({
          question: q.question,
          answer: q.answer,
          userAnswer: userAns || 'Unanswered',
        })
      }

      if (tierBreakdown[diff]) {
        tierBreakdown[diff].total++
        if (isCorrect) tierBreakdown[diff].correct++
      }

      detailedResults.push({
        questionId: q.id,
        question: q.question,
        userAnswer: userAns || 'Unanswered',
        correctAnswer: q.answer,
        isCorrect,
        explanation: q.explanation,
        difficulty: diff,
        conceptTested: q.conceptTested,
      })

      // Record question attempt in SQLite
      dbService.recordQuizAttempt({
        userId,
        quizId,
        questionId: q.id,
        chapterId: chapterId || 'os-vm',
        subjectId: subjectId || 'os-core',
        isCorrect,
        difficulty: diff,
        timeTaken: Math.round(timeTaken / Math.max(1, questions.length)),
      })

      // Concept mastery recalculation & reinforcement trigger
      const matchedConceptId = q.conceptTested ? null : dbService.matchQuestionToConcept(userId, q.question)
      let conc: any = null
      if (q.conceptTested) {
        conc = dbService.upsertConcept({
          userId,
          chapterId: chapterId || 'os-vm',
          subjectId: subjectId || 'os-core',
          name: q.conceptTested,
          source: 'syllabus',
        })
      } else if (matchedConceptId) {
        const concepts = dbService.getConceptsByChapter(userId, chapterId || 'os-vm')
        conc = concepts.find((c) => c.id === matchedConceptId)
      }

      if (conc) {
        const outcome = dbService.recalculateConceptMastery(userId, conc.id, {
          isCorrect,
          assessmentType: 'mcq',
        })
        // If wrong and concept is high importance (>= 0.60), auto-generate reinforcement flashcards
        if (!isCorrect && outcome && outcome.importanceScore >= 0.60) {
          const notes = dbService.getNotesForChapter(userId, chapterId || 'os-vm')
          generateFlashcardsForHighImportanceConcept({
            conceptName: conc.name,
            noteContent: notes[0]?.full_content || q.explanation || '',
            subjectName: subjectId || 'Assessment Hub',
            count: 2,
          })
            .then((cards) => {
              dbService.addFlashcards(
                userId,
                cards.map((c) => ({
                  ...c,
                  subject: subjectId || 'Adaptive Assessment',
                  chapterId: chapterId || 'os-vm',
                  conceptId: conc.id,
                  isHighYield: 1,
                })),
              )
            })
            .catch(() => {})
        }
      }
    }

    const totalQuestions = questions.length || 1
    const percentage = Math.round((correctCount / totalQuestions) * 100)

    // Recalculate chapter mastery score
    if (chapterId) {
      dbService.recalculateMasteryScore(userId, chapterId)
    }

    // Pipeline: Record score snapshot for learning progress analytics
    dbService.recordAssessmentSnapshot(userId, 'mcq', percentage)

    // Pipeline: Award Study Buddy XP for MCQ assessment (+50 XP)
    const buddyXp = dbService.awardBuddyXp(userId, 50, 'Completed MCQ Assessment')
    let celebrationMessage: string | null = null
    if (buddyXp.leveledUp) {
      celebrationMessage = await generateLevelUpCelebration(buddyXp.newLevel, userSettings.ai_personality)
    }

    // Call Gemini for personalized feedback in active AI tone
    const feedback = await generateQuizFeedback(
      `${chapterId} Quiz`,
      correctCount,
      totalQuestions,
      missedQuestions,
      userSettings.ai_personality,
    )

    return res.json({
      score: correctCount,
      totalQuestions,
      percentage,
      detailedResults,
      tierBreakdown,
      feedback,
      buddyXp: {
        ...buddyXp,
        celebrationMessage,
      },
    })
  }),
)

// -------------------------------------------------------------
// Assessment Hub: Mode 1 — MCQ Mistake Teaching Blocks
// -------------------------------------------------------------
apiRouter.post(
  '/assessment/mcq/mistake-teaching',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const { missedQuestions = [] } = req.body
    const teachingBlocks = await generateMcqMistakeTeaching(missedQuestions, userSettings.ai_personality)
    return res.json({ success: true, teachingBlocks })
  }),
)

// -------------------------------------------------------------
// Assessment Hub: Mode 2 — Viva (Oral Exam) Endpoints
// -------------------------------------------------------------
apiRouter.post(
  '/assessment/viva/next-question',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const { subjectId, chapterId, questionIndex = 0, totalQuestions = 5, history = [], conceptIds = [] } = req.body

    let subjectName = 'Computer Science'
    let chapterName = 'Foundational Concepts'

    if (subjectId) {
      const subjects = dbService.getEnrolledSubjects(userId)
      const s = subjects.find((sub) => sub.id === subjectId)
      if (s) {
        subjectName = s.name
        if (chapterId) {
          const c = s.chapters.find((ch) => ch.id === chapterId)
          if (c) chapterName = c.title
        }
      }
    }

    const relevantNotes =
      conceptIds.length > 0
        ? dbService.getNotesForConcepts(userId, conceptIds)
        : chapterId
        ? dbService.getNotesForChapter(userId, chapterId)
        : []

    const chapterConcepts = chapterId ? dbService.getConceptsByChapter(userId, chapterId) : []
    const selectedConcepts =
      conceptIds.length > 0
        ? chapterConcepts.filter((c) => conceptIds.includes(c.id)).map((c) => c.name)
        : chapterConcepts.slice(0, 3).map((c) => c.name)

    const questionItem = await generateVivaQuestion({
      subjectName,
      chapterName,
      questionIndex: Number(questionIndex),
      totalQuestions: Number(totalQuestions),
      history,
      aiPersonality: userSettings.ai_personality,
      noteContents: relevantNotes.map((n) => n.full_content || n.content || n.summary || ''),
      selectedConcepts,
    })

    return res.json({
      ...questionItem,
      hasNotes: relevantNotes.length > 0,
      noteCount: relevantNotes.length,
      groundingPromptMessage:
        relevantNotes.length === 0
          ? 'Add notes on this chapter for more tailored questions.'
          : `Grounded in ${relevantNotes.length} of your personal study note(s).`,
    })
  }),
)

apiRouter.post(
  '/assessment/viva/evaluate-answer',
  aiRateLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const { subjectId, chapterId, question = '', answer = '', conceptId } = req.body

    let subjectName = 'Computer Science'
    let chapterName = 'Foundational Concepts'

    if (subjectId) {
      const subjects = dbService.getEnrolledSubjects(userId)
      const s = subjects.find((sub) => sub.id === subjectId)
      if (s) {
        subjectName = s.name
        if (chapterId) {
          const c = s.chapters.find((ch) => ch.id === chapterId)
          if (c) chapterName = c.title
        }
      }
    }

    const evaluation = await evaluateVivaAnswer({
      question,
      answer,
      subjectName,
      chapterName,
      aiPersonality: userSettings.ai_personality,
    })

    dbService.logVivaAttempt({
      userId,
      subjectId,
      chapterId,
      question,
      transcribedAnswer: answer,
      verdict: evaluation.verdict,
      aiFeedback: `${evaluation.strengths} | ${evaluation.missingOrErrors} | Correction: ${evaluation.correction}`,
    })

    // Concept mastery recalculation & reinforcement trigger
    let matchedConcept: any = null
    if (conceptId) {
      const concepts = dbService.getConceptsByChapter(userId, chapterId || 'os-vm')
      matchedConcept = concepts.find((c) => c.id === conceptId || c.name.toLowerCase() === String(conceptId).toLowerCase())
    }
    if (!matchedConcept && question) {
      const concepts = dbService.getConceptsByChapter(userId, chapterId || 'os-vm')
      matchedConcept = concepts.find((c) => question.toLowerCase().includes(c.name.toLowerCase()))
    }

    if (matchedConcept) {
      const isCorrect = evaluation.verdict === 'Correct'
      const outcome = dbService.recalculateConceptMastery(userId, matchedConcept.id, {
        isCorrect,
        scoreRatio: evaluation.score / 10,
        assessmentType: 'viva',
      })
      if (!isCorrect && outcome && outcome.importanceScore >= 0.6) {
        const notes = dbService.getNotesForChapter(userId, chapterId || 'os-vm')
        generateFlashcardsForHighImportanceConcept({
          conceptName: matchedConcept.name,
          noteContent: notes[0]?.full_content || `${question} ${evaluation.correction}`,
          subjectName,
          count: 2,
        })
          .then((cards) => {
            dbService.addFlashcards(
              userId,
              cards.map((c) => ({
                ...c,
                subject: subjectName,
                chapterId: chapterId || 'os-vm',
                conceptId: matchedConcept.id,
                isHighYield: 1,
              })),
            )
          })
          .catch(() => {})
      }
    }

    // Pipeline: Record viva snapshot for multi-mode analytics
    dbService.recordAssessmentSnapshot(userId, 'viva', evaluation.score * 10)

    return res.json(evaluation)
  }),
)

apiRouter.post(
  '/assessment/viva/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const { subjectId, chapterId, history = [] } = req.body

    let subjectName = 'Computer Science'
    let chapterName = 'Foundational Concepts'

    if (subjectId) {
      const subjects = dbService.getEnrolledSubjects(userId)
      const s = subjects.find((sub) => sub.id === subjectId)
      if (s) {
        subjectName = s.name
        if (chapterId) {
          const c = s.chapters.find((ch) => ch.id === chapterId)
          if (c) chapterName = c.title
        }
      }
    }

    const summary = await generateVivaSummaryFeedback({
      subjectName,
      chapterName,
      history,
      aiPersonality: userSettings.ai_personality,
    })

    // Pipeline: Award Study Buddy XP for Viva Oral Session (+60 XP)
    const buddyXp = dbService.awardBuddyXp(userId, 60, 'Completed Viva Oral Session')
    let celebrationMessage: string | null = null
    if (buddyXp.leveledUp) {
      celebrationMessage = await generateLevelUpCelebration(buddyXp.newLevel, userSettings.ai_personality)
    }

    return res.json({
      ...summary,
      buddyXp: {
        ...buddyXp,
        celebrationMessage,
      },
    })
  }),
)

// -------------------------------------------------------------
// Assessment Hub: Mode 3 — Written Exam Endpoints
// -------------------------------------------------------------
apiRouter.post(
  '/assessment/written/generate-paper',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const { subjectId, chapterIds = [], totalMarks = 30, conceptIds = [] } = req.body

    const marks = Number(totalMarks) || 30
    const EXAM_MINUTES_PER_MARK = 1
    const timeLimitMinutes = marks * EXAM_MINUTES_PER_MARK

    let subjectName = 'Computer Science'
    const chapterNames: string[] = []

    if (subjectId) {
      const subjects = dbService.getEnrolledSubjects(userId)
      const s = subjects.find((sub) => sub.id === subjectId)
      if (s) {
        subjectName = s.name
        for (const chId of chapterIds) {
          const c = s.chapters.find((ch) => ch.id === chId)
          if (c) chapterNames.push(c.title)
        }
      }
    }

    if (chapterNames.length === 0) {
      chapterNames.push('Core Subject Syllabus')
    }

    const relevantNotes =
      conceptIds.length > 0
        ? dbService.getNotesForConcepts(userId, conceptIds)
        : chapterIds.length > 0
        ? dbService.getNotesForChapter(userId, chapterIds[0])
        : []

    const chapterConcepts = chapterIds.length > 0 ? dbService.getConceptsByChapter(userId, chapterIds[0]) : []
    const selectedConcepts =
      conceptIds.length > 0
        ? chapterConcepts.filter((c) => conceptIds.includes(c.id)).map((c) => c.name)
        : chapterConcepts.slice(0, 3).map((c) => c.name)

    const questionPaper = await generateWrittenExamPaper({
      subjectName,
      chapterNames,
      totalMarks: marks,
      aiPersonality: userSettings.ai_personality,
      noteContents: relevantNotes.map((n) => n.full_content || n.content || n.summary || ''),
      selectedConcepts,
    })

    const attempt = dbService.saveWrittenExamPaper({
      userId,
      subjectId,
      chapterIds,
      totalMarks: marks,
      timeLimitMinutes,
      questionPaper,
    })

    return res.json({
      attemptId: attempt.id,
      subjectName,
      chapterNames,
      totalMarks: marks,
      timeLimitMinutes,
      minutesPerMark: EXAM_MINUTES_PER_MARK,
      questionPaper,
      hasNotes: relevantNotes.length > 0,
      noteCount: relevantNotes.length,
      groundingPromptMessage:
        relevantNotes.length === 0
          ? 'Add notes on this chapter for more tailored questions.'
          : `Grounded in ${relevantNotes.length} of your personal study note(s).`,
    })
  }),
)

apiRouter.post(
  '/assessment/written/grade-paper',
  aiRateLimiter,
  upload.array('files', 10),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const attemptId = req.body.attemptId
    const overtimeSeconds = Number(req.body.overtimeSeconds) || 0

    if (!attemptId) {
      return res.status(400).json({ error: 'Missing attemptId' })
    }

    const attempt = dbService.getWrittenExamAttempt(attemptId, userId)
    if (!attempt) {
      return res.status(404).json({ error: 'Written exam attempt not found' })
    }

    const files = (req.files as Express.Multer.File[]) || []
    if (files.length === 0) {
      return res.status(400).json({ error: 'Please upload at least one photo or PDF of your handwritten answers.' })
    }

    // Calculate negative marking: -2 marks per every full 5 minutes (300 seconds) overdue
    const negativeDeduction = Math.floor(overtimeSeconds / 300) * 2
    const overtimeMinutes = Math.round(overtimeSeconds / 60)

    // Call Gemini Vision to grade handwriting against rubric
    const gradingResult = await gradeWrittenExamWithVision({
      questionPaper: attempt.questionPaper,
      files: files.map((f) => ({
        buffer: f.buffer,
        mimetype: f.mimetype,
        originalname: f.originalname,
      })),
      aiPersonality: userSettings.ai_personality,
    })

    const finalScore = Math.max(0, gradingResult.totalRawScore - negativeDeduction)
    const uploadedFileNames = files.map((f) => f.originalname)

    // Save to database
    dbService.recordWrittenExamResult({
      id: attemptId,
      userId,
      overtimeMinutes,
      negativeMarkingDeducted: negativeDeduction,
      score: finalScore,
      uploadedFiles: uploadedFileNames,
      perQuestionResults: gradingResult.perQuestionResults,
    })

    // Recalculate chapter mastery scores if chapters associated
    if (attempt.chapterIds && attempt.chapterIds.length > 0) {
      for (const chId of attempt.chapterIds) {
        dbService.recalculateMasteryScore(userId, chId, attempt.subjectId)
      }
    }

    // Concept mastery recalculation from graded question paper
    for (const r of gradingResult.perQuestionResults) {
      const qItem = attempt.questionPaper?.find((q: any) => q.number === r.questionNumber)
      if (qItem?.conceptTested) {
        const conc = dbService.upsertConcept({
          userId,
          chapterId: attempt.chapterIds?.[0] || 'os-vm',
          subjectId: attempt.subjectId,
          name: qItem.conceptTested,
          source: 'syllabus',
        })
        const scoreRatio = (r.marksAwarded || 0) / (r.maxMarks || 1)
        const isPass = scoreRatio >= 0.6
        const outcome = dbService.recalculateConceptMastery(userId, conc.id, {
          isCorrect: isPass,
          scoreRatio,
          assessmentType: 'written',
        })
        // If wrong and concept is high importance (>= 0.60), auto-generate reinforcement flashcards
        if (!isPass && outcome && outcome.importanceScore >= 0.6) {
          const notes = dbService.getNotesForChapter(userId, attempt.chapterIds?.[0] || 'os-vm')
          generateFlashcardsForHighImportanceConcept({
            conceptName: conc.name,
            noteContent: notes[0]?.full_content || `${qItem.question} ${r.modelAnswer || ''}`,
            subjectName: attempt.subjectId || 'Written Exam',
            count: 2,
          })
            .then((cards) => {
              dbService.addFlashcards(
                userId,
                cards.map((c) => ({
                  ...c,
                  subject: attempt.subjectId || 'Written Exam',
                  chapterId: attempt.chapterIds?.[0] || 'os-vm',
                  conceptId: conc.id,
                  isHighYield: 1,
                })),
              )
            })
            .catch(() => {})
        }
      }
    }

    // Pipeline: Record written exam snapshot for multi-mode analytics
    const percentage = Math.round((finalScore / (attempt.totalMarks || 30)) * 100)
    dbService.recordAssessmentSnapshot(userId, 'written', percentage)

    // Pipeline: Award Study Buddy XP for Written Exam (+75 XP)
    const buddyXp = dbService.awardBuddyXp(userId, 75, 'Graded Written Exam Paper')
    let celebrationMessage: string | null = null
    if (buddyXp.leveledUp) {
      celebrationMessage = await generateLevelUpCelebration(buddyXp.newLevel, userSettings.ai_personality)
    }

    return res.json({
      success: true,
      attemptId,
      negativeMarkingDeducted: negativeDeduction,
      score: finalScore,
      perQuestionResults: gradingResult.perQuestionResults,
      teacherCritique: gradingResult.teacherCritique,
      buddyXp: {
        ...buddyXp,
        celebrationMessage,
      },
    })
  }),
)

apiRouter.post(
  '/quiz/attempt',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const { questionId, chapterId, subjectId, quizId, isCorrect, difficulty, timeTaken } = req.body

    const record = dbService.recordQuizAttempt({
      userId,
      questionId,
      chapterId,
      subjectId,
      quizId,
      isCorrect: Boolean(isCorrect),
      difficulty: difficulty || 'Medium',
      timeTaken: Number(timeTaken) || 15,
    })

    let recommendedDifficulty = difficulty || 'Medium'
    if (isCorrect) {
      recommendedDifficulty = difficulty === 'Easy' ? 'Medium' : 'Hard'
    } else {
      recommendedDifficulty = difficulty === 'Hard' ? 'Medium' : 'Easy'
    }

    return res.json({
      success: true,
      attemptId: record.id,
      recommendedDifficulty,
    })
  }),
)

apiRouter.post(
  '/quizzes/:id/submit',
  validateAssessmentSubmission,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const answers = req.body.answers || {}
    const result = await dataStore.submitQuiz(userId, String(req.params.id), answers)

    for (const d of result.detailedResults) {
      dbService.recordQuizAttempt({
        userId,
        quizId: String(req.params.id),
        questionId: d.questionId,
        isCorrect: d.isCorrect,
        difficulty: 'Medium',
        timeTaken: 20,
        chapterId: 'os-vm',
        subjectId: 'os-core',
      })

      // Recalculate concept mastery for this question
      const conceptId = dbService.matchQuestionToConcept(userId, d.question)
      if (conceptId) {
        dbService.recalculateConceptMastery(userId, conceptId, {
          isCorrect: d.isCorrect,
          assessmentType: 'mcq',
        })
      }
    }

    return res.json(result)
  }),
)

// -------------------------------------------------------------
// Flashcards Endpoints (Spaced-Repetition SM-2 Lite)
// -------------------------------------------------------------
apiRouter.get(
  '/flashcards',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const subject = req.query.subject as string | undefined
    const result = dbService.getDueFlashcards(userId, subject)
    return res.json(result.cards)
  }),
)

apiRouter.get(
  '/flashcards/due',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const subject = req.query.subject as string | undefined
    const result = dbService.getDueFlashcards(userId, subject)
    return res.json(result)
  }),
)

apiRouter.patch(
  '/flashcards/:id/mastery',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const isMastered = Boolean(req.body.isMastered)
    const result = dbService.updateFlashcardReview(String(req.params.id), userId, isMastered)
    return res.json({ success: true, ...result })
  }),
)

apiRouter.patch(
  '/flashcards/:id/review',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const isMastered = Boolean(req.body.isMastered)
    const result = dbService.updateFlashcardReview(String(req.params.id), userId, isMastered)
    let buddyXp: any = null
    if (isMastered) {
      buddyXp = dbService.awardBuddyXp(userId, 30, 'Mastered Flashcard')
    }
    return res.json({ success: true, ...result, buddyXp })
  }),
)

// -------------------------------------------------------------
// User Stats, Analytics & Difficulty Comparison
// -------------------------------------------------------------
apiRouter.get(
  '/user/stats',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const stats = dbService.computeUserStats(userId)
    return res.json(stats)
  }),
)

apiRouter.get(
  '/analytics',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)

    const stats = dbService.computeUserStats(userId)
    const snapshots = dbService.computeLearningProgressSnapshots(userId)
    const diffComparison = dbService.computeDifficultyComparison(userId)
    const weaknesses = dbService.getRankedWeaknesses(userId, 5)
    const assessmentCounts = dbService.getAssessmentBreakdownCounts(userId)

    const insight = await generateDifficultyInsight(
      diffComparison.easy.accuracy,
      diffComparison.medium.accuracy,
      diffComparison.hard.accuracy,
      userSettings.ai_personality,
    )

    return res.json({
      stats,
      progressSeries: snapshots.snapshots,
      delta: snapshots.delta,
      trend: snapshots.trend,
      difficultyComparison: diffComparison,
      difficultyInsight: insight,
      weaknesses,
      assessmentCounts,
    })
  }),
)

apiRouter.get(
  '/analytics/full',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)

    const stats = dbService.computeUserStats(userId)
    const snapshots = dbService.computeLearningProgressSnapshots(userId)
    const diffComparison = dbService.computeDifficultyComparison(userId)
    const weaknesses = dbService.getRankedWeaknesses(userId, 5)
    const assessmentCounts = dbService.getAssessmentBreakdownCounts(userId)

    const insight = await generateDifficultyInsight(
      diffComparison.easy.accuracy,
      diffComparison.medium.accuracy,
      diffComparison.hard.accuracy,
      userSettings.ai_personality,
    )

    return res.json({
      stats,
      progressSeries: snapshots.snapshots,
      delta: snapshots.delta,
      trend: snapshots.trend,
      difficultyComparison: diffComparison,
      difficultyInsight: insight,
      weaknesses,
      assessmentCounts,
    })
  }),
)

// -------------------------------------------------------------
// Weakness Detection & Diagnostic Engine Endpoints
// -------------------------------------------------------------
apiRouter.get(
  '/weaknesses',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const weaknesses = dbService.getRankedWeaknesses(userId, 6)
    return res.json(weaknesses)
  }),
)

apiRouter.get(
  '/weaknesses/concepts',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const weakest = dbService.getWeakestConcepts(userId, 8)

    // Generate comprehensive "How to cover this" remediation blocks with Gemini using real attempt data
    const enriched = await Promise.all(
      weakest.map(async (c) => {
        if (c.remediation) {
          return c
        }

        // Pull real wrong attempts from assessments (Viva, Written, MCQ)
        const realWrong = dbService.getWrongAttemptsForConcept(userId, c.id, c.name, c.chapterId)
        const wrongContext =
          realWrong.length > 0
            ? realWrong
            : [
                c.untested
                  ? 'Concept has not yet been formally assessed via MCQ or viva oral exams.'
                  : `Mastery score is ${c.masteryScore}% with ${c.timesWrong} wrong answers out of ${c.timesTested} attempts.`,
              ]

        try {
          const remediation = await generateConceptWeaknessRemediation({
            conceptName: c.name,
            wrongAnswers: wrongContext,
            sourceNoteTitle: c.sourceNoteTitle || undefined,
            aiPersonality: userSettings.ai_personality,
          })
          dbService.cacheConceptRemediation(c.id, remediation)
          return {
            ...c,
            remediation,
          }
        } catch (err) {
          console.warn(`Failed to generate remediation for ${c.name}:`, err)
          return {
            ...c,
            remediation: {
              whatWasMissed: realWrong.length > 0 ? realWrong[0] : 'Needs review of core mechanics.',
              conceptReExplanation: `Focus on fundamental principles and review key definitions for ${c.name}.`,
              concreteTip: `Review flashcards and attempt a 5-question targeted MCQ quiz on this concept.`,
            },
          }
        }
      }),
    )

    return res.json(enriched)
  }),
)

apiRouter.get(
  '/weaknesses/concepts/:id/remediation',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const conceptId = String(req.params.id)
    const concepts = dbService.getWeakestConcepts(userId, 20)
    const concept = concepts.find((c) => c.id === conceptId)
    if (!concept) {
      return res.status(404).json({ error: 'Concept not found' })
    }

    if (concept.remediation) {
      return res.json({ remediation: concept.remediation })
    }

    const userSettings = dbService.getUserSettings(userId)
    const realWrong = dbService.getWrongAttemptsForConcept(
      userId,
      concept.id,
      concept.name,
      concept.chapterId,
    )
    const wrongContext =
      realWrong.length > 0
        ? realWrong
        : [
            concept.untested
              ? 'Concept has not yet been formally assessed via MCQ or viva oral exams.'
              : `Mastery score is ${concept.masteryScore}% with ${concept.timesWrong} wrong answers out of ${concept.timesTested} attempts.`,
          ]

    const remediation = await generateConceptWeaknessRemediation({
      conceptName: concept.name,
      wrongAnswers: wrongContext,
      sourceNoteTitle: concept.sourceNoteTitle || undefined,
      aiPersonality: userSettings.ai_personality,
    })
    dbService.cacheConceptRemediation(concept.id, remediation)

    return res.json({ remediation })
  }),
)

apiRouter.get(
  '/weaknesses/diagnostic',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const userSettings = dbService.getUserSettings(userId)
    const weaknesses = dbService.getRankedWeaknesses(userId, 6)

    // For any weakness with default recommendation, try generating an actionable line with Gemini
    for (const w of weaknesses) {
      if (!w.recommendation || w.recommendation.startsWith('Review fundamental')) {
        const missedQuestions = ['Virtual memory paging anomalies and LRU tables']
        const rec = await generateWeaknessRecommendation(w.topic, w.subject, missedQuestions, userSettings.ai_personality)
        w.recommendation = rec
        dbService.updateWeaknessRecommendation(userId, w.chapterId, rec)
      }
    }

    return res.json(weaknesses)
  }),
)

// -------------------------------------------------------------
// Global Search Endpoint (Tracks Notes, Quizzes, Subjects in SQLite)
// -------------------------------------------------------------
apiRouter.get(
  '/search',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const q = (String(req.query.q || '')).toLowerCase().trim()
    if (!q) {
      return res.json({ notes: [], quizzes: [], subjects: [] })
    }

    // Log query in search_queries for repeated search weak-concept detection
    const matchedConceptId = dbService.matchQueryToConcept(userId, q)
    dbService.logSearchQuery(userId, q, 'search_bar', matchedConceptId)

    const subjects = dbService.getEnrolledSubjects(userId) || []
    const notes = dbService.getNotes(userId, undefined, q)
    const quizzes = dbService.getAdaptiveQuizCatalog(userId)

    const matchedQuizzes = quizzes.filter((qz) =>
      qz.title.toLowerCase().includes(q) ||
      qz.chapter.toLowerCase().includes(q) ||
      qz.subjectName.toLowerCase().includes(q),
    )

    const matchedSubjects = subjects.filter((s) =>
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      s.chapters.some((c) => c.title.toLowerCase().includes(q)),
    )

    return res.json({
      notes,
      quizzes: matchedQuizzes,
      subjects: matchedSubjects,
    })
  }),
)


// -------------------------------------------------------------
// -------------------------------------------------------------
// User Settings & Personalization Endpoints
// -------------------------------------------------------------
apiRouter.get(
  '/user/settings',
  asyncHandler(async (req: Request, res: Response) => {
    const userId =
      (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const settings = dbService.getUserSettings(userId)
    return res.json(settings)
  }),
)

apiRouter.post(
  '/user/settings',
  asyncHandler(async (req: Request, res: Response) => {
    const userId =
      (req.headers['x-user-id'] as string) ||
      (req.body.userId as string) ||
      (req.query.userId as string) ||
      'aarav-mehta'
    const updated = dbService.updateUserSettings(userId, req.body)
    return res.json(updated)
  }),
)

apiRouter.put(
  '/user/settings',
  asyncHandler(async (req: Request, res: Response) => {
    const userId =
      (req.headers['x-user-id'] as string) ||
      (req.body.userId as string) ||
      (req.query.userId as string) ||
      'aarav-mehta'
    const updated = dbService.updateUserSettings(userId, req.body)
    return res.json(updated)
  }),
)

// Dedicated AI Tone & Persona Selection Endpoint
apiRouter.patch(
  '/settings/ai-personality',
  validatePersonality,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const personality = req.body.aiPersonality
    const updated = dbService.updateUserSettings(userId, { ai_personality: personality })
    return res.json({
      success: true,
      ai_personality: updated.ai_personality,
      settings: updated,
    })
  }),
)

apiRouter.post(
  '/settings/ai-personality',
  validatePersonality,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const personality = req.body.aiPersonality
    const updated = dbService.updateUserSettings(userId, { ai_personality: personality })
    return res.json({
      success: true,
      ai_personality: updated.ai_personality,
      settings: updated,
    })
  }),
)

// -------------------------------------------------------------
// User Recent Activity Feed Endpoint
// -------------------------------------------------------------
apiRouter.get(
  '/user/activity',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.query.userId as string) || 'default-user'
    const chats = dbService.getChats(userId)
    const notes = await dataStore.getNotes()
    const quizzes = await dataStore.getQuizzes()

    // Aggregate realistic activity list
    const activities: Array<{
      id: string
      type: 'chat' | 'quiz' | 'note' | 'voice'
      title: string
      subtitle: string
      timestamp: string
      accent: string
    }> = []

    // 1. Quizzes completed
    for (const q of quizzes.slice(0, 2)) {
      activities.push({
        id: `act-q-${q.id}`,
        type: 'quiz',
        title: `Completed ${q.title}`,
        subtitle: `Scored 92% · ${q.subjectName} review`,
        timestamp: '2 hours ago',
        accent: 'violet',
      })
    }

    // 2. Recent chats / voice notes
    for (const c of chats.slice(0, 3)) {
      const isVoice = c.title.toLowerCase().includes('voice') || c.title.toLowerCase().includes('lecture')
      activities.push({
        id: `act-c-${c.id}`,
        type: isVoice ? 'voice' : 'chat',
        title: isVoice ? `Processed Voice Note: ${c.title}` : `Asked Flux: ${c.title}`,
        subtitle: isVoice ? 'Audio transcribed and key study summary generated' : 'Adaptive tutoring session with Google Search Grounding',
        timestamp: c.updated_at ? new Date(c.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Today',
        accent: isVoice ? 'amber' : 'indigo',
      })
    }

    // 3. Notes created
    for (const n of notes.slice(0, 2)) {
      activities.push({
        id: `act-n-${n.id}`,
        type: 'note',
        title: `Created Smart Note: ${n.title}`,
        subtitle: `${n.subjectName} · ${n.duration}`,
        timestamp: n.updatedAt || 'Yesterday',
        accent: 'emerald',
      })
    }

    return res.json(activities)
  }),
)

// -------------------------------------------------------------
// STUDY BUDDY: Full Companion API Endpoints
// -------------------------------------------------------------
apiRouter.get(
  '/study-buddy',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const buddy = dbService.getStudyBuddy(userId)
    const settings = dbService.getUserSettings(userId)
    return res.json({
      ...buddy,
      studyBuddyEnabled: (settings as any).study_buddy_enabled ?? 1,
      proactiveNudgesEnabled: (settings as any).proactive_nudges_enabled ?? 1,
    })
  }),
)

apiRouter.post(
  '/study-buddy/login',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const loginResult = dbService.processDailyLogin(userId)
    const settings = dbService.getUserSettings(userId)
    let celebrationMessage: string | null = null
    if ((loginResult as any).leveledUp) {
      celebrationMessage = await generateLevelUpCelebration((loginResult as any).newLevel || loginResult.level, settings.ai_personality)
    }
    return res.json({
      ...loginResult,
      celebrationMessage,
    })
  }),
)

apiRouter.post(
  '/study-buddy/greeting',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const settings = dbService.getUserSettings(userId)
    const context = dbService.getBuddyStudentPerformanceContext(userId)
    const message = await generateStudyBuddyGreeting(context, settings.ai_personality)
    return res.json({
      message,
      streak: context.buddy.loginStreak,
      level: context.buddy.level,
      xp: context.buddy.xp,
      weakestConcept: context.weakestConcepts[0] || null,
      dueFlashcards: context.flashcards.dueCount,
    })
  }),
)

apiRouter.post(
  '/study-buddy/farewell',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const { sessionActivity = '' } = req.body
    const settings = dbService.getUserSettings(userId)
    const context = dbService.getBuddyStudentPerformanceContext(userId)
    const message = await generateStudyBuddyFarewell(context, sessionActivity, settings.ai_personality)
    return res.json({ message })
  }),
)

apiRouter.post(
  '/study-buddy/chat',
  aiRateLimiter,
  validateBuddyChat,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id || (req.headers['x-user-id'] as string) || (req.body.userId as string) || 'aarav-mehta'
    const { message, history = [] } = req.body
    const settings = dbService.getUserSettings(userId)
    const context = dbService.getBuddyStudentPerformanceContext(userId)

    const result = await generateStudyBuddyChatResponse({
      userMessage: message,
      history,
      studentContext: context,
      appMap: APP_MAP,
      aiPersonality: settings.ai_personality,
    })

    return res.json({
      reply: result.reply,
      navigationSuggestions: result.navigationSuggestions,
      buddy: context.buddy,
    })
  }),
)

apiRouter.get(
  '/study-buddy/xp-history',
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string) || 'aarav-mehta'
    const logs = dbService.getStudyBuddyXpLogs(userId, 30)
    return res.json({ logs })
  }),
)

// -------------------------------------------------------------
// Live Code Execution & Compilation Runner: POST /api/code/run
// -------------------------------------------------------------
apiRouter.post(
  '/code/run',
  asyncHandler(async (req: Request, res: Response) => {
    const { language = 'python', code = '', stdin = '' } = req.body
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Code content is required for execution.' })
    }
    const result = await executeCode({ language, code, stdin })
    return res.json(result)
  }),
)

// Global Error Handler for API
apiRouter.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('API Error:', err)
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Attached file is too large. Maximum size is 25MB.' })
    }
    return res.status(400).json({ error: `File upload error: ${err.message}` })
  }
  return res.status(500).json({ error: err.message || 'An internal server error occurred.' })
})
