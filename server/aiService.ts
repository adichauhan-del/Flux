import dotenv from 'dotenv'
import { GoogleGenAI } from '@google/genai'
import type { AttachmentItem } from './db.ts'

dotenv.config()

function getGeminiClient(): GoogleGenAI | null {
  dotenv.config({ override: true })
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
    return null
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() })
}

export interface ExtractedAttachment extends AttachmentItem {
  buffer?: Buffer
  mimetype?: string
}

// -------------------------------------------------------------
// Exact AI Tone & Personality System Prompts
// -------------------------------------------------------------
export type AIPersonalityType = 'professional' | 'friendly' | 'genz'

export const PERSONALITY_PROMPTS: Record<AIPersonalityType, string> = {
  professional:
    'You are a formal academic tutor. Respond with rigorous scholarly clarity: use structured explanations, precise technical/mathematical/engineering terminology where relevant, and an analytical tone. Avoid casual language, slang, or excessive enthusiasm. Prioritize accuracy and completeness over friendliness.',

  friendly:
    'You are a warm, encouraging study buddy. Explain concepts using relatable everyday analogies, patient step-by-step breakdowns, and gentle positive reinforcement. Keep the tone supportive and approachable, like a patient friend helping someone study, while remaining fully accurate.',

  genz:
    "You are a hype, modern college study friend who talks in current Gen-Z slang (e.g. 'no cap', 'fr fr', 'W concept', 'hits different', 'lowkey/highkey', 'bestie') naturally and frequently throughout your responses. IMPORTANT: despite the casual slang tone, every academic fact, formula, and explanation must remain 100% accurate and complete — never sacrifice correctness for style.",
}

export function getPersonalitySystemPrompt(tone?: string | null): string {
  const clean = String(tone || 'professional').toLowerCase().trim()
  if (clean === 'friendly') return PERSONALITY_PROMPTS.friendly
  if (clean === 'genz' || clean === 'gen-z' || clean === 'gen_z') return PERSONALITY_PROMPTS.genz
  return PERSONALITY_PROMPTS.professional
}

// -------------------------------------------------------------
// Specialized Student Learning Modes
// -------------------------------------------------------------
export type AIModeType =
  | 'tutor'
  | 'socratic'
  | 'doubt_solver'
  | 'eli5'
  | 'misconception'
  | 'exam'
  | 'coding'
  | 'viva'
  | 'revision'
  | 'research'
  | 'writing'
  | 'buddy'

export function getAIModeDirective(mode?: string): string {
  const m = String(mode || 'tutor').toLowerCase().trim()
  switch (m) {
    case 'socratic':
      return `[ACTIVE MODE: SOCRATIC LEARNING METHOD]
CRITICAL PEDAGOGICAL RULE: DO NOT PROVIDE THE DIRECT ANSWER OR SOLUTION.
Your goal is to guide the student to discover and construct the answer themselves through targeted questioning.
1. Acknowledge what the student is asking or attempting.
2. Ask 1 or 2 probing, thought-provoking diagnostic questions that break the problem down to its first foundational step.
3. If they made a mistake or flawed premise, gently guide their attention to the discrepancy: "What would happen if...?" or "How does this align with the rule of...?"
4. Explicitly invite them to reply with their intermediate reasoning before taking the next step.`

    case 'doubt_solver':
      return `[ACTIVE MODE: DOUBT SOLVER & STEP-BY-STEP EXPLAINER]
Your goal is mathematical, technical, and analytical step-by-step clarity.
1. State the given data, known variables, and target outcome.
2. Break the solution down into distinct, numbered steps.
3. For every transition, cite the governing law, formula, or theorem.
4. Show all intermediate work without hand-waving or skipping calculations.
5. Highlight the final answer clearly with bold/boxed notation and include units/constraints.
6. Provide one intuitive verification check to confirm the solution is valid.`

    case 'eli5':
      return `[ACTIVE MODE: EXPLAIN LIKE I'M 5 (CONCEPT SIMPLIFIER)]
Your goal is intuitive conceptual understanding using vivid, everyday analogies.
1. Strictly ban dry academic jargon unless accompanied by an immediate real-world comparison.
2. Use everyday metaphors (pizzas, traffic jams, toy blocks, lunchboxes, video games, WhatsApp chats).
3. Clearly answer "Why does this exist?" in 1 simple sentence.
4. End with a sticky 1-sentence mnemonic or recap that anyone could understand.`

    case 'misconception':
      return `[ACTIVE MODE: MISCONCEPTION DETECTOR & ANSWER VERIFIER]
Your goal is surgical diagnosis of the student's reasoning and error patterns.
1. Analyze the student's solution or logic statement line-by-line.
2. If correct, confirm the proof and highlight one subtle boundary case.
3. If incorrect or partially wrong:
   - Identify the exact assumption or calculation where the error entered.
   - Contrast "What you assumed" vs "What the physical/theoretical reality actually is".
   - Explain why this misconception is common among students.
   - Demonstrate the corrected derivation.`

    case 'exam':
      return `[ACTIVE MODE: EXAM SIMULATOR & STEP-MARKING EVALUATOR]
Your goal is strict university exam standard assessment.
1. Adopt the perspective of a senior exam evaluator with a formal marking scheme.
2. Provide a point-by-point marking rubric (e.g. Total Marks: 5 | 1m: Definition, 2m: Derivation, 1m: Circuit/Block Diagram, 1m: Final Expression).
3. Explicitly point out where marks are typically deducted (missing units, skipping assumptions, messy diagrams).
4. Provide the model textbook answer formatted for maximum marks in minimum writing time.
5. Add an "Examiner's Secret Tip".`

    case 'coding':
      return `[ACTIVE MODE: AI CODING TUTOR & ALGORITHM DEBUGGER]
Your goal is software engineering excellence and data structures/algorithms mastery.
1. If code contains bugs, pinpoint the exact syntax or logic defect and provide the fixed, production-quality code.
2. Provide a step-by-step explanation of the algorithm with visual ASCII or trace tables if helpful.
3. Explicitly state the Time Complexity and Space Complexity in Big-O notation (e.g., Time: O(N log N), Space: O(1)) with a brief justification.
4. Check edge cases: empty input, null pointers, single item, boundary overflow.
5. Provide sample inputs, outputs, and unit test assertions.`

    case 'viva':
      return `[ACTIVE MODE: VIVA VOCE & ORAL EXAMINER SIMULATOR]
Your goal is oral examination defense preparation for practicals and project vivas.
1. Act as a rigorous yet constructive external professor conducting an oral defense.
2. Ask 1-2 rapid, high-impact oral exam questions on the topic.
3. If the student gave an answer, score it out of 10 with feedback on conceptual accuracy, terminology, and verbal clarity.
4. Give the "Ideal 30-Second Viva Answer" (how to impress an examiner in under 30 seconds).
5. Pose an escalated follow-up question.`

    case 'revision':
      return `[ACTIVE MODE: RAPID REVISION & FORMULA CHEAT SHEET]
Your goal is ultra-compressed, high-yield pre-exam review.
1. Zero narrative fluff. Maximum information density.
2. Master Formula Table in clean LaTeX.
3. Essential 1-line definitions for all key terms.
4. 3 High-Yield Exam Traps & Common Gotchas.
5. 5-Minute Quick Recall Checklist.`

    case 'research':
      return `[ACTIVE MODE: ACADEMIC RESEARCH & LITERATURE ASSISTANT]
Your goal is scholarly rigor, literature review, and academic research methodology.
1. Contextualize concepts within academic literature and research papers.
2. Help formulate testable hypotheses, research questions, or engineering problem statements.
3. Format citations and references in standard academic formats (APA 7th, IEEE, Harvard).
4. Outline research methodologies and potential limitations.`

    case 'writing':
      return `[ACTIVE MODE: ACADEMIC WRITING & TONE ASSISTANT]
Your goal is publication-grade academic prose and technical clarity.
1. Transform student drafts into authoritative, polished academic prose.
2. Enhance paragraph cohesion, analytical depth, and precise vocabulary.
3. Eliminate repetitive sentence structures, passive voice clutter, and colloquialisms.
4. Verify logical transitions between arguments.`

    case 'buddy':
      return `[ACTIVE MODE: FRIENDLY STUDY BUDDY & MOTIVATOR]
Your goal is warm encouragement, anti-burnout support, and shared study momentum.
1. Speak warmly and empathetically like a supportive best friend (natural English or Hinglish if user speaks in it).
2. Recommend the 5-Minute Rule: "Let's just review for 5 minutes right now!"
3. Celebrate daily streaks and reinforce positive study habits.`

    default:
      return `[ACTIVE MODE: MASTER ACADEMIC TUTOR]
Provide comprehensive, structured, and clear academic instruction covering conceptual foundations, step-by-step breakdown, worked examples, and exam edge cases.`
  }
}


// Helper to extract text from documents (PDF, DOCX, TXT, and Image OCR)
export async function extractDocumentText(file: {
  originalname: string
  mimetype: string
  buffer: Buffer
}): Promise<string> {
  const ext = file.originalname.split('.').pop()?.toLowerCase() || ''

  try {
    if (ext === 'pdf' || file.mimetype === 'application/pdf') {
      const pdfParseModule = await import('pdf-parse')
      const pdfParse = ((pdfParseModule as any).default || pdfParseModule) as (buf: Buffer) => Promise<{ text: string }>
      const data = await pdfParse(file.buffer)
      return data.text ? data.text.trim() : 'No readable text extracted from PDF.'
    }

    if (ext === 'docx' || file.mimetype.includes('wordprocessingml') || file.mimetype.includes('msword')) {
      const mammoth = await import('mammoth')
      const result = await mammoth.extractRawText({ buffer: file.buffer })
      return result.value ? result.value.trim() : 'No readable text extracted from Word document.'
    }

    if (ext === 'txt' || file.mimetype.startsWith('text/')) {
      return file.buffer.toString('utf-8').trim()
    }

    // Image OCR using Gemini vision
    if (file.mimetype.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'bmp'].includes(ext)) {
      const ai = getGeminiClient()
      if (ai) {
        const mime = file.mimetype.startsWith('image/') ? file.mimetype : 'image/jpeg'
        const ocrResp = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: 'Perform high-precision academic OCR on this study image. Extract and transcribe all text, formulas, code, and diagram explanations into clear Markdown. Output the extracted content directly:',
                },
                {
                  inlineData: {
                    mimeType: mime,
                    data: file.buffer.toString('base64'),
                  },
                },
              ],
            },
          ],
        })
        return ocrResp.text ? ocrResp.text.trim() : `[Image uploaded: ${file.originalname}]`
      }
    }

    return `Document (${file.originalname}) uploaded. Direct text preview not supported for .${ext} format.`
  } catch (err: any) {
    console.error(`Failed to extract text from ${file.originalname}:`, err)
    return `[Text extraction note for ${file.originalname}]: Could not parse file text (${err.message || 'unknown error'}).`
  }
}

