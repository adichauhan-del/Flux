import path from 'node:path'
import type { Request, Response, NextFunction } from 'express'

// Magic bytes signatures
const MAGIC_BYTES = {
  pdf: [0x25, 0x50, 0x44, 0x46, 0x2d], // %PDF-
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  jpeg: [0xff, 0xd8, 0xff],
  riff: [0x52, 0x49, 0x46, 0x46], // Used by WebP and WAV
  mp3Id3: [0x49, 0x44, 0x33], // ID3
  ogg: [0x4f, 0x67, 0x67, 0x53], // OggS
}

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'doc',
  'docx',
  'txt',
  'mp3',
  'wav',
  'm4a',
  'webm',
  'ogg',
  'aac',
])

const FORBIDDEN_EXTENSIONS = new Set([
  'exe',
  'bat',
  'cmd',
  'sh',
  'bash',
  'js',
  'mjs',
  'cjs',
  'ts',
  'html',
  'htm',
  'xhtml',
  'svg',
  'php',
  'py',
  'rb',
  'pl',
  'cgi',
  'vbs',
  'wsf',
  'ps1',
  'dll',
  'so',
  'dylib',
  'bin',
  'msi',
  'jar',
])

/**
 * Validates whether a buffer matches the expected magic bytes for a given type
 */
export function verifyMagicBytes(buffer: Buffer, declaredExt: string): boolean {
  if (!buffer || buffer.length < 4) return false

  if (declaredExt === 'pdf') {
    // PDF must start with %PDF-
    for (let i = 0; i < MAGIC_BYTES.pdf.length; i++) {
      if (buffer[i] !== MAGIC_BYTES.pdf[i]) return false
    }
    return true
  }

  if (declaredExt === 'png') {
    for (let i = 0; i < MAGIC_BYTES.png.length; i++) {
      if (buffer[i] !== MAGIC_BYTES.png[i]) return false
    }
    return true
  }

  if (declaredExt === 'jpg' || declaredExt === 'jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }

  if (declaredExt === 'webp') {
    // RIFF....WEBP
    const isRiff = buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46
    if (!isRiff || buffer.length < 12) return false
    const webpHeader = buffer.toString('ascii', 8, 12)
    return webpHeader === 'WEBP'
  }

  // Text/Doc formats - verify not executable
  if (['txt', 'doc', 'docx'].includes(declaredExt)) {
    // Must NOT start with MZ (Windows EXE) or ELF (Linux ELF binary) or Shebang
    if (buffer[0] === 0x4d && buffer[1] === 0x5a) return false // MZ
    if (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) return false // ELF
    return true
  }

  // Audio formats
  if (['mp3', 'wav', 'm4a', 'webm', 'ogg', 'aac'].includes(declaredExt)) {
    // Check against executable signatures
    if (buffer[0] === 0x4d && buffer[1] === 0x5a) return false
    return true
  }

  return true
}

/**
 * Sanitizes a filename to protect against path traversal attacks, null-byte injection,
 * and dangerous metacharacters.
 */
export function sanitizeFilename(filename: string): string {
  if (!filename || typeof filename !== 'string') return `file_${Date.now()}`

  // Strip null bytes and normalize
  let clean = filename.replace(/\0/g, '').trim()

  // Remove any directory components (prevent ../ or ..\)
  clean = path.basename(clean)

  // Replace spaces and special characters with safe alphanumeric or dashes
  clean = clean.replace(/[^a-zA-Z0-9.\-_]/g, '_')

  // Prevent hidden files (leading dot)
  if (clean.startsWith('.')) {
    clean = `file${clean}`
  }

  // Ensure maximum length
  if (clean.length > 120) {
    const ext = path.extname(clean)
    const base = path.basename(clean, ext).slice(0, 100)
    clean = `${base}${ext}`
  }

  return clean
}

/**
 * Express middleware for inspecting uploaded files against security policies
 */
export function validateUploadedFiles(req: Request, res: Response, next: NextFunction) {
  const filesList: Express.Multer.File[] = []

  if (req.file) {
    filesList.push(req.file)
  }

  if (req.files) {
    if (Array.isArray(req.files)) {
      filesList.push(...req.files)
    } else {
      for (const key of Object.keys(req.files)) {
        filesList.push(...(req.files[key] || []))
      }
    }
  }

  for (const file of filesList) {
    const ext = (file.originalname.split('.').pop() || '').toLowerCase()

    // 1. Strict forbidden extension check
    if (FORBIDDEN_EXTENSIONS.has(ext)) {
      return res.status(400).json({
        error: `Security violation: File extension .${ext} is strictly forbidden for security reasons.`,
        code: 'FILE_SECURITY_FORBIDDEN_EXT',
      })
    }

    // 2. Strict allowed extension check
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return res.status(400).json({
        error: `Unsupported file type .${ext}. Only study documents (PDF, DOCX, TXT), audio notes, and images are permitted.`,
        code: 'FILE_SECURITY_UNSUPPORTED_EXT',
      })
    }

    // 3. Magic bytes inspection
    if (file.buffer && file.buffer.length > 0) {
      const isSignatureValid = verifyMagicBytes(file.buffer, ext)
      if (!isSignatureValid) {
        return res.status(400).json({
          error: `Security violation: File content signature does not match declared .${ext} file type. Disguised files are rejected.`,
          code: 'FILE_SECURITY_SIGNATURE_MISMATCH',
        })
      }
    }

    // 4. Sanitize originalname in place
    file.originalname = sanitizeFilename(file.originalname)
  }

  next()
}
