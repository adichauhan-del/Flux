import { useState, useEffect } from 'react'
import { useNavigate, useParams, useLocation, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Lightbulb,
  ListChecks,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { api, type QuizItem, type SubjectItem, type McqMistakeTeachingItem, type ConceptItem } from '../../lib/apiClient'
import { DifficultyBadge, PageHeader, QuestionCard, QuizCard } from '../reusable'
import { useStudySessionTracker } from '../../hooks/useStudySessionTracker'

// -------------------------------------------------------------
// MCQ Catalog & Custom Test Configurator
// -------------------------------------------------------------
export function McqAssessmentCatalog() {
  const navigate = useNavigate()
  const location = useLocation()
  const selectedChapterId = (location.state as any)?.selectedChapterId

  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [loading, setLoading] = useState(true)

  // Custom builder state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('')
  const [selectedChapter, setSelectedChapter] = useState<string>('')
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [buildingTest, setBuildingTest] = useState(false)

  // Pipeline: Concept selection & Note Grounding
  const [chapterConcepts, setChapterConcepts] = useState<ConceptItem[]>([])
  const [selectedConceptIds, setSelectedConceptIds] = useState<string[]>([])
  const [testScope, setTestScope] = useState<'whole' | 'specific'>('whole')
  const [noteCount, setNoteCount] = useState<number>(0)
  const [loadingConcepts, setLoadingConcepts] = useState<boolean>(false)

  useEffect(() => {
    Promise.all([api.getAdaptiveCatalog(), api.getSubjects()])
      .then(([catalog, subs]) => {
        setQuizzes(catalog)
        setSubjects(subs)
        if (subs.length > 0) {
          setSelectedSubjectId(subs[0].id)
          if (subs[0].chapters.length > 0) {
            setSelectedChapter(subs[0].chapters[0].id)
          }
        }
      })
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedChapter) {
      setChapterConcepts([])
      setNoteCount(0)
      return
    }
    setLoadingConcepts(true)
    api.getConceptsByChapter(selectedChapter)
      .then((res) => {
        setChapterConcepts(res.concepts || [])
        setNoteCount(res.noteCount || 0)
        setSelectedConceptIds([])
        setTestScope('whole')
      })
      .catch((err) => console.warn('Load concepts error:', err))
      .finally(() => setLoadingConcepts(false))
  }, [selectedChapter])

  const currentSubject = subjects.find((s) => s.id === selectedSubjectId)

  const handleStartCustomTest = () => {
    if (!selectedChapter) {
      alert('Please select a chapter to practice.')
      return
    }
    setBuildingTest(true)
    const qParam = testScope === 'specific' && selectedConceptIds.length > 0
      ? `?conceptIds=${encodeURIComponent(selectedConceptIds.join(','))}`
      : ''
    navigate(`/assessment/mcq/quiz-${selectedChapter}${qParam}`)
  }

  const noteQuizzes = quizzes.filter((q) => q.source === 'smart_notes' || q.id.startsWith('quiz-note-'))
  const courseQuizzes = quizzes.filter((q) => q.source !== 'smart_notes' && !q.id.startsWith('quiz-note-'))

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/assessment')}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <ArrowLeft size={14} /> Back to Assessment Hub
        </button>
      </div>

      <PageHeader
        eyebrow="Mode 1: Multiple Choice"
        title="MCQ Assessment Center"
        description="Select an adaptive assessment or customize a chapter test. Receive full AI mistake teaching blocks upon submission."
      />

      {/* CUSTOM TEST CONFIGURATOR */}
      <div className="rounded-[32px] border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ListChecks size={18} />
          </div>
          <h3 className="text-base font-bold text-slate-900">Custom MCQ Test Builder</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Subject</label>
            <select
              value={selectedSubjectId}
              onChange={(e) => {
                const subId = e.target.value
                setSelectedSubjectId(subId)
                const sub = subjects.find((s) => s.id === subId)
                if (sub && sub.chapters.length > 0) {
                  setSelectedChapter(sub.chapters[0].id)
                } else {
                  setSelectedChapter('')
                }
              }}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Chapter</label>
            <select
              value={selectedChapter}
              onChange={(e) => setSelectedChapter(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              {currentSubject?.chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Difficulty Tier</label>
            <div className="flex items-center gap-1.5">
              {(['Easy', 'Medium', 'Hard'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDifficulty(tier)}
                  className={`flex-1 rounded-2xl py-2.5 text-xs font-bold transition cursor-pointer ${
                    difficulty === tier
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pipeline: Concept Selection & Grounding Indicator */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Test Scope:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTestScope('whole')
                    setSelectedConceptIds([])
                  }}
                  className={`rounded-xl px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    testScope === 'whole'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Whole Chapter
                </button>
                <button
                  type="button"
                  onClick={() => setTestScope('specific')}
                  className={`rounded-xl px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    testScope === 'specific'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Specific Concepts {selectedConceptIds.length > 0 ? `(${selectedConceptIds.length})` : ''}
                </button>
              </div>
            </div>

            {/* Note Grounding Badge */}
            <div>
              {noteCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-100">
                  <BookOpen size={12} /> Grounded in {noteCount} of your study note{noteCount > 1 ? 's' : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-700 border border-amber-100">
                  <Sparkles size={12} /> Add notes on this chapter for more tailored questions.
                </span>
              )}
            </div>
          </div>

          {testScope === 'specific' && (
            <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                Select testable concepts extracted from your notes and syllabus:
              </p>
              {loadingConcepts ? (
                <div className="flex items-center gap-2 py-3 text-xs text-slate-500">
                  <Loader2 size={14} className="animate-spin text-indigo-600" /> Loading concepts...
                </div>
              ) : chapterConcepts.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">No specific concepts mapped yet for this chapter.</p>
              ) : (
                <div className="flex flex-wrap gap-2 pt-1">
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
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <CheckCircle2 size={13} className={isSelected ? 'text-white' : 'text-slate-300'} />
                        <span>{conc.name}</span>
                        {conc.importanceScore >= 0.6 && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                              isSelected ? 'bg-indigo-500/80 text-white' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            High-Yield
                          </span>
                        )}
                        <span className={`text-[10px] ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                          {conc.masteryScore}%
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleStartCustomTest}
            disabled={buildingTest || !selectedChapter}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-95 disabled:opacity-50 transition cursor-pointer"
          >
            {buildingTest ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>Start Configured Test ➔</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={30} className="animate-spin text-indigo-600" />
        </div>
      ) : (
        <div className="space-y-10">
          {/* SMART NOTES ADAPTIVE ASSESSMENTS */}
          {noteQuizzes.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Smart Notes Adaptive Tests</h3>
                  <p className="text-xs text-slate-500">Auto-generated from your saved study notes.</p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                  {noteQuizzes.length} Ready
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {noteQuizzes.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md transition hover:border-indigo-300 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 uppercase tracking-wider">
                          {quiz.subjectName}
                        </span>
                        <DifficultyBadge difficulty={quiz.difficulty} />
                      </div>
                      <h4 className="text-base font-bold text-slate-900 leading-snug">{quiz.title}</h4>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                        Grounded in your note content with instant evaluation and mistake explanations.
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="text-xs text-slate-500 font-medium">5 Questions · 3 min</div>
                      <button
                        type="button"
                        onClick={() => navigate(`/assessment/mcq/${quiz.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-110 active:scale-95 transition cursor-pointer"
                      >
                        <span>Start Test</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COURSE SYLLABUS ASSESSMENTS */}
          {courseQuizzes.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Course Syllabus Tests</h3>
                  <p className="text-xs text-slate-500">Adaptive evaluations aligned with your enrolled academic chapters.</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  {courseQuizzes.length} Available
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {courseQuizzes.map((quiz) => {
                  const isTargeted = selectedChapterId && (quiz.chapterId === selectedChapterId || quiz.id === `quiz-${selectedChapterId}`)
                  return (
                    <div key={quiz.id} className={isTargeted ? 'ring-2 ring-indigo-500 rounded-[30px] p-1' : ''}>
                      <QuizCard quiz={quiz} onSelect={(id) => navigate(`/assessment/mcq/${id}`)} />
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// -------------------------------------------------------------
// MCQ Test Execution Page & Post-Test AI Mistake Teaching Blocks
// -------------------------------------------------------------
export function McqAssessmentExecution() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const conceptIdsParam = searchParams.get('conceptIds')
  const conceptIds = conceptIdsParam ? conceptIdsParam.split(',').filter(Boolean) : []

  const navigate = useNavigate()
  const [quiz, setQuiz] = useState<(QuizItem & { groundingPromptMessage?: string }) | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [correctStreak, setCorrectStreak] = useState(0)
  const [adaptiveFeedback, setAdaptiveFeedback] = useState<string | null>(null)

  // Client-side Missed Questions Retry Round
  const [retryQuestionIds, setRetryQuestionIds] = useState<string[] | null>(null)

  // AI Teaching Blocks for Missed Questions
  const [teachingBlocks, setTeachingBlocks] = useState<McqMistakeTeachingItem[]>([])
  const [loadingTeaching, setLoadingTeaching] = useState(false)
  const [openMistakes, setOpenMistakes] = useState<Record<number, boolean>>({})

  // Track active study session
  useStudySessionTracker('quiz', quiz?.subjectId)

  useEffect(() => {
    if (!id) return
    api.getQuiz(id, conceptIds)
      .then((data) => {
        setQuiz(data)
        setSubmitted(false)
        setAnswers({})
        setTeachingBlocks([])
        setRetryQuestionIds(null)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id, conceptIdsParam])

  const handleAnswer = (questionId: string, option: string) => {
    if (submitted) return
    setAnswers((current) => ({ ...current, [questionId]: option }))

    const currentQ = quiz?.questions?.find((q) => q.id === questionId)
    if (currentQ) {
      if (option === currentQ.answer) {
        const newStreak = correctStreak + 1
        setCorrectStreak(newStreak)
        if (newStreak >= 2) {
          setAdaptiveFeedback('High accuracy streak detected — difficulty elevated to Hard!')
        }
      } else {
        setCorrectStreak(0)
        setAdaptiveFeedback('Concept check needed — difficulty calibrated to foundational level.')
      }
    }
  }

  const handleSubmit = async () => {
    if (!quiz || !id || !quiz.questions) return
    const activeQuestions =
      retryQuestionIds !== null
        ? quiz.questions.filter((q) => retryQuestionIds.includes(q.id))
        : quiz.questions
    const total = activeQuestions.length
    const answeredCount = activeQuestions.filter((q) => Boolean(answers[q.id])).length

    if (answeredCount < total) {
      alert(`Please answer all ${total} questions before submitting (${answeredCount}/${total} answered).`)
      return
    }

    setSubmitting(true)
    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })

    // Identify missed questions
    const missed = activeQuestions
      .filter((q) => answers[q.id] !== q.answer)
      .map((q) => ({
        question: q.question,
        options: q.options,
        answer: q.answer,
        userChoice: answers[q.id] || 'None',
        explanation: q.explanation,
      }))

    // Background recording to server adaptive profile (normal quiz flow only)
    if (retryQuestionIds === null) {
      api.submitAdaptiveQuiz({
        quizId: id,
        chapterId: quiz.chapterId,
        subjectId: quiz.subjectId,
        answers,
        questions: quiz.questions,
        timeTaken: 30,
      }).catch(() => {})
    }

    // Generate AI Teaching Blocks for missed questions at the END of the test
    if (missed.length > 0) {
      setLoadingTeaching(true)
      api.getMcqMistakeTeaching(missed)
        .then((blocks) => {
          setTeachingBlocks(blocks)
          // Open the first mistake by default
          setOpenMistakes({ 0: true })
        })
        .catch((err) => console.warn('Mistake teaching error:', err))
        .finally(() => setLoadingTeaching(false))
    }

    setSubmitting(false)
  }

  const handleRetry = () => {
    setRetryQuestionIds(null)
    setAnswers({})
    setSubmitted(false)
    setTeachingBlocks([])
    setOpenMistakes({})
    setCorrectStreak(0)
    setAdaptiveFeedback(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleRetryMissed = (missedIds: string[]) => {
    if (missedIds.length === 0) return
    setRetryQuestionIds(missedIds)
    setAnswers({})
    setSubmitted(false)
    setTeachingBlocks([])
    setOpenMistakes({})
    setCorrectStreak(0)
    setAdaptiveFeedback(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleMistake = (idx: number) => {
    setOpenMistakes((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 size={32} className="animate-spin text-indigo-600" />
        <p className="text-xs text-slate-500 font-medium">Calibrating assessment questions with Gemini AI...</p>
      </div>
    )
  }

  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-500">Assessment not found or has no questions.</p>
        <button
          onClick={() => navigate('/assessment/mcq')}
          className="mt-3 rounded-full bg-indigo-600 px-4 py-2 text-xs text-white cursor-pointer"
        >
          Back to MCQ Assessments
        </button>
      </div>
    )
  }

  const isRetryRound = retryQuestionIds !== null
  const questions = isRetryRound
    ? quiz.questions.filter((q) => retryQuestionIds.includes(q.id))
    : quiz.questions
  const missedQuestions = submitted ? questions.filter((q) => answers[q.id] !== q.answer) : []
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length
  const total = questions.length
  const score = questions.reduce((acc, q) => acc + (answers[q.id] === q.answer ? 1 : 0), 0)
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0
  const isMastered = percentage >= 80

  return (
    <div className="space-y-6">
      {/* ----------------- SUBMITTED SCORE BANNER ----------------- */}
      {submitted && (
        <div className="rounded-[32px] border border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/80 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="flex items-center gap-5">
              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl text-2xl font-black text-white shadow-lg ${
                  isMastered
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/30'
                    : 'bg-gradient-to-br from-indigo-600 to-violet-600 shadow-indigo-500/30'
                }`}
              >
                {percentage}%
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
                  {isMastered ? '✓ High Concept Mastery' : '⚡ Assessment Complete'}
                </div>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  You scored {score} out of {total}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Review the green highlights for correct answers, red for mistakes, and the AI teaching blocks below.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              {missedQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleRetryMissed(missedQuestions.map((q) => q.id))}
                  className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
                  style={{ backgroundColor: 'var(--theme-primary)' }}
                >
                  <RotateCcw size={14} />
                  <span>Retry Missed Questions ({missedQuestions.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs transition cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>{isRetryRound ? 'Restart Full Quiz' : 'Retake Test'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/assessment/mcq')}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-xs transition cursor-pointer"
              >
                <span>All MCQ Tests</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- AI MISTAKE TEACHING SECTION (AT THE END OF THE TEST) ----------------- */}
      {submitted && score < total && (
        <div className="rounded-[32px] border border-rose-200 bg-rose-50/40 p-6 sm:p-7 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md shadow-rose-600/30">
                <Lightbulb size={18} />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">AI Mistake Teaching Blocks</h3>
                <p className="text-xs text-slate-500">
                  Grounded explanations on why your chosen answer failed, the correct reasoning, and memory heuristics.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-extrabold text-rose-800">
              {total - score} Concepts to Reinforce
            </span>
          </div>

          {loadingTeaching ? (
            <div className="flex items-center justify-center gap-2.5 py-8 text-xs font-bold text-slate-500">
              <Loader2 size={16} className="animate-spin text-rose-600" />
              <span>Gemini AI is analyzing your mistakes and formulating personalized teaching notes...</span>
            </div>
          ) : teachingBlocks.length === 0 ? (
            <p className="text-xs text-slate-500">Review the individual mistake banners under each question below.</p>
          ) : (
            <div className="space-y-3 pt-2">
              {teachingBlocks.map((block, idx) => {
                const isOpen = openMistakes[idx] ?? false
                return (
                  <div key={idx} className="rounded-2xl border border-rose-200/80 bg-white p-4 shadow-xs">
                    <button
                      type="button"
                      onClick={() => toggleMistake(idx)}
                      className="flex w-full items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-100 text-[10px] font-black text-rose-700">
                          {idx + 1}
                        </span>
                        <span className="line-clamp-1">{block.question}</span>
                      </div>
                      {isOpen ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                    </button>

                    {isOpen && (
                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-3 text-xs">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="rounded-xl bg-rose-50 p-3 border border-rose-100 text-rose-950">
                            <span className="font-extrabold text-rose-700 block mb-1">❌ Why Your Choice Was Wrong:</span>
                            <span className="italic font-semibold text-rose-900">"{block.userChoice}"</span> — {block.whyUserChoiceWrong}
                          </div>
                          <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-100 text-emerald-950">
                            <span className="font-extrabold text-emerald-700 block mb-1">✅ Correct Reasoning:</span>
                            <span className="font-bold text-emerald-900">"{block.answer}"</span> — {block.correctReasoning}
                          </div>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-slate-700 leading-relaxed">
                          <span className="font-bold text-slate-900 block mb-1">💡 Concept Breakdown:</span>
                          {block.conceptExplanation}
                        </div>

                        {block.memoryTip && (
                          <div className="rounded-xl bg-amber-50/80 p-3 border border-amber-200 text-amber-950 flex items-start gap-2">
                            <Sparkles size={14} className="text-amber-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-amber-900 mr-1">How to remember this:</span>
                              <span>{block.memoryTip}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ----------------- TEST HEADER ----------------- */}
      <div className="flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          {isRetryRound && (
            <div
              className="mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-white shadow-xs"
              style={{ backgroundColor: 'var(--theme-primary)' }}
            >
              <RotateCcw size={12} />
              <span>Retry Round — Missed Questions</span>
            </div>
          )}
          <div className="text-xs uppercase tracking-[0.18em] text-slate-400 font-bold">{quiz.subjectName}</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{quiz.chapter}</div>
          {quiz.groundingPromptMessage ? (
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-100">
              <BookOpen size={12} /> {quiz.groundingPromptMessage}
            </div>
          ) : quiz.source === 'smart_notes' ? (
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
              <Sparkles size={12} /> Grounded directly in your Smart Note
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <DifficultyBadge difficulty={quiz.difficulty} />
          <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {answeredCount}/{total} answered
          </div>
        </div>
      </div>

      {!submitted && adaptiveFeedback && (
        <div className="rounded-2xl bg-indigo-50 border border-indigo-200/60 p-3 text-xs text-indigo-800 font-medium flex items-center gap-2">
          <Sparkles size={14} className="text-indigo-600 shrink-0" />
          <span>{adaptiveFeedback}</span>
        </div>
      )}

      {/* ----------------- QUESTIONS LIST ----------------- */}
      <div className="space-y-5">
        {questions.map((question, index) => (
          <QuestionCard
            key={question.id || index}
            question={question}
            index={index}
            selected={answers[question.id] ?? null}
            onSelect={(option) => handleAnswer(question.id, option)}
            showResult={submitted}
          />
        ))}
      </div>

      {/* ----------------- SUBMIT / BOTTOM ACTIONS ----------------- */}
      <div className="mt-8 flex items-center justify-between pt-4">
        <button
          type="button"
          onClick={() => navigate('/assessment/mcq')}
          className="rounded-full px-5 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
        >
          ← Exit to MCQ Tests
        </button>

        {!submitted ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:brightness-110 active:scale-95 disabled:opacity-50 transition cursor-pointer"
          >
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" /> Evaluating & Scoring...
              </span>
            ) : (
              <>
                <span>Submit & View Results</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            {missedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => handleRetryMissed(missedQuestions.map((q) => q.id))}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-95 transition cursor-pointer"
                style={{ backgroundColor: 'var(--theme-primary)' }}
              >
                <RotateCcw size={14} /> Retry Missed Questions ({missedQuestions.length})
              </button>
            )}
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <RotateCcw size={14} /> {isRetryRound ? 'Restart Full Quiz' : 'Retake Test'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/assessment')}
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition cursor-pointer"
            >
              Done ➔
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