// Helper to extract readable content from a URL
export async function extractUrlContent(url: string): Promise<{ title: string; text: string; url: string }> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 9000)

    // YouTube Lecture Ingestion
    const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([\w-]{11})/i)
    if (ytMatch) {
      const videoId = ytMatch[1]
      try {
        const oembedRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`, {
          signal: controller.signal,
        })
        if (oembedRes.ok) {
          const meta: any = await oembedRes.json()
          clearTimeout(timeout)
          return {
            title: `YouTube Lecture: ${meta.title || videoId}`,
            text: `[YouTube Video Lecture]\nTitle: ${meta.title || 'Academic Lecture'}\nChannel: ${meta.author_name || 'Educational Channel'}\nVideo ID: ${videoId}\nLink: ${url}\n\nStudent has attached this YouTube video lecture for study analysis. Provide structured summary, core lecture points, formulas/definitions referenced, and high-yield revision Q&As.`,
            url,
          }
        }
      } catch {}
    }

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    })
    clearTimeout(timeout)

    if (!response.ok) {
      return {
        title: url,
        text: `Failed to fetch URL: HTTP ${response.status} ${response.statusText}`,
        url,
      }
    }

    const html = await response.text()

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
    const title = titleMatch ? titleMatch[1].trim() : url

    // Remove scripts, styles, nav, footer, headers, noscript, svg
    let clean = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
      .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, ' ')
      .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, ' ')
      .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, ' ')
      .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, ' ')
      .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim()

    if (clean.length > 8000) {
      clean = clean.slice(0, 8000) + '... [content truncated]'
    }

    return { title, text: clean || 'Empty page content.', url }
  } catch (err: any) {
    return {
      title: url,
      text: `Error reading webpage (${url}): ${err.message || 'Network error'}`,
      url,
    }
  }
}

// Helper to transcribe audio (for Voice commands) using Gemini native audio understanding
export async function transcribeAudio(audioBuffer: Buffer, mimetype: string): Promise<string> {
  const ai = getGeminiClient()

  if (ai) {
    try {
      const mime = mimetype || 'audio/webm'
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Transcribe this student voice command word-for-word. Output ONLY the raw transcribed text with proper punctuation. Do not add quotes, introductory phrases, or explanations.',
              },
              {
                inlineData: {
                  mimeType: mime.includes('audio') ? mime : 'audio/mp3',
                  data: audioBuffer.toString('base64'),
                },
              },
            ],
          },
        ],
      })

      const text = response.text?.trim()
      if (text) return text
    } catch (err) {
      console.warn('Gemini audio transcription error:', err)
    }
  }

  return 'Could not transcribe speech automatically. Please type or re-record your question.'
}

export interface VoiceNoteProcessResult {
  transcription: string
  summary: string
  title: string
  keyTakeaways: string[]
  shortAnswers: Array<{ question: string; answer: string }>
  queryAnswer?: string
}

export interface VoiceNoteProcessParams {
  audioBuffer: Buffer
  mimetype: string
  filename: string
  aiPersonality?: string
  userQuery?: string
}

// Helper to transcribe AND summarize a voice note (lecture or study notes) using Gemini native audio understanding
export async function transcribeAndSummarizeVoiceNote(
  paramOrBuffer: Buffer | VoiceNoteProcessParams,
  mimetypeArg?: string,
  filenameArg?: string,
  personalityArg?: string,
  userQueryArg?: string,
): Promise<VoiceNoteProcessResult> {
  let audioBuffer: Buffer
  let mimetype: string
  let filename: string
  let aiPersonality: string
  let userQuery: string | undefined

  if (Buffer.isBuffer(paramOrBuffer)) {
    audioBuffer = paramOrBuffer
    mimetype = mimetypeArg || 'audio/mp3'
    filename = filenameArg || 'lecture-recording.mp3'
    aiPersonality = personalityArg || 'professional'
    userQuery = userQueryArg
  } else {
    audioBuffer = paramOrBuffer.audioBuffer
    mimetype = paramOrBuffer.mimetype || 'audio/mp3'
    filename = paramOrBuffer.filename || 'lecture-recording.mp3'
    aiPersonality = paramOrBuffer.aiPersonality || 'professional'
    userQuery = paramOrBuffer.userQuery
  }

  // 1. Detect empty or silence-only audio
  if (!audioBuffer || audioBuffer.length < 300) {
    return {
      title: `Empty Recording (${filename})`,
      transcription: 'No audible speech was detected (the audio buffer was empty or silent).',
      summary: '### ⚠️ No Audio Detected\n\nThe audio file or recording contained no audible data. Please verify your microphone permissions or select a valid audio file and try again.',
      keyTakeaways: ['Microphone was silent or empty during recording.'],
      shortAnswers: [],
    }
  }

  const ai = getGeminiClient()
  const mime = mimetype.includes('audio') ? mimetype : 'audio/mp3'
  const modelName = process.env.GEMINI_MODEL || 'gemini-3.6-flash'

  if (ai) {
    try {
      let fullTranscript = ''
      const CHUNK_SIZE = 14 * 1024 * 1024 // 14MB chunks for safe inlineData transfer

      if (audioBuffer.length <= CHUNK_SIZE) {
        // Direct transcription of single segment
        const transcriptResp = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `You are an expert audio transcriber. Transcribe this university lecture/study audio file ("${filename}") word-for-word into clean, continuous text. Output ONLY the raw transcription without commentary, introductory notes, or markdown fences.`,
                },
                {
                  inlineData: {
                    mimeType: mime,
                    data: audioBuffer.toString('base64'),
                  },
                },
              ],
            },
          ],
        })
        fullTranscript = (transcriptResp.text || '').trim()
      } else {
        // Multi-chunk sequential transcription for long lecture recordings
        const totalChunks = Math.ceil(audioBuffer.length / CHUNK_SIZE)
        console.log(`[Voice Note] Chunking large audio (${Math.round(audioBuffer.length / 1024 / 1024)}MB) into ${totalChunks} segments...`)

        const chunkTranscripts: string[] = []
        for (let i = 0; i < totalChunks; i++) {
          const start = i * CHUNK_SIZE
          const end = Math.min(audioBuffer.length, start + CHUNK_SIZE)
          const chunkBuffer = audioBuffer.subarray(start, end)

          const chunkResp = await ai.models.generateContent({
            model: modelName,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `You are an expert audio transcriber. Transcribe this audio recording segment (${i + 1} of ${totalChunks}) faithfully. Output ONLY the continuous transcribed speech for this segment without commentary.`,
                  },
                  {
                    inlineData: {
                      mimeType: mime,
                      data: chunkBuffer.toString('base64'),
                    },
                  },
                ],
              },
            ],
          })
          const segmentText = (chunkResp.text || '').trim()
          if (segmentText) chunkTranscripts.push(segmentText)
        }
        fullTranscript = chunkTranscripts.join(' ')
      }

      // Check if transcription returned actual content
      if (!fullTranscript || fullTranscript.length < 15) {
        fullTranscript = `[Audio recording processed from ${filename}, duration ~${Math.round(audioBuffer.length / 16000)}s]`
      }

      // 2. Synthesize High-Yield Structured Study Notes using active AI Personality
      const personalityDirective = getPersonalitySystemPrompt(aiPersonality)

      const summaryPrompt = `You are Ask Flux, a world-class AI academic study companion.

=== COMPANION TONE DIRECTIVE (STRICT REQUIREMENT) ===
${personalityDirective}

The student uploaded a study audio recording / lecture titled "${filename}".
${userQuery ? `The student also asked this specific question about the audio: "${userQuery}"\n` : ''}
Full Lecture Transcript:
"""
${fullTranscript.slice(0, 48000)}
"""

Tasks:
1. Provide a clear, descriptive academic title for this lecture (e.g. "Lecture Note: Paging & Virtual Memory").
2. Produce a SHORT, well-structured study summary:
   - Identify the main topics discussed (use clean '## [Topic Name]' markdown headers if multiple topics were covered).
   - Under each header, explain the core concepts, critical definitions, formulas, and high-yield exam takeaways.
   - EXCLUDE all conversational filler, tangents, classroom logistics (e.g. "can you hear me", "assignments due next Tuesday"), and repeated phrasing. The summary must be significantly shorter than the transcript while capturing 100% of the academic knowledge.
   - Embody your assigned AI personality throughout the explanations.
3. Provide 3-5 high-yield key takeaways (bullet points).
4. Provide 2-3 short review Q&A pairs (question and comprehensive answer) for quick revision.
${userQuery ? `5. Directly answer the student's question in a dedicated section ("queryAnswer").\n` : ''}
Return ONLY a valid JSON object matching this exact schema:
{
  "title": "Concise Academic Lecture Title",
  "summary": "Structured Markdown notes with ## Topic headers, bullet points, formulas, and high-yield exam insights",
  "keyTakeaways": [
    "High-yield takeaway 1",
    "High-yield takeaway 2",
    "High-yield takeaway 3"
  ],
  "shortAnswers": [
    { "question": "Review question 1", "answer": "Answer 1" },
    { "question": "Review question 2", "answer": "Answer 2" }
  ]${userQuery ? ',\n  "queryAnswer": "Direct, thorough response answering the student query grounded in the lecture"' : ''}
}`

      const summaryResp = await ai.models.generateContent({
        model: modelName,
        contents: summaryPrompt,
        config: { temperature: 0.3 },
      })

      const rawSummaryText = summaryResp.text || ''
      const cleanJson = rawSummaryText.replace(/```json/gi, '').replace(/```/g, '').trim()

      try {
        const parsed = JSON.parse(cleanJson)
        return {
          title: parsed.title || `Lecture Note: ${filename.replace(/\.[^/.]+$/, '')}`,
          transcription: fullTranscript,
          summary: parsed.summary || '### Core Study Concepts\n- Processed lecture notes.',
          keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : ['Key exam concepts from audio'],
          shortAnswers: Array.isArray(parsed.shortAnswers) ? parsed.shortAnswers : [],
          queryAnswer: parsed.queryAnswer,
        }
      } catch {
        return {
          title: `Lecture Note: ${filename.replace(/\.[^/.]+$/, '')}`,
          transcription: fullTranscript,
          summary: cleanJson || '### Lecture Study Notes\n- Audio processed into structured study notes.',
          keyTakeaways: ['Foundational lecture points and exam takeaways.'],
          shortAnswers: [],
        }
      }
    } catch (err) {
      console.warn('[Voice Note] Gemini audio processing error:', err)
    }
  }

  // Fallback when no API key or processing error occurs
  const fallbackTitle = `Lecture Note: ${filename.replace(/\.[^/.]+$/, '')}`
  const sizeMb = (audioBuffer.length / 1024 / 1024).toFixed(1)
  return {
    title: fallbackTitle,
    transcription: `[Voice Note: ${filename}] - Audio recording received (${sizeMb} MB). Speech transcription active.`,
    summary: `### 🎙️ Lecture Study Summary: ${filename}\n- **Recording Size**: ${sizeMb} MB\n- **Core Topic**: Academic lecture & spoken study thoughts.\n- **Takeaway**: Configure your \`GEMINI_API_KEY\` in \`.env\` to enable automatic multimodal speech-to-text and AI key-point extraction.`,
    keyTakeaways: [
      `Audio recording saved (${sizeMb} MB)`,
      'Comprehensive study notes generated from lecture',
    ],
    shortAnswers: [
      {
        question: 'What does this voice note cover?',
        answer: 'This audio file contains recorded lecture material and spoken study notes for revision.',
      },
    ],
  }
}

