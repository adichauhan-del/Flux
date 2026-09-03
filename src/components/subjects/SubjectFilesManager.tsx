import { useState, useEffect, useRef, type FormEvent, type DragEvent } from 'react'
import {
  FileText,
  Image as ImageIcon,
  UploadCloud,
  Search,
  Trash2,
  Sparkles,
  Download,
  Plus,
  Loader2,
  AlertCircle,
  FolderOpen,
  Grid,
  List as ListIcon,
  X,
  FileCode,
  Tag,
} from 'lucide-react'
import { api, type SubjectFileItem } from '../../lib/apiClient'
import { FilePreviewAnalysisModal } from './FilePreviewAnalysisModal'
import { cn } from '../../lib/utils'

export interface SubjectFilesManagerProps {
  subjectId: string
  subjectName: string
  chapters: Array<{ id: string; title: string }>
  onAskFlux: (contextPrompt: string) => void
  addToast: (title: string, desc: string, type?: 'info' | 'success' | 'warning') => void
}

export function SubjectFilesManager({
  subjectId,
  subjectName,
  chapters,
  onAskFlux,
  addToast,
}: SubjectFilesManagerProps) {
  const [files, setFiles] = useState<SubjectFileItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedChapter, setSelectedChapter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'type' | 'size'>('recent')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  // Upload Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadChapterId, setUploadChapterId] = useState<string>('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  // File Preview / Analysis Modal State
  const [activeFile, setActiveFile] = useState<SubjectFileItem | null>(null)

  // Delete Confirmation State
  const [deletingFile, setDeletingFile] = useState<SubjectFileItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchFiles = async () => {
    try {
      setLoading(true)
      const data = await api.getSubjectFiles(subjectId, {
        chapterId: selectedChapter,
        q: searchQuery,
        sortBy,
      })
      setFiles(data)
    } catch (err: any) {
      console.warn('Failed to load subject files:', err)
      addToast('Error', 'Failed to load files library', 'warning')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFiles()
  }, [subjectId, selectedChapter, sortBy])

  // Filter files by search term client-side as well for instant responsiveness
  const filteredFiles = files.filter((f) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      f.fileName.toLowerCase().includes(q) ||
      (f.chapterName && f.chapterName.toLowerCase().includes(q)) ||
      (f.aiSummary && f.aiSummary.toLowerCase().includes(q))
    )
  })

  // Handle Drag and Drop
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0])
    }
  }

  const handleFileSelected = (file: File) => {
    setUploadError(null)
    const MAX_SIZE = 20 * 1024 * 1024 // 20MB
    if (file.size > MAX_SIZE) {
      setUploadError(`File exceeds the 20MB maximum size limit (${(file.size / (1024 * 1024)).toFixed(1)}MB).`)
      return
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    const allowed = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'docx', 'doc', 'txt']
    if (!allowed.includes(ext)) {
      setUploadError('Unsupported file type. Please upload a PDF, image (JPG/PNG), DOCX, or TXT file.')
      return
    }

    setSelectedFile(file)
    setUploadModalOpen(true)
  }

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedFile) return

    setUploading(true)
    setUploadError(null)

    try {
      const created = await api.uploadSubjectFile(
        subjectId,
        selectedFile,
        uploadChapterId || null,
      )

      setFiles((prev) => [created, ...prev])
      setSelectedFile(null)
      setUploadChapterId('')
      setUploadModalOpen(false)
      addToast('File Uploaded', `"${created.fileName}" added to ${subjectName}.`, 'success')

      // Automatically open preview & AI explanation for convenience
      setActiveFile(created)
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteFile = async () => {
    if (!deletingFile) return
    setIsDeleting(true)

    try {
      await api.deleteSubjectFile(deletingFile.id)
      setFiles((prev) => prev.filter((f) => f.id !== deletingFile.id))
      addToast('File Deleted', `Removed "${deletingFile.fileName}" from storage.`, 'info')
      setDeletingFile(null)
      if (activeFile?.id === deletingFile.id) {
        setActiveFile(null)
      }
    } catch (err: any) {
      addToast('Delete Failed', err.message || 'Could not delete file', 'warning')
    } finally {
      setIsDeleting(false)
    }
  }

  const getBadgeColor = (type: string) => {
    switch (type.toUpperCase()) {
      case 'PDF':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      case 'IMAGE':
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
      case 'DOCX':
      case 'DOC':
        return 'bg-blue-500/15 text-blue-300 border-blue-500/30'
      default:
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30'
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Controls & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files, notes, summaries..."
            className="w-full rounded-xl border border-slate-200/90 bg-slate-50/50 py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none transition"
          />
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Chapter Filter */}
          <select
            value={selectedChapter}
            onChange={(e) => setSelectedChapter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="all">All Chapters</option>
            <option value="unassigned">General / Course-Level</option>
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.title}
              </option>
            ))}
          </select>

          {/* Sort Filter */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="recent">Newest First</option>
            <option value="name">Name (A-Z)</option>
            <option value="type">File Type</option>
            <option value="size">File Size</option>
          </select>

          {/* Grid / List View Toggle */}
          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200/60">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded-lg p-1.5 transition cursor-pointer',
                viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              )}
              title="Grid View"
            >
              <Grid size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'rounded-lg p-1.5 transition cursor-pointer',
                viewMode === 'list' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              )}
              title="List View"
            >
              <ListIcon size={14} />
            </button>
          </div>

          {/* Upload Button */}
          <button
            type="button"
            onClick={() => {
              setUploadError(null)
              setSelectedFile(null)
              setUploadModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Plus size={15} />
            <span>Upload Material</span>
          </button>
        </div>
      </div>

      {/* Quick Drag & Drop Banner */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative rounded-2xl border-2 border-dashed p-4 text-center transition duration-200',
          isDragOver
            ? 'border-indigo-500 bg-indigo-50/70 scale-[1.01]'
            : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50/90'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.doc,.txt"
          onChange={(e) => {
            if (e.target.files?.[0]) handleFileSelected(e.target.files[0])
          }}
          className="hidden"
        />
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <UploadCloud size={20} />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-slate-800">
              Drag & drop lecture slides, handwritten notes photos, or syllabus PDFs here
            </div>
            <div className="text-[11px] text-slate-500">
              Supports PDF, JPG, PNG, DOCX, TXT up to 20MB • Click anywhere to browse files
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="sm:ml-auto rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Browse files
          </button>
        </div>
      </div>

      {/* File List / Grid Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 size={28} className="animate-spin text-indigo-600 mb-2" />
          <p className="text-xs font-medium text-slate-500">Loading your subject library...</p>
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-3">
            <FolderOpen size={28} />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {searchQuery ? 'No Matching Files Found' : 'No Study Files Uploaded Yet'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {searchQuery
              ? `No files found matching "${searchQuery}". Try clearing search filters.`
              : `Store your raw lecture slides, textbook excerpts, and photographed study notes here. Gemini will auto-explain and summarize them on open.`}
          </p>
          <button
            type="button"
            onClick={() => {
              setUploadError(null)
              setSelectedFile(null)
              setUploadModalOpen(true)
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-sm transition cursor-pointer"
          >
            <UploadCloud size={15} />
            <span>Upload Your First File</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredFiles.map((file) => {
            const isPdf = file.fileType === 'PDF' || file.fileName.toLowerCase().endsWith('.pdf')
            const isImage = file.fileType === 'IMAGE' || ['png', 'jpg', 'jpeg', 'webp'].includes(file.fileName.split('.').pop()?.toLowerCase() || '')

            return (
              <div
                key={file.id}
                onClick={() => setActiveFile(file)}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition duration-200 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md cursor-pointer overflow-hidden"
              >
                {/* Thumbnail / Header Area */}
                <div>
                  <div className="relative mb-3 flex h-36 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-50 border border-slate-100">
                    {isImage && file.thumbnailPath ? (
                      <img
                        src={file.thumbnailPath}
                        alt={file.fileName}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : isImage ? (
                      <img
                        src={`/api/files/${file.id}/raw`}
                        alt={file.fileName}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : isPdf ? (
                      <div className="flex flex-col items-center justify-center text-rose-500">
                        <FileText size={40} className="stroke-[1.5]" />
                        <span className="mt-1.5 text-[10px] font-extrabold uppercase tracking-widest text-rose-600">
                          PDF Document
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-indigo-500">
                        <FileCode size={40} className="stroke-[1.5]" />
                        <span className="mt-1.5 text-[10px] font-extrabold uppercase tracking-widest text-indigo-600">
                          {file.fileType}
                        </span>
                      </div>
                    )}

                    {/* Type Badge */}
                    <div className="absolute top-2 left-2">
                      <span
                        className={cn(
                          'rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border backdrop-blur-md',
                          getBadgeColor(file.fileType)
                        )}
                      >
                        {file.fileType}
                      </span>
                    </div>

                    {/* AI Status Badge */}
                    <div className="absolute bottom-2 right-2">
                      {file.aiExplanation ? (
                        <span className="flex items-center gap-1 rounded-md bg-slate-950/70 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-bold text-indigo-300 backdrop-blur-md">
                          <Sparkles size={11} className="text-indigo-400" />
                          <span>AI Analyzed</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 rounded-md bg-slate-900/60 border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-slate-300 backdrop-blur-md">
                          <span>Click to Analyze</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* File Name & Chapter */}
                  <h4
                    className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition"
                    title={file.fileName}
                  >
                    {file.fileName}
                  </h4>

                  {file.chapterName ? (
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-indigo-600 font-medium">
                      <Tag size={10} />
                      <span className="truncate">{file.chapterName}</span>
                    </div>
                  ) : (
                    <div className="mt-1 text-[11px] text-slate-400">General Course Material</div>
                  )}

                  {file.aiSummary && (
                    <p className="mt-2 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {file.aiSummary}
                    </p>
                  )}
                </div>

                {/* Footer Info & Actions */}
                <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-slate-100 text-[11px] text-slate-400">
                  <span>{(file.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeletingFile(file)
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Delete file"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4">Chapter Tag</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Uploaded</th>
                  <th className="py-3 px-4">AI Analysis</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFiles.map((file) => (
                  <tr
                    key={file.id}
                    onClick={() => setActiveFile(file)}
                    className="hover:bg-indigo-50/30 transition cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          {file.fileType === 'IMAGE' ? (
                            <ImageIcon size={14} />
                          ) : (
                            <FileText size={14} />
                          )}
                        </div>
                        <span className="font-bold text-slate-900 truncate max-w-[220px]">
                          {file.fileName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {file.chapterName ? (
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                          {file.chapterName}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          'rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase border',
                          getBadgeColor(file.fileType)
                        )}
                      >
                        {file.fileType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {(file.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(file.uploadedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {file.aiExplanation ? (
                        <span className="inline-flex items-center gap-1 font-bold text-indigo-600">
                          <Sparkles size={12} />
                          <span>Analyzed</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">Not analyzed</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <a
                          href={`/api/files/${file.id}/raw`}
                          download={file.fileName}
                          className="rounded-lg p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition"
                          title="Download"
                        >
                          <Download size={13} />
                        </a>
                        <button
                          type="button"
                          onClick={() => setDeletingFile(file)}
                          className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload File Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <UploadCloud size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Upload Subject Material</h3>
                  <p className="text-[11px] text-slate-500">Add PDFs, photos of notes, or documents</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            {uploadError && (
              <div className="mt-3 rounded-2xl border border-rose-500/30 bg-rose-50 p-3 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle size={15} className="shrink-0 text-rose-500 mt-0.5" />
                <div>{uploadError}</div>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select File</label>
                <input
                  type="file"
                  required={!selectedFile}
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.doc,.txt"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFileSelected(e.target.files[0])
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700"
                />
                {selectedFile && (
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 bg-indigo-50/50 p-2 rounded-lg">
                    <span className="font-semibold text-indigo-900 truncate">{selectedFile.name}</span>
                    <span>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign to Chapter (Optional)
                </label>
                <select
                  value={uploadChapterId}
                  onChange={(e) => setUploadChapterId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Course-level (No specific chapter)</option>
                  {chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[10px] text-slate-400">
                  Tagging a chapter links this file to targeted quizzes and smart revision.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 active:scale-95 transition disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Uploading & Storing...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud size={13} />
                      <span>Upload Material</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-3">
              <Trash2 size={22} />
            </div>
            <h4 className="text-base font-bold text-slate-900">Delete File?</h4>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-slate-800">{deletingFile.fileName}</strong>?
              This will remove the file from storage and remove any cached AI summaries.
            </p>

            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingFile(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteFile}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Preview & AI Analysis Modal */}
      <FilePreviewAnalysisModal
        isOpen={Boolean(activeFile)}
        file={activeFile}
        subjectName={subjectName}
        onClose={() => setActiveFile(null)}
        onFileUpdated={(updated) => {
          setActiveFile(updated)
          setFiles((prev) => prev.map((f) => (f.id === updated.id ? updated : f)))
        }}
        onAskFlux={onAskFlux}
        addToast={addToast}
      />
    </div>
  )
}
