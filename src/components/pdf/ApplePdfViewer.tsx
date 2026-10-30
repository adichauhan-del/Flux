import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Download,
  Maximize2,
  Minimize2,
  Moon,
  Printer,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Flame,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { ISTClockBadge } from '../common/ISTClockBadge'

export type ReadingMode = 'light' | 'dark' | 'truetone'

export interface ApplePdfViewerProps {
  isOpen: boolean
  onClose: () => void
  pdfUrl: string // Blob URL, Data URL, or remote file URL
  title?: string
  sourceFilename?: string
  createdAtIst?: string
  onDownload?: () => void
}

export function ApplePdfViewer({
  isOpen,
  onClose,
  pdfUrl,
  title = 'Study Reference PDF',
  sourceFilename,
  createdAtIst,
  onDownload,
}: ApplePdfViewerProps) {
  const [readingMode, setReadingMode] = useState<ReadingMode>('light')
  const [zoom, setZoom] = useState<number>(100)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const viewerContainerRef = useRef<HTMLDivElement>(null)

  // Sync ESC key to close
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Fullscreen toggle
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (viewerContainerRef.current?.requestFullscreen) {
          await viewerContainerRef.current.requestFullscreen()
          setIsFullscreen(true)
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen()
          setIsFullscreen(false)
        }
      }
    } catch (err) {
      console.warn('Fullscreen request failed:', err)
    }
  }

  // Listen for native fullscreen change
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  // Download handler
  const handleDownload = () => {
    if (onDownload) {
      onDownload()
      return
    }
    const a = document.createElement('a')
    a.href = pdfUrl
    a.download = `${title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  // Print handler
  const handlePrint = () => {
    const printWindow = window.open(pdfUrl, '_blank')
    if (printWindow) {
      printWindow.focus()
      printWindow.print()
    }
  }

  if (!isOpen) return null

  // Reading mode styles
  const getContainerBg = () => {
    switch (readingMode) {
      case 'dark':
        return 'bg-[#0B0F19]' // Apple OLED Midnight
      case 'truetone':
        return 'bg-[#F4EDE2]' // Apple True Tone Warm Paper
      case 'light':
      default:
        return 'bg-[#F8F9FA]' // Apple Polished Warm White
    }
  }

  const getPdfFilterClass = () => {
    switch (readingMode) {
      case 'dark':
        return 'invert-[0.92] hue-rotate-180 brightness-90 contrast-110'
      case 'truetone':
        return 'sepia-[0.35] brightness-[0.98] contrast-[0.96]'
      case 'light':
      default:
        return ''
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        ref={viewerContainerRef}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className={cn(
          'fixed inset-0 z-[100] flex flex-col transition-colors duration-300 select-none',
          getContainerBg(),
        )}
      >
        {/* Apple macOS Frosted Glass Floating Capsule Toolbar */}
        <header className="relative z-20 flex items-center justify-between px-4 py-3 sm:px-6 backdrop-blur-2xl border-b border-black/5 dark:border-white/10 bg-white/70 dark:bg-slate-900/80 shadow-xs">
          {/* Left: Window Controls & Title */}
          <div className="flex items-center gap-3 min-w-0">
            {/* macOS Red/Yellow/Green Traffic Lights */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onClose}
                title="Close Viewer (Esc)"
                className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FF5F56] hover:brightness-90 transition shadow-2xs"
              >
                <X size={8} className="text-black/60 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                title="Toggle Fullscreen"
                className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FFBD2E] hover:brightness-90 transition shadow-2xs"
              >
                <Maximize2 size={8} className="text-black/60 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
              <div
                title="Apple Polish Mode Active"
                className="h-3.5 w-3.5 rounded-full bg-[#27C93F] shadow-2xs"
              />
            </div>

            <div className="h-4 w-[1px] bg-slate-300/80 dark:bg-slate-700 mx-1 hidden sm:block" />

            {/* Document Title & Reference Metadata */}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xs sm:text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-md">
                  {title}
                </h2>
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  <Sparkles size={10} />
                  Apple Polish
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[240px] sm:max-w-sm">
                {sourceFilename ? `Source: ${sourceFilename} · ` : ''}
                {createdAtIst ? `Recorded at ${createdAtIst}` : 'Verified Reference'}
              </p>
            </div>
          </div>

          {/* Center: Reading Mode Segmented Pill Switcher */}
          <div className="hidden lg:flex items-center p-1 rounded-full border border-slate-200/80 dark:border-white/15 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-md shadow-inner">
            <button
              type="button"
              onClick={() => setReadingMode('light')}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200',
                readingMode === 'light'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              <Sun size={13} className="text-amber-500" />
              <span>Paper</span>
            </button>

            <button
              type="button"
              onClick={() => setReadingMode('dark')}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200',
                readingMode === 'dark'
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              <Moon size={13} className="text-indigo-400" />
              <span>Midnight</span>
            </button>

            <button
              type="button"
              onClick={() => setReadingMode('truetone')}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200',
                readingMode === 'truetone'
                  ? 'bg-[#EBDBC6] text-amber-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              <Flame size={13} className="text-amber-600" />
              <span>True Tone</span>
            </button>
          </div>

          {/* Right: Live IST Clock + Zoom & Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Live IST Clock Badge */}
            <div className="hidden xl:block">
              <ISTClockBadge compact />
            </div>

            {/* Mobile/Tablet Reading Mode Toggle Button */}
            <div className="flex lg:hidden items-center">
              <button
                type="button"
                onClick={() => {
                  setReadingMode((prev) =>
                    prev === 'light' ? 'dark' : prev === 'dark' ? 'truetone' : 'light',
                  )
                }}
                title={`Current: ${readingMode.toUpperCase()} mode. Tap to toggle.`}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs"
              >
                {readingMode === 'light' ? (
                  <Sun size={15} className="text-amber-500" />
                ) : readingMode === 'dark' ? (
                  <Moon size={15} className="text-indigo-400" />
                ) : (
                  <Flame size={15} className="text-amber-600" />
                )}
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="hidden sm:flex items-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800 p-0.5 shadow-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(z - 15, 60))}
                title="Zoom Out"
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                title="Reset Zoom"
                className="px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(z + 15, 180))}
                title="Zoom In"
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                <ZoomIn size={14} />
              </button>
            </div>

            {/* Download Button */}
            <button
              type="button"
              onClick={handleDownload}
              title="Download Reference PDF"
              className="flex h-8 items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-800 px-2.5 sm:px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:border-indigo-300 hover:text-indigo-600 dark:hover:text-white transition"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Download</span>
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              title="Print Reference Document"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs hover:border-indigo-300 hover:text-indigo-600 dark:hover:text-white transition"
            >
              <Printer size={14} />
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs hover:border-indigo-300 hover:text-indigo-600 dark:hover:text-white transition"
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>

            {/* Close Cross Button */}
            <button
              type="button"
              onClick={onClose}
              title="Close Viewer"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm hover:scale-105 active:scale-95 transition"
            >
              <X size={15} />
            </button>
          </div>
        </header>

        {/* PDF Reading Canvas Stage */}
        <div className="relative flex-1 overflow-auto p-2 sm:p-6 flex items-center justify-center">
          <motion.div
            layout
            style={{
              width: `${zoom}%`,
              maxWidth: zoom <= 100 ? '920px' : '100%',
              height: '100%',
            }}
            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
            className={cn(
              'relative h-full w-full rounded-2xl shadow-2xl transition-all duration-300 overflow-hidden ring-1 ring-black/5 dark:ring-white/10',
              getPdfFilterClass(),
            )}
          >
            {/* Embedded PDF Object */}
            <object
              data={`${pdfUrl}#toolbar=0&navpanes=0&view=FitH`}
              type="application/pdf"
              className="h-full w-full rounded-2xl bg-white"
            >
              {/* Fallback iframe */}
              <iframe
                src={`${pdfUrl}#toolbar=0`}
                title={title}
                className="h-full w-full rounded-2xl border-none"
              >
                <div className="p-8 text-center text-slate-700">
                  <p>Your browser could not preview this PDF directly.</p>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    Download PDF Reference
                  </button>
                </div>
              </iframe>
            </object>
          </motion.div>
        </div>

        {/* Ambient Bottom Reading Status Bar */}
        <footer className="flex items-center justify-between px-4 py-2 border-t border-black/5 dark:border-white/10 backdrop-blur-xl bg-white/60 dark:bg-slate-900/60 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>
              Eye Comfort Mode: <strong>{readingMode === 'truetone' ? 'True Tone (Blue-light Shield)' : readingMode === 'dark' ? 'Midnight OLED' : 'Paper Soft White'}</strong>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>Zoom: {zoom}%</span>
            <span>·</span>
            <span>Press <strong>Esc</strong> to exit</span>
          </div>
        </footer>
      </motion.div>
    </AnimatePresence>
  )
}