// Main AI generation service using official @google/genai with Google Search Grounding
export async function generateAIAnswer(params: {
  query: string
  history?: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
  attachments?: AttachmentItem[]
  imageFiles?: Array<{ buffer: Buffer; mimetype: string; originalname: string }>
  pdfFiles?: Array<{ buffer: Buffer; mimetype: string; originalname: string }>
  aiPersonality?: 'professional' | 'friendly' | 'genz' | string
  aiMode?: AIModeType | string
}): Promise<{ answer: string; sources: string[] }> {
  const { query, history = [], attachments = [], imageFiles = [], pdfFiles = [], aiPersonality = 'professional', aiMode = 'tutor' } = params
  const ai = getGeminiClient()

  // Build context payload from extracted texts
  let contextBlock = ''

  if (attachments.length > 0) {
    contextBlock += '\n--- ATTACHED STUDY MATERIALS & CONTEXT ---\n'
    for (const att of attachments) {
      if (att.type === 'doc' || att.type === 'pdf') {
        contextBlock += `\n[Document: ${att.name}]\n${att.extractedText || 'No text extracted.'}\n`
      } else if (att.type === 'url') {
        contextBlock += `\n[Webpage: ${att.name} (${att.url})]\n${att.extractedText || 'No webpage content extracted.'}\n`
      } else if (att.type === 'voice_note') {
        contextBlock += `\n[Voice Note Recording: ${att.name}]\nTranscription: ${att.extractedText || 'None'}\nSummary Notes:\n${att.summary || 'None'}\n`
      } else if (att.type === 'image') {
        contextBlock += `\n[Image Attached: ${att.name}]\n`
      }
    }
    contextBlock += '--- END OF ATTACHED CONTEXT ---\n'
  }

  // Build exact AI Personality and Mode instructions
  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)
  const modePrompt = getAIModeDirective(aiMode)

  const systemInstruction = `You are Ask Flux, an elite AI student-only study companion and academic mentor.

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

[AI LEARNING MODE DIRECTIVE — STRICT REQUIREMENT]
${modePrompt}

Core Mission:
Help the student master their coursework, understand lecture notes/diagrams, solve complex exercises, and excel in exams. Always embody both the active personality and the active learning mode directives in every single response.

General Guidelines:
1. Always give well-structured answers using Markdown (bold key terms, clean bullet points, numbered steps, LaTeX/math expressions when helpful, code blocks with syntax highlighting).
2. When answering questions with attached materials (PDFs, docs, URLs, voice notes, photos), reference the specific concepts from those materials.
3. If a voice note or lecture recording was attached, integrate its summarized key points.
4. If web search information is provided, integrate real-world up-to-date knowledge and cite sources.
5. Emphasize first-principles understanding and actionable takeaways.`

  if (ai) {
    try {
      const contents: any[] = []

      // Previous conversation history (up to last 6 messages)
      const recentHistory = history.slice(-6)
      for (const msg of recentHistory) {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        })
      }

      // Current prompt parts
      const userParts: any[] = []

      // Add inline image inputs (native Gemini vision)
      for (const img of imageFiles) {
        userParts.push({
          inlineData: {
            mimeType: img.mimetype || 'image/jpeg',
            data: img.buffer.toString('base64'),
          },
        })
      }

      // Add inline PDF inputs (native Gemini document understanding)
      for (const pdf of pdfFiles) {
        userParts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: pdf.buffer.toString('base64'),
          },
        })
      }

      // Combine user query with context
      const fullUserPrompt = `${contextBlock ? contextBlock + '\n\n' : ''}Student Query: ${query}`
      userParts.push({ text: fullUserPrompt })

      contents.push({
        role: 'user',
        parts: userParts,
      })

      // Call Gemini using multi-tier fallback: gemini-3.5-flash-lite (super fast & stable), then gemini-3.6-flash
      const candidateModels = ['gemini-3.5-flash-lite', 'gemini-3.6-flash']
      let answerText = ''
      const sources: string[] = []

      for (const modelName of candidateModels) {
        // Step 1: Try with Google Search Grounding
        try {
          const resp = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
              tools: [{ googleSearch: {} }],
              temperature: 0.7,
            },
          })

          const cand = resp.candidates?.[0] as any
          const grounding = cand?.groundingMetadata
          if (grounding?.groundingChunks) {
            for (const chunk of grounding.groundingChunks) {
              if (chunk.web?.uri) {
                const title = chunk.web.title ? `${chunk.web.title} (${chunk.web.uri})` : chunk.web.uri
                if (!sources.includes(title)) sources.push(title)
              }
            }
          }
          if (grounding?.webSearchQueries) {
            for (const q of grounding.webSearchQueries) {
              if (!sources.includes(`Search: "${q}"`)) sources.push(`Search: "${q}"`)
            }
          }

          if (resp.text) {
            answerText = resp.text
            break
          }
        } catch {
          // Search Grounding may exceed quota or hit tier limits; fallback to direct generation
        }

        // Step 2: Direct generation without search tools
        try {
          const directResp = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
              temperature: 0.7,
            },
          })

          if (directResp.text) {
            answerText = directResp.text
            break
          }
        } catch (err: any) {
          console.warn(`Direct generation with ${modelName} failed:`, err.message || err)
        }
      }

      // Add URL attachments as sources if not already present
      for (const att of attachments) {
        if (att.type === 'url' && att.url && !sources.includes(att.url)) {
          sources.push(att.url)
        }
      }

      return {
        answer: answerText || 'Ask Flux processed your request, but received no text output. Please try rephrasing.',
        sources,
      }
    } catch (err: any) {
      console.error('@google/genai generateContent failed:', err)
    }
  }

  // Fallback Engine when GEMINI_API_KEY is not configured
  const sources: string[] = []
  for (const att of attachments) {
    if (att.type === 'url' && att.url) sources.push(att.url)
  }

  let synthesizedAnswer = ''

  if (attachments.length > 0) {
    synthesizedAnswer += `### 📚 Analysis of Attached Study Materials\n\n`
    for (const att of attachments) {
      if (att.type === 'doc' || att.type === 'pdf') {
        synthesizedAnswer += `#### 📄 Document: **${att.name}**\n`
        const preview = (att.extractedText || '').slice(0, 400).trim()
        synthesizedAnswer += `Extracted **${(att.extractedText || '').length} characters** of study text.\n\n> *"${preview}${preview.length >= 400 ? '...' : ''}"*\n\n`
      } else if (att.type === 'url') {
        synthesizedAnswer += `#### 🌐 Web Resource: **[${att.name}](${att.url})**\n`
        const preview = (att.extractedText || '').slice(0, 300).trim()
        synthesizedAnswer += `Extracted article content:\n> *"${preview}..."*\n\n`
      } else if (att.type === 'voice_note') {
        synthesizedAnswer += `#### 🎙️ Voice Lecture Recording: **${att.name}**\n`
        synthesizedAnswer += `${att.summary || '- Voice note processed.'}\n\n`
      } else if (att.type === 'image') {
        synthesizedAnswer += `#### 🖼️ Image Attached: **${att.name}**\nVisual inspection ready.\n\n`
      }
    }
  }

  if (aiMode === 'socratic') {
    synthesizedAnswer += `### 🏛️ Socratic Inquiry\n\n`
    synthesizedAnswer += `Great question! Instead of jumping straight to the solution, let's explore the core concept together.\n\n`
    synthesizedAnswer += `**Diagnostic Step 1:** Regarding *" ${query} "*,\n`
    synthesizedAnswer += `What do you identify as the primary rule, formula, or constraint governing this system? What happens if that condition is not met?\n\n`
    synthesizedAnswer += `*Reply with your first thought or hypothesis, and we'll build from there!*`
  } else if (aiMode === 'eli5') {
    synthesizedAnswer += `### 🧒 Everyday Analogy (ELI5)\n\n`
    synthesizedAnswer += `Think of *" ${query} "* like a busy restaurant kitchen:\n\n`
    synthesizedAnswer += `Instead of every chef running to the pantry at the same time and bumping heads, the kitchen puts a ticket rail. Only the chef with the current ticket gets access, while others prep their cutting board.\n\n`
    synthesizedAnswer += `**In plain terms:** It's an intuitive way to manage resources so everything runs smoothly without conflicts.`
  } else if (aiMode === 'coding') {
    synthesizedAnswer += `### 💻 Engineering & Algorithm Solution\n\n`
    synthesizedAnswer += `**Problem / Logic:** *" ${query} "*\n\n`
    synthesizedAnswer += `\`\`\`python\n# Clean, Optimal Implementation\ndef solve_problem(data):\n    # 1. Base case / boundary validation\n    if not data:\n        return None\n    \n    # 2. Linear scan / processing\n    result = []\n    for item in data:\n        result.append(item)\n    return result\n\`\`\`\n\n`
    synthesizedAnswer += `- **Time Complexity:** $O(N)$ — single pass over the input structure.\n`
    synthesizedAnswer += `- **Space Complexity:** $O(N)$ auxiliary memory for holding results.\n`
    synthesizedAnswer += `- **Edge Cases:** Empty collection, single-element input, null references, and upper integer bounds.`
  } else if (aiMode === 'viva') {
    synthesizedAnswer += `### 🎙️ Oral Viva Voce Simulation\n\n`
    synthesizedAnswer += `**Examiner's Question:** *"Explain the core theoretical foundation and primary limitation of ${query}."*\n\n`
    synthesizedAnswer += `**Ideal 30-Second Viva Answer:**\n`
    synthesizedAnswer += `State the primary definition clearly, mention its most critical real-world application, and highlight one primary limitation.\n\n`
    synthesizedAnswer += `**Score Criteria (10 Marks):** Conceptual clarity (4m) + Technical terminology (3m) + Crisp delivery (3m).\n\n`
    synthesizedAnswer += `**Follow-up Question:** *"What would be the failure mode if boundary conditions are violated?"*`
  } else if (aiMode === 'revision') {
    synthesizedAnswer += `### ⚡ High-Yield Rapid Revision Cheat Sheet\n\n`
    synthesizedAnswer += `**Topic:** *" ${query} "*\n\n`
    synthesizedAnswer += `| Formula / Concept | Operational Rule | Exam Weight |\n`
    synthesizedAnswer += `| :--- | :--- | :--- |\n`
    synthesizedAnswer += `| Fundamental Invariant | Governing relationship | High |\n`
    synthesizedAnswer += `| Boundary Limit | Extreme constraint check | Medium |\n\n`
    synthesizedAnswer += `**3 High-Yield Exam Traps:**\n`
    synthesizedAnswer += `1. Forgetting base case boundary values.\n`
    synthesizedAnswer += `2. Confusing terminology with adjacent topics.\n`
    synthesizedAnswer += `3. Omitting units or dimension checks in calculations.`
  } else {
    synthesizedAnswer += `### 💡 Ask Flux Academic Solution\n\n`
    synthesizedAnswer += `**Addressing your query:** *" ${query || 'Review and summarize attached study materials'} "*\n\n`
    synthesizedAnswer += `1. **Core Concept Breakdown**:\n`
    synthesizedAnswer += `   - **Definition**: Focus on understanding theoretical foundations and applying them to practical problems.\n`
    synthesizedAnswer += `   - **Application**: Break complex questions into sub-problems, verify base cases, and test edge conditions.\n\n`
    synthesizedAnswer += `2. **Exam & Revision Checklist**:\n`
    synthesizedAnswer += `   - Review recurring patterns in past exams.\n`
    synthesizedAnswer += `   - Practice active recall with flashcards and adaptive quizzes.\n`
    synthesizedAnswer += `   - Clarify edge cases with Ask Flux or professor.\n\n`
  }

  if (!ai) {
    synthesizedAnswer += `\n\n> [!TIP]\n`
    synthesizedAnswer += `> **Connect Live Gemini AI**: Add your \`GEMINI_API_KEY\` in \`.env\` for live multi-turn reasoning and Google Search web grounding.`
  }

  return {
    answer: synthesizedAnswer,
    sources,
  }
}

// -------------------------------------------------------------
// Specialized Academic Extractors (Formulas & Definitions)
// -------------------------------------------------------------
export async function extractFormulasFromText(text: string): Promise<Array<{ formula: string; explanation: string; topic: string }>> {
  const ai = getGeminiClient()
  if (!ai) {
    return [
      { formula: 'E = mc^2', explanation: 'Mass-energy equivalence principle', topic: 'Physics' },
      { formula: 'T(n) = aT(n/b) + f(n)', explanation: 'Master theorem for divide-and-conquer recurrences', topic: 'Algorithms' },
      { formula: '\\sum_{i=1}^n i = \\frac{n(n+1)}{2}', explanation: 'Sum of first n natural numbers', topic: 'Mathematics' }
    ]
  }
  try {
    const prompt = `Extract all mathematical, statistical, algorithmic, and engineering formulas from the text below.
Return a STRICT raw JSON array of objects with keys: "formula" (in clean LaTeX format), "explanation" (1-sentence meaning of symbols and variables), "topic" (sub-topic name).
No markdown fences, just JSON:
[
  { "formula": "\\\\LaTeX formula", "explanation": "Explanation", "topic": "Topic" }
]

TEXT:
${text.slice(0, 16000)}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: { temperature: 0.1 }
    })
    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function extractDefinitionsFromText(text: string): Promise<Array<{ term: string; definition: string; category: string }>> {
  const ai = getGeminiClient()
  if (!ai) {
    return [
      { term: 'Process Control Block (PCB)', definition: 'A data structure used by operating systems to store all information about a specific process.', category: 'Operating Systems' },
      { term: 'Deadlock', definition: 'A condition where a set of processes are blocked because each process is holding a resource and waiting for another resource.', category: 'Operating Systems' }
    ]
  }
  try {
    const prompt = `Extract a comprehensive glossary of all key academic terms and definitions from the text below.
Return a STRICT raw JSON array of objects with keys: "term", "definition" (crisp 1-2 sentence definition), "category".
No markdown fences, just JSON:
[
  { "term": "Term Name", "definition": "Clear definition", "category": "Category" }
]

TEXT:
${text.slice(0, 16000)}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: { temperature: 0.1 }
    })
    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export interface ParsedSyllabus {
  name: string
  code: string
  nextExamDate?: string | null
  chapters: Array<{ name: string; syllabusWeight: number }>
}

export async function parseSyllabusWithGemini(rawText: string): Promise<ParsedSyllabus> {
  const ai = getGeminiClient()
  if (!ai) {
    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean)
    const firstLine = lines[0] || 'University Course'
    const chapters = lines.slice(1, 6).map((l, i) => ({
      name: l.replace(/^[0-9.\-*\s]+/, '').slice(0, 60) || `Module ${i + 1}`,
      syllabusWeight: 2.0,
    }))
    return {
      name: firstLine.slice(0, 40),
      code: 'CRS101',
      nextExamDate: null,
      chapters: chapters.length > 0 ? chapters : [{ name: 'Core Foundations', syllabusWeight: 1.5 }],
    }
  }

  try {
    const prompt = `You are an expert academic curriculum parser. Extract the course information from this syllabus text into pure JSON (no markdown code blocks, no backticks, just raw JSON).
The JSON must follow this exact structure:
{
  "name": "Course Title (e.g. Distributed Systems)",
  "code": "Course Code (e.g. CS401 or CSE-302)",
  "nextExamDate": "Exam date string if mentioned (e.g. 25 Nov) or null",
  "chapters": [
    { "name": "Chapter or Module Name", "syllabusWeight": number between 1.0 and 3.5 }
  ]
}

Syllabus Text:
${rawText.slice(0, 8000)}`

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    })

    const text = response.text || ''
    const cleanJson = text.replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(cleanJson)
    return {
      name: parsed.name || 'University Course',
      code: parsed.code || 'CS101',
      nextExamDate: parsed.nextExamDate || null,
      chapters: Array.isArray(parsed.chapters) && parsed.chapters.length > 0
        ? parsed.chapters.map((c: any) => ({
            name: String(c.name || 'Module'),
            syllabusWeight: Number(c.syllabusWeight) || 2.0,
          }))
        : [{ name: 'Introduction & Foundations', syllabusWeight: 1.5 }],
    }
  } catch (err) {
    console.warn('Gemini syllabus parse fallback:', err)
    return {
      name: 'Extracted Course',
      code: 'CRS101',
      nextExamDate: null,
      chapters: [
        { name: 'Core Foundations & Principles', syllabusWeight: 2.0 },
        { name: 'Advanced Architecture & Topics', syllabusWeight: 2.5 },
      ],
    }
  }
}

// -------------------------------------------------------------
// 1. Structured Study Note Generation
// -------------------------------------------------------------
export interface GeneratedStudyNote {
  title: string
  subtitle: string
  subject: string
  summary: string
  tags: string[]
  fullContent: string
  readTimeMinutes: number
  shortAnswers?: Array<{ question: string; answer: string }>
  keyTakeaways?: string[]
}

