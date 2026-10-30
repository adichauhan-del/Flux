import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Clock,
  Download,
  Eye,
  FileText,
  FolderLock,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { api, type FluxVaultItem } from '../../lib/apiClient'
import { ISTClockBadge } from '../common/ISTClockBadge'
import { cn } from '../../lib/utils'

export interface FluxVaultDrawerProps {
  isOpen: boolean
  onClose: () => void
  onOpenPdf: (item: FluxVaultItem) => void
}

export function FluxVaultDrawer({ isOpen, onClose, onOpenPdf }: FluxVaultDrawerProps) {
  const [items, setItems] = useState<FluxVaultItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadItems = async () => {
    try {
      setIsLoading(true)
      const data = await api.getFluxVaultItems()
      setItems(data)
    } catch (err) {
      console.warn('Failed to load vault items:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!isOpen) return
    let active = true
    api
      .getFluxVaultItems()
      .then((data) => {
        if (active) setItems(data)
      })
      .catch((err) => {
        console.warn('Failed to load vault items:', err)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [isOpen])

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      setDeletingId(id)
      await api.deleteFluxVaultItem(id)
      setItems((prev) => prev.filter((i) => i.id !== id))
    } catch (err) {
      console.warn('Failed to delete vault item:', err)
    } finally {
      setDeletingId(null)
    }
  }

  const handleDownload = (item: FluxVaultItem, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!item.pdfDataUrl) return
    const a = document.createElement('a')
    a.href = item.pdfDataUrl
    a.download = `${item.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const filteredItems = items.filter((item) => {
    const q = searchQuery.toLowerCase()
    return (
      item.title.toLowerCase().includes(q) ||
      (item.sourceFilename && item.sourceFilename.toLowerCase().includes(q)) ||
      (item.summary && item.summary.toLowerCase().includes(q))
    )
  })

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 400, damping: 35 }}
          className="relative flex h-full w-full max-w-md flex-col border-l border-slate-200/90 bg-white/95 backdrop-blur-2xl shadow-2xl dark:border-white/10 dark:bg-slate-900/95"
        >
          {/* Header */}
          <header className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-violet-700 text-white shadow-md shadow-indigo-500/20">
                <FolderLock size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Flux Reference Vault</h3>
                  <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2 py-0.2 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                    {items.length} {items.length === 1 ? 'Doc' : 'Docs'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Persistent study PDFs & reference vault
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={loadItems}
                title="Refresh Vault"
                className={cn(
                  'rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition',
                  isLoading && 'animate-spin text-indigo-600',
                )}
              >
                <RefreshCw size={15} />
              </button>
              <button
                type="button"
                onClick={onClose}
                title="Close Vault"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {/* Subheader with live IST time */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-slate-800/40 px-5 py-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Indian Standard Time (IST)
            </span>
            <ISTClockBadge compact />
          </div>

          {/* Search bar */}
          <div className="p-4 border-b border-slate-100 dark:border-white/5">
            <div className="relative flex items-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs focus-within:border-indigo-400 focus-within:bg-white dark:focus-within:bg-slate-800 transition">
              <Search size={14} className="text-slate-400 shrink-0 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reference PDFs, notes, or topics..."
                className="w-full bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="rounded-full p-0.5 text-slate-400 hover:text-slate-600"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Documents List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {isLoading && items.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">
                <RefreshCw size={24} className="mx-auto mb-3 animate-spin text-indigo-500" />
                <span>Loading reference documents...</span>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-16 text-center px-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-3 border border-indigo-100 dark:border-indigo-900/60">
                  <FileText size={26} />
                </div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {searchQuery ? 'No matching references' : 'No saved reference PDFs yet'}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  When you upload a PDF or ask questions in Ask Flux, click <strong>"Generate Reference PDF"</strong> to save high-yield study documents here.
                </p>
              </div>
            ) : (
              filteredItems.map((item) => (
                <motion.div
                  key={item.id}
                  whileHover={{ y: -2 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                  onClick={() => onOpenPdf(item)}
                  className="group relative cursor-pointer rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-slate-800/80 p-3.5 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-md transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-200/60 dark:border-rose-800/50 shadow-2xs group-hover:scale-105 transition-transform">
                      <FileText size={20} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {item.title}
                      </h4>

                      {item.sourceFilename && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          Ref: {item.sourceFilename}
                        </p>
                      )}

                      {/* IST Date & Time Pill */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-700/80 px-1.5 py-0.5 font-mono font-medium text-slate-700 dark:text-slate-200">
                          <Clock size={10} className="text-indigo-500" />
                          {item.createdAtIst || 'Recorded in IST'}
                        </span>

                        {item.sizeBytes > 0 && (
                          <span className="text-slate-400">
                            {(item.sizeBytes / 1024).toFixed(0)} KB
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-2">
                    <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                      <Eye size={12} />
                      <span>Read Full Screen</span>
                    </span>

                    <div className="flex items-center gap-1">
                      {item.pdfDataUrl && (
                        <button
                          type="button"
                          onClick={(e) => handleDownload(item, e)}
                          title="Download PDF"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-white transition"
                        >
                          <Download size={13} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => handleDelete(item.id, e)}
                        disabled={deletingId === item.id}
                        title="Delete Document"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {/* Footer Info */}
          <footer className="border-t border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 p-3 text-center text-[11px] text-slate-400">
            <span>All references are permanently saved with Indian Standard Time (IST)</span>
          </footer>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
