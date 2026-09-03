import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react'
import {
  api,
  type SubjectItem,
  type VivaQuestionItem,
  type VivaEvaluationResult,
  type VivaSummaryResult,
  type ConceptItem,
} from '../../lib/apiClient'
import { PageHeader } from '../reusable'
import { useStudySessionTracker } from '../../hooks/useStudySessionTracker'

export function VivaAssessment() {
  const navigate = useNavigate()
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [loading, setLoading] = useState(true)

  // Configuration state
  const [stage, setStage] = useState<'config' | 'session' | 'summary'>('config')
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [selectedChapterId, setSelectedChapterId] = useState('')
  const [totalQuestions, setTotalQuestions] = useState(5)

  // Pipeline: Concept selection & Grounding
  const [chapterConcepts, setChapterConcepts] = useState<ConceptItem[]>([])
  const [selectedConceptIds, setSelectedConceptIds] = useState<string[]>([])
  const [testScope, setTestScope] = useState<'whole' | 'specific'>('whole')
  const [noteCount, setNoteCount] = useState<number>(0)
  const [loadingConcepts, setLoadingConcepts] = useState<boolean>(false)
  const [groundingMessage, setGroundingMessage] = useState<string | null>(null)

  // Active Session state
  const [questionIndex, setQuestionIndex] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState<VivaQuestionItem | null>(null)
  const [generatingQuestion, setGeneratingQuestion] = useState(false)
  const [evaluatingAnswer, setEvaluatingAnswer] = useState(false)
  const [history, setHistory] = useState<
    Array<{ question: string; answer: string; verdict: string; feedback: string }>
  >([])

  // Student answer state
  const [studentAnswer, setStudentAnswer] = useState('')
  const [currentEvaluation, setCurrentEvaluation] = useState<VivaEvaluationResult | null>(null)

  // Voice & Speech Recognition state
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)

  // Summary state
  const [summary, setSummary] = useState<VivaSummaryResult | null>(null)
  const [generatingSummary, setGeneratingSummary] = useState(false)

  // Track active study session
  useStudySessionTracker('quiz', selectedSubjectId)

  useEffect(() => {
    api.getSubjects()
      .then((subs) => {
        setSubjects(subs)
        if (subs.length > 0) {
          setSelectedSubjectId(subs[0].id)
          if (subs[0].chapters.length > 0) {
            setSelectedChapterId(subs[0].chapters[0].id)
          }
        }
      })
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedChapterId) {
      setChapterConcepts([])
      setNoteCount(0)
      return
    }
    setLoadingConcepts(true)
    api.getConceptsByChapter(selectedChapterId)
      .then((res) => {
        setChapterConcepts(res.concepts || [])
        setNoteCount(res.noteCount || 0)
        setSelectedConceptIds([])
        setTestScope('whole')
      })
      .catch((err) => console.warn('Load concepts error:', err))
      .finally(() => setLoadingConcepts(false))
  }, [selectedChapterId])

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SpeechRecognition) {
      const rec = new SpeechRecognition()
      rec.continuous = true
      rec.interimResults = true
      rec.lang = 'en-US'

      rec.onresult = (event: any) => {
        let transcript = ''
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript + ' '
        }
        setStudentAnswer(transcript.trim())
      }

      rec.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error)
        setIsListening(false)
        if (event.error === 'not-allowed') {
          setSpeechError('Microphone permission was denied. You can type your answer below.')
        } else {
          setSpeechError(`Speech error (${event.error}). You can type your answer below.`)
        }
      }

      rec.onend = () => {
        setIsListening(false)
      }

      recognitionRef.current = rec
    } else {
      setSpeechError('Speech recognition is not supported in this browser. You can type your answer directly.')
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {}
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const currentSubject = subjects.find((s) => s.id === selectedSubjectId)
  const currentChapter = currentSubject?.chapters.find((c) => c.id === selectedChapterId)

  // TTS Readout helper
  const speakQuestion = (text: string) => {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.95
    utterance.pitch = 1.0

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    window.speechSynthesis.speak(utterance)
  }

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
    }
  }

  // Toggle Microphone Recording
  const toggleListening = () => {
    if (isSpeaking) stopSpeaking()
    if (!recognitionRef.current) {
      setSpeechError('Speech recognition is not available. Please type your response.')
      return
    }

    if (isListening) {
      try {
        recognitionRef.current.stop()
      } catch {}
      setIsListening(false)
    } else {
      setSpeechError(null)
      try {
        recognitionRef.current.start()
        setIsListening(true)
      } catch (err) {
        console.warn('Could not start recognition:', err)
        setIsListening(false)
      }
    }
  }

  // Start Viva Session
  const handleStartViva = async () => {
    if (!selectedChapterId) {
      alert('Please choose a chapter for your viva.')
      return
    }

    setStage('session')
    setQuestionIndex(0)
    setHistory([])
    setCurrentEvaluation(null)
    setStudentAnswer('')
    fetchQuestion(0, [])
  }

  // Fetch ONE question dynamically
  const fetchQuestion = async (
    idx: number,
    currentHistory: Array<{ question: string; answer: string; verdict: string; feedback: string }>,
  ) => {
    setGeneratingQuestion(true)
    setCurrentEvaluation(null)
    setStudentAnswer('')

    try {
      const q = await api.getNextVivaQuestion({
        subjectId: selectedSubjectId,
        chapterId: selectedChapterId,
        questionIndex: idx,
        totalQuestions,
        history: currentHistory,
        conceptIds: testScope === 'specific' ? selectedConceptIds : [],
      })
      setCurrentQuestion(q)
      if (q.groundingPromptMessage) {
        setGroundingMessage(q.groundingPromptMessage)
      }
      // Auto-read question aloud for viva oral feel
      speakQuestion(q.question)
    } catch (err) {
      console.warn('Error fetching viva question:', err)
      const fallbackQ = {
        question: `Explain the fundamental concept of ${currentChapter?.title || 'this topic'} and its primary operational rules.`,
        topicArea: currentChapter?.title || 'Core Topic',
        targetConcept: 'Core Foundations',
        isFollowUp: false,
      }
      setCurrentQuestion(fallbackQ)
      speakQuestion(fallbackQ.question)
    } finally {
      setGeneratingQuestion(false)
    }
  }

  // Submit Spoken Answer for Immediate Evaluation
  const handleSubmitAnswer = async () => {
    if (!studentAnswer.trim()) {
      alert('Please speak or type your answer before submitting.')
      return
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {}
      setIsListening(false)
    }

    setEvaluatingAnswer(true)
    try {
      const evalResult = await api.evaluateVivaAnswer({
        subjectId: selectedSubjectId,
        chapterId: selectedChapterId,
        question: currentQuestion?.question || '',
        answer: studentAnswer.trim(),
        conceptId: currentQuestion?.targetConcept,
      })

      setCurrentEvaluation(evalResult)

      // Record in history
      const updatedHistory = [
        ...history,
        {
          question: currentQuestion?.question || '',
          answer: studentAnswer.trim(),
          verdict: evalResult.verdict,
          feedback: `${evalResult.strengths} | ${evalResult.missingOrErrors}`,
        },
      ]
      setHistory(updatedHistory)
    } catch (err) {
      console.warn('Evaluation failed:', err)
      alert('Failed to evaluate answer. Please try again.')
    } finally {
      setEvaluatingAnswer(false)
    }
  }

  // Proceed to Next Question or Final Summary
  const handleNextOrFinish = async () => {
    const nextIdx = questionIndex + 1
    if (nextIdx < totalQuestions) {
      setQuestionIndex(nextIdx)
      fetchQuestion(nextIdx, history)
    } else {
      // Completed all questions — generate session summary
      setStage('summary')
      setGeneratingSummary(true)
      try {
        const sum = await api.getVivaSummary({
          subjectId: selectedSubjectId,
          chapterId: selectedChapterId,
          history,
        })
        setSummary(sum)
      } catch (err) {
        console.warn('Failed to generate summary:', err)
      } finally {
        setGeneratingSummary(false)
      }
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 size={32} className="animate-spin text-amber-600" />
        <p className="text-xs text-slate-500 font-medium">Preparing Viva oral exam workspace...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if ('speechSynthesis' in window) window.speechSynthesis.cancel()
            navigate('/assessment')
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <ArrowLeft size={14} /> Back to Assessment Hub
        </button>
      </div>

      <PageHeader
        eyebrow="Mode 2: Oral Examination"
        title="Viva Oral Exam"
        description="Experience realistic oral questions read aloud with AI speech. Speak your answers, receive immediate verbal evaluations, and adaptive follow-up probing."
      />

      {/* ----------------- STAGE 1: CONFIGURATION ----------------- */}
      {stage === 'config' && (
        <div className="rounded-[32px] border border-slate-200 bg-white p-7 shadow-sm max-w-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Mic size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Configure Viva Session</h3>
              <p className="text-xs text-slate-500">Choose the academic topic and length for your oral test.</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1.5">Academic Subject</label>
              <select
                value={selectedSubjectId}
                onChange={(e) => {
                  const subId = e.target.value
                  setSelectedSubjectId(subId)
                  const sub = subjects.find((s) => s.id === subId)
                  if (sub && sub.chapters.length > 0) {
                    setSelectedChapterId(sub.chapters[0].id)
                  }
                }}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 font-semibold text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1.5">Chapter / Concept</label>
              <select
                value={selectedChapterId}
                onChange={(e) => setSelectedChapterId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 font-semibold text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
              >
                {currentSubject?.chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Scope & Concept Selection */}
            <div className="border-t border-slate-100 pt-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase tracking-wider text-slate-500">Scope:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTestScope('whole')
                        setSelectedConceptIds([])
                      }}
                      className={`rounded-xl px-3 py-1 font-bold transition cursor-pointer ${
                        testScope === 'whole'
                          ? 'bg-amber-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Whole Chapter
                    </button>
                    <button
                      type="button"
                      onClick={() => setTestScope('specific')}
                      className={`rounded-xl px-3 py-1 font-bold transition cursor-pointer ${
                        testScope === 'specific'
                          ? 'bg-amber-600 text-white'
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
                  <p className="text-[11px] font-semibold text-slate-600">Choose oral examination topics:</p>
                  {loadingConcepts ? (
                    <div className="flex items-center gap-2 py-2 text-xs text-slate-500">
                      <Loader2 size={13} className="animate-spin text-amber-600" /> Loading concepts...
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
                                ? 'bg-amber-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <CheckCircle2 size={12} className={isSelected ? 'text-white' : 'text-slate-300'} />
                            <span>{conc.name}</span>
                            {conc.importanceScore >= 0.6 && (
                              <span
                                className={`rounded-md px-1 py-0.2 text-[8px] font-extrabold uppercase ${
                                  isSelected ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-800'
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

            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1.5">Number of Questions</label>
              <div className="flex items-center gap-2">
                {[3, 5, 7, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setTotalQuestions(num)}
                    className={`flex-1 rounded-2xl py-2.5 text-xs font-bold transition cursor-pointer ${
                      totalQuestions === num
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {num} Questions
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 text-slate-700 space-y-1.5 leading-relaxed">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-600" /> Viva Exam Rules & Tips:
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-600">
                <li>The AI examiner generates one question at a time and reads it aloud.</li>
                <li>Tap the microphone button to record your verbal response.</li>
                <li>If an answer is weak, an adaptive follow-up will probe the same concept differently.</li>
                <li>Microphone issues? You can type your response directly into the answer box anytime.</li>
              </ul>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleStartViva}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:brightness-110 active:scale-95 transition cursor-pointer"
            >
              <span>Begin Viva Session</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ----------------- STAGE 2: LIVE VIVA SESSION ----------------- */}
      {stage === 'session' && (
        <div className="space-y-6 max-w-3xl">
          {/* SESSION STATUS HEADER */}
          <div className="flex items-center justify-between rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {currentSubject?.name} · {currentChapter?.title}
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Question {questionIndex + 1} of {totalQuestions}
              </h3>
              {groundingMessage && (
                <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-100">
                  <BookOpen size={11} /> {groundingMessage}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {currentQuestion?.isFollowUp && (
                <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[10px] font-extrabold text-orange-800 uppercase tracking-wider">
                  Adaptive Follow-up
                </span>
              )}
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                {history.length} Answered
              </span>
            </div>
          </div>

          {/* EXAMINER'S QUESTION CARD */}
          <div className="rounded-[32px] border border-amber-200/80 bg-gradient-to-br from-amber-50/40 via-white to-orange-50/30 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-600 text-white text-[11px]">
                  Q
                </span>
                <span>Examiner Question</span>
              </div>

              {/* TTS Audio Controls */}
              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) {
                    stopSpeaking()
                  } else if (currentQuestion) {
                    speakQuestion(currentQuestion.question)
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  isSpeaking
                    ? 'bg-amber-600 text-white shadow-xs animate-pulse'
                    : 'border border-amber-200 bg-white text-amber-800 hover:bg-amber-50'
                }`}
              >
                {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{isSpeaking ? 'Stop Audio' : 'Listen Again'}</span>
              </button>
            </div>

            {generatingQuestion ? (
              <div className="flex items-center gap-2 py-6 text-xs text-slate-500 font-bold">
                <Loader2 size={16} className="animate-spin text-amber-600" />
                <span>Examiner is formulating your next question...</span>
              </div>
            ) : (
              <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-relaxed">
                "{currentQuestion?.question}"
              </div>
            )}
          </div>

          {/* STUDENT SPOKEN / TYPED ANSWER SECTION */}
          {!currentEvaluation && (
            <div className="rounded-[32px] border border-slate-200 bg-white p-6 sm:p-7 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Spoken Answer</div>
                {isListening && (
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-600 animate-pulse">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
                    <span>Listening... speak clearly</span>
                  </div>
                )}
              </div>

              {/* Speech Error Banner */}
              {speechError && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900 font-medium flex items-center gap-2">
                  <AlertCircle size={14} className="text-rose-600 shrink-0" />
                  <span>{speechError}</span>
                </div>
              )}

              {/* Answer Text Display / Editable Textarea */}
              <div>
                <textarea
                  rows={4}
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  placeholder="Tap the microphone to speak, or type your answer here..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Action Bar with Microphone and Submit */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition shadow-xs cursor-pointer ${
                      isListening
                        ? 'bg-rose-600 text-white animate-pulse shadow-rose-500/30'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isListening ? <MicOff size={16} /> : <Mic size={16} className="text-amber-600" />}
                    <span>{isListening ? 'Stop Recording' : 'Speak Answer'}</span>
                  </button>

                  {studentAnswer && (
                    <button
                      type="button"
                      onClick={() => setStudentAnswer('')}
                      className="text-xs font-bold text-slate-400 hover:text-slate-600 px-2 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSubmitAnswer}
                  disabled={evaluatingAnswer || !studentAnswer.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-95 disabled:opacity-50 transition cursor-pointer"
                >
                  {evaluatingAnswer ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Examiner Evaluating...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Spoken Answer</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* IMMEDIATE AI EVALUATION CARD */}
          {currentEvaluation && (
            <div
              className={`rounded-[32px] border p-6 sm:p-7 shadow-sm space-y-4 animate-in fade-in duration-300 ${
                currentEvaluation.verdict === 'Correct'
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : currentEvaluation.verdict === 'Partially Correct'
                  ? 'border-amber-200 bg-amber-50/40'
                  : 'border-rose-200 bg-rose-50/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${
                      currentEvaluation.verdict === 'Correct'
                        ? 'bg-emerald-100 text-emerald-800'
                        : currentEvaluation.verdict === 'Partially Correct'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {currentEvaluation.verdict === 'Correct'
                      ? '✓ Correct'
                      : currentEvaluation.verdict === 'Partially Correct'
                      ? '⚡ Partially Correct'
                      : '✗ Incorrect'}
                  </span>
                  <span className="text-xs font-bold text-slate-500">Score: {currentEvaluation.score} / 10</span>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80 space-y-1">
                  <span className="font-bold text-emerald-800 block">Strengths & Accurate Points:</span>
                  <p className="text-slate-700 leading-relaxed">{currentEvaluation.strengths}</p>
                </div>

                {currentEvaluation.verdict !== 'Correct' && (
                  <>
                    <div className="rounded-2xl bg-white p-3.5 border border-rose-200/80 space-y-1">
                      <span className="font-bold text-rose-800 block">Missing Concepts or Gaps:</span>
                      <p className="text-slate-700 leading-relaxed">{currentEvaluation.missingOrErrors}</p>
                    </div>

                    <div className="rounded-2xl bg-white p-3.5 border border-amber-200/80 space-y-1">
                      <span className="font-bold text-amber-900 block">Model Answer & Correction:</span>
                      <p className="text-slate-700 leading-relaxed">{currentEvaluation.correction}</p>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-2.5 text-xs font-bold text-white hover:bg-slate-800 active:scale-95 transition cursor-pointer"
                >
                  <span>{questionIndex + 1 < totalQuestions ? 'Next Question' : 'View Viva Summary'}</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ----------------- STAGE 3: VIVA SUMMARY REPORT ----------------- */}
      {stage === 'summary' && (
        <div className="rounded-[32px] border border-slate-200 bg-white p-7 sm:p-8 shadow-sm max-w-3xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Oral Assessment Complete</span>
              <h3 className="text-2xl font-extrabold text-slate-900">Viva Examination Results</h3>
              <p className="mt-1 text-xs text-slate-500">
                {currentSubject?.name} · {currentChapter?.title}
              </p>
            </div>

            {summary && (
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-xl font-black text-white shadow-md shadow-amber-500/20">
                  {summary.overallScore}%
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">{summary.performanceRating}</div>
                  <div className="text-[11px] text-slate-500">{history.length} Questions Evaluated</div>
                </div>
              </div>
            )}
          </div>

          {generatingSummary ? (
            <div className="flex items-center justify-center gap-2.5 py-12 text-xs font-bold text-slate-500">
              <Loader2 size={18} className="animate-spin text-amber-600" />
              <span>Consolidating examiner observations and compiling weakness summary...</span>
            </div>
          ) : summary ? (
            <div className="space-y-6">
              {/* WEAK CONCEPTS IDENTIFIED */}
              {summary.weakConcepts && summary.weakConcepts.length > 0 && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-900 uppercase tracking-wider">
                    <XCircle size={16} className="text-rose-600" />
                    <span>Weak Concepts Identified During Viva</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {summary.weakConcepts.map((concept, idx) => (
                      <div key={idx} className="rounded-xl bg-white p-3 border border-rose-100 text-xs text-slate-800 font-semibold flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                        <span>{concept}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CONSOLIDATED AI TEACHING SUMMARY */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-2 text-xs text-slate-700 leading-relaxed">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Lightbulb size={16} className="text-amber-600" />
                  <span>Consolidated AI Examiner Advice</span>
                </div>
                <p className="whitespace-pre-line">{summary.summaryTeaching}</p>
              </div>

              {/* QUESTION HISTORY REVIEW */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Question-by-Question Transcript
                </div>
                {history.map((h, idx) => (
                  <div key={idx} className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold text-slate-900">
                      <span>Q{idx + 1}: {h.question}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          h.verdict === 'Correct'
                            ? 'bg-emerald-100 text-emerald-800'
                            : h.verdict === 'Partially Correct'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {h.verdict}
                      </span>
                    </div>
                    <div className="text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="font-semibold text-slate-900">Spoken Answer:</span> "{h.answer}"
                    </div>
                  </div>
                ))}
              </div>

              {/* BOTTOM ACTIONS */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStage('config')}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <RotateCcw size={14} /> Start New Viva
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
          ) : null}
        </div>
      )}
    </div>
  )
}
