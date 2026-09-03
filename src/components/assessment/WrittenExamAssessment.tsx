import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock3,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react'
import {
  api,
  type SubjectItem,
  type WrittenExamPaperResponse,
  type WrittenExamGradingResponse,
  type ConceptItem,
} from '../../lib/apiClient'
import { PageHeader } from '../reusable'
import { useStudySessionTracker } from '../../hooks/useStudySessionTracker'

const EXAM_MINUTES_PER_MARK = 1

export function WrittenExamAssessment() {
  const navigate = useNavigate()
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [loading, setLoading] = useState(true)

  // Stage state: 'config' | 'exam' | 'results'
  const [stage, setStage] = useState<'config' | 'exam' | 'results'>('config')

  // Config state
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([])
  const [totalMarks, setTotalMarks] = useState(30)
  const [customMarksInput, setCustomMarksInput] = useState('')

  // Pipeline: Concept selection & Grounding
  const [chapterConcepts, setChapterConcepts] = useState<ConceptItem[]>([])
  const [selectedConceptIds, setSelectedConceptIds] = useState<string[]>([])
  const [testScope, setTestScope] = useState<'whole' | 'specific'>('whole')
  const [noteCount, setNoteCount] = useState<number>(0)
  const [loadingConcepts, setLoadingConcepts] = useState<boolean>(false)

  // Exam Paper state
  const [paperData, setPaperData] = useState<WrittenExamPaperResponse | null>(null)
  const [generatingPaper, setGeneratingPaper] = useState(false)

  // Timer state
  const [remainingSeconds, setRemainingSeconds] = useState(30 * 60)
  const [isOvertime, setIsOvertime] = useState(false)
  const [overtimeSeconds, setOvertimeSeconds] = useState(0)
  const timerRef = useRef<any>(null)

  // Upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploadPreviews, setUploadPreviews] = useState<string[]>([])
  const [gradingExam, setGradingExam] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Results state
  const [gradingResult, setGradingResult] = useState<WrittenExamGradingResponse | null>(null)
  const [openQuestions, setOpenQuestions] = useState<Record<number, boolean>>({})

  // Study session tracker
  useStudySessionTracker('quiz', selectedSubjectId)

  useEffect(() => {
    api.getSubjects()
      .then((subs) => {
        setSubjects(subs)
        if (subs.length > 0) {
          setSelectedSubjectId(subs[0].id)
          if (subs[0].chapters.length > 0) {
            setSelectedChapterIds([subs[0].chapters[0].id])
          }
        }
      })
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (selectedChapterIds.length === 0) {
      setChapterConcepts([])
      setNoteCount(0)
      return
    }
    setLoadingConcepts(true)
    api.getConceptsByChapter(selectedChapterIds[0])
      .then((res) => {
        setChapterConcepts(res.concepts || [])
        setNoteCount(res.noteCount || 0)
        setSelectedConceptIds([])
        setTestScope('whole')
      })
      .catch((err) => console.warn('Load concepts error:', err))
      .finally(() => setLoadingConcepts(false))
  }, [selectedChapterIds])

  // Timer effect
  useEffect(() => {
    if (stage === 'exam') {
      timerRef.current = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            setIsOvertime(true)
            setOvertimeSeconds((ot) => ot + 1)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [stage])

  const currentSubject = subjects.find((s) => s.id === selectedSubjectId)
  const effectiveMarks = totalMarks
  const calculatedTimeMinutes = Math.max(5, Math.round(effectiveMarks * EXAM_MINUTES_PER_MARK))

  const toggleChapterSelection = (chId: string) => {
    setSelectedChapterIds((prev) =>
      prev.includes(chId) ? (prev.length > 1 ? prev.filter((id) => id !== chId) : prev) : [...prev, chId],
    )
  }

  // Start Exam: Generate Question Paper
  const handleStartExam = async () => {
    if (selectedChapterIds.length === 0) {
      alert('Please select at least one chapter for your exam.')
      return
    }

    setGeneratingPaper(true)
    try {
      const res = await api.generateWrittenExamPaper({
        subjectId: selectedSubjectId,
        chapterIds: selectedChapterIds,
        totalMarks: effectiveMarks,
        conceptIds: testScope === 'specific' ? selectedConceptIds : [],
      })

      setPaperData(res)
      setRemainingSeconds(res.timeLimitMinutes * 60)
      setIsOvertime(false)
      setOvertimeSeconds(0)
      setStage('exam')
    } catch (err: any) {
      alert(err.message || 'Failed to generate written exam paper.')
    } finally {
      setGeneratingPaper(false)
    }
  }

  // File Upload Handling
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    setUploadError(null)
    setSelectedFiles((prev) => [...prev, ...files])

    // Generate previews for images
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onload = (ev) => {
          if (ev.target?.result) {
            setUploadPreviews((prev) => [...prev, ev.target!.result as string])
          }
        }
        reader.readAsDataURL(file)
      } else {
        // PDF placeholder indicator
        setUploadPreviews((prev) => [...prev, 'pdf-file'])
      }
    })
  }

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
    setUploadPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  // Submit Handwritten Answers for Grading
  const handleSubmitForGrading = async () => {
    if (!paperData) return
    if (selectedFiles.length === 0) {
      setUploadError('Please upload at least one photo or PDF scan of your handwritten answer sheet.')
      return
    }

    if (timerRef.current) clearInterval(timerRef.current)
    setGradingExam(true)
    setUploadError(null)

    const formData = new FormData()
    formData.append('attemptId', paperData.attemptId)
    formData.append('overtimeSeconds', String(overtimeSeconds))
    formData.append('overtimeMinutes', String(Math.round(overtimeSeconds / 60)))

    selectedFiles.forEach((f) => {
      formData.append('files', f)
    })

    try {
      const result = await api.gradeWrittenExam(formData)
      setGradingResult(result)
      setStage('results')
      // Open first question by default
      setOpenQuestions({ 1: true })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err: any) {
      console.error('Grading failed:', err)
      setUploadError(err.message || 'Failed to grade written exam. Please check image clarity and try again.')
    } finally {
      setGradingExam(false)
    }
  }

  // Format MM:SS
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const s = secs % 60
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const overtimeDeductionNow = Math.floor(overtimeSeconds / 300) * 2

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 size={32} className="animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Setting up Written Exam environment...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (timerRef.current) clearInterval(timerRef.current)
            navigate('/assessment')
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <ArrowLeft size={14} /> Back to Assessment Hub
        </button>
      </div>

      <PageHeader
        eyebrow="Mode 3: Pen & Paper Examination"
        title="Written Exam"
        description="Formal university question paper generation with proportional time limits, overtime negative marking (-2 marks/5 min), and Gemini Vision handwriting grading."
      />

      {/* ----------------- STAGE 1: CONFIGURATION ----------------- */}
      {stage === 'config' && (
        <div className="rounded-[32px] border border-slate-200 bg-white p-7 sm:p-8 shadow-sm max-w-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <FileText size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Configure Written Exam Paper</h3>
              <p className="text-xs text-slate-500">
                Select your chapters and total marks. The time limit scales automatically at 1 minute per mark.
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            {/* SUBJECT */}
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1.5">Academic Subject</label>
              <select
                value={selectedSubjectId}
                onChange={(e) => {
                  const subId = e.target.value
                  setSelectedSubjectId(subId)
                  const sub = subjects.find((s) => s.id === subId)
                  if (sub && sub.chapters.length > 0) {
                    setSelectedChapterIds([sub.chapters[0].id])
                  }
                }}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            {/* CHAPTERS MULTI-SELECT */}
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Chapters Covered (Select One or Multiple)
              </label>
              <div className="flex flex-wrap gap-2">
                {currentSubject?.chapters.map((ch) => {
                  const isSelected = selectedChapterIds.includes(ch.id)
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleChapterSelection(ch.id)}
                      className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}
                      {ch.title}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Scope & Concept Selection */}
            <div className="border-t border-slate-100 pt-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase tracking-wider text-slate-500">Exam Scope:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTestScope('whole')
                        setSelectedConceptIds([])
                      }}
                      className={`rounded-xl px-3 py-1 font-bold transition cursor-pointer ${
                        testScope === 'whole'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Whole Chapters
                    </button>
                    <button
                      type="button"
                      onClick={() => setTestScope('specific')}
                      className={`rounded-xl px-3 py-1 font-bold transition cursor-pointer ${
                        testScope === 'specific'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Specific Concepts {selectedConceptIds.length > 0 ? `(${selectedConceptIds.length})` : ''}
                    </button>
                  </div>
                </div>

                <div>
                  {noteCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-100">
                      <BookOpen size={12} /> Grounded in {noteCount} of your note{noteCount > 1 ? 's' : ''}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-700 border border-amber-100">
                      <Sparkles size={12} /> Add notes on this chapter for more tailored questions.
                    </span>
                  )}
                </div>
              </div>

              {testScope === 'specific' && (
                <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600">Select concepts to emphasize on this question paper:</p>
                  {loadingConcepts ? (
                    <div className="flex items-center gap-2 py-2 text-xs text-slate-500">
                      <Loader2 size={13} className="animate-spin text-emerald-600" /> Loading concepts...
                    </div>
                  ) : chapterConcepts.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-1">No concepts mapped yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {chapterConcepts.map((conc) => {
                        const isSelected = selectedConceptIds.includes(conc.id)
                        return (
                          <button
                            key={conc.id}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setSelectedConceptIds((prev) => prev.filter((id) => id !== conc.id))
                              } else {
                                setSelectedConceptIds((prev) => [...prev, conc.id])
                              }
                            }}
                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <CheckCircle2 size={12} className={isSelected ? 'text-white' : 'text-slate-300'} />
                            <span>{conc.name}</span>
                            {conc.importanceScore >= 0.6 && (
                              <span
                                className={`rounded-md px-1 py-0.2 text-[8px] font-extrabold uppercase ${
                                  isSelected ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                High-Yield
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* TOTAL MARKS SELECTION */}
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1.5">Total Marks for Paper</label>
              <div className="flex flex-wrap items-center gap-2">
                {[10, 20, 30, 50].map((marks) => (
                  <button
                    key={marks}
                    type="button"
                    onClick={() => {
                      setTotalMarks(marks)
                      setCustomMarksInput('')
                    }}
                    className={`flex-1 min-w-[70px] rounded-2xl py-2.5 text-xs font-bold transition cursor-pointer ${
                      totalMarks === marks && !customMarksInput
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {marks} Marks
                  </button>
                ))}
                <div className="flex-1 min-w-[110px]">
                  <input
                    type="number"
                    min={5}
                    max={100}
                    placeholder="Custom marks..."
                    value={customMarksInput}
                    onChange={(e) => {
                      setCustomMarksInput(e.target.value)
                      const val = parseInt(e.target.value, 10)
                      if (!isNaN(val) && val > 0) {
                        setTotalMarks(val)
                      }
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* TIME LIMIT CALCULATION CONFIRMATION BANNER */}
            <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 space-y-2 text-slate-700 leading-relaxed">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-emerald-900 text-xs flex items-center gap-1.5">
                  <Clock3 size={15} className="text-emerald-700" /> Time Limit Allocation:
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                  {calculatedTimeMinutes} Minutes ({EXAM_MINUTES_PER_MARK} min/mark)
                </span>
              </div>
              <p className="text-xs text-slate-600">
                You will have exactly <strong>{calculatedTimeMinutes} minutes</strong> to solve the paper on physical pen and paper. If time expires, an overtime timer starts and deducts <strong>-2 marks per full 5 minutes overdue</strong>.
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleStartExam}
              disabled={generatingPaper || selectedChapterIds.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:brightness-110 active:scale-95 disabled:opacity-50 transition cursor-pointer"
            >
              {generatingPaper ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Generating Question Paper with Gemini...</span>
                </>
              ) : (
                <>
                  <span>Generate Paper & Start Timer</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ----------------- STAGE 2: LIVE QUESTION PAPER & SUBMISSION ----------------- */}
      {stage === 'exam' && paperData && (
        <div className="space-y-6 max-w-3xl">
          {/* TIMER BAR */}
          <div
            className={`sticky top-4 z-20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[28px] border p-4 sm:p-5 shadow-lg backdrop-blur-md transition-all ${
              isOvertime
                ? 'border-rose-300 bg-rose-50/95 text-rose-950 shadow-rose-500/20'
                : 'border-slate-200 bg-white/95 text-slate-900 shadow-slate-200/50'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  isOvertime ? 'bg-rose-600 text-white animate-pulse' : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <Clock3 size={20} />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isOvertime ? 'Overtime Negative Marking Active' : 'Exam Countdown'}
                </div>
                <div className="text-xl font-black tracking-tight">
                  {isOvertime ? `+${formatTime(overtimeSeconds)} Overtime` : `${formatTime(remainingSeconds)} Remaining`}
                </div>
              </div>
            </div>

            {isOvertime ? (
              <div className="flex items-center gap-2 rounded-2xl bg-rose-100/80 px-3.5 py-1.5 text-xs font-bold text-rose-900 border border-rose-200">
                <AlertTriangle size={14} className="text-rose-600 shrink-0" />
                <span>Penalty: -{overtimeDeductionNow} marks (-2 marks / 5 min)</span>
              </div>
            ) : (
              <div className="text-xs text-slate-500 font-semibold">
                Total Allotted: {paperData.timeLimitMinutes} min ({paperData.totalMarks} marks)
              </div>
            )}
          </div>

          {/* QUESTION PAPER READER */}
          <div className="rounded-[32px] border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            {/* Paper Header */}
            <div className="text-center pb-6 border-b border-slate-100 space-y-1">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600">
                University Examination Board
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900">{paperData.subjectName}</h3>
              <p className="text-xs text-slate-500 font-medium">
                {paperData.chapterNames.join(', ')} · Total Marks: {paperData.totalMarks} · Time: {paperData.timeLimitMinutes} Minutes
              </p>
              <div className="pt-2 text-[11px] text-slate-400 italic">
                Instructions: Answer on physical paper. Clearly write question numbers. Upload clear photos when done.
              </div>
              {paperData.groundingPromptMessage && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-100">
                  <BookOpen size={12} /> {paperData.groundingPromptMessage}
                </div>
              )}
            </div>

            {/* Questions List */}
            <div className="space-y-6">
              {paperData.questionPaper.map((q) => (
                <div key={q.id || q.number} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-2 text-sm font-extrabold text-slate-900">
                      <span className="text-emerald-700 shrink-0 font-black">Q{q.number}.</span>
                      <span className="leading-relaxed">{q.question}</span>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                      [{q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}]
                    </span>
                  </div>
                  {q.section && (
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-6">
                      {q.section}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* SUBMISSION & PHOTO UPLOAD ZONE */}
          <div className="rounded-[32px] border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Camera size={18} />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">Upload Handwritten Answer Sheets</h4>
                <p className="text-xs text-slate-500">
                  Take photos of all handwritten answer pages or attach a scanned PDF document.
                </p>
              </div>
            </div>

            {uploadError && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900 font-medium flex items-center gap-2">
                <AlertCircle size={15} className="text-rose-600 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Drag & Drop File Input */}
            <label className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-8 text-center hover:border-emerald-400 hover:bg-emerald-50/20 transition cursor-pointer">
              <UploadCloud size={32} className="text-slate-400 mb-2" />
              <span className="text-xs font-bold text-slate-700">Click to upload photo(s) or PDF</span>
              <span className="text-[11px] text-slate-400 mt-0.5">Supports PNG, JPG, JPEG, WEBP, and PDF</span>
              <input
                type="file"
                multiple
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {/* Uploaded File Previews */}
            {selectedFiles.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Attached Pages ({selectedFiles.length})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-2xl border border-slate-200 bg-slate-50 p-2 text-xs flex flex-col items-center justify-center text-center overflow-hidden group"
                    >
                      {uploadPreviews[idx] && uploadPreviews[idx] !== 'pdf-file' ? (
                        <img
                          src={uploadPreviews[idx]}
                          alt={`Page ${idx + 1}`}
                          className="h-24 w-full object-cover rounded-xl mb-1.5"
                        />
                      ) : (
                        <div className="h-24 w-full flex items-center justify-center bg-indigo-50 rounded-xl mb-1.5 text-indigo-600 font-bold">
                          <FileText size={28} />
                        </div>
                      )}
                      <span className="text-[11px] font-semibold text-slate-700 line-clamp-1 w-full px-1">
                        {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(idx)}
                        className="absolute top-3 right-3 rounded-full bg-slate-900/80 text-white p-1 hover:bg-rose-600 transition cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 flex justify-end">
              <button
                type="button"
                onClick={handleSubmitForGrading}
                disabled={gradingExam || selectedFiles.length === 0}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:brightness-110 active:scale-95 disabled:opacity-50 transition cursor-pointer"
              >
                {gradingExam ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Gemini Vision is Reading & Grading Handwriting...</span>
                  </>
                ) : (
                  <>
                    <span>Submit & Grade My Handwritten Exam</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- STAGE 3: GRADING RESULTS REPORT ----------------- */}
      {stage === 'results' && gradingResult && (
        <div className="rounded-[32px] border border-slate-200 bg-white p-7 sm:p-8 shadow-sm max-w-3xl space-y-7">
          {/* Header Score Card */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 pb-6 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                Grading Complete · Gemini Vision AI
              </span>
              <h3 className="text-2xl font-black text-slate-900">Exam Results & Score Breakdown</h3>
              <p className="mt-1 text-xs text-slate-500">
                Handwritten answer sheets graded strictly against the stored marking rubric.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-700 text-2xl font-black text-white shadow-lg shadow-emerald-600/25">
                {gradingResult.score}/{gradingResult.totalMarks}
              </div>
            </div>
          </div>

          {/* OVERTIME DEDUCTION LINE ITEM (TRANSPARENT BREAKDOWN) */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-900 mb-1">Score Calculation Breakdown:</div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Raw Score (Rubric Marks Awarded):</span>
              <span className="font-bold text-slate-900">
                {gradingResult.rawScore} / {gradingResult.totalMarks}
              </span>
            </div>
            {gradingResult.negativeMarkingDeducted > 0 ? (
              <div className="flex items-center justify-between text-rose-700 font-semibold">
                <span>
                  Overtime Penalty ({gradingResult.overtimeMinutes} min overdue, -2 marks per 5 min):
                </span>
                <span className="font-extrabold">-{gradingResult.negativeMarkingDeducted} Marks</span>
              </div>
            ) : (
              <div className="flex items-center justify-between text-emerald-700 font-semibold">
                <span>Overtime Penalty:</span>
                <span>0 Marks (Submitted On Time)</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-black text-slate-900">
              <span>Net Final Score:</span>
              <span className="text-emerald-700">
                {gradingResult.score} / {gradingResult.totalMarks} (
                {Math.round((gradingResult.score / (gradingResult.totalMarks || 1)) * 100)}%)
              </span>
            </div>
          </div>

          {/* TEACHER CRITIQUE BANNER */}
          {gradingResult.teacherCritique && (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-1 text-xs text-slate-700 leading-relaxed">
              <span className="font-bold text-indigo-900 block flex items-center gap-1.5">
                <Sparkles size={14} className="text-indigo-600" /> Professor's General Critique:
              </span>
              <p>{gradingResult.teacherCritique}</p>
            </div>
          )}

          {/* PER-QUESTION BREAKDOWN ACCORDION */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Per-Question Grading & Rubric Evaluation
            </div>

            {gradingResult.perQuestionResults.map((r) => {
              const isOpen = openQuestions[r.questionNumber] ?? false
              const isFullMarks = r.marksAwarded === r.maxMarks
              return (
                <div key={r.questionNumber} className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenQuestions((prev) => ({
                        ...prev,
                        [r.questionNumber]: !prev[r.questionNumber],
                      }))
                    }
                    className="flex w-full items-center justify-between text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 font-extrabold text-slate-900">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px]">
                        Q{r.questionNumber}
                      </span>
                      <span>
                        Marks Awarded: {r.marksAwarded} / {r.maxMarks}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          isFullMarks
                            ? 'bg-emerald-100 text-emerald-800'
                            : r.marksAwarded > 0
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {isFullMarks ? 'Full Marks' : r.marksAwarded > 0 ? 'Partial Credit' : 'Zero Marks'}
                      </span>
                      {isOpen ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                        <span className="font-bold text-slate-900 block">Evaluator Feedback:</span>
                        <p className="text-slate-700 leading-relaxed">{r.feedback}</p>
                      </div>

                      {r.studentMissing && r.studentMissing !== 'None.' && (
                        <div className="rounded-xl bg-rose-50 p-3 border border-rose-100 text-rose-950 space-y-1">
                          <span className="font-bold text-rose-800 block">Missing Points from Student Response:</span>
                          <p>{r.studentMissing}</p>
                        </div>
                      )}

                      {r.modelAnswer && (
                        <div className="rounded-xl bg-emerald-50/80 p-3 border border-emerald-100 text-emerald-950 space-y-1">
                          <span className="font-bold text-emerald-900 block">Expected Model Answer (Rubric):</span>
                          <p className="leading-relaxed">{r.modelAnswer}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* BOTTOM ACTIONS */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setStage('config')
                setGradingResult(null)
              }}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <RotateCcw size={14} /> Take Another Exam
            </button>
            <button
              type="button"
              onClick={() => navigate('/assessment')}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <span>Done</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