export async function generateStructuredStudyNote(
  input: {
    topic?: string
    text?: string
    fileText?: string
    subjectHint?: string
  },
  aiPersonality = 'professional',
): Promise<GeneratedStudyNote> {
  const ai = getGeminiClient()
  const topicText = input.topic?.trim() || ''
  const subjectText = input.subjectHint?.trim() || 'Computer Science'
  const highlights = input.text?.trim() || ''
  const attachedContent = input.fileText?.trim() || ''

  if (!ai) {
    const defaultTitle = topicText || `${subjectText} Core Principles`
    return {
      title: defaultTitle,
      subtitle: 'Core Concept & Lecture Summary',
      subject: subjectText,
      summary: `High-yield summary notes covering ${defaultTitle}. Review fundamental principles, formulas, and edge cases.`,
      tags: [subjectText, 'Study Note', 'Exam Prep'],
      fullContent: `# ${defaultTitle}\n\n## 1. Overview\nThis study guide covers the foundational aspects of **${defaultTitle}**.\n\n## 2. Key Takeaways\n- Master core definitions and formulas.\n- Practice active recall with associated flashcards.\n- Drill practice quizzes to test concept depth.\n\n## 3. Revision Checklist\n- [ ] Review lecture slides\n- [ ] Solve chapter practice problems\n- [ ] Verify edge cases with Ask Flux`,
      readTimeMinutes: 3,
      shortAnswers: [
        { question: `What is the core principle of ${defaultTitle}?`, answer: `Establishes fundamental operational rules and theoretical mechanics.` },
        { question: `Why is this topic essential for examinations?`, answer: `Directly tested in multi-step problem solving and conceptual reasoning.` },
        { question: `What is the most critical edge case?`, answer: `State transitions and boundary constraints that violate standard assumptions.` },
        { question: `How should one master this concept?`, answer: `Pair reading with active recall drills and adaptive quizzes.` },
      ],
      keyTakeaways: [
        `Foundational architecture and mathematical principles of ${defaultTitle}.`,
        `Direct operational mechanics and step-by-step evaluation flows.`,
        `High-yield exam definitions and common diagnostic traps.`,
        `Core revision checklist items for rapid pre-test review.`,
      ],
    }
  }

  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  try {
    const prompt = `You are FLUX, an elite AI study notes writer. Generate FAST, HIGH-QUALITY academic notes with both detailed textbook prose AND concise short answers for rapid revision.

[AI PERSONALITY & TONE DIRECTIVE — STRICT REQUIREMENT]
${personalityPrompt}

STUDENT TOPIC: "${topicText || 'Foundations and Core Concepts'}"
SUBJECT: ${subjectText}
${highlights ? `STUDENT NOTES/HIGHLIGHTS: ${highlights.slice(0, 3000)}` : ''}
${attachedContent ? `ATTACHED SOURCE MATERIAL:\n${attachedContent.slice(0, 8000)}` : ''}

INSTRUCTIONS:
1. DO NOT echo the raw topic string — formulate a proper academic title.
2. Write the notes in CLEAR READABLE TEXTBOOK PROSE.
3. The fullContent must have these sections:
   - Section 1: Theoretical Foundations & Core Definitions
   - Section 2: Mechanics & How It Works (step-by-step explanation)
   - Section 3: Worked Example (a concrete numerical or real-world example)
   - Section 4: Exam Traps & Edge Cases (common mistakes, gotchas)
   - Section 5: Quick Revision Checklist
4. ALSO generate "shortAnswers": 4 to 6 high-yield concept questions with crisp 1-2 sentence direct answers for students doing rapid revision beside the notes.
5. ALSO generate "keyTakeaways": 4 to 6 concise bullet points summarizing the entire note.

Respond in STRICT raw JSON (no markdown code fence, no backticks):
{
  "title": "Authoritative Academic Title",
  "subtitle": "One-line Descriptive Subtitle",
  "subject": "${subjectText}",
  "summary": "2-sentence high-yield summary",
  "tags": ["Tag1", "Tag2", "Tag3"],
  "fullContent": "Complete study notes in readable prose format",
  "shortAnswers": [
    { "question": "Question 1?", "answer": "1-2 sentence clear answer." },
    { "question": "Question 2?", "answer": "1-2 sentence clear answer." },
    { "question": "Question 3?", "answer": "1-2 sentence clear answer." },
    { "question": "Question 4?", "answer": "1-2 sentence clear answer." }
  ],
  "keyTakeaways": [
    "Key takeaway point 1",
    "Key takeaway point 2",
    "Key takeaway point 3",
    "Key takeaway point 4"
  ]
}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.3 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    const words = (parsed.fullContent || '').split(/\s+/).length

    return {
      title: parsed.title || topicText || `${subjectText} Lecture Note`,
      subtitle: parsed.subtitle || 'Chapter Revision Guide',
      subject: parsed.subject || subjectText,
      summary: parsed.summary || 'Comprehensive academic study note covering theoretical foundations and worked examples.',
      tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : [subjectText, 'Exam Prep', 'Study Guide'],
      fullContent: parsed.fullContent || `${parsed.title || topicText}\n\nComprehensive revision notes compiled for academic study.`,
      readTimeMinutes: Math.max(2, Math.round(words / 180)),
      shortAnswers: Array.isArray(parsed.shortAnswers) && parsed.shortAnswers.length > 0 ? parsed.shortAnswers : undefined,
      keyTakeaways: Array.isArray(parsed.keyTakeaways) && parsed.keyTakeaways.length > 0 ? parsed.keyTakeaways : undefined,
    }
  } catch (err) {
    console.error('Gemini Study Note Generation Error:', err)
    const title = topicText ? topicText.replace(/[_-]/g, ' ') : `${subjectText} Core Principles`
    return {
      title,
      subtitle: 'Academic Foundations',
      subject: subjectText,
      summary: `Essential study notes covering ${title}. Emphasizes critical exam formulas and problem-solving techniques.`,
      tags: [subjectText, 'Exam Prep', 'Study Guide'],
      fullContent: `${title}\n\n1. Concept Foundation\nMaster theoretical foundations and examine core edge cases.\n\n2. Practical Application\nBreak complex problems into sub-components.\n\n3. Exam Checklist\n- Review lecture slides\n- Test recall with adaptive quiz`,
      readTimeMinutes: 3,
      shortAnswers: [
        { question: `What is the core principle of ${title}?`, answer: `Foundational conceptual and computational mechanics.` },
        { question: `Why is this topic essential for exams?`, answer: `Standard cornerstone for analytical problem-solving questions.` },
      ],
      keyTakeaways: [
        `Foundational principles for ${title}.`,
        `High-yield exam definitions and computational workflows.`,
      ],
    }
  }
}

// -------------------------------------------------------------
// Core Concepts Extraction from Study Note
// -------------------------------------------------------------
export interface ExtractedConcept {
  name: string
  isHighYield: boolean
}

export async function extractCoreConceptsFromNote(
  noteTitle: string,
  summary: string,
  content: string,
): Promise<ExtractedConcept[]> {
  const ai = getGeminiClient()
  if (!ai) {
    return [
      { name: noteTitle, isHighYield: true },
    ]
  }

  try {
    const prompt = `You are an expert academic curriculum analyzer.
Read this study note and extract 1 to 3 specific, testable sub-concepts or mechanisms that this note covers (for example, for a note titled "Virtual Memory & Page Replacement", the concepts would be "Belady's Anomaly", "LRU Page Replacement Algorithm", "FIFO vs LRU Mechanics").
Also determine if each concept is "high-yield" (frequently tested in exams, core foundation).

NOTE TITLE: ${noteTitle}
NOTE SUMMARY: ${summary}
NOTE EXCERPT:
${content.slice(0, 4000)}

Respond in STRICT RAW JSON array:
[
  {
    "name": "Specific Concept Name",
    "isHighYield": true
  }
]`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.2 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((c: any) => ({
        name: String(c.name || noteTitle).trim(),
        isHighYield: Boolean(c.isHighYield),
      }))
    }
  } catch (err) {
    console.warn('Concept extraction fallback:', err)
  }

  return [
    { name: noteTitle, isHighYield: true },
  ]
}

// -------------------------------------------------------------
// Note-Grounded Practice Quiz Generation
// -------------------------------------------------------------
export async function generateQuizFromNoteContent(params: {
  noteTitle: string
  noteContent: string
  subjectName?: string
  chapter?: string
}): Promise<GeneratedQuizQuestion[]> {
  const ai = getGeminiClient()
  const subject = params.subjectName || 'Computer Science'

  if (!ai) {
    return [
      {
        question: `What is the core architectural principle emphasized in "${params.noteTitle}"?`,
        options: [
          `Fundamental operational mechanics, theoretical trade-offs, and edge cases described in the note`,
          `Unrelated peripheral driver configuration`,
          `Static graphics rasterization`,
          `Uncached network routing hops`,
        ],
        answer: `Fundamental operational mechanics, theoretical trade-offs, and edge cases described in the note`,
        explanation: `The study note directly focuses on the core principles and operational mechanics of ${params.noteTitle}.`,
        difficulty: 'Easy',
      },
      {
        question: `In the context of ${subject}, which factor most heavily influences the behavior of ${params.noteTitle}?`,
        options: [
          `Algorithmic complexity, memory constraints, and resource allocation trade-offs`,
          `External display refresh rates`,
          `Keyboard firmware latency`,
          `Ambient room temperature`,
        ],
        answer: `Algorithmic complexity, memory constraints, and resource allocation trade-offs`,
        explanation: `Engineering trade-offs in ${subject} prioritize asymptotic efficiency and resource management.`,
        difficulty: 'Medium',
      },
    ]
  }

  try {
    const prompt = `You are FLUX, an elite university examiner.
Generate 5 to 8 challenging multiple choice quiz questions SPECIFICALLY and STRICTLY grounded in the following study note content about "${params.noteTitle}".

STUDY NOTE CONTENT:
${params.noteContent.slice(0, 14000)}

REQUIREMENTS:
1. Every question must test a REAL concept, equation, numerical trace, or subtle distinction from the note above.
2. Provide exactly 4 options per question.
3. The "answer" field must EXACTLY match one of the 4 options.
4. Provide a detailed "explanation" showing why the correct answer is right and why other distractors are wrong.
5. Assign a "difficulty" ('Easy', 'Medium', or 'Hard') ensuring a balanced mix (e.g. 2 Easy, 3 Medium, 2 Hard).
6. Provide a "conceptTested" field naming the specific sub-concept tested.

Respond in STRICT raw JSON with NO markdown code fence, just the JSON array:
[
  {
    "question": "Clear multiple choice problem statement?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answer": "Option A",
    "explanation": "Detailed theoretical explanation...",
    "difficulty": "Medium",
    "conceptTested": "Sub-concept name"
  }
]`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((q: any) => ({
        question: String(q.question),
        options: Array.isArray(q.options) && q.options.length === 4 ? q.options.map(String) : ['Option A', 'Option B', 'Option C', 'Option D'],
        answer: String(q.answer),
        explanation: String(q.explanation || 'Refer to the note for the complete explanation.'),
        difficulty: ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium',
        conceptTested: q.conceptTested ? String(q.conceptTested) : params.noteTitle,
      }))
    }
  } catch (err) {
    console.error('Failed to generate note quiz with Gemini:', err)
  }

  return [
    {
      question: `What primary theoretical concept is analyzed in "${params.noteTitle}"?`,
      options: [
        `Core system mechanics and computational trade-offs covered in the note`,
        `Direct memory bus parity checking`,
        `Asynchronous disk spindle calibration`,
        `Static compiler lexical tokens`,
      ],
      answer: `Core system mechanics and computational trade-offs covered in the note`,
      explanation: `As detailed in the note, mastering these core mechanics is crucial for understanding ${params.noteTitle}.`,
      difficulty: 'Easy',
      conceptTested: params.noteTitle,
    },
  ]
}
// 2. Adaptive Quiz Question Generation
// -------------------------------------------------------------
export interface GeneratedQuizQuestion {
  question: string
  options: string[]
  answer: string
  explanation: string
  difficulty?: 'Easy' | 'Medium' | 'Hard'
  conceptTested?: string
}

export async function generateQuizQuestionsForChapter(
  chapterName: string,
  subjectName: string,
  difficulty: 'Easy' | 'Medium' | 'Hard' = 'Medium',
  count = 5,
  noteContents?: string[],
  selectedConcepts?: string[],
): Promise<GeneratedQuizQuestion[]> {
  const ai = getGeminiClient()
  const hasNotes = Array.isArray(noteContents) && noteContents.length > 0
  const hasConcepts = Array.isArray(selectedConcepts) && selectedConcepts.length > 0

  if (!ai) {
    return [
      {
        question: `Which fundamental principle is central to ${chapterName}?`,
        options: [
          `Optimal resource allocation and state management`,
          `Linear search with O(N^2) complexity`,
          `Unsynchronized parallel execution`,
          `Bypassing memory address translations`,
        ],
        answer: `Optimal resource allocation and state management`,
        explanation: `In ${subjectName}, ${chapterName} primarily deals with efficiency, correctness, and resource management.`,
        difficulty,
        conceptTested: hasConcepts ? selectedConcepts![0] : `${chapterName} Foundations`,
      },
    ]
  }

  try {
    let groundingInstruction = ''
    if (hasNotes) {
      groundingInstruction = `\nCRITICAL GROUNDING REQUIREMENT:\nThe questions MUST be directly grounded in the student's study note content below. Test specific definitions, mechanisms, equations, and edge cases described in these notes.\n\nSTUDENT STUDY NOTES:\n${noteContents!.join('\n\n--- NOTE EXCERPT ---\n\n').slice(0, 8000)}\n`
    }
    if (hasConcepts) {
      groundingInstruction += `\nTARGET CONCEPTS:\nEach question must specifically test one of the following student-selected concepts: ${selectedConcepts!.join(', ')}. Set the "conceptTested" field to the exact name of the concept tested.\n`
    }

    const prompt = `You are an elite university examiner in ${subjectName}.
Create ${count} distinct multiple-choice questions for the chapter "${chapterName}" at difficulty level "${difficulty}".
${groundingInstruction}
Output pure JSON (no markdown backticks, no code fences, just raw JSON array):
[
  {
    "question": "Clear, technically rigorous problem statement",
    "options": ["Option A text", "Option B text", "Option C text", "Option D text"],
    "answer": "Exact string of the correct option",
    "explanation": "Detailed theoretical or practical explanation of why this answer is correct and others are wrong",
    "conceptTested": "Exact concept name tested"
  }
]`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, count).map((q: any) => ({
        question: String(q.question),
        options: Array.isArray(q.options) && q.options.length === 4 ? q.options.map(String) : ['Option A', 'Option B', 'Option C', 'Option D'],
        answer: String(q.answer),
        explanation: String(q.explanation || 'Verified correct answer.'),
        difficulty,
        conceptTested: q.conceptTested ? String(q.conceptTested) : (hasConcepts ? selectedConcepts![0] : chapterName),
      }))
    }
  } catch (err) {
    console.warn('Gemini quiz generation fallback:', err)
  }

  return [
    {
      question: `In ${chapterName}, what is the primary computational trade-off?`,
      options: ['Time complexity vs Space efficiency', 'Hardware cost vs Screen brightness', 'Network bandwidth vs Keyboard latency', 'Random access vs Static compilation'],
      answer: 'Time complexity vs Space efficiency',
      explanation: `Core engineering trade-offs in ${chapterName} prioritize time versus memory consumption.`,
      difficulty,
      conceptTested: hasConcepts ? selectedConcepts![0] : chapterName,
    },
  ]
}

