import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Bot,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  History,
  Image as ImageIcon,
  Mic,
  Plus,
  RotateCcw,
  Send,
  Sliders,
  Sparkles,
  User,
  X,
  FolderLock,
  Loader2,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { AttachmentChip, type ClientAttachment } from './AttachmentChip'
import { ChatHistoryList } from './ChatHistoryList'
import type { ChatHistoryItemData } from './ChatHistoryItem'
import { ShareChatModal } from './ShareChatModal'
import { VoiceNoteUploader } from './VoiceNoteUploader'
import { VoiceRecorderButton } from './VoiceRecorderButton'
import { FluxLogo } from './FluxLogo'
import { useTheme } from '../../context/useTheme'
import { PersonalizationSettingsModal } from '../settings/PersonalizationSettingsModal'
import { getActiveUserId, api, type FluxVaultItem } from '../../lib/apiClient'
import { ApplePdfViewer } from '../pdf/ApplePdfViewer'
import { FluxVaultDrawer } from './FluxVaultDrawer'
import { generateStudyReferencePdf } from '../../lib/referencePdfGenerator'
import { ISTClockBadge } from '../common/ISTClockBadge'
import { formatISTTime, formatISTDateTime } from '../../lib/istTime'

interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  attachments?: ClientAttachment[] | null
  created_at?: string
  sources?: string[]
  aiMode?: string
}

export type AIMode =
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

interface ModeConfig {
  id: AIMode
  label: string
  icon: string
  description: string
  placeholder: string
}

export const AI_LEARNING_MODES: ModeConfig[] = [
  { id: 'tutor', label: 'Tutor', icon: '🎓', description: 'Comprehensive academic instruction & derivations', placeholder: 'Ask any academic question or concept to master...' },
  { id: 'socratic', label: 'Socratic', icon: '🏛️', description: 'Guided inquiry — Flux asks questions to help you derive it', placeholder: 'State a question or problem; Flux will guide you through diagnostic questions...' },
  { id: 'doubt_solver', label: 'Step-by-Step', icon: '⚡', description: 'Full mathematical & technical derivations step-by-step', placeholder: 'Paste a numerical problem, equation, or complex theorem...' },
  { id: 'eli5', label: 'ELI5', icon: '🧒', description: 'Everyday analogies & zero jargon conceptual intuition', placeholder: 'Which complex topic should Flux explain with simple real-life analogies?' },
  { id: 'misconception', label: 'Diagnose', icon: '🔍', description: 'Checks your solution and pinpoints exact logical errors', placeholder: 'Paste your attempted answer; Flux will diagnose your reasoning...' },
  { id: 'exam', label: 'Exam Mode', icon: '⏱️', description: 'Strict university marking schemes & high-scoring answers', placeholder: 'Ask an exam question to get model answer & marking scheme...' },
  { id: 'coding', label: 'Code Lab', icon: '💻', description: 'Bug fixing, line-by-line walk & Big-O complexity analysis', placeholder: 'Paste code to debug, optimize, or analyze Time/Space complexity...' },
  { id: 'viva', label: 'Oral Viva', icon: '🎙️', description: 'Mock oral defense & follow-up examiner questioning', placeholder: 'Name your lab practical or project topic to start mock viva...' },
  { id: 'revision', label: 'Formula Sheet', icon: '🔄', description: 'High-yield compressed formulas, traps & checklists', placeholder: 'Which topic do you need a rapid formula & trap cheat-sheet for?' },
  { id: 'research', label: 'Research', icon: '🔬', description: 'Literature review, hypotheses, and APA/IEEE citations', placeholder: 'Ask for research questions, paper synthesis, or citations...' },
  { id: 'writing', label: 'Academic Tone', icon: '✍️', description: 'Polishes student drafts into scholarly prose', placeholder: 'Paste your draft paragraph to convert into formal academic prose...' },
  { id: 'buddy', label: 'Study Buddy', icon: '🐾', description: 'Supportive best friend, motivation & 5-minute rule', placeholder: 'Talk about anything with Flux — study stress, motivation, life...' },
]

export interface AskFluxPanelProps {
  isOpen: boolean
  onClose: () => void
  initialChatId?: string | null
  initialPrompt?: string | null
  onChatUpdated?: (chat: {
    id: string
    title: string
    last_message?: string
    updated_at?: string
    message_count?: number
  }) => void
}

