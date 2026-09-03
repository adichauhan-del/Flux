import { useState, useEffect } from 'react'
import {
  X,
  FileText,
  Image as ImageIcon,
  Sparkles,
  RefreshCw,
  BookmarkPlus,
  MessageSquare,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  ExternalLink,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { api, type SubjectFileItem } from '../../lib/apiClient'
import { cn } from '../../lib/utils'
import { useTheme } from '../../context/useTheme'

export interface FilePreviewAnalysisModalProps {
  isOpen: boolean
  file: SubjectFileItem | null
  subjectName: string
  onClose: () => void
  onFileUpdated: (file: SubjectFileItem) => void
  onAskFlux: (contextPrompt: string) => void
  addToast: (title: string, desc: string, type?: 'info' | 'success' | 'warning') => void
}

export function FilePreviewAnalysisModal({
  isOpen,
  file,
  subjectName,
  onClose,
  onFileUpdated,
  onAskFlux,
  addToast,
}: FilePreviewAnalysisModalProps) {
  const { personality } = useTheme()
  const [analyzing, setAnalyzing] = useState(false)
  const [converting, setConverting] = useState(false)
  const [convertedNoteId, setConvertedNoteId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Auto-analyze on open if not already cached
  useEffect(() => {
    if (!isOpen || !file) return
    setError(null)
    setConvertedNoteId(null)

    if (!file.aiSummary || !file.aiExplanation) {
      handleAnalyze(false)
    }
  }, [isOpen, file?.id])

  if (!isOpen || !file) return null

  const handleAnalyze = async (forceReanalyze = false) => {
    if (!file) return
    setAnalyzing(true)
    setError(null)

    try {
      const res = await api.analyzeSubjectFile(file.id, forceReanalyze)
      const updated: SubjectFileItem = {
        ...file,
        aiSummary: res.aiSummary,
        aiExplanation: res.aiExplanation,
      }
      onFileUpdated(updated)
      if (forceReanalyze) {
        addToast('Analysis Refreshed', 'Generated a fresh Gemini AI explanation for this file.', 'success')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to analyze file with Gemini')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleTurnIntoSmartNote = async () => {
    if (!file || !file.aiExplanation) return
    setConverting(true)

    try {
      const cleanTitle = file.fileName.replace(/\.[^/.]+$/, '')
      const note = await api.createNote({
        title: `Study Note: ${cleanTitle}`,
        subjectId: file.subjectId,
        chapter: file.chapterName || 'General',
        summary: file.aiSummary || `AI-synthesized note from ${file.fileName}.`,
        content: file.aiExplanation,
        tags: ['file-import', file.fileType.toLowerCase(), subjectName],
        duration: `${Math.max(2, Math.round(file.aiExplanation.split(/\s+/).length / 200))} min read`,
      })

      setConvertedNoteId(note.id)
      addToast(
        'Smart Note Created!',
        `"${note.title}" was saved to your Smart Notes library.`,
        'success',
      )
    } catch (err: any) {
      addToast('Error', err.message || 'Failed to create smart note', 'warning')
    } finally {
      setConverting(false)
    }
  }

  const handleAskAboutFile = () => {
    if (!file) return
    const contextPrompt = `I am studying the document "${file.fileName}" in course "${subjectName}".
Summary: ${file.aiSummary || 'Attached study material'}

Key content highlights:
${(file.aiExplanation || '').slice(0, 1500)}

Could you explain more about this document and help me understand the core concepts?`

    onAskFlux(contextPrompt)
  }

  const isPdf = file.fileType === 'PDF' || file.fileName.toLowerCase().endsWith('.pdf')
  const isImage = file.fileType === 'IMAGE' || ['png', 'jpg', 'jpeg', 'webp'].includes(file.fileName.split('.').pop()?.toLowerCase() || '')
  const rawFileUrl = `/api/files/${file.id}/raw`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-2 sm:p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full max-w-7xl h-[92vh] max-h-[920px] rounded-3xl border border-white/20 bg-slate-900 shadow-2xl overflow-hidden text-white">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-slate-950/60 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              {isPdf ? <FileText size={18} /> : isImage ? <ImageIcon size={18} /> : <BookOpen size={18} />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">{file.fileName}</h3>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  {file.fileType}
                </span>
                {file.chapterName && (
                  <span className="hidden sm:inline-flex rounded-md bg-indigo-500/15 border border-indigo-400/25 px-2 py-0.5 text-[10px] font-semibold text-indigo-200 truncate">
                    {file.chapterName}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {subjectName} • {(file.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB • Uploaded{' '}
                {new Date(file.uploadedAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={rawFileUrl}
              download={file.fileName}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition"
              title="Download original file"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body: Split Preview + AI Explanation */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] flex-1 min-h-0 overflow-hidden bg-slate-950/30">
          {/* LEFT SIDE: File Preview */}
          <div className="flex flex-col border-b lg:border-b-0 lg:border-r border-white/10 bg-black/40 min-h-[280px] lg:min-h-0 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 text-[11px] font-semibold text-slate-400">
              <span>File Viewer</span>
              <a
                href={rawFileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline"
              >
                <span>Open in new tab</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <div className="flex-1 min-h-0 overflow-auto p-2 sm:p-4 flex items-center justify-center">
              {isPdf ? (
                <iframe
                  src={`${rawFileUrl}#toolbar=1`}
                  className="w-full h-full min-h-[350px] rounded-2xl border border-white/10 bg-white shadow-lg"
                  title={file.fileName}
                />
              ) : isImage ? (
                <div className="flex items-center justify-center h-full w-full p-2">
                  <img
                    src={rawFileUrl}
                    alt={file.fileName}
                    className="max-h-[600px] w-auto max-w-full object-contain rounded-2xl shadow-2xl border border-white/10"
                  />
                </div>
              ) : (
                <div className="rounded-3xl border border-white/10 bg-white/5 p-8 text-center max-w-md">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-400 mb-4">
                    <FileText size={28} />
                  </div>
                  <h4 className="text-base font-bold text-white">{file.fileName}</h4>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                    This document format ({file.fileType}) can be reviewed through the AI Explanation panel on the right, or downloaded for local editing.
                  </p>
                  <a
                    href={rawFileUrl}
                    download={file.fileName}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
                  >
                    <Download size={14} />
                    <span>Download File</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDE: AI Explanation Panel */}
          <div className="flex flex-col flex-1 min-h-0 bg-slate-900/90 backdrop-blur-xl">
            {/* AI Panel Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shadow-xs text-white">
                  <Sparkles size={14} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <span>Gemini AI Explanation</span>
                    {personality && (
                      <span className="rounded-full bg-indigo-500/20 px-2 py-0.2 text-[9px] font-medium text-indigo-300 capitalize">
                        {personality} tone
                      </span>
                    )}
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAnalyze(true)}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition disabled:opacity-50 cursor-pointer"
                  title="Re-analyze with Gemini"
                >
                  <RefreshCw size={12} className={cn(analyzing && 'animate-spin')} />
                  <span>{analyzing ? 'Thinking...' : 'Re-analyze'}</span>
                </button>
              </div>
            </div>

            {/* Error Message if any */}
            {error && (
              <div className="m-4 rounded-2xl border border-rose-500/30 bg-rose-500/15 p-3.5 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-400 mt-0.5" />
                <div className="flex-1">
                  <div>{error}</div>
                  <button
                    type="button"
                    onClick={() => handleAnalyze(true)}
                    className="mt-2 inline-flex items-center gap-1 font-bold text-rose-300 underline hover:text-rose-100"
                  >
                    Retry Analysis
                  </button>
                </div>
              </div>
            )}

            {/* AI Explanation Content Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
              {analyzing ? (
                <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center p-6">
                  <div className="relative">
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 animate-pulse">
                      <Sparkles size={26} className="text-white" />
                    </div>
                    <div className="absolute -inset-1 rounded-2xl bg-indigo-500/20 blur-sm -z-1 animate-ping" />
                  </div>
                  <h4 className="mt-4 text-sm font-bold text-white">Analyzing your file with Gemini AI...</h4>
                  <p className="mt-1 text-xs text-indigo-200/70 max-w-xs leading-relaxed">
                    Extracting key academic concepts, clarifying diagrams, and preparing concise study insights in your {personality} tone.
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
                    <Loader2 size={13} className="animate-spin text-indigo-400" />
                    <span>Processing multimodal input</span>
                  </div>
                </div>
              ) : file.aiExplanation ? (
                <div className="space-y-4">
                  {/* Summary Card */}
                  {file.aiSummary && (
                    <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/40 via-slate-900/50 to-violet-950/30 p-4 backdrop-blur-md">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300 mb-1.5">
                        <Sparkles size={13} />
                        <span>Executive Summary</span>
                      </div>
                      <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed">
                        {file.aiSummary}
                      </p>
                    </div>
                  )}

                  {/* Markdown Explanation */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 text-slate-200 text-xs sm:text-sm leading-relaxed backdrop-blur-md">
                    <ReactMarkdown
                      components={{
                        h1: ({ children }) => (
                          <h1 className="text-lg sm:text-xl font-extrabold text-white border-b border-white/10 pb-2.5 mt-5 mb-3 first:mt-0">
                            {children}
                          </h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="text-base sm:text-lg font-bold text-white mt-5 mb-2 flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                            <span>{children}</span>
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-indigo-400 mt-4 mb-1.5">
                            {children}
                          </h3>
                        ),
                        p: ({ children }) => <p className="leading-relaxed my-2 text-slate-300">{children}</p>,
                        ul: ({ children }) => (
                          <ul className="list-disc list-inside space-y-1 my-2 text-slate-300 pl-1">{children}</ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal list-inside space-y-1 my-2 text-slate-300 pl-1">{children}</ol>
                        ),
                        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                        strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                        blockquote: ({ children }) => (
                          <blockquote className="border-l-3 border-indigo-400 bg-indigo-500/10 p-3 rounded-r-xl my-3 text-indigo-200 italic">
                            {children}
                          </blockquote>
                        ),
                        code: ({ children }) => (
                          <code className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-indigo-300">
                            {children}
                          </code>
                        ),
                        hr: () => <hr className="my-4 border-white/10" />,
                      }}
                    >
                      {file.aiExplanation}
                    </ReactMarkdown>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-xs text-slate-400">No explanation available yet.</p>
                  <button
                    type="button"
                    onClick={() => handleAnalyze(true)}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    <Sparkles size={14} />
                    <span>Generate AI Explanation</span>
                  </button>
                </div>
              )}
            </div>

            {/* AI Panel Bottom Action Toolbar */}
            <div className="px-5 py-4 border-t border-white/10 bg-slate-950/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAskAboutFile}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-600/20 px-3.5 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-600/30 hover:border-indigo-400/50 active:scale-95 transition cursor-pointer"
                >
                  <MessageSquare size={14} className="text-indigo-400" />
                  <span>Ask about this file</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {convertedNoteId ? (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 px-3.5 py-2 text-xs font-bold text-emerald-300">
                    <CheckCircle2 size={14} />
                    <span>Saved to Smart Notes</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleTurnIntoSmartNote}
                    disabled={converting || !file.aiExplanation || analyzing}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/20 hover:brightness-110 active:scale-95 transition disabled:opacity-50 cursor-pointer"
                  >
                    {converting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Saving Note...</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus size={14} />
                        <span>Turn into Smart Note</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