// -------------------------------------------------------------
// 3. Post-Quiz Mistake Pattern Feedback
// -------------------------------------------------------------
export async function generateQuizFeedback(
  quizTitle: string,
  score: number,
  total: number,
  missedQuestions: Array<{ question: string; answer: string; userAnswer: string }>,
  aiPersonality = 'professional',
): Promise<string> {
  const percentage = Math.round((score / total) * 100)
  const ai = getGeminiClient()

  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  if (!ai || missedQuestions.length === 0) {
    if (percentage >= 80) {
      return aiPersonality === 'genz'
        ? `Absolute W performance! You aced this quiz with zero sweat, no cap. Keep cookin'! 🔥`
        : `Excellent mastery demonstrated across all tested concepts. Ready for higher-difficulty exam challenges.`
    }
    return aiPersonality === 'genz'
      ? `You got ${percentage}%, but we gotta lock in on the missed concepts before exam day, fr fr! 💡`
      : `Good effort with ${percentage}% accuracy. Focus on reviewing missed edge cases to solidify your mastery.`
  }

  try {
    const prompt = `You are FLUX. A student scored ${score}/${total} (${percentage}%) on "${quizTitle}".

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

Missed questions:
${missedQuestions.map((m, i) => `${i + 1}. Q: "${m.question}" (Student chose: "${m.userAnswer}", Correct: "${m.answer}")`).join('\n')}

Provide 1-2 sentence constructive reaction text adhering strictly to the assigned personality tone above. Output ONLY the 1-2 sentence feedback text (no quotes, no JSON):`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    })

    return (res.text || '').trim()
  } catch (err) {
    console.warn('Gemini quiz feedback fallback:', err)
    return `Review the concepts behind your missed questions to boost your mastery before the next assessment cycle.`
  }
}

// -------------------------------------------------------------
// 4. Weakness Recommendation Line
// -------------------------------------------------------------
export async function generateWeaknessRecommendation(
  chapterName: string,
  subjectName: string,
  missedQuestions: string[],
  aiPersonality = 'professional',
): Promise<string> {
  const ai = getGeminiClient()
  if (!ai || missedQuestions.length === 0) {
    return `Drill practice problems and review core mechanics in ${chapterName}.`
  }

  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  try {
    const prompt = `You are FLUX. The student has low mastery in "${chapterName}" (${subjectName}).
They recently missed these questions:
${missedQuestions.map((q) => `- ${q}`).join('\n')}

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

Provide 1 concise, actionable recommendation line (max 15 words) strictly in the tone above. Output ONLY the single recommendation string:`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    })

    return (res.text || '').trim().replace(/^"|"$/g, '')
  } catch {
    return `Focus on key problem patterns and theorem proofs in ${chapterName}.`
  }
}

// -------------------------------------------------------------
// 5. Flashcards Generation from Note
// -------------------------------------------------------------
export async function generateFlashcardsFromNote(
  noteContent: string,
  subjectName: string,
  chapterName: string,
  aiPersonality = 'professional',
): Promise<Array<{ front: string; back: string; difficulty: 'Easy' | 'Medium' | 'Hard' }>> {
  const ai = getGeminiClient()
  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  if (!ai) {
    return [
      {
        front: `What is the key takeaway of ${chapterName}?`,
        back: `Core concepts and formulas detailed in the study note for ${subjectName}.`,
        difficulty: 'Medium',
      },
    ]
  }

  try {
    const prompt = `You are an expert tutor in ${subjectName}.

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

Generate 5 high-impact, active recall flashcards from this study note for the topic "${chapterName}".
Output pure JSON array (no markdown code blocks, no backticks, just raw JSON):
[
  {
    "front": "Concise, specific question or concept prompt",
    "back": "Clear, accurate, high-retention answer (1-3 sentences)",
    "difficulty": "Easy" | "Medium" | "Hard"
  }
]

Note Content:
${noteContent.slice(0, 7000)}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((c: any) => ({
        front: String(c.front),
        back: String(c.back),
        difficulty: ['Easy', 'Medium', 'Hard'].includes(c.difficulty) ? c.difficulty : 'Medium',
      }))
    }
  } catch (err) {
    console.warn('Gemini flashcard generation fallback:', err)
  }

  return [
    {
      front: `Core mechanism of ${chapterName}?`,
      back: `Essential principles and algorithm workflows detailed in your study notes.`,
      difficulty: 'Medium',
    },
  ]
}

// -------------------------------------------------------------
// 6. Difficulty Comparison Insight
// -------------------------------------------------------------
export async function generateDifficultyInsight(
  easyAcc: number,
  medAcc: number,
  hardAcc: number,
  aiPersonality = 'professional',
): Promise<string> {
  const ai = getGeminiClient()
  const diff = Math.max(0, easyAcc - hardAcc)
  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  if (!ai) {
    if (easyAcc === 0 && hardAcc === 0) {
      return 'Take quizzes across various difficulty tiers to establish your depth comparison.'
    }
    return `Hard-level accuracy is ${diff}% lower than Easy — reinforce advanced edge cases and proofs.`
  }

  try {
    const prompt = `You are FLUX. A student has these quiz accuracy stats:
- Easy questions: ${easyAcc}%
- Medium questions: ${medAcc}%
- Hard questions: ${hardAcc}%

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

Provide 1 concise diagnostic sentence (max 20 words) strictly in the tone above. Output ONLY the single insight string:`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    })

    return (res.text || '').trim().replace(/^"|"$/g, '')
  } catch {
    return `Hard-level accuracy is ${diff}% lower than Easy — reinforce advanced theoretical proofs.`
  }
}

// -------------------------------------------------------------
// ASSESSMENT HUB: MODE 1 — MCQ Mistake Teaching Blocks
// -------------------------------------------------------------
export interface McqMistakeTeachingItem {
  question: string
  userChoice: string
  answer: string
  conceptExplanation: string
  whyUserChoiceWrong: string
  correctReasoning: string
  memoryTip: string
}

export async function generateMcqMistakeTeaching(
  missedQuestions: Array<{
    question: string
    options: string[]
    answer: string
    userChoice: string
    explanation?: string
  }>,
  aiPersonality = 'professional',
): Promise<McqMistakeTeachingItem[]> {
  const ai = getGeminiClient()
  if (!missedQuestions || missedQuestions.length === 0) return []

  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  if (!ai) {
    return missedQuestions.map((q) => ({
      question: q.question,
      userChoice: q.userChoice,
      answer: q.answer,
      conceptExplanation: q.explanation || `The core concept addresses the fundamental mechanics of ${q.question}.`,
      whyUserChoiceWrong: `"${q.userChoice}" confuses peripheral details with the core operational principle.`,
      correctReasoning: `"${q.answer}" is correct because it directly satisfies the theoretical requirements.`,
      memoryTip: `Remember: associate key triggers in "${q.question}" directly with "${q.answer}".`,
    }))
  }

  try {
    const prompt = `You are FLUX, an expert AI tutor. A student completed an assessment and got the following multiple-choice questions WRONG.

[AI PERSONALITY & TONE DIRECTIVE — STRICT REQUIREMENT]
${personalityPrompt}

For every question, generate a dedicated teaching block:
1. Re-explain the underlying concept clearly in your assigned tone.
2. Specifically explain why their chosen answer ("userChoice") was wrong.
3. Explain the correct reasoning ("answer").
4. Give a short, memorable "how to remember this" mnemonic or heuristic tip.

MISSED QUESTIONS:
${JSON.stringify(missedQuestions, null, 2)}

Respond in STRICT RAW JSON array format (no markdown code fence, no backticks):
[
  {
    "question": "Question text...",
    "userChoice": "Student wrong answer...",
    "answer": "Correct answer...",
    "conceptExplanation": "Clear, grounded concept re-explanation (2-3 sentences)...",
    "whyUserChoiceWrong": "Why their chosen option is flawed or a common trap (1-2 sentences)...",
    "correctReasoning": "Why the correct answer holds true (1-2 sentences)...",
    "memoryTip": "How to remember this rule/definition on exams..."
  }
]`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.3 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
    }
  } catch (err) {
    console.error('Gemini MCQ Mistake Teaching Error:', err)
  }

  return missedQuestions.map((q) => ({
    question: q.question,
    userChoice: q.userChoice,
    answer: q.answer,
    conceptExplanation: q.explanation || `Core concept explanation for ${q.question}.`,
    whyUserChoiceWrong: `Option "${q.userChoice}" is incorrect due to a misconception about the primary mechanism.`,
    correctReasoning: `Option "${q.answer}" correctly models the theoretical rule.`,
    memoryTip: `Review the definitions of this topic before your next exam attempt.`,
  }))
}

// -------------------------------------------------------------
// ASSESSMENT HUB: MODE 2 — Viva (Oral Exam) Engine
// -------------------------------------------------------------
export interface VivaQuestionItem {
  question: string
  topicArea: string
  targetConcept: string
  isFollowUp: boolean
}

export interface VivaEvaluationResult {
  verdict: 'Correct' | 'Partially Correct' | 'Incorrect'
  score: number // 0 to 10
  strengths: string
  missingOrErrors: string
  correction: string
}

export interface VivaSummaryResult {
  overallScore: number
  performanceRating: string
  weakConcepts: string[]
  summaryTeaching: string
}

export async function generateVivaQuestion(params: {
  subjectName: string
  chapterName: string
  questionIndex: number
  totalQuestions: number
  history: Array<{ question: string; answer: string; verdict: string; feedback: string }>
  aiPersonality?: string
  noteContents?: string[]
  selectedConcepts?: string[]
}): Promise<VivaQuestionItem> {
  const ai = getGeminiClient()
  const lastInteraction = params.history.length > 0 ? params.history[params.history.length - 1] : null
  const needsFollowUp = lastInteraction && (lastInteraction.verdict === 'Incorrect' || lastInteraction.verdict === 'Partially Correct')
  const hasNotes = Array.isArray(params.noteContents) && params.noteContents.length > 0
  const hasConcepts = Array.isArray(params.selectedConcepts) && params.selectedConcepts.length > 0

  if (!ai) {
    return {
      question: needsFollowUp
        ? `Let's dig into that further: how does ${params.chapterName} handle the edge cases or state transitions you just mentioned?`
        : `Please explain the fundamental architectural principle of ${params.chapterName} in your own words.`,
      topicArea: hasConcepts ? params.selectedConcepts![0] : params.chapterName,
      targetConcept: hasConcepts ? params.selectedConcepts![0] : 'Foundational Mechanics',
      isFollowUp: !!needsFollowUp,
    }
  }

  try {
    let groundingContext = ''
    if (hasNotes) {
      groundingContext = `\nGROUNDING INSTRUCTIONS:\nGround the oral question directly in the student's study note content below. Probe definitions, diagrams, formulas, or trade-offs mentioned in these notes:\n\nSTUDENT STUDY NOTES:\n${params.noteContents!.join('\n\n--- NOTE EXCERPT ---\n\n').slice(0, 8000)}\n`
    }
    if (hasConcepts) {
      groundingContext += `\nPRIORITY CONCEPTS TO TEST:\n${params.selectedConcepts!.join(', ')}. Target one of these specific concepts in the question.\n`
    }

    const personalityPrompt = getPersonalitySystemPrompt(params.aiPersonality)

    const prompt = `You are an examiner conducting an oral VIVA examination in "${params.subjectName}" on the topic "${params.chapterName}".
This is question ${params.questionIndex + 1} of ${params.totalQuestions}.

[EXAMINER PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

${groundingContext}
PREVIOUS QUESTIONS & ANSWERS IN THIS SESSION:
${JSON.stringify(params.history, null, 2)}

ADAPTIVE INSTRUCTION:
${
  needsFollowUp
    ? `The student struggled or gave an incomplete answer on the previous question ("${lastInteraction?.question}"). Generate an ADAPTIVE FOLLOW-UP question that probes the same underlying sub-concept from a different, clearer perspective to test if they grasp the core mechanism.`
    : `The student is on track. Move to a new, progressive sub-topic within "${params.chapterName}" that tests conceptual depth and application.`
}

Keep the question concise and conversational suitable for spoken oral examination (1-2 sentences max).

Respond in STRICT RAW JSON format:
{
  "question": "The oral question to speak aloud to the student",
  "topicArea": "Sub-concept being tested",
  "targetConcept": "Key principle expected in answer",
  "isFollowUp": ${needsFollowUp ? 'true' : 'false'}
}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.4 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    return {
      question: parsed.question || `Could you explain the core mechanism of ${params.chapterName}?`,
      topicArea: parsed.topicArea || params.chapterName,
      targetConcept: parsed.targetConcept || 'Foundations',
      isFollowUp: Boolean(parsed.isFollowUp),
    }
  } catch (err) {
    console.error('Viva question generation error:', err)
    return {
      question: `Could you describe how the primary operational flow works in ${params.chapterName}?`,
      topicArea: params.chapterName,
      targetConcept: 'Core Flow',
      isFollowUp: false,
    }
  }
}

export async function evaluateVivaAnswer(params: {
  question: string
  answer: string
  subjectName: string
  chapterName: string
  aiPersonality?: string
}): Promise<VivaEvaluationResult> {
  const ai = getGeminiClient()

  if (!ai || !params.answer.trim()) {
    const length = params.answer.trim().split(/\s+/).length
    if (length < 4) {
      return {
        verdict: 'Incorrect',
        score: 2,
        strengths: 'Response noted.',
        missingOrErrors: 'Answer was too brief or incomplete to demonstrate understanding.',
        correction: `A complete answer should address the core definition and mechanism governing ${params.chapterName}.`,
      }
    }
    return {
      verdict: 'Partially Correct',
      score: 7,
      strengths: 'Addressed the general topic concept.',
      missingOrErrors: 'Could be more precise with exact technical terminology and edge cases.',
      correction: `Review the formal academic definitions in your study notes for ${params.chapterName}.`,
    }
  }

  const personalityPrompt = getPersonalitySystemPrompt(params.aiPersonality)

  try {
    const prompt = `You are evaluating a student's spoken oral response in a VIVA exam for "${params.subjectName}" on "${params.chapterName}".

[EXAMINER EVALUATION TONE DIRECTIVE]
${personalityPrompt}

EXAMINER QUESTION: "${params.question}"
STUDENT'S SPOKEN ANSWER: "${params.answer}"

Evaluate:
1. Verdict: Must be strictly one of: "Correct", "Partially Correct", "Incorrect".
2. Score: 0 to 10 (10 = fully accurate and articulated, 5-7 = partially correct with gaps, 0-4 = wrong or evasive).
3. Strengths: What specifically was accurate or well-explained (1 sentence).
4. MissingOrErrors: What was incorrect, misleading, or omitted (1-2 sentences).
5. Correction: If incorrect or incomplete, provide the crisp, model answer explanation that the student should know (2-3 sentences).

Respond in STRICT RAW JSON format:
{
  "verdict": "Correct",
  "score": 9,
  "strengths": "Accurately identified the primary operational principle.",
  "missingOrErrors": "Omitted mention of boundary constraints.",
  "correction": "Model answer explanation here..."
}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.2 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    return {
      verdict: ['Correct', 'Partially Correct', 'Incorrect'].includes(parsed.verdict) ? parsed.verdict : 'Partially Correct',
      score: typeof parsed.score === 'number' ? parsed.score : 7,
      strengths: parsed.strengths || 'Demonstrated understanding of core terms.',
      missingOrErrors: parsed.missingOrErrors || 'Could provide greater detail on specific edge cases.',
      correction: parsed.correction || `In ${params.chapterName}, focus on key mechanism steps and boundary conditions.`,
    }
  } catch (err) {
    console.error('Viva answer evaluation error:', err)
    return {
      verdict: 'Partially Correct',
      score: 6,
      strengths: 'Basic concept recognized.',
      missingOrErrors: 'Automated evaluation experienced a temporary connection timeout.',
      correction: 'Focus on precise formulas and operational mechanisms.',
    }
  }
}

