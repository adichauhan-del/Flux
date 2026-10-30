import { jsPDF } from 'jspdf'
import { formatISTDateTime, formatISTDateOnly } from './istTime'

export interface ReferencePdfOptions {
  title: string
  sourceFilename?: string
  chatTitle?: string
  userQuery?: string
  assistantContent: string
  keyTakeaways?: string[]
  formulasOrSnippets?: string[]
  sources?: string[]
  userId?: string
}

export interface GeneratedPdfResult {
  blob: Blob
  dataUrl: string
  fileName: string
  sizeBytes: number
  pageCount: number
  createdAtIst: string
}

/**
 * Generates an Apple-polished, high-fidelity study reference PDF document
 */
export async function generateStudyReferencePdf(
  options: ReferencePdfOptions,
): Promise<GeneratedPdfResult> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 18
  const contentWidth = pageWidth - margin * 2

  const istTimestamp = formatISTDateTime(new Date())
  const istDateOnly = formatISTDateOnly(new Date())

  let currentY = margin

  // Color Palette (Apple Minimalist Monochrome + Deep Indigo Accents)
  const colors = {
    primary: [67, 56, 202] as [number, number, number], // Indigo 700
    dark: [15, 23, 42] as [number, number, number], // Slate 900
    body: [51, 65, 85] as [number, number, number], // Slate 700
    muted: [100, 116, 139] as [number, number, number], // Slate 500
    lightBg: [248, 250, 252] as [number, number, number], // Slate 50
    border: [226, 232, 240] as [number, number, number], // Slate 200
    accentPill: [238, 242, 255] as [number, number, number], // Indigo 50
  }

  // Helper to add a new page with header & footer
  const checkPageBreak = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - margin - 12) {
      doc.addPage()
      currentY = margin + 10
      drawHeaderBadge()
    }
  }

  const drawHeaderBadge = () => {
    // Subtle top running header
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...colors.muted)
    doc.text('FLUX ACADEMIC INTELLIGENCE · STUDY REFERENCE', margin, margin - 4)
    doc.text(istTimestamp, pageWidth - margin, margin - 4, { align: 'right' })

    doc.setDrawColor(...colors.border)
    doc.setLineWidth(0.3)
    doc.line(margin, margin - 1.5, pageWidth - margin, margin - 1.5)
  }

  // --- PAGE 1: TITLE & COVER HEADER ---
  drawHeaderBadge()
  currentY += 4

  // Brand Accent Pill
  doc.setFillColor(...colors.accentPill)
  doc.roundedRect(margin, currentY, 60, 6.5, 2, 2, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...colors.primary)
  doc.text('OFFICIAL REFERENCE GUIDE', margin + 3.5, currentY + 4.5)
  currentY += 12

  // Document Main Title
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(...colors.dark)
  const titleLines = doc.splitTextToSize(options.title || 'Study Reference Document', contentWidth)
  doc.text(titleLines, margin, currentY)
  currentY += titleLines.length * 8 + 2

  // Metadata Card (Rounded box with subtle border)
  const metaBoxY = currentY
  const metaBoxHeight = 22
  doc.setFillColor(...colors.lightBg)
  doc.setDrawColor(...colors.border)
  doc.setLineWidth(0.4)
  doc.roundedRect(margin, metaBoxY, contentWidth, metaBoxHeight, 3, 3, 'FD')

  // Metadata columns
  doc.setFontSize(8.5)
  doc.setTextColor(...colors.muted)
  doc.setFont('helvetica', 'bold')
  doc.text('GENERATED AT (IST):', margin + 5, metaBoxY + 6.5)
  doc.text('SOURCE DOCUMENT:', margin + 5, metaBoxY + 13.5)
  doc.text('VERIFICATION:', margin + contentWidth / 2 + 5, metaBoxY + 6.5)
  doc.text('STUDENT REF:', margin + contentWidth / 2 + 5, metaBoxY + 13.5)

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...colors.dark)
  doc.text(istTimestamp, margin + 42, metaBoxY + 6.5)
  const sourceName = options.sourceFilename || 'Uploaded Study PDF / Research Notes'
  doc.text(sourceName.length > 30 ? `${sourceName.slice(0, 30)}...` : sourceName, margin + 42, metaBoxY + 13.5)
  doc.text('Flux Gemini Multimodal AI', margin + contentWidth / 2 + 35, metaBoxY + 6.5)
  doc.text(options.userId || 'Aarav Mehta (Student)', margin + contentWidth / 2 + 35, metaBoxY + 13.5)

  currentY += metaBoxHeight + 10

  // --- SECTION: USER INQUIRY (IF PRESENT) ---
  if (options.userQuery && options.userQuery.trim()) {
    checkPageBreak(25)
    doc.setFillColor(241, 245, 249) // Slate 100
    doc.roundedRect(margin, currentY, contentWidth, 14, 2.5, 2.5, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...colors.primary)
    doc.text('RESEARCH FOCUS / INQUIRY:', margin + 4, currentY + 5)
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(9)
    doc.setTextColor(...colors.dark)
    const queryExcerpt = doc.splitTextToSize(options.userQuery, contentWidth - 8)
    doc.text(queryExcerpt.slice(0, 2), margin + 4, currentY + 10)
    currentY += 19
  }

  // --- SECTION: CORE TAKEAWAYS / EXECUTIVE SUMMARY ---
  const rawContent = options.assistantContent || ''
  const lines = rawContent.split('\n')

  // Extract bullets or takeaways if not passed directly
  let takeaways = options.keyTakeaways || []
  if (takeaways.length === 0) {
    takeaways = lines
      .filter((l) => l.trim().startsWith('* ') || l.trim().startsWith('- ') || /^\d+\.\s/.test(l.trim()))
      .map((l) => l.replace(/^(\*|-|\d+\.)\s*/, '').trim())
      .slice(0, 5)
  }

  if (takeaways.length > 0) {
    checkPageBreak(40)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(...colors.dark)
    doc.text('1. Executive Takeaways & Key Concepts', margin, currentY)
    currentY += 6

    for (const item of takeaways.slice(0, 4)) {
      checkPageBreak(12)
      doc.setFillColor(...colors.primary)
      doc.circle(margin + 2.5, currentY - 1, 1, 'F')

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.5)
      doc.setTextColor(...colors.body)
      const itemLines = doc.splitTextToSize(item, contentWidth - 8)
      doc.text(itemLines, margin + 6, currentY)
      currentY += itemLines.length * 4.8 + 2
    }
    currentY += 5
  }

  // --- SECTION: DETAILED EXPLANATION & ANALYSIS ---
  checkPageBreak(25)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(...colors.dark)
  doc.text('2. Comprehensive Study Analysis & Notes', margin, currentY)
  currentY += 7

  // Clean Markdown formatting for PDF output
  const cleanMarkdownForPdf = (text: string) => {
    return text
      .replace(/###\s*(.*)/g, '$1')
      .replace(/##\s*(.*)/g, '$1')
      .replace(/#\s*(.*)/g, '$1')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
  }

  let inCode = false
  let codeBuffer: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trimEnd()

    // Handle code/formula blocks
    if (rawLine.startsWith('```')) {
      if (inCode) {
        // End code block
        inCode = false
        if (codeBuffer.length > 0) {
          const codeBlockHeight = Math.min(codeBuffer.length * 4.2 + 6, 60)
          checkPageBreak(codeBlockHeight)
          doc.setFillColor(241, 245, 249)
          doc.setDrawColor(...colors.border)
          doc.roundedRect(margin, currentY, contentWidth, codeBlockHeight, 2, 2, 'FD')

          doc.setFont('courier', 'normal')
          doc.setFontSize(8)
          doc.setTextColor(30, 41, 59)
          let codeY = currentY + 4
          for (const cLine of codeBuffer.slice(0, 10)) {
            doc.text(cLine.slice(0, 75), margin + 4, codeY)
            codeY += 4.2
          }
          currentY += codeBlockHeight + 4
          codeBuffer = []
        }
      } else {
        inCode = true
        codeBuffer = []
      }
      continue
    }

    if (inCode) {
      codeBuffer.push(rawLine)
      continue
    }

    if (!rawLine.trim()) {
      currentY += 3
      continue
    }

    // Heading lines
    if (rawLine.startsWith('# ') || rawLine.startsWith('## ') || rawLine.startsWith('### ')) {
      checkPageBreak(12)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(...colors.primary)
      const headingText = cleanMarkdownForPdf(rawLine)
      doc.text(headingText, margin, currentY)
      currentY += 6
      continue
    }

    // Regular text paragraph
    checkPageBreak(10)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...colors.body)
    const sanitized = cleanMarkdownForPdf(rawLine)
    const pLines = doc.splitTextToSize(sanitized, contentWidth)
    doc.text(pLines, margin, currentY)
    currentY += pLines.length * 4.4 + 1.5
  }

  // --- SECTION: CITATIONS & STUDY TIPS ---
  if (options.sources && options.sources.length > 0) {
    checkPageBreak(25)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10.5)
    doc.setTextColor(...colors.dark)
    doc.text('3. Verified Grounding & Academic Citations', margin, currentY)
    currentY += 5

    for (const src of options.sources) {
      checkPageBreak(8)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...colors.primary)
      doc.text(`• ${src}`, margin + 3, currentY)
      currentY += 4.5
    }
  }

  // --- FOOTER ON ALL PAGES ---
  const totalPages = doc.getNumberOfPages()
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p)
    doc.setDrawColor(...colors.border)
    doc.setLineWidth(0.3)
    doc.line(margin, pageHeight - margin + 4, pageWidth - margin, pageHeight - margin + 4)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...colors.muted)
    doc.text('FLUX AI Academic Vault · Indian Standard Time (IST)', margin, pageHeight - margin + 8.5)
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - margin + 8.5, { align: 'right' })
  }

  // Generate artifacts
  const pdfBlob = doc.output('blob')
  const dataUrl = doc.output('datauristring')
  const cleanTitle = (options.title || 'Study_Reference')
    .replace(/[^a-zA-Z0-9]/g, '_')
    .slice(0, 35)
  const fileName = `Flux_Reference_${cleanTitle}_${istDateOnly.replace(/\s+/g, '_')}.pdf`

  return {
    blob: pdfBlob,
    dataUrl,
    fileName,
    sizeBytes: pdfBlob.size,
    pageCount: totalPages,
    createdAtIst: istTimestamp,
  }
}
