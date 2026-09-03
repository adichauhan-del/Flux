import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  FileAudio,
  HardDrive,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { api, type SubjectItem } from '../../lib/apiClient'
import type { ClientAttachment } from './AttachmentChip'

interface VoiceNoteUploaderProps {
  isOpen: boolean
  onClose: () => void
  onAttach?: (attachment: ClientAttachment) => void
  initialQuery?: string
  chatId?: string | null
  onProcessed?: (result: {
    noteId: string
    note: any
    chatId: string
    chatTitle: string
    userMessage: any
    assistantMessage: any
  }) => void
}

const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024 // 200MB

export function VoiceNoteUploader({
  isOpen,
  onClose,
  onAttach,
  initialQuery = '',
  chatId,
  onProcessed,
}: VoiceNoteUploaderProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'record'>('upload')

  // Subject / Chapter Assignment
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('')
  const [selectedChapterId, setSelectedChapterId] = useState<string>('')
  const [customQuery, setCustomQuery] = useState<string>(initialQuery)

  // Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileDuration, setFileDuration] = useState<number>(0)
  const [fileAudioUrl, setFileAudioUrl] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Recording State
  const [isRecording, setIsRecording] = useState<boolean>(false)
  const [isPaused, setIsPaused] = useState<boolean>(false)
  const [recordedDuration, setRecordedDuration] = useState<number>(0)
  const [recordedFile, setRecordedFile] = useState<File | null>(null)
  const [recordAudioUrl, setRecordAudioUrl] = useState<string | null>(null)
  const [micError, setMicError] = useState<string | null>(null)

  // Processing & Multi-stage Loading State
  const [isProcessing, setIsProcessing] = useState<boolean>(false)
  const [processingStage, setProcessingStage] = useState<string>('')
  const [processingError, setProcessingError] = useState<string | null>(null)

  // Audio References
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerIntervalRef = useRef<number | null>(null)

  // Audio Visualizer References
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)

  // Synchronize query when initialQuery changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setCustomQuery(initialQuery)
      setProcessingError(null)
      setUploadError(null)
      setMicError(null)

      // Fetch enrolled subjects for optional assignment
      api
        .getSubjects()
        .then((subs) => setSubjects(subs || []))
        .catch(() => setSubjects([]))
    }
  }, [isOpen, initialQuery])

  // Clean up ObjectURLs on unmount or close
  useEffect(() => {
    return () => {
      if (fileAudioUrl) URL.revokeObjectURL(fileAudioUrl)
      if (recordAudioUrl) URL.revokeObjectURL(recordAudioUrl)
    }
  }, [fileAudioUrl, recordAudioUrl])

  // Prevent accidental tab closure during long recordings
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isRecording) {
        e.preventDefault()
        e.returnValue = 'You have an active lecture recording in progress. Leaving will discard the recording.'
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isRecording])

  if (!isOpen) return null

  // Helpers
  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs) || secs < 0) return '00:00'
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = Math.floor(secs % 60)
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '0 MB'
    const mb = bytes / (1024 * 1024)
    return `${mb.toFixed(2)} MB`
  }

  // -------------------------------------------------------------
  // TAB 1: FILE UPLOAD HANDLING & METADATA PROBING
  // -------------------------------------------------------------
  const handleFileSelect = (file: File) => {
    setUploadError(null)

    // 1. File Size Verification (Max 200MB)
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError(
        `Selected file is ${formatFileSize(file.size)}, which exceeds the 200MB limit. Please select a compressed or trimmed audio file.`,
      )
      return
    }

    // 2. Format Verification
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    const allowedExts = ['mp3', 'm4a', 'wav', 'webm', 'ogg', 'aac']
    if (!allowedExts.includes(ext) && !file.type?.startsWith('audio/')) {
      setUploadError('Unsupported format. Please select an audio file (.mp3, .m4a, .wav, or .webm).')
      return
    }

    if (fileAudioUrl) {
      URL.revokeObjectURL(fileAudioUrl)
    }

    const url = URL.createObjectURL(file)
    setFileAudioUrl(url)
    setSelectedFile(file)

    // Probe duration using HTML5 Audio metadata
    const audio = new Audio()
    audio.src = url
    audio.onloadedmetadata = () => {
      const dur = audio.duration
      setFileDuration(isNaN(dur) || !isFinite(dur) ? 0 : Math.round(dur))
    }
    audio.onerror = () => {
      setFileDuration(0)
    }
  }

  const clearUploadedFile = () => {
    if (fileAudioUrl) URL.revokeObjectURL(fileAudioUrl)
    setSelectedFile(null)
    setFileAudioUrl(null)
    setFileDuration(0)
    setUploadError(null)
  }

  // -------------------------------------------------------------
  // TAB 2: LIVE AUDIO RECORDING & CONTINUOUS STREAMING
  // -------------------------------------------------------------
  const startRecording = async () => {
    setMicError(null)
    setProcessingError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      streamRef.current = stream

      // Configure MediaRecorder with timeslice chunking for long sessions
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
        'audio/wav',
      ]
      let selectedMime = ''
      for (const m of mimeTypes) {
        if (MediaRecorder.isTypeSupported(m)) {
          selectedMime = m
          break
        }
      }

      const recorder = new MediaRecorder(stream, selectedMime ? { mimeType: selectedMime } : undefined)
      mediaRecorderRef.current = recorder
      chunksRef.current = []

      // Collect data every 1000ms so memory rolls continuously
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm'
        const audioBlob = new Blob(chunksRef.current, { type: mimeType })

        const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('mp4') ? 'm4a' : 'webm'
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
        const file = new File([audioBlob], `Lecture_Recording_${timestamp}.${ext}`, { type: mimeType })
        setRecordedFile(file)

        const previewUrl = URL.createObjectURL(audioBlob)
        setRecordAudioUrl(previewUrl)

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop())

        // Stop visualizer
        stopVisualizer()
      }

      // Start recording with 1-second timeslice for safe continuous chunking
      recorder.start(1000)
      setIsRecording(true)
      setIsPaused(false)
      setRecordedDuration(0)

      // Dynamic timer
      timerIntervalRef.current = window.setInterval(() => {
        setRecordedDuration((prev) => prev + 1)
      }, 1000)

      // Start Canvas frequency visualizer
      startVisualizer(stream)
    } catch (err: any) {
      console.warn('Microphone permission/access error:', err)
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError(
          'Microphone permission denied. To record lectures, please click the lock/settings icon in your browser URL bar and set Microphone to "Allow".',
        )
      } else {
        setMicError(`Could not access microphone: ${err.message || 'Unknown device error'}.`)
      }
    }
  }

  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause()
      setIsPaused(true)
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
    }
  }

  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume()
      setIsPaused(false)
      timerIntervalRef.current = window.setInterval(() => {
        setRecordedDuration((prev) => prev + 1)
      }, 1000)
    }
  }

  const stopRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current)
      timerIntervalRef.current = null
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    setIsRecording(false)
    setIsPaused(false)
  }

  const resetRecording = () => {
    stopRecording()
    if (recordAudioUrl) URL.revokeObjectURL(recordAudioUrl)
    setRecordedFile(null)
    setRecordAudioUrl(null)
    setRecordedDuration(0)
    setMicError(null)
  }

  // Visualizer implementation using Web Audio API
  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioCtx) return
      const audioCtx = new AudioCtx()
      audioContextRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 64
      source.connect(analyser)
      analyserRef.current = analyser

      const bufferLength = analyser.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)

      const draw = () => {
        if (!canvasRef.current || !analyserRef.current) return
        animationFrameRef.current = requestAnimationFrame(draw)

        analyserRef.current.getByteFrequencyData(dataArray)
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        ctx.clearRect(0, 0, canvas.width, canvas.height)
        const barWidth = (canvas.width / bufferLength) * 1.8
        let x = 0

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * canvas.height * 0.9
          // Vibrant purple gradient for wave bars
          ctx.fillStyle = i % 2 === 0 ? '#6366f1' : '#8b5cf6'
          ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight)
          x += barWidth + 2
        }
      }
      draw()
    } catch (e) {
      console.warn('Audio visualizer setup failed:', e)
    }
  }

  const stopVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
  }

  // -------------------------------------------------------------
  // ATTACH TO QUERY & PROCESSING SUBMISSION
  // -------------------------------------------------------------
  const activeAudioFile = activeTab === 'upload' ? selectedFile : recordedFile
  const canAttach = Boolean(activeAudioFile) && !isRecording && !isProcessing

  const handleSubmit = async () => {
    if (!activeAudioFile || isProcessing) return

    setProcessingError(null)
    setIsProcessing(true)

    // Stage 1: Uploading
    setProcessingStage(`Uploading audio recording (${formatFileSize(activeAudioFile.size)})...`)

    const formData = new FormData()
    formData.append('audio', activeAudioFile)
    if (customQuery.trim()) {
      formData.append('query', customQuery.trim())
    }
    if (selectedSubjectId) {
      formData.append('subjectId', selectedSubjectId)
    }
    if (selectedChapterId) {
      formData.append('chapterId', selectedChapterId)
    }
    if (chatId) {
      formData.append('chatId', chatId)
    }

    // Advance stages with realistic pacing
    const stage2Timeout = setTimeout(() => {
      setProcessingStage('Transcribing speech with Gemini multimodal audio AI...')
    }, 1800)

    const stage3Timeout = setTimeout(() => {
      setProcessingStage('Synthesizing high-yield study notes, definitions & takeaways...')
    }, 4500)

    const stage4Timeout = setTimeout(() => {
      setProcessingStage('Saving to Smart Notes & syncing chat thread...')
    }, 7500)

    try {
      const result = await api.processVoiceNote(formData)

      clearTimeout(stage2Timeout)
      clearTimeout(stage3Timeout)
      clearTimeout(stage4Timeout)

      setProcessingStage('Complete! Dropping into your Ask Flux session...')

      if (onProcessed) {
        onProcessed(result)
      } else if (onAttach) {
        onAttach({
          id: result.noteId,
          type: 'voice_note',
          name: activeAudioFile.name,
          file: activeAudioFile,
          size: activeAudioFile.size,
          extractedText: result.transcription,
          summary: result.summary,
        })
      }

      setTimeout(() => {
        handleCloseModal()
      }, 500)
    } catch (err: any) {
      clearTimeout(stage2Timeout)
      clearTimeout(stage3Timeout)
      clearTimeout(stage4Timeout)
      console.error('Voice note processing error:', err)
      setProcessingError(
        err.message || 'Failed to process voice note. Your audio is preserved locally so you can try again.',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  const handleCloseModal = () => {
    if (isRecording) {
      const confirmClose = window.confirm(
        'You have an active recording. Closing will discard this recording. Are you sure?',
      )
      if (!confirmClose) return
      stopRecording()
    }
    resetRecording()
    clearUploadedFile()
    onClose()
  }

  // Selected subject's chapters
  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId)
  const chapters = selectedSubject?.chapters || []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-100">
              <Mic size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Add Study Voice Note</h3>
              <p className="text-xs text-slate-500">Record or upload lecture audio for structured study notes</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleCloseModal}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto py-4 space-y-4 flex-1">
          {/* Optional Subject / Chapter Assignment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Course Assignment (Optional)
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value)
                  setSelectedChapterId('')
                }}
                disabled={isProcessing}
                className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Unassigned (General Lecture)</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Chapter / Topic (Optional)
              </label>
              <select
                value={selectedChapterId}
                onChange={(e) => setSelectedChapterId(e.target.value)}
                disabled={!selectedSubjectId || isProcessing || chapters.length === 0}
                className="w-full text-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:bg-slate-100"
              >
                <option value="">{selectedSubjectId ? 'All Chapters / General' : 'Select a course first'}</option>
                {chapters.map((ch: any) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              disabled={isRecording || isProcessing}
              onClick={() => setActiveTab('upload')}
              className={`rounded-xl py-2 text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'upload'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 disabled:opacity-40'
              }`}
            >
              <Upload size={14} /> Upload File (.mp3, .wav)
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setActiveTab('record')}
              className={`rounded-xl py-2 text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'record'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 disabled:opacity-40'
              }`}
            >
              <Mic size={14} /> Record Spoken Note
            </button>
          </div>

          {/* TAB 1: UPLOAD FILE */}
          {activeTab === 'upload' && (
            <div className="space-y-3">
              {uploadError && (
                <div className="flex items-start gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-500" />
                  <span>{uploadError}</span>
                </div>
              )}

              {!selectedFile ? (
                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/20 cursor-pointer">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mb-2">
                    <FileAudio size={24} />
                  </div>
                  <span className="text-sm font-bold text-slate-800">Select audio recording</span>
                  <span className="mt-1 text-xs text-slate-500">
                    Supports .mp3, .m4a, .wav, .webm, .ogg (up to 200MB)
                  </span>
                  <input
                    type="file"
                    accept="audio/*,.mp3,.m4a,.wav,.webm,.ogg,.aac"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileSelect(e.target.files[0])
                      }
                    }}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                        <FileAudio size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{selectedFile.name}</div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                          <span className="flex items-center gap-1">
                            <HardDrive size={12} /> {formatFileSize(selectedFile.size)}
                          </span>
                          {fileDuration > 0 && (
                            <span className="flex items-center gap-1 font-medium text-indigo-700">
                              <Clock size={12} /> {formatTime(fileDuration)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearUploadedFile}
                      disabled={isProcessing}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Remove audio"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {fileAudioUrl && (
                    <div className="pt-1">
                      <audio controls src={fileAudioUrl} className="w-full h-9 rounded-lg" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: RECORD SPOKEN NOTE */}
          {activeTab === 'record' && (
            <div className="space-y-3">
              {micError && (
                <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
                  <div className="space-y-1">
                    <div className="font-semibold">Microphone Access Needed</div>
                    <p>{micError}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-4">
                {isRecording ? (
                  <div className="w-full space-y-3">
                    {/* Live Waveform Canvas */}
                    <div className="w-full h-16 rounded-xl bg-slate-950/5 flex items-center justify-center overflow-hidden relative">
                      <canvas ref={canvasRef} width={380} height={64} className="w-full h-full" />
                      <div className="absolute top-2 right-2 flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-white/90 px-2 py-0.5 rounded-full shadow-2xs">
                        <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
                        <span>REC</span>
                      </div>
                    </div>

                    <div className="text-2xl font-mono font-bold text-slate-900 tracking-wider">
                      {formatTime(recordedDuration)}
                    </div>

                    <p className="text-xs text-slate-500">
                      {isPaused ? 'Recording paused' : 'Recording lecture continuously...'}
                    </p>

                    <div className="flex items-center justify-center gap-3 pt-1">
                      {isPaused ? (
                        <button
                          type="button"
                          onClick={resumeRecording}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shadow-sm"
                        >
                          <Play size={14} /> Resume
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={pauseRecording}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-300"
                        >
                          <Pause size={14} /> Pause
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 shadow-sm"
                      >
                        <Square size={14} className="fill-white" /> Stop
                      </button>
                    </div>
                  </div>
                ) : recordedFile ? (
                  <div className="w-full space-y-3 text-left">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <CheckCircle2 size={14} className="text-emerald-600" />
                          <span>Recording Complete</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Duration: <span className="font-semibold text-slate-700">{formatTime(recordedDuration)}</span> •
                          Size: {formatFileSize(recordedFile.size)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={resetRecording}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                      >
                        <RotateCcw size={12} /> Re-record
                      </button>
                    </div>

                    {recordAudioUrl && (
                      <div className="pt-1">
                        <audio controls src={recordAudioUrl} className="w-full h-9 rounded-lg" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mx-auto">
                      <Mic size={26} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-800">Ready to Record</div>
                      <p className="text-xs text-slate-500 mt-0.5 max-w-xs mx-auto">
                        Speak your study notes or leave recording during a 30–90+ min lecture.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startRecording}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-100 hover:brightness-110"
                    >
                      <Mic size={14} /> Start Recording
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Accompanying Question / Query Input */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Accompanying Question / Instructions (Optional)
            </label>
            <input
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              disabled={isProcessing}
              placeholder="e.g. Summarize the core theorems and definitions..."
              className="w-full text-xs rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Processing Progress Feedback Banner */}
          {isProcessing && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-200 text-indigo-900 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Loader2 size={16} className="animate-spin text-indigo-600" />
                <span>{processingStage || 'Processing audio note...'}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-indigo-200/60 overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full animate-pulse w-3/4" />
              </div>
            </div>
          )}

          {/* Processing Error Banner */}
          {processingError && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-500" />
              <div className="space-y-1">
                <div className="font-semibold">Processing Failed</div>
                <p>{processingError}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-400">
            {canAttach ? (
              <span className="text-emerald-600 font-medium flex items-center gap-1">
                <Check size={12} strokeWidth={3} /> Ready to process
              </span>
            ) : (
              'Select or record audio to continue'
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleCloseModal}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canAttach}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-200 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>Attach to Query</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