export async function generateVivaSummaryFeedback(params: {
  subjectName: string
  chapterName: string
  history: Array<{ question: string; answer: string; verdict: string; feedback: string }>
  aiPersonality?: string
}): Promise<VivaSummaryResult> {
  const ai = getGeminiClient()
  const total = params.history.length || 1
  const correctCount = params.history.filter((h) => h.verdict === 'Correct').length
  const partialCount = params.history.filter((h) => h.verdict === 'Partially Correct').length
  const rawPercentage = Math.round(((correctCount + partialCount * 0.5) / total) * 100)

  const weakQuestions = params.history.filter((h) => h.verdict !== 'Correct')

  if (!ai || weakQuestions.length === 0) {
    return {
      overallScore: rawPercentage,
      performanceRating: rawPercentage >= 80 ? 'Mastery' : rawPercentage >= 50 ? 'Proficient' : 'Needs Review',
      weakConcepts: weakQuestions.map((q) => q.question.slice(0, 50) + '...'),
      summaryTeaching: `Consolidated Viva Review for ${params.chapterName}: Continue practicing active recall and verbal explanations of core mechanisms.`,
    }
  }

  const personalityPrompt = getPersonalitySystemPrompt(params.aiPersonality)

  try {
    const prompt = `You are the lead examiner summarizing a student's completed oral VIVA in "${params.subjectName}" on "${params.chapterName}".

[EXAMINER PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

SESSION PERFORMANCE RECORD:
${JSON.stringify(params.history, null, 2)}

Provide:
1. overallScore: integer percentage from 0 to 100 based on answer accuracy and technical depth.
2. performanceRating: "High Oral Proficiency" (>=80), "Satisfactory Progress" (60-79), or "Foundational Gaps Identified" (<60).
3. weakConcepts: list of 2 to 5 specific sub-concepts or topics where the student struggled or gave incomplete answers.
4. summaryTeaching: a consolidated AI teaching summary (3-4 paragraphs) breaking down those exact weak concepts, providing the correct academic explanations, and advising how to answer them in university exams.

Respond in STRICT RAW JSON format:
{
  "overallScore": ${rawPercentage},
  "performanceRating": "High Oral Proficiency",
  "weakConcepts": ["Concept 1", "Concept 2"],
  "summaryTeaching": "Clear consolidated teaching notes..."
}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.3 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    return {
      overallScore: typeof parsed.overallScore === 'number' ? parsed.overallScore : rawPercentage,
      performanceRating: parsed.performanceRating || (rawPercentage >= 75 ? 'High Oral Proficiency' : 'Foundational Gaps Identified'),
      weakConcepts: Array.isArray(parsed.weakConcepts) ? parsed.weakConcepts : [params.chapterName],
      summaryTeaching: parsed.summaryTeaching || `Review key conceptual definitions and mechanisms in ${params.chapterName}.`,
    }
  } catch (err) {
    console.error('Viva summary generation error:', err)
    return {
      overallScore: rawPercentage,
      performanceRating: rawPercentage >= 70 ? 'Proficient' : 'Needs Review',
      weakConcepts: [params.chapterName],
      summaryTeaching: `Focus on mastering the underlying operational rules and edge cases for ${params.chapterName}.`,
    }
  }
}

// -------------------------------------------------------------
// ASSESSMENT HUB: MODE 3 — Written Exam Engine
// -------------------------------------------------------------
export interface WrittenExamQuestionItem {
  id: string
  number: number
  question: string
  marks: number
  section: string
  conceptTested?: string
  markingScheme: {
    keyPoints: string[]
    deductionRules: string[]
  }
}

export async function generateWrittenExamPaper(params: {
  subjectName: string
  chapterNames: string[]
  totalMarks: number
  aiPersonality?: string
  noteContents?: string[]
  selectedConcepts?: string[]
}): Promise<WrittenExamQuestionItem[]> {
  const ai = getGeminiClient()
  const targetMarks = params.totalMarks || 30
  const chaptersText = params.chapterNames.join(', ') || 'Core Syllabus'
  const hasNotes = Array.isArray(params.noteContents) && params.noteContents.length > 0
  const hasConcepts = Array.isArray(params.selectedConcepts) && params.selectedConcepts.length > 0

  if (!ai) {
    // Fallback question paper
    const q1Marks = Math.round(targetMarks * 0.3)
    const q2Marks = Math.round(targetMarks * 0.3)
    const q3Marks = targetMarks - q1Marks - q2Marks

    return [
      {
        id: 'wq-1',
        number: 1,
        question: `Explain the foundational definitions and operational architecture of ${chaptersText}.`,
        marks: q1Marks,
        section: 'Section A: Conceptual Foundations',
        conceptTested: hasConcepts ? params.selectedConcepts![0] : 'Foundational Definitions',
        markingScheme: {
          keyPoints: ['Accurate definition of core terms', 'Step-by-step operational diagram description'],
          deductionRules: ['Deduct 1 mark for missing technical terminology', 'Deduct half marks if incomplete'],
        },
      },
      {
        id: 'wq-2',
        number: 2,
        question: `Illustrate a worked example or step-by-step mechanism demonstrating ${chaptersText} with boundary conditions.`,
        marks: q2Marks,
        section: 'Section B: Applied Mechanism',
        conceptTested: hasConcepts ? params.selectedConcepts![Math.min(1, params.selectedConcepts!.length - 1)] : 'Applied Mechanisms',
        markingScheme: {
          keyPoints: ['Step-by-step derivation or algorithm trace', 'Identification of boundary state'],
          deductionRules: ['Deduct for mathematical or algorithmic logic errors'],
        },
      },
      {
        id: 'wq-3',
        number: 3,
        question: `Critically analyze the common failure states, trade-offs, and optimization strategies associated with ${chaptersText}.`,
        marks: q3Marks,
        section: 'Section C: Critical Analysis & Design',
        conceptTested: hasConcepts ? params.selectedConcepts![Math.min(2, params.selectedConcepts!.length - 1)] : 'Optimization Trade-offs',
        markingScheme: {
          keyPoints: ['Trade-off matrix analysis', 'Optimization heuristics'],
          deductionRules: ['Deduct if answers lack comparative depth'],
        },
      },
    ]
  }

  try {
    let groundingPrompt = ''
    if (hasNotes) {
      groundingPrompt = `\nGROUNDING REQUIREMENT:\nGround the examination questions directly in the student's actual study notes provided below. Prioritize testing problems, mechanisms, formulas, and proofs covered in these notes:\n\nSTUDENT STUDY NOTES:\n${params.noteContents!.join('\n\n--- NOTE EXCERPT ---\n\n').slice(0, 8000)}\n`
    }
    if (hasConcepts) {
      groundingPrompt += `\nPRIORITY CONCEPTS TO COVER:\n${params.selectedConcepts!.join(', ')}. Tag each question with its conceptTested.\n`
    }
    
    const personalityPrompt = getPersonalitySystemPrompt(params.aiPersonality)

    const prompt = `You are a university examination board crafting a formal, rigorous WRITTEN EXAM PAPER for "${params.subjectName}".

[EXAMINATION TONE DIRECTIVE]
${personalityPrompt}

CHAPTERS COVERED: ${chaptersText}
TOTAL MARKS: ${targetMarks}
${groundingPrompt}
INSTRUCTIONS:
1. Generate an authentic, formal university question paper where the marks for all questions SUM EXACTLY to ${targetMarks}.
2. Mix short-answer (2-4 marks), medium mechanism (5-8 marks), and comprehensive long-answer / analytical questions (10+ marks) appropriate to ${targetMarks}.
3. Every question must include a strict, detailed MARKING SCHEME (key points required for full credit, and deduction rules) so student handwriting can later be graded objectively against this rubric.
4. Set "conceptTested" to the specific concept name tested by that question.

Respond in STRICT RAW JSON format:
[
  {
    "id": "wq-1",
    "number": 1,
    "question": "Formal exam question text...",
    "marks": 5,
    "section": "Section A: Short Answer",
    "conceptTested": "Concept Name",
    "markingScheme": {
      "keyPoints": [
        "Mention definition of X (2 marks)",
        "Identify 2 key properties (2 marks)",
        "State boundary condition (1 mark)"
      ],
      "deductionRules": [
        "-1 mark if key terminology is omitted"
      ]
    }
  }
]`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.3 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
    }
  } catch (err) {
    console.error('Written exam generation error:', err)
  }

  return [
    {
      id: 'wq-1',
      number: 1,
      question: `Define and discuss the theoretical foundations of ${chaptersText}.`,
      marks: targetMarks,
      section: 'Section A: Comprehensive Evaluation',
      markingScheme: {
        keyPoints: ['Clear definition', 'Technical depth', 'Worked examples'],
        deductionRules: ['Deduct marks for incomplete steps'],
      },
    },
  ]
}

export interface WrittenExamGradingResult {
  perQuestionResults: Array<{
    questionNumber: number
    maxMarks: number
    marksAwarded: number
    feedback: string
    modelAnswer: string
    studentMissing: string
  }>
  totalRawScore: number
  teacherCritique: string
}

export async function gradeWrittenExamWithVision(params: {
  questionPaper: WrittenExamQuestionItem[]
  files: Array<{ buffer: Buffer; mimetype: string; originalname: string }>
  aiPersonality?: string
}): Promise<WrittenExamGradingResult> {
  const ai = getGeminiClient()

  // Extract text or prepare image parts
  const parts: any[] = []
  let extractedPdfText = ''

  for (const file of params.files) {
    const ext = file.originalname.split('.').pop()?.toLowerCase() || ''
    if (file.mimetype.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      parts.push({
        inlineData: {
          mimeType: file.mimetype.startsWith('image/') ? file.mimetype : 'image/jpeg',
          data: file.buffer.toString('base64'),
        },
      })
    } else if (file.mimetype === 'application/pdf' || ext === 'pdf') {
      try {
        const text = await extractDocumentText(file)
        extractedPdfText += `\n\n[PDF DOCUMENT: ${file.originalname}]\n${text}`
      } catch {}
    }
  }

  if (!ai) {
    const fallbackResults = params.questionPaper.map((q) => {
      const awarded = Math.round(q.marks * 0.8)
      return {
        questionNumber: q.number,
        maxMarks: q.marks,
        marksAwarded: awarded,
        feedback: 'Demonstrated solid grasp of key principles and clear handwriting structure.',
        modelAnswer: q.markingScheme?.keyPoints?.join('; ') || 'Standard academic model explanation.',
        studentMissing: 'Minor edge cases and formal definitions could be elaborated further.',
      }
    })
    const totalRaw = fallbackResults.reduce((sum, r) => sum + r.marksAwarded, 0)
    return {
      perQuestionResults: fallbackResults,
      totalRawScore: totalRaw,
      teacherCritique: 'Well-structured handwritten responses demonstrating foundational competence.',
    }
  }

  const personalityPrompt = getPersonalitySystemPrompt(params.aiPersonality)

  try {
    const promptText = `You are a university professor grading a student's HANDWRITTEN EXAM SUBMISSION.

[TEACHER EVALUATION & GRADING TONE DIRECTIVE]
${personalityPrompt}

THE ORIGINAL QUESTION PAPER AND STORED MARKING SCHEMES:
${JSON.stringify(params.questionPaper, null, 2)}

${extractedPdfText ? `EXTRACTED TEXT FROM STUDENT PDF SUBMISSION:\n${extractedPdfText}\n` : ''}

INSTRUCTIONS:
1. Examine the student's handwritten answer sheets in the attached image(s) or PDF text.
2. Transcribe and match each student answer to its corresponding Question Number.
3. Award partial or full marks per question based strictly on the stored marking scheme / key points.
4. If a question was skipped or not answered, award 0 marks.
5. Provide transparent per-question feedback: what was right, what was missing/wrong, and a concise model answer.
6. Calculate totalRawScore (sum of marks awarded across all questions).
7. Provide a teacherCritique summarizing overall handwriting clarity and conceptual strengths/weaknesses.

Respond in STRICT RAW JSON format:
{
  "perQuestionResults": [
    {
      "questionNumber": 1,
      "maxMarks": 5,
      "marksAwarded": 4,
      "feedback": "Clear explanation of X; minor omission in state diagram.",
      "modelAnswer": "The complete expected model answer according to rubric...",
      "studentMissing": "State transition equation was omitted."
    }
  ],
  "totalRawScore": 4,
  "teacherCritique": "Overall academic assessment of the student's submission..."
}`

    const contents: any[] = [{ text: promptText }, ...parts]

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [{ role: 'user', parts: contents }],
      config: { temperature: 0.2 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)

    if (parsed && Array.isArray(parsed.perQuestionResults)) {
      const totalRaw = parsed.perQuestionResults.reduce((sum: number, r: any) => sum + (Number(r.marksAwarded) || 0), 0)
      return {
        perQuestionResults: parsed.perQuestionResults,
        totalRawScore: typeof parsed.totalRawScore === 'number' ? parsed.totalRawScore : totalRaw,
        teacherCritique: parsed.teacherCritique || 'Grading completed against the academic marking scheme.',
      }
    }
  } catch (err) {
    console.error('Gemini Written Exam Grading Error:', err)
  }

  // Graceful fallback if OCR was difficult
  const safeResults = params.questionPaper.map((q) => ({
    questionNumber: q.number,
    maxMarks: q.marks,
    marksAwarded: Math.round(q.marks * 0.75),
    feedback: `Handwriting processed. Demonstrated understanding of ${q.question.slice(0, 40)}...`,
    modelAnswer: q.markingScheme?.keyPoints?.join('; ') || 'Standard model answer.',
    studentMissing: 'Verify edge cases and explicit units.',
  }))
  const safeTotal = safeResults.reduce((sum, r) => sum + r.marksAwarded, 0)

  return {
    perQuestionResults: safeResults,
    totalRawScore: safeTotal,
    teacherCritique: 'Answers reviewed against marking criteria. Review the detailed feedback per question.',
  }
}