export function AskFluxPanel({
  isOpen,
  onClose,
  initialChatId,
  initialPrompt,
  onChatUpdated: _onChatUpdated,
}: AskFluxPanelProps) {
  const { personality, avatarUrl } = useTheme()
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState(initialPrompt || '')
  const [attachments, setAttachments] = useState<ClientAttachment[]>([])
  const [activeMode, setActiveMode] = useState<AIMode>('tutor')
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStatus, setLoadingStatus] = useState('Ask Flux is thinking...')
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    if (isOpen && initialPrompt) {
      setInputValue(initialPrompt)
    }
  }, [isOpen, initialPrompt])

  // Thread & History state
  const [currentChatId, setCurrentChatId] = useState<string | null>(initialChatId || null)
  const [chatTitle, setChatTitle] = useState<string>('Ask Flux Study Session')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [chats, setChats] = useState<ChatHistoryItemData[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  // Sub-modals & Popovers
  const [addMenuOpen, setAddMenuOpen] = useState(false)
  const [urlPopoverOpen, setUrlPopoverOpen] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [voiceNoteModalOpen, setVoiceNoteModalOpen] = useState(false)
  const [shareModalData, setShareModalData] = useState<{ id: string; title: string } | null>(null)

  // File Input & UI References
  const photoInputRef = useRef<HTMLInputElement>(null)
  const docInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const addMenuRef = useRef<HTMLDivElement>(null)
  const voiceBaseInputRef = useRef<string>('')

  // Fetch chats list
  const fetchChats = useCallback(async () => {
    try {
      setLoadingHistory(true)
      const uid = getActiveUserId()
      const res = await fetch(`/api/chats?userId=${encodeURIComponent(uid)}`)
      if (res.ok) {
        const data = await res.json()
        setChats(data)
      }
    } catch (err) {
      console.warn('Could not fetch chats:', err)
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  // Load specific chat messages
  const loadChat = async (chatId: string) => {
    try {
      setIsLoading(true)
      const res = await fetch(`/api/chats/${chatId}`)
      if (res.ok) {
        const data = await res.json()
        setCurrentChatId(data.id)
        setChatTitle(data.title)
        setMessages(data.messages || [])
        setHistoryOpen(false)
      }
    } catch (err) {
      console.warn('Could not load chat:', err)
    } finally {
      setIsLoading(false)
    }
  }

  // Start a fresh new chat
  const handleNewChat = () => {
    setCurrentChatId(null)
    setChatTitle('New Ask Flux Thread')
    setMessages([])
    setAttachments([])
    setInputValue('')
    setErrorBanner(null)
    setHistoryOpen(false)
  }

  // Reference Vault & Apple PDF Viewer state
  const [vaultOpen, setVaultOpen] = useState(false)
  const [pdfViewerOpen, setPdfViewerOpen] = useState(false)
  const [activePdfData, setActivePdfData] = useState<{
    url: string
    title: string
    sourceFilename?: string
    createdAtIst?: string
  } | null>(null)
  const [generatingPdfForMsgId, setGeneratingPdfForMsgId] = useState<string | null>(null)
  const [generatingThreadPdf, setGeneratingThreadPdf] = useState(false)
  const [vaultCount, setVaultCount] = useState(0)
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null)

  const fetchVaultCount = useCallback(async () => {
    try {
      const items = await api.getFluxVaultItems()
      setVaultCount(items.length)
    } catch {}
  }, [])

  useEffect(() => {
    if (isOpen) {
      fetchVaultCount()
    }
  }, [isOpen, fetchVaultCount])

  // Generate Reference PDF from a specific assistant response
  const handleGenerateReferencePdf = async (msg: Message) => {
    try {
      setGeneratingPdfForMsgId(msg.id)

      // Find any PDF attachment in conversation or current queue
      const allAttachments = [
        ...(msg.attachments || []),
        ...messages.flatMap((m) => m.attachments || []),
        ...attachments,
      ]
      const sourcePdf = allAttachments.find((a) => a.type === 'pdf')
      const sourceDoc = allAttachments.find((a) => a.type === 'doc')
      const sourceFilename = sourcePdf?.name || sourceDoc?.name || (attachments.length > 0 ? attachments[0].name : undefined)

      // Find preceding user inquiry
      const msgIdx = messages.findIndex((m) => m.id === msg.id)
      const precedingUserMsg = msgIdx > 0 ? messages.slice(0, msgIdx).reverse().find((m) => m.role === 'user') : undefined

      const title = chatTitle && chatTitle !== 'Ask Flux Study Session' && chatTitle !== 'New Ask Flux Thread'
        ? chatTitle
        : (sourceFilename ? `Study Reference: ${sourceFilename}` : 'Flux AI Study Reference')

      const result = await generateStudyReferencePdf({
        title,
        sourceFilename,
        chatTitle,
        userQuery: precedingUserMsg?.content,
        assistantContent: msg.content,
        sources: msg.sources,
        userId: 'Aarav Mehta',
      })

      // Auto-save to Flux Vault
      await api.saveFluxVaultItem({
        title,
        sourceFilename: sourceFilename || null,
        chatId: currentChatId || undefined,
        summary: msg.content.slice(0, 250),
        contentMarkdown: msg.content,
        pdfDataUrl: result.dataUrl,
        sizeBytes: result.sizeBytes,
        pageCount: result.pageCount,
        createdAt: new Date().toISOString(),
        createdAtIst: result.createdAtIst,
      })

      fetchVaultCount()

      // Open in Apple-Polished Full-Screen Reader
      setActivePdfData({
        url: result.dataUrl,
        title,
        sourceFilename,
        createdAtIst: result.createdAtIst,
      })
      setPdfViewerOpen(true)
    } catch (err: any) {
      console.error('Failed to generate reference PDF:', err)
      setErrorBanner('Failed to generate study reference PDF. Please try again.')
    } finally {
      setGeneratingPdfForMsgId(null)
    }
  }

  // Export entire thread as reference PDF
  const handleExportThreadPdf = async () => {
    if (messages.length === 0 || generatingThreadPdf) return
    try {
      setGeneratingThreadPdf(true)

      const allAttachments = [
        ...messages.flatMap((m) => m.attachments || []),
        ...attachments,
      ]
      const sourcePdf = allAttachments.find((a) => a.type === 'pdf')
      const sourceFilename = sourcePdf?.name || (attachments.length > 0 ? attachments[0].name : undefined)

      const threadMarkdown = messages
        .map((m) => `### ${m.role === 'user' ? 'Student Inquiry' : 'Ask Flux AI Explanation'}\n${m.content}`)
        .join('\n\n---\n\n')

      const title = `${chatTitle} · Complete Reference Guide`

      const result = await generateStudyReferencePdf({
        title,
        sourceFilename,
        chatTitle,
        assistantContent: threadMarkdown,
        userId: 'Aarav Mehta',
      })

      await api.saveFluxVaultItem({
        title,
        sourceFilename: sourceFilename || null,
        chatId: currentChatId || undefined,
        summary: `Complete Ask Flux discussion session with ${messages.length} messages.`,
        contentMarkdown: threadMarkdown,
        pdfDataUrl: result.dataUrl,
        sizeBytes: result.sizeBytes,
        pageCount: result.pageCount,
        createdAt: new Date().toISOString(),
        createdAtIst: result.createdAtIst,
      })

      fetchVaultCount()

      setActivePdfData({
        url: result.dataUrl,
        title,
        sourceFilename,
        createdAtIst: result.createdAtIst,
      })
      setPdfViewerOpen(true)
    } catch (err: any) {
      console.error('Failed to export thread PDF:', err)
      setErrorBanner('Failed to export session reference PDF.')
    } finally {
      setGeneratingThreadPdf(false)
    }
  }

  // View attached PDF document directly in full-screen reader
  const handleViewAttachedPdf = (att: ClientAttachment) => {
    let url = ''
    if (att.file) {
      url = URL.createObjectURL(att.file)
    } else if (att.url) {
      url = att.url
    }
    if (!url) return

    setActivePdfData({
      url,
      title: att.name || 'Uploaded PDF Document',
      sourceFilename: att.name,
      createdAtIst: formatISTDateTime(new Date()),
    })
    setPdfViewerOpen(true)
  }

  // Open item from Vault
  const handleOpenVaultItem = (item: FluxVaultItem) => {
    if (!item.pdfDataUrl) return
    setActivePdfData({
      url: item.pdfDataUrl,
      title: item.title,
      sourceFilename: item.sourceFilename || undefined,
      createdAtIst: item.createdAtIst,
    })
    setVaultOpen(false)
    setPdfViewerOpen(true)
  }

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  // Initial load when opened
  useEffect(() => {
    if (!isOpen) return
    let isCancelled = false

    const init = async () => {
      try {
        setLoadingHistory(true)
        const res = await fetch('/api/chats?userId=aarav-mehta')
        if (res.ok && !isCancelled) {
          const data = await res.json()
          setChats(data)
        }
      } catch (err) {
        console.warn('Could not fetch chats:', err)
      } finally {
        if (!isCancelled) setLoadingHistory(false)
      }

      if (initialChatId && !isCancelled) {
        loadChat(initialChatId)
      }
    }

    init()
    return () => {
      isCancelled = true
    }
  }, [isOpen, initialChatId])

  // Adjust textarea height dynamically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
    }
  }, [inputValue])

  // Close Add Menu when clicking or tapping anywhere outside
  useEffect(() => {
    if (!addMenuOpen) return
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutsideClick)
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
    }
  }, [addMenuOpen])

  if (!isOpen) return null

  // File attachment handlers
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]
      if (file.size > 25 * 1024 * 1024) {
        setErrorBanner('Photo exceeds 25MB limit.')
        return
      }
      setAttachments((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          type: 'image',
          name: file.name,
          file,
          size: file.size,
        },
      ])
      setAddMenuOpen(false)
    }
  }

  const handleDocSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]
      if (file.size > 25 * 1024 * 1024) {
        setErrorBanner('Document exceeds 25MB limit.')
        return
      }
      setAttachments((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          type: 'doc',
          name: file.name,
          file,
          size: file.size,
        },
      ])
      setAddMenuOpen(false)
    }
  }

  const handlePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]
      if (file.size > 25 * 1024 * 1024) {
        setErrorBanner('PDF exceeds 25MB limit.')
        return
      }
      setAttachments((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          type: 'pdf',
          name: file.name,
          file,
          size: file.size,
        },
      ])
      setAddMenuOpen(false)
    }
  }

  const handleAddUrl = () => {
    if (!urlInput.trim()) return
    const formatted = urlInput.trim().startsWith('http') ? urlInput.trim() : `https://${urlInput.trim()}`
    try {
      const parsed = new URL(formatted)
      setAttachments((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          type: 'url',
          name: parsed.hostname,
          url: formatted,
        },
      ])
      setUrlInput('')
      setUrlPopoverOpen(false)
      setAddMenuOpen(false)
    } catch {
      setErrorBanner('Please enter a valid URL (e.g., https://en.wikipedia.org/wiki/Binary_search_tree).')
    }
  }

  const handleAttachVoiceNote = (note: ClientAttachment) => {
    setAttachments((prev) => [...prev, note])
  }

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  // Handle Pin/Unpin
  const handleTogglePin = async (chatId: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}/pin`, { method: 'PATCH' })
      if (res.ok) {
        fetchChats()
      }
    } catch (err) {
      console.warn('Failed to toggle pin:', err)
    }
  }

  // Handle Delete
  const handleDeleteChat = async (chatId: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}`, { method: 'DELETE' })
      if (res.ok) {
        if (currentChatId === chatId) {
          handleNewChat()
        }
        fetchChats()
      }
    } catch (err) {
      console.warn('Failed to delete chat:', err)
    }
  }

  // Send query & attachments to POST /api/askflux
  const handleSend = async () => {
    const queryText = inputValue.trim()
    if (!queryText && attachments.length === 0) return
    if (isLoading) return

    setErrorBanner(null)

    // Construct local user message for immediate visual feedback
    const localUserMsg: Message = {
      id: `${Date.now()}-client`,
      role: 'user',
      content: queryText || (attachments.length > 0 ? 'Analyzing attached study materials...' : ''),
      attachments: [...attachments],
      created_at: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, localUserMsg])
    setInputValue('')
    const sendingAttachments = [...attachments]
    setAttachments([])
    setIsLoading(true)

    // Dynamic status text
    if (sendingAttachments.some((a) => a.type === 'voice_note')) {
      setLoadingStatus('Ask Flux is transcribing voice note & summarizing key points...')
    } else if (sendingAttachments.some((a) => a.type === 'pdf' || a.type === 'doc')) {
      setLoadingStatus('Ask Flux is parsing document text & concepts...')
    } else if (sendingAttachments.some((a) => a.type === 'url')) {
      setLoadingStatus('Ask Flux is reading webpage & citations...')
    } else {
      setLoadingStatus('Ask Flux is researching with Google Search Grounding...')
    }

    try {
      const formData = new FormData()
      formData.append('query', queryText)
      formData.append('userId', 'aarav-mehta')
      formData.append('aiPersonality', personality)
      formData.append('aiMode', activeMode)
      if (currentChatId) {
        formData.append('chatId', currentChatId)
      }

      // Append files
      const urlList: string[] = []
      for (const att of sendingAttachments) {
        if (att.file) {
          if (att.type === 'voice_note') {
            formData.append('voice_note', att.file)
          } else {
            formData.append('files', att.file)
          }
        } else if (att.type === 'url' && att.url) {
          urlList.push(att.url)
        }
      }

      if (urlList.length > 0) {
        formData.append('urls', JSON.stringify(urlList))
      }

      const response = await fetch('/api/askflux', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.error || `Server responded with status ${response.status}`)
      }

      const data = await response.json()

      setCurrentChatId(data.chatId)
      if (data.chatTitle) {
        setChatTitle(data.chatTitle)
      }

      // Add assistant response
      const assistantMsg: Message = {
        id: data.assistantMessage?.id || `${Date.now()}-ai`,
        role: 'assistant',
        content: data.answer || 'Response completed.',
        sources: data.sources || [],
        created_at: new Date().toISOString(),
        aiMode: data.aiMode || activeMode,
      }

      setMessages((prev) => [...prev, assistantMsg])
      fetchChats()
    } catch (err: any) {
      console.error('Ask Flux request error:', err)
      setErrorBanner(err.message || 'Failed to send message. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-2 sm:p-4 md:p-6 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative flex h-[94vh] max-h-[860px] w-full max-w-4xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl flex-col">
        {/* Hidden File Inputs */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handlePhotoSelect}
          className="hidden"
        />
        <input
          ref={docInputRef}
          type="file"
          accept=".doc,.docx,.txt,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          onChange={handleDocSelect}
          className="hidden"
        />
        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handlePdfSelect}
          className="hidden"
        />

        {/* Modal Header: Ask Flux */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3.5 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-md shadow-indigo-500/20 border border-indigo-500/30">
              <FluxLogo size={22} glow />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Ask Flux</h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Grounding
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  title="Change AI Tone & Persona"
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 transition"
                >
                  <Sliders size={10} />
                  <span>Tone: {personality === 'genz' ? 'Gen-Z' : personality === 'friendly' ? 'Friendly' : 'Academic'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-500 line-clamp-1 max-w-[280px] sm:max-w-md">
                {currentChatId ? chatTitle : 'Adaptive tutoring · Multimodal reasoning · Real-time web search'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2">
            {/* Live IST Clock Badge */}
            <div className="hidden lg:block">
              <ISTClockBadge compact />
            </div>

            {/* Reference Vault Button */}
            <button
              type="button"
              onClick={() => setVaultOpen(true)}
              title="Open Flux Reference Vault (Saved Study PDFs & References)"
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-indigo-700 transition shadow-2xs"
            >
              <FolderLock size={14} className="text-indigo-600" />
              <span className="hidden sm:inline">Vault</span>
              {vaultCount > 0 && (
                <span className="rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {vaultCount}
                </span>
              )}
            </button>

            {/* Export Thread Reference PDF Button */}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportThreadPdf}
                disabled={generatingThreadPdf}
                title="Export entire thread as Apple Polish Reference PDF"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 hover:bg-rose-100 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-rose-700 transition shadow-2xs"
              >
                {generatingThreadPdf ? (
                  <Loader2 size={13} className="animate-spin text-rose-600" />
                ) : (
                  <FileText size={13} className="text-rose-600" />
                )}
                <span className="hidden md:inline">Export PDF</span>
              </button>
            )}

            {/* New Chat Button */}
            <button
              type="button"
              onClick={handleNewChat}
              title="Start a fresh chat thread"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <RotateCcw size={13} />
              <span className="hidden sm:inline">New Chat</span>
            </button>

            {/* History Toggle Button */}
            <button
              type="button"
              onClick={() => setHistoryOpen(!historyOpen)}
              title="View chat history"
              className={cn(
                'relative inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                historyOpen
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
              )}
            >
              <History size={14} />
              <span className="hidden sm:inline">History</span>
              {chats.length > 0 && (
                <span className="rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {chats.length}
                </span>
              )}
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Ask Flux"
              className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Main Body: Chat Messages or History Drawer */}
        <div className="relative flex flex-1 overflow-hidden bg-slate-50/30">
          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
            {/* Error Banner */}
            {errorBanner && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 animate-in fade-in">
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{errorBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  className="rounded-full p-1 hover:bg-rose-100"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Welcome message when chat is fresh */}
            {messages.length === 0 && (
              <div className="my-auto flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-xl shadow-indigo-200">
                  <Sparkles size={30} />
                </div>
                <h4 className="mt-4 text-xl font-bold text-slate-900">How can Ask Flux help you study tonight?</h4>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Ask study questions, speak into the mic, attach textbook photos, PDFs, research links, or lecture voice notes.
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-lg">
                  <button
                    type="button"
                    onClick={() => setInputValue("Explain Dijkstra's shortest path algorithm with time complexity.")}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:border-indigo-300 hover:bg-indigo-50/50"
                  >
                    Dijkstra's algorithm explanation
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputValue("What is the difference between paging and segmentation in OS?")}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:border-indigo-300 hover:bg-indigo-50/50"
                  >
                    OS Paging vs Segmentation
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputValue("Summarize the key differences between BFS and DFS with an example graph.")}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:border-indigo-300 hover:bg-indigo-50/50"
                  >
                    BFS vs DFS comparison
                  </button>
                </div>
              </div>
            )}

            {/* Message Thread */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'flex gap-3',
                  msg.role === 'user' ? 'justify-end' : 'justify-start',
                )}
              >
                {msg.role !== 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
                    <Bot size={16} />
                  </div>
                )}

                <div
                  className={cn(
                    'max-w-[85%] rounded-[22px] p-4 text-xs md:text-sm leading-relaxed shadow-xs',
                    msg.role === 'user'
                      ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-br-xs'
                      : 'border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 rounded-bl-xs',
                  )}
                >
                  {/* AI Learning Mode Badge */}
                  {msg.role === 'assistant' && msg.aiMode && (
                    <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/40 rounded-lg px-2 py-0.5 w-fit shadow-2xs">
                      <span>{AI_LEARNING_MODES.find((m) => m.id === msg.aiMode)?.icon || '⚡'}</span>
                      <span className="uppercase tracking-wider font-bold">{AI_LEARNING_MODES.find((m) => m.id === msg.aiMode)?.label || msg.aiMode} Mode</span>
                    </div>
                  )}

                  {/* Render attachments in message if any */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {msg.attachments.map((att) => (
                        <AttachmentChip
                          key={att.id}
                          attachment={att}
                          readOnly
                          onView={handleViewAttachedPdf}
                          className={msg.role === 'user' ? 'border-white/20 bg-white/10 text-white hover:bg-white/20' : ''}
                        />
                      ))}
                    </div>
                  )}

                  {/* Render voice note summary card if assistant is responding to voice note */}
                  {msg.role === 'assistant' &&
                    msg.attachments?.some((a) => a.type === 'voice_note' && a.summary) && (
                      <div className="mb-3 rounded-xl border border-violet-200 bg-violet-50/80 p-3 text-slate-800">
                        <div className="flex items-center gap-1.5 font-bold text-violet-800 text-xs">
                          <Mic size={14} />
                          <span>Voice Recording Summary Notes</span>
                        </div>
                        <div className="mt-1 text-xs">
                          {msg.attachments.find((a) => a.type === 'voice_note')?.summary}
                        </div>
                      </div>
                    )}

                  {/* Main Message Content */}
                  <div className="prose prose-sm prose-slate max-w-none">
                    <MarkdownRenderer content={msg.content} isUser={msg.role === 'user'} />
                  </div>

                  {/* Sources / Citations if provided by AI search grounding */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
                        <ExternalLink size={12} />
                        <span>Sources & Citations:</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {msg.sources.map((src, idx) => (
                          <a
                            key={idx}
                            href={src.startsWith('http') ? src : `https://google.com/search?q=${encodeURIComponent(src)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 transition"
                          >
                            <Globe size={10} />
                            <span className="max-w-[200px] truncate">{src}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Assistant Message Actions & PDF Generator Bar */}
                  {msg.role === 'assistant' && (
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                      {/* Left: Exact IST timestamp */}
                      <span className="font-mono text-[10px] text-slate-400">
                        {msg.created_at ? formatISTTime(msg.created_at) : 'IST'}
                      </span>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-1.5">
                        {/* Copy button */}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(msg.content)
                            setCopiedMsgId(msg.id)
                            setTimeout(() => setCopiedMsgId(null), 1800)
                          }}
                          title="Copy explanation"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 transition"
                        >
                          {copiedMsgId === msg.id ? (
                            <>
                              <Check size={11} className="text-emerald-600" />
                              <span className="text-emerald-700 font-semibold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={11} />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        {/* Apple-Polished "Generate Reference PDF" Action Button */}
                        <button
                          type="button"
                          onClick={() => handleGenerateReferencePdf(msg)}
                          disabled={generatingPdfForMsgId === msg.id}
                          title="Generate high-yield reference PDF & open in Apple Full-Screen Reader"
                          className="group/pdf inline-flex items-center gap-1.5 rounded-xl border border-rose-200/90 bg-rose-50/90 px-2.5 py-1 text-[11px] font-bold text-rose-700 shadow-2xs hover:border-rose-300 hover:bg-rose-100 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                        >
                          {generatingPdfForMsgId === msg.id ? (
                            <>
                              <Loader2 size={12} className="animate-spin text-rose-600" />
                              <span>Generating PDF...</span>
                            </>
                          ) : (
                            <>
                              <FileText size={12} className="text-rose-600 group-hover/pdf:rotate-6 transition-transform" />
                              <span>Generate Reference PDF</span>
                              <span className="rounded-md bg-rose-200/60 px-1 py-0.2 text-[9px] font-black text-rose-900">
                                IST
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="You"
                      className="h-8 w-8 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-black/10"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
                      <User size={16} />
                    </div>
                  )
                )}
              </div>
            ))}

            {/* Anticipatory "Thinking" Shimmer Skeleton State */}
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="flex gap-3 justify-start"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-700 text-white shadow-xs">
                  <Bot size={16} />
                </div>
                <div className="w-full max-w-[80%] rounded-[22px] rounded-bl-xs border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#111827] p-4 shadow-xs space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-500 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600" />
                    </span>
                    <span className="text-xs font-medium tracking-tight text-slate-700 dark:text-slate-300">{loadingStatus}</span>
                  </div>

                  {/* Editorial Shimmer Skeleton Bars */}
                  <div className="space-y-2 pt-1">
                    <div className="editorial-shimmer h-3 w-5/6 rounded-md" />
                    <div className="editorial-shimmer h-3 w-full rounded-md" />
                    <div className="editorial-shimmer h-3 w-3/5 rounded-md" />
                  </div>
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* History Slide-over Drawer */}
          {historyOpen && (
            <div className="absolute inset-y-0 right-0 z-30 w-80 max-w-full border-l border-slate-200 bg-white shadow-xl animate-in slide-in-from-right duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 p-3">
                <span className="text-xs font-bold text-slate-800">Saved Conversations</span>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="h-[calc(100%-48px)]">
                <ChatHistoryList
                  chats={chats}
                  activeChatId={currentChatId}
                  loading={loadingHistory}
                  onSelectChat={(id) => loadChat(id)}
                  onNewChat={handleNewChat}
                  onTogglePin={handleTogglePin}
                  onDeleteChat={handleDeleteChat}
                  onShareChat={(chat) => setShareModalData({ id: chat.id, title: chat.title })}
                />
              </div>
            </div>
          )}
        </div>

        {/* Input Bar & Actions Footer */}
        <div className="border-t border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0B0F19] p-3 md:p-4">
          {/* AI Learning Mode Selector Capsule Bar */}
          <div className="mb-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
              <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                <span>Mode:</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                  {AI_LEARNING_MODES.find((m) => m.id === activeMode)?.label}
                </span>
                <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">· {AI_LEARNING_MODES.find((m) => m.id === activeMode)?.description}</span>
              </span>
            </div>

            {/* Scrollable Mode Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {AI_LEARNING_MODES.map((m) => {
                const isSelected = activeMode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMode(m.id)}
                    className={cn(
                      'flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-all duration-150',
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs font-semibold scale-102 ring-1 ring-indigo-400/40'
                        : 'border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10',
                    )}
                    title={m.description}
                  >
                    <span>{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Quick Trigger Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setActiveMode('revision')
                  setInputValue('Extract all formulas and mathematical expressions from this topic into a LaTeX formula sheet.')
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/40 px-2 py-0.5 hover:bg-indigo-100 transition-colors whitespace-nowrap"
              >
                <span>⚡ Extract Formulas</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode('tutor')
                  setInputValue('Extract a comprehensive glossary of all key academic terms and definitions for this topic.')
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/40 px-2 py-0.5 hover:bg-amber-100 transition-colors whitespace-nowrap"
              >
                <span>📖 Key Definitions</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode('eli5')
                  setInputValue('Explain this topic using a simple, relatable real-life analogy without dense jargon.')
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40 px-2 py-0.5 hover:bg-emerald-100 transition-colors whitespace-nowrap"
              >
                <span>💡 Real-life Analogy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode('socratic')
                  setInputValue('Test my understanding with Socratic guided questions. Do not give direct answers.')
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/40 px-2 py-0.5 hover:bg-purple-100 transition-colors whitespace-nowrap"
              >
                <span>🏛️ Socratic Drill</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode('coding')
                  setInputValue('Analyze the time and space complexity of this algorithm and check for edge-case bugs.')
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/40 px-2 py-0.5 hover:bg-sky-100 transition-colors whitespace-nowrap"
              >
                <span>💻 Big-O & Bugs</span>
              </button>
            </div>
          </div>

          {/* Removable Attachment Chips Row */}
          {attachments.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {attachments.map((att) => (
                <AttachmentChip
                  key={att.id}
                  attachment={att}
                  onRemove={handleRemoveAttachment}
                  onView={handleViewAttachedPdf}
                />
              ))}
            </div>
          )}

          {/* Inline URL Input Popover */}
          {urlPopoverOpen && (
            <div className="mb-2.5 flex items-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/50 dark:bg-indigo-950/40 p-2 animate-in fade-in">
              <Globe size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0 ml-1" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                placeholder="Paste study article or research URL (https://...)"
                className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddUrl}
                className="rounded-xl bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                Add Link
              </button>
              <button
                type="button"
                onClick={() => setUrlPopoverOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Textarea + Action buttons container */}
          <div className="relative rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 p-2 shadow-xs focus-within:border-indigo-400 focus-within:bg-white dark:focus-within:bg-[#111827] focus-within:ring-2 focus-within:ring-indigo-100 dark:focus-within:ring-indigo-900/30 transition-all">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={AI_LEARNING_MODES.find((m) => m.id === activeMode)?.placeholder || 'Ask Flux anything...'}
              className="w-full resize-none bg-transparent px-2 py-1 text-xs md:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none max-h-36 overflow-y-auto"
            />

            {/* Transparent full-screen touch/click backdrop to close Add Menu anywhere */}
            {addMenuOpen && (
              <div
                className="fixed inset-0 z-40"
                onClick={() => setAddMenuOpen(false)}
                onTouchStart={() => setAddMenuOpen(false)}
              />
            )}

            {/* Bottom Actions Row */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 mt-1">
              <div className="flex items-center gap-1.5 relative">
                {/* "+" Add Menu Button */}
                <div className="relative" ref={addMenuRef}>
                  <button
                    type="button"
                    onClick={() => setAddMenuOpen(!addMenuOpen)}
                    aria-label="Add study materials"
                    className={cn(
                      'flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold shadow-xs transition-all duration-150',
                      addMenuOpen
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
                    )}
                  >
                    <Plus size={14} className={addMenuOpen ? 'text-indigo-600 rotate-45 transition-transform' : 'text-indigo-600 transition-transform'} />
                    <span>Add</span>
                    <ChevronDown size={12} className={cn('text-slate-400 transition-transform', addMenuOpen && 'rotate-180')} />
                  </button>

                  {/* Professional Add Menu Dropdown Card */}
                  {addMenuOpen && (
                    <div className="absolute bottom-full left-0 mb-2.5 w-72 sm:w-80 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xl shadow-indigo-950/15 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-150 z-50">
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Attach Study Material
                      </div>

                      <div className="space-y-0.5 mt-1">
                        {/* 1. Photo / Camera */}
                        <button
                          type="button"
                          onClick={() => {
                            photoInputRef.current?.click()
                            setAddMenuOpen(false)
                          }}
                          className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 active:bg-slate-100"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100/80 shadow-xs group-hover:scale-105 transition-transform">
                            <ImageIcon size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                              Photo or Camera
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Snap diagram or textbook problem
                            </div>
                          </div>
                        </button>

                        {/* 2. PDF */}
                        <button
                          type="button"
                          onClick={() => {
                            pdfInputRef.current?.click()
                            setAddMenuOpen(false)
                          }}
                          className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 active:bg-slate-100"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100/80 shadow-xs group-hover:scale-105 transition-transform">
                            <FileText size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                              PDF Textbook / Slides
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Course syllabus, papers (.pdf)
                            </div>
                          </div>
                        </button>

                        {/* 3. Document */}
                        <button
                          type="button"
                          onClick={() => {
                            docInputRef.current?.click()
                            setAddMenuOpen(false)
                          }}
                          className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 active:bg-slate-100"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-100/80 shadow-xs group-hover:scale-105 transition-transform">
                            <FileText size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                              Word or Text Document
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Notes & docs (.docx, .doc, .txt)
                            </div>
                          </div>
                        </button>

                        {/* 4. URL */}
                        <button
                          type="button"
                          onClick={() => {
                            setUrlPopoverOpen(true)
                            setAddMenuOpen(false)
                          }}
                          className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 active:bg-slate-100"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100/80 shadow-xs group-hover:scale-105 transition-transform">
                            <Globe size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                              Web Link / Article
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Paste research URL or Wikipedia link
                            </div>
                          </div>
                        </button>
                      </div>

                      {/* Divider for Voice Note */}
                      <div className="mt-1.5 pt-1.5 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setVoiceNoteModalOpen(true)
                            setAddMenuOpen(false)
                          }}
                          className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors bg-violet-50/40 hover:bg-violet-50/80 active:bg-violet-100/80"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-xs group-hover:scale-105 transition-transform">
                            <Mic size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-violet-900 group-hover:text-violet-700">
                                Lecture Voice Note
                              </span>
                              <span className="rounded-full bg-violet-200/70 px-1.5 py-0.2 text-[9px] font-bold text-violet-800">
                                AI Summary
                              </span>
                            </div>
                            <div className="text-[11px] text-violet-600/80 truncate">
                              Record or upload audio lecture notes
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Real-time Voice / Mic command button (with clean transcript replacement to prevent echo) */}
                <VoiceRecorderButton
                  onRecordingStart={() => {
                    voiceBaseInputRef.current = inputValue.trim()
                  }}
                  onTranscript={(transcript) => {
                    const base = voiceBaseInputRef.current
                    setInputValue(base ? `${base} ${transcript}` : transcript)
                  }}
                  onError={(err) => setErrorBanner(err)}
                />
              </div>

              {/* Send Button */}
              <button
                type="button"
                onClick={handleSend}
                disabled={(!inputValue.trim() && attachments.length === 0) || isLoading}
                aria-label="Send to Ask Flux"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-200 hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-40 transition-all"
              >
                <span>Send</span>
                <Send size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Voice Note Uploader Modal */}
      <VoiceNoteUploader
        isOpen={voiceNoteModalOpen}
        onClose={() => setVoiceNoteModalOpen(false)}
        onAttach={handleAttachVoiceNote}
        initialQuery={inputValue}
        chatId={currentChatId}
        onProcessed={(result) => {
          setVoiceNoteModalOpen(false)
          setInputValue('')
          setCurrentChatId(result.chatId)
          if (result.chatTitle) {
            setChatTitle(result.chatTitle)
          }
          if (result.userMessage && result.assistantMessage) {
            setMessages((prev) => [...prev, result.userMessage, result.assistantMessage])
          }
          fetchChats()
        }}
      />

      {/* Share Chat Modal */}
      {shareModalData && (
        <ShareChatModal
          isOpen={Boolean(shareModalData)}
          chatId={shareModalData.id}
          chatTitle={shareModalData.title}
          onClose={() => setShareModalData(null)}
        />
      )}

      {/* Personalization & AI Tone Modal */}
      <PersonalizationSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Apple-Polished Full-Screen Eye-Friendly PDF Viewer */}
      {activePdfData && (
        <ApplePdfViewer
          isOpen={pdfViewerOpen}
          onClose={() => setPdfViewerOpen(false)}
          pdfUrl={activePdfData.url}
          title={activePdfData.title}
          sourceFilename={activePdfData.sourceFilename}
          createdAtIst={activePdfData.createdAtIst}
        />
      )}

      {/* Flux Reference Vault Drawer */}
      <FluxVaultDrawer
        isOpen={vaultOpen}
        onClose={() => setVaultOpen(false)}
        onOpenPdf={handleOpenVaultItem}
      />
    </div>
  )
}

// ----------------------------------------------------------------------
// Markdown Renderer Helper Component
// ----------------------------------------------------------------------
function MarkdownRenderer({ content, isUser }: { content: string; isUser: boolean }) {
  if (isUser) {
    return <div className="whitespace-pre-wrap">{content}</div>
  }

  // Parse lines into structured blocks
  const lines = content.split('\n')
  const elements: React.ReactNode[] = []

  let inCodeBlock = false
  let codeBuffer: string[] = []
  let codeLang = ''

  lines.forEach((line, index) => {
    // Code block toggle
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        elements.push(
          <CodeBlockView key={`code-${index}`} code={codeBuffer.join('\n')} language={codeLang} />,
        )
        codeBuffer = []
        inCodeBlock = false
      } else {
        // Start code block
        inCodeBlock = true
        codeLang = line.replace('```', '').trim() || 'code'
      }
      return
    }

    if (inCodeBlock) {
      codeBuffer.push(line)
      return
    }

    // Headers
    if (line.startsWith('#### ')) {
      elements.push(
        <h5 key={index} className="mt-3 mb-1 text-xs font-bold text-slate-800">
          {formatInline(line.replace('#### ', ''))}
        </h5>,
      )
      return
    }
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={index} className="mt-4 mb-1.5 text-sm font-bold text-indigo-950">
          {formatInline(line.replace('### ', ''))}
        </h4>,
      )
      return
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={index} className="mt-5 mb-2 text-base font-bold text-slate-900 border-b pb-1">
          {formatInline(line.replace('## ', ''))}
        </h3>,
      )
      return
    }

    // Bullet points
    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      elements.push(
        <div key={index} className="flex items-start gap-2 my-1 pl-1">
          <span className="text-indigo-600 font-bold shrink-0">•</span>
          <span className="text-slate-700">{formatInline(line.trim().replace(/^[-*]\s+/, ''))}</span>
        </div>,
      )
      return
    }

    // Numbered lists
    const numMatch = line.trim().match(/^(\d+)\.\s+(.*)$/)
    if (numMatch) {
      elements.push(
        <div key={index} className="flex items-start gap-2 my-1 pl-1">
          <span className="text-indigo-600 font-bold shrink-0">{numMatch[1]}.</span>
          <span className="text-slate-700">{formatInline(numMatch[2])}</span>
        </div>,
      )
      return
    }

    // Callout / Blockquotes
    if (line.startsWith('> ')) {
      elements.push(
        <div key={index} className="my-2 border-l-3 border-indigo-400 bg-indigo-50/50 py-1.5 px-3 rounded-r-lg text-xs italic text-slate-700">
          {formatInline(line.replace(/^>\s*/, ''))}
        </div>,
      )
      return
    }

    // Empty line
    if (!line.trim()) {
      elements.push(<div key={index} className="h-2" />)
      return
    }

    // Regular paragraph
    elements.push(
      <p key={index} className="my-1 text-slate-700 leading-relaxed">
        {formatInline(line)}
      </p>,
    )
  })

  // Close dangling code block
  if (inCodeBlock && codeBuffer.length > 0) {
    elements.push(
      <CodeBlockView key={`code-end`} code={codeBuffer.join('\n')} language={codeLang} />,
    )
  }

  return <div className="space-y-0.5">{elements}</div>
}

// Inline formatting: bold, italic, inline code, links
function formatInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = []

  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  let lastIdx = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.slice(lastIdx, match.index))
    }

    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={match.index} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-indigo-700">
          {token.slice(1, -1)}
        </code>,
      )
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/\[([^\]]+)\]\(([^)]+)\)/)
      if (linkMatch) {
        parts.push(
          <a
            key={match.index}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-indigo-600 hover:underline inline-flex items-center gap-0.5"
          >
            {linkMatch[1]}
            <ExternalLink size={10} />
          </a>,
        )
      } else {
        parts.push(token)
      }
    }

    lastIdx = match.index + token.length
  }

  if (lastIdx < text.length) {
    parts.push(text.slice(lastIdx))
  }

  return parts.length > 0 ? parts : text
}

// Code Block with Copy Button
function CodeBlockView({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-slate-100 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-3 py-1.5 text-[11px] text-slate-400">
        <span className="font-mono uppercase">{language || 'Code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200 transition"
        >
          {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-xs font-mono text-slate-200 leading-normal">
        <code>{code}</code>
      </pre>
    </div>
  )
}