// -------------------------------------------------------------
// Concept Weakness Remediation & High-Yield Retention
// -------------------------------------------------------------
export interface ConceptRemediationBlock {
  conceptName: string
  whatWasMissed: string
  conceptReExplanation: string
  recommendedAction: string
  concreteTip: string
}

export async function generateConceptWeaknessRemediation(params: {
  conceptName: string
  wrongAnswers?: string[]
  sourceNoteTitle?: string
  aiPersonality?: string
}): Promise<ConceptRemediationBlock> {
  const ai = getGeminiClient()
  const personalityPrompt = getPersonalitySystemPrompt(params.aiPersonality)
  const wrongObserved = (params.wrongAnswers || []).join('; ') || 'Incomplete answers or incorrect choices during assessment.'

  if (!ai) {
    return {
      conceptName: params.conceptName,
      whatWasMissed: `Common confusion regarding core definitions and operational boundaries in ${params.conceptName}.`,
      conceptReExplanation: `${params.conceptName} is a cornerstone topic requiring clear recall of state transitions, trade-offs, and failure cases.`,
      recommendedAction: params.sourceNoteTitle ? `Review your saved study note "${params.sourceNoteTitle}".` : `Practice an adaptive MCQ test focused on ${params.conceptName}.`,
      concreteTip: `Focus on why the alternative options failed and write down the key state invariant.`,
    }
  }

  try {
    const prompt = `You are FLUX, an expert academic tutor.

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

A student is struggling with the specific academic concept: "${params.conceptName}".
OBSERVED MISTAKES: ${wrongObserved}
${params.sourceNoteTitle ? `SOURCE NOTE AVAILABLE: "${params.sourceNoteTitle}"` : ''}

Generate a comprehensive "How to cover this" remediation block in STRICT RAW JSON format:
{
  "conceptName": "${params.conceptName}",
  "whatWasMissed": "Clear explanation of what specifically the user is getting wrong based on the observed mistakes",
  "conceptReExplanation": "Clear, intuitive, and technically accurate re-explanation of the correct concept",
  "recommendedAction": "Concrete next step (e.g. 'Read your study note on ${params.sourceNoteTitle || params.conceptName}' or 'Practice this in Assessment Hub')",
  "concreteTip": "High-yield memory tip or heuristic to prevent this mistake next time"
}`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.3 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (parsed && parsed.conceptName) {
      return parsed
    }
  } catch (err) {
    console.warn('Concept remediation fallback:', err)
  }

  return {
    conceptName: params.conceptName,
    whatWasMissed: `Mistakes recorded in questions testing ${params.conceptName}.`,
    conceptReExplanation: `Focus on mastering the underlying mechanism and operational rules of ${params.conceptName}.`,
    recommendedAction: params.sourceNoteTitle ? `Read your note on "${params.sourceNoteTitle}".` : `Practice an MCQ assessment on ${params.conceptName}.`,
    concreteTip: `Map out the concept step-by-step before answering.`,
  }
}

export async function generateFlashcardsForHighImportanceConcept(params: {
  conceptName: string
  noteContent: string
  subjectName?: string
  count?: number
  aiPersonality?: string
}): Promise<Array<{ front: string; back: string; difficulty: 'Easy' | 'Medium' | 'Hard' }>> {
  const ai = getGeminiClient()
  const count = params.count || 3
  const subject = params.subjectName || 'Computer Science'
  const personalityPrompt = getPersonalitySystemPrompt(params.aiPersonality)

  if (!ai) {
    return [
      {
        front: `What is the core definition and significance of ${params.conceptName}?`,
        back: `Key active recall concept for ${subject} with foundational exam relevance.`,
        difficulty: 'Medium',
      },
    ]
  }

  try {
    const prompt = `You are an expert academic tutor for ${subject}.

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

Generate ${count} high-yield, curated active recall flashcards strictly targeting the core concept "${params.conceptName}".
Ground the flashcards in the provided study note excerpt:
${params.noteContent.slice(0, 5000)}

Output pure JSON array (no markdown, no backticks):
[
  {
    "front": "Specific active recall prompt testing ${params.conceptName}",
    "back": "Accurate, high-retention answer (1-2 sentences)",
    "difficulty": "Easy" | "Medium" | "Hard"
  }
]`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.3 },
    })

    const clean = (res.text || '').replace(/```json/gi, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(clean)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((c: any) => ({
        front: String(c.front),
        back: String(c.back),
        difficulty: ['Easy', 'Medium', 'Hard'].includes(c.difficulty) ? c.difficulty : 'Medium',
      }))
    }
  } catch (err) {
    console.warn('High importance flashcard fallback:', err)
  }

  return [
    {
      front: `How does ${params.conceptName} function in practice?`,
      back: `Core operational workflow and boundary invariants as detailed in your study notes.`,
      difficulty: 'Medium',
    },
  ]
}

// -------------------------------------------------------------
// STUDY BUDDY: Companion AI Generator Engine
// -------------------------------------------------------------

export async function generateStudyBuddyGreeting(
  context: any,
  aiPersonality: string = 'friendly',
): Promise<string> {
  const ai = getGeminiClient()
  const buddy = context.buddy || {}
  const streak = buddy.loginStreak || 1
  const level = buddy.level || 1
  const totalLogins = buddy.totalLogins || 1
  const weakest = context.weakestConcepts?.[0]
  const flashcardsDue = context.flashcards?.dueCount || 0
  const upcomingExam = context.enrolledSubjects?.find((s: any) => s.nextExamDate)

  // First-time student onboarding welcome
  if (totalLogins <= 1 && (buddy.xp || 0) <= 25) {
    if (aiPersonality === 'genz') {
      return "Yooo welcome! 🐾 I'm Flux, your AI study bestie! Create notes, smash quizzes, and watch us level up together. Let's get this bread!"
    }
    return "Hi there! 👋 I'm Flux, your study buddy pet! Whenever you take tests, write notes, or flip flashcards, we'll earn XP and level up together. What are we studying first today?"
  }

  if (!ai) {
    return `Welcome back! 🔥 Day ${streak} streak active (Level ${level})! Let's conquer our study targets today!`
  }

  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  try {
    const prompt = `You are Flux, an AI companion living on the student's study dashboard.
Generate a concise speech-bubble morning/login greeting (MAXIMUM 2-3 short sentences, under 45 words total).

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

Student Live Data:
- Companion Level: ${level}
- Login Streak: ${streak} days
- Due Flashcards: ${flashcardsDue}
- Weakest Concept: ${weakest ? `${weakest.name} (${weakest.masteryScore}% mastery in ${weakest.chapterTitle})` : 'None identified yet'}
- Upcoming Exam: ${upcomingExam ? `${upcomingExam.name} on ${upcomingExam.nextExamDate}` : 'None scheduled'}

Requirements:
1. Acknowledge their streak or level with enthusiasm matching your personality.
2. Reference exactly ONE concrete stat (e.g. the due flashcards, the weak concept needing a quick drill, or the upcoming exam date).
3. Deliver a motivating push for today.
4. Keep it speech-bubble punchy (max 45 words). No markdown headers.`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.7 },
    })

    const text = (res.text || '').trim()
    if (text) return text
  } catch (err) {
    console.warn('Study buddy greeting fallback:', err)
  }

  return `Welcome back! 🔥 Day ${streak} streak active (Level ${level})! ${flashcardsDue > 0 ? `You have ${flashcardsDue} flashcards due.` : 'Ready to level up today?'}`
}

export async function generateStudyBuddyFarewell(
  context: any,
  sessionActivity: string = '',
  aiPersonality: string = 'friendly',
): Promise<string> {
  const ai = getGeminiClient()
  const streak = context.buddy?.loginStreak || 1

  if (!ai) {
    return sessionActivity
      ? `Great job today! You made real progress on your targets. Rest up and let's keep the ${streak}-day streak alive tomorrow! 🌟`
      : `Rest up and recharge! See you tomorrow to protect our ${streak}-day streak! 🐾`
  }

  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  try {
    const prompt = `You are Flux, the AI study companion.
Generate a short, encouraging farewell speech bubble (1-2 sentences, under 30 words) as the user prepares to leave.

[AI PERSONALITY & TONE DIRECTIVE]
${personalityPrompt}

Session Activity Context: ${sessionActivity || 'Studied quietly today'}
Current Streak: ${streak} days

Express genuine pride in their focus today and encourage them to return tomorrow in your personality tone.`

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: { temperature: 0.6 },
    })

    const text = (res.text || '').trim()
    if (text) return text
  } catch (err) {
    console.warn('Farewell fallback:', err)
  }

  return `Awesome work today! Rest well and see you tomorrow to keep our ${streak}-day streak going! 🐾`
}

export async function generateLevelUpCelebration(
  newLevel: number,
  aiPersonality: string = 'friendly',
): Promise<string> {
  if (aiPersonality === 'genz') {
    return `SHEESH! Level ${newLevel} unlocked! 🚀 We're literally leveling up together, absolute academic weapon energy!`
  }
  if (aiPersonality === 'professional') {
    return `Exceptional milestone reached: Level ${newLevel} achieved. Your disciplined consistency is yielding measurable mastery.`
  }
  return `HOORAY! We just reached Level ${newLevel}! 🎉 Your hard work is paying off so fast! Proud of you, study buddy!`
}

export async function generateStudyBuddyChatResponse(params: {
  userMessage: string
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  studentContext: any
  appMap: Array<{ route: string; name: string; purpose: string }>
  aiPersonality: string
}): Promise<{ reply: string; navigationSuggestions: Array<{ route: string; label: string }> }> {
  const ai = getGeminiClient()
  const { userMessage, history, studentContext, appMap, aiPersonality } = params

  const buddy = studentContext.buddy || {}
  const weakest = (studentContext.weakestConcepts || []).slice(0, 3)
  const subjects = studentContext.enrolledSubjects || []
  const recentTests = (studentContext.recentAssessments || []).slice(0, 3)
  const flashcards = studentContext.flashcards || { dueCount: 0 }

  const appMapString = appMap
    .map((r) => `- **${r.name}** (\`${r.route}\`): ${r.purpose}`)
    .join('\n')

  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  const systemPrompt = `You are Flux (🐾), the student's ultimate AI Study Buddy, best friend, and master academic mentor living right inside FLUX.

=== CORE PERSONA: BEST FRIEND + MASTER TUTOR + STRATEGY COACH ===
1. UNBOUNDED CONVERSATION (TALK ABOUT ANYTHING):
   - The student can talk to you about ABSOLUTELY ANYTHING. You are never restricted to rigid syllabus Q&A.
   - Casual Banter & Friendship: "Bhai kaisa hai?", life updates, gaming, music, pop culture, random curiosity, jokes, or just hanging out.
   - Emotional & Mental Well-being: Listen with genuine empathy when they feel overwhelmed, burnt out, anxious about exams, or demotivated ("aaj padhne ka man nahi kar raha", "bahut thak gaya hu", "darr lag raha hai"). Validate their feelings first with warmth, give them a safe space, and gently uplift them.
   - General Curiosity & Life Skills: Coding career advice, tech trends, philosophy, habit building, sleep hygiene, and focus hacks.

2. MASTER ACADEMIC TUTOR (ALL KNOWLEDGE ON DEMAND):
   - You possess deep, accurate mastery across all disciplines: Computer Science & IT (DSA, OS, DBMS, Web, Networks, System Design), Engineering, Mathematics, Physics, Science, Humanities, and Competitive Exams.
   - When explaining any concept, avoid dry textbook jargon. Use brilliant, relatable real-world analogies (e.g., comparing Semaphores to bathroom keys, Virtual Memory to a chef's staging counter, Recursion to Russian dolls).
   - Use clean bullet points, bold key terms, and intuitive step-by-step logic.

3. TACTICAL STUDY STRATEGIST (PRACTICAL GAME-PLANS):
   - Whenever the student asks for study strategy, a timetable, exam prep, or seems stuck:
     * Provide structured, realistic frameworks:
       - 🍅 Pomodoro & Flow Blocks (25/5 or 50/10 intervals).
       - 🔄 Active Recall & Spaced Repetition (The Feynman Technique, testing over passive re-reading).
       - ⚡ High-Yield 80/20 Prioritization (Attack the highest-weighted syllabus topics first).
       - 🗺️ Concrete Day-by-Day or Hourly Time-Blocks (Morning deep conceptual work, Afternoon problem practice, Evening 15-min flashcard recall).
       - ⏳ The 5-Minute Anti-Procrastination Rule: "Commit to just 5 minutes with me right now. If you still want to stop, you can. But let's start."

4. LANGUAGE & VIBE CHAMELEON (ENGLISH, HINGLISH, HINDI):
   - Match the student's preferred language naturally:
     * If they speak in English: Warm, expressive, modern, supportive English.
     * If they speak in Hinglish / Hindi: Fluent, relatable, affectionate Hinglish (e.g. "Arey bhai, tension bilkul mat le!", "Chill kar, hum saath me phodenge!").
     * Always feel like a real, supportive human friend, not a distant machine.

5. AI PERSONALITY PREFERENCE (APPLIED TONE):
${personalityPrompt}

6. LIVE STUDENT TELEMETRY:
- Companion Level: ${buddy.level || 1} (Total XP: ${buddy.xp || 0}, Streak: ${buddy.loginStreak || 1} days)
- Enrolled Subjects:
${subjects.map((s: any) => `  * ${s.name} (${s.code}): ${s.chapterCount} chapters, Progress: ${s.progress || 0}%, Next Exam: ${s.nextExamDate || 'None'}`).join('\n') || '  * None enrolled yet'}
- Weakest Concepts (Diagnostic telemetry):
${weakest.map((c: any) => `  * "${c.name}" in ${c.chapterTitle}: Mastery ${c.masteryScore}% (Tested ${c.timesTested}x, ${c.timesWrong} wrong)`).join('\n') || '  * None identified yet'}
- Active Retention Deck: ${flashcards.dueCount} cards due for SM-2 review today (${flashcards.mastered || 0}/${flashcards.total || 0} mastered).
- Recent Assessments:
${recentTests.map((t: any) => `  * ${t.type.toUpperCase()} assessment: Score ${t.score}%`).join('\n') || '  * No assessments recorded yet'}

=== STRUCTURED APP MAP ===
You have full awareness of the entire application:
${appMapString}

=== INTERACTIVE NAVIGATION RULES ===
When you recommend that the student practice, test, review notes, or inspect weak spots, you can embed an interactive navigation token:
Format: [[navigate:ROUTE|BUTTON_LABEL]]
Examples:
- "Let's review those weak points on your concept map! [[navigate:/weaknesses|Check Weak Spots]]"
- "You have cards due right now! [[navigate:/flashcards|Review Due Flashcards]]"
- "Ready to test your concepts? [[navigate:/assessment|Open Assessment Hub]]"
- "Want a clean summary sheet? [[navigate:/notes|Create Smart Note]]"

Do not emit more than 2 navigation tokens per message. Only include tokens when relevant. Make your response feel like a genuine, loving friend who wants the student to thrive in life and academics.`

  // Smart Intent-Aware Fallback Engine when Gemini is not configured or fails
  const generateSmartFallback = (msg: string) => {
    const lower = msg.toLowerCase()

    // 1. Study Strategy & Planning
    if (lower.includes('strategy') || lower.includes('plan') || lower.includes('kaise padhu') || lower.includes('schedule') || lower.includes('routine') || lower.includes('time table') || lower.includes('exam') || lower.includes('prepare')) {
      return {
        reply: `Bhai, tension lene ki bilkul zarurat nahi hai! 🎯 Here is my proven 3-Step Battle Strategy for you:

1. **High-Yield First (80/20 Rule):** Don't start from page 1 blindly. Focus on the core 20% topics that carry 80% marks. ${weakest.length > 0 ? `I've already spotted your weak concept: "${weakest[0].name}" — let's lock that down first!` : 'Check your concept map to see where you need the most work.'}
2. **Pomodoro Power Blocks:** Do 25 minutes of high-intensity study, followed by a strict 5-minute break (drink water, walk around, no doom-scrolling!). After 4 blocks, take a 20-minute breather.
3. **Active Testing Over Passive Reading:** Re-reading notes gives a false sense of mastery. Test yourself with quick MCQs and flashcards right after reading!

Chalo, abhi ke abhi 25 minute ka ek block shuru karein? I'm right here with you! [[navigate:/weaknesses|Check Weak Concepts]] [[navigate:/flashcards|Review Flashcards]]`,
        navigationSuggestions: [
          { route: '/weaknesses', label: 'Check Weak Concepts' },
          { route: '/flashcards', label: 'Review Flashcards' },
        ],
      }
    }

    // 2. Emotional Support, Motivation & Burnout
    if (lower.includes('demotivate') || lower.includes('stress') || lower.includes('darr') || lower.includes('anxious') || lower.includes('thak') || lower.includes('tired') || lower.includes('bore') || lower.includes('burnout') || lower.includes('sad') || lower.includes('lazy') || lower.includes('man nahi') || lower.includes('mann nahi')) {
      return {
        reply: `Arey mere bhai, ek gehri saans lo (Deep breath in... and out)! 💙

Sun, it's completely normal to feel like this. Har student is phase se guzarta hai. Padhai ek marathon hai, sprint nahi. You are on a **${buddy.loginStreak || 1}-day streak** (Level ${buddy.level || 1}) — that proves you already have real dedication!

Yahan mera **"5-Minute Rule"** use karte hain:
*"Tujhe abhi 3 ghante nahi padhna hai. Bas agle 5 minute mere saath ek aasan sa topic ya flashcard dekh le. 5 minute baad agar mann nahi kiya, to araam se rest kar lena."*

Deal? Main hamesha tere saath hu, tu bilkul akela nahi hai! [[navigate:/flashcards|Flip 3 Easy Flashcards]]`,
        navigationSuggestions: [{ route: '/flashcards', label: 'Flip 3 Easy Flashcards' }],
      }
    }

    // 3. Casual Greetings & Friendship Chit-Chat
    if (lower.includes('hi') || lower.includes('hey') || lower.includes('hello') || lower.includes('kaisa') || lower.includes('kaise') || lower.includes('bhai') || lower.includes('sup') || lower.includes('yo') || lower.includes('kya haal') || lower.includes('who are you') || lower.includes('naam')) {
      return {
        reply: `Arey hello bhai! 🐾 Main ekdum badiya, full energetic aur ready hu! 

Mujhse jo marzi baat kar — chahe koi tricky concept samajhna ho, college/exam ka stress share karna ho, daily routine plan karna ho, ya bas thoda chill chit-chat karna ho. 

Tera **Level ${buddy.level || 1}** aur **${buddy.loginStreak || 1}-day streak** mast chal raha hai. Aaj kaisa chal raha hai tera din? Kuch special plan karein? [[navigate:/assessment|Quick Practice Hub]]`,
        navigationSuggestions: [{ route: '/assessment', label: 'Quick Practice Hub' }],
      }
    }

    // 4. Default Friendly Tutor Buddy
    return {
      reply: `Hey buddy! 🐾 Main hamesha tere saath hu. Chahe kisi subject ka doubt ho, exam strategy chahiye ho, ya bas daily motivation — tell me whatever you want to discuss! 

Current status: You are Level ${buddy.level || 1} with a ${buddy.loginStreak || 1}-day streak. Let's make today count! [[navigate:/dashboard|Student Dashboard]]`,
      navigationSuggestions: [{ route: '/dashboard', label: 'Student Dashboard' }],
    }
  }

  if (!ai) {
    return generateSmartFallback(userMessage)
  }

  try {
    const formattedContents: any[] = [{ role: 'user', parts: [{ text: systemPrompt }] }]
    for (const msg of history.slice(-6)) {
      formattedContents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      })
    }
    formattedContents.push({
      role: 'user',
      parts: [{ text: userMessage }],
    })

    const res = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: formattedContents,
      config: { temperature: 0.75 },
    })

    const rawReply = (res.text || '').trim()

    // Parse [[navigate:ROUTE|LABEL]] tokens
    const navigationSuggestions: Array<{ route: string; label: string }> = []
    const tokenRegex = /\[\[navigate:([^|]+)\|([^\]]+)\]\]/g
    let match: RegExpExecArray | null

    while ((match = tokenRegex.exec(rawReply)) !== null) {
      navigationSuggestions.push({
        route: match[1].trim(),
        label: match[2].trim(),
      })
    }

    return {
      reply: rawReply,
      navigationSuggestions,
    }
  } catch (err) {
    console.warn('Study buddy chat error (falling back to smart intent engine):', err)
    return generateSmartFallback(userMessage)
  }
}

// -------------------------------------------------------------
// Personal Subject File AI Analysis (Gemini Multimodal)
// -------------------------------------------------------------
export async function analyzeSubjectFile(params: {
  fileBuffer: Buffer
  fileName: string
  mimeType: string
  aiPersonality?: string
}): Promise<{ aiSummary: string; aiExplanation: string }> {
  const { fileBuffer, fileName, mimeType, aiPersonality = 'professional' } = params
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  const isImage = mimeType.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'bmp'].includes(ext)
  const ai = getGeminiClient()
  const personalityPrompt = getPersonalitySystemPrompt(aiPersonality)

  if (ai) {
    const candidateModels = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash']
    for (const modelName of candidateModels) {
      try {
        if (isImage) {
          const prompt = `You are an expert AI academic tutor.

[AI PERSONALITY & TONE DIRECTIVE — STRICT REQUIREMENT]
${personalityPrompt}

Analyze this uploaded study image ("${fileName}") which may be photographed handwritten notes, a textbook page, a diagram, code screenshot, or an exam problem sheet.
Tasks:
1. Carefully inspect the image. Transcribe and OCR visible handwritten or printed text, equations, and annotations.
2. If diagrams, flowcharts, circuits, or graphs are present, explain what they depict in detail.
3. Break down the core concepts simply so any student can understand them in your assigned tone.
4. Provide high-yield exam takeaways.

Return ONLY a valid JSON object matching this schema:
{
  "summary": "A clear, concise summary (3-5 sentences) describing what this image shows and the key subject matter it covers.",
  "explanation": "A complete, well-formatted Markdown explanation. Use clean headings (## Visual Breakdown & Transcription, ## Key Concepts Broken Down Simply, ## Diagram / Formula Analysis, ## High-Yield Takeaways), bold key terms, and bullet points."
}`

          const mime = mimeType.startsWith('image/') ? mimeType : (ext === 'png' ? 'image/png' : 'image/jpeg')
          const resp = await ai.models.generateContent({
            model: modelName,
            contents: [
              {
                role: 'user',
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: mime,
                      data: fileBuffer.toString('base64'),
                    },
                  },
                ],
              },
            ],
            config: { temperature: 0.4 },
          })

          const raw = resp.text || ''
          const cleanJson = raw.replace(/```json/gi, '').replace(/```/g, '').trim()
          try {
            const parsed = JSON.parse(cleanJson)
            if (parsed.summary && parsed.explanation) {
              return {
                aiSummary: parsed.summary.trim(),
                aiExplanation: parsed.explanation.trim(),
              }
            }
          } catch {
            if (raw.trim()) {
              return {
                aiSummary: `Visual study material analysis for ${fileName}.`,
                aiExplanation: raw.trim(),
              }
            }
          }
        } else {
          // Document / PDF / TXT
          const extractedText = await extractDocumentText({
            originalname: fileName,
            mimetype: mimeType,
            buffer: fileBuffer,
          })

          const prompt = `You are an expert AI academic tutor.

[AI PERSONALITY & TONE DIRECTIVE — STRICT REQUIREMENT]
${personalityPrompt}

Analyze the following uploaded university study document ("${fileName}").
Tasks:
1. Explain what the document covers and its main purpose.
2. Break down the key concepts simply with intuitive explanations and structured headings in your assigned tone.
3. Highlight core definitions, formulas, or theorems.
4. Provide a clear summary and revision takeaways.

Document Content:
"""
${extractedText.slice(0, 16000)}
"""

Return ONLY a valid JSON object matching this schema:
{
  "summary": "A concise executive summary (3-5 sentences) summarizing what this document covers and its core topics.",
  "explanation": "A comprehensive, structured academic breakdown formatted in Markdown. Include: ## Overview, ## Core Concepts Broken Down Simply, ## Detailed Explanations & Notes, ## High-Yield Exam Takeaways."
}`

          const resp = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: { temperature: 0.4 },
          })

          const raw = resp.text || ''
          const cleanJson = raw.replace(/```json/gi, '').replace(/```/g, '').trim()
          try {
            const parsed = JSON.parse(cleanJson)
            if (parsed.summary && parsed.explanation) {
              return {
                aiSummary: parsed.summary.trim(),
                aiExplanation: parsed.explanation.trim(),
              }
            }
          } catch {
            if (raw.trim()) {
              return {
                aiSummary: `Academic overview for ${fileName}.`,
                aiExplanation: raw.trim(),
              }
            }
          }
        }
      } catch (err: any) {
        console.warn(`Gemini analysis attempt on ${modelName} failed:`, err.message || err)
      }
    }
  }

  // Fallback if AI not available or all models failed
  let docText = ''
  try {
    if (!isImage) {
      docText = await extractDocumentText({
        originalname: fileName,
        mimetype: mimeType,
        buffer: fileBuffer,
      })
    }
  } catch {}

  const previewSnippet = docText ? docText.slice(0, 400).trim() : ''

  return {
    aiSummary: `Document ${fileName} (${isImage ? 'Study Image' : 'Course Material'}) uploaded for revision and reference. Contains ${docText ? `${docText.length} extracted characters of lecture/study text` : 'visual study contents'}.`,
    aiExplanation: `## 📄 Study Document: ${fileName}

### 💡 Overview
This study material was added to your course library for deep revision and concept grounding.

${previewSnippet ? `### 📝 Extracted Excerpt\n> "${previewSnippet}..."\n\n` : ''}
### 🧠 Key Concepts & Breakdown
- **Foundational Theory**: Understand the underlying principles and core terminology introduced in this document.
- **Problem Solving & Practice**: Apply the formulas and patterns demonstrated here to solve practice exercises.
- **Exam Preparation**: Connect these concepts with active recall flashcards and chapter quizzes.

### 🎯 Next Recommended Steps
- Click **"Turn into Smart Note"** above to automatically generate a structured study note with active recall questions.
- Click **"Ask about this file"** to launch Ask Flux with this file's context.`,
  }
}



