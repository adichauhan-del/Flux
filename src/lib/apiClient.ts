// Client-side API service for subjects, notes, quizzes, flashcards, and stats

export interface SubjectItem {
  id: string
  name: string
  code: string
  accent: string
  progress: number
  streak: number
  nextExam: string
  chapters: Array<{
    id: string
    title: string
    progress: number
    completed: number
    total: number
    nextTopic: string
  }>
}

export interface SubjectFileItem {
  id: string
  userId: string
  subjectId: string
  chapterId: string | null
  chapterName?: string | null
  fileName: string
  fileType: string
  fileSizeBytes: number
  storagePath: string
  thumbnailPath: string | null
  aiSummary: string | null
  aiExplanation: string | null
  uploadedAt: string
}

export interface ShortAnswerItem {
  question: string
  answer: string
}

export interface NoteItem {
  id: string
  title: string
  subjectId: string
  subjectName: string
  chapter: string
  duration: string
  summary: string
  content: string
  tags: string[]
  updatedAt: string
  shortAnswers?: ShortAnswerItem[]
  keyTakeaways?: string[]
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  answer: string
  explanation: string
  difficulty?: 'Easy' | 'Medium' | 'Hard'
}

export interface QuizItem {
  id: string
  title: string
  subjectId: string
  subjectName: string
  chapter: string
  chapterId?: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  estimatedMinutes: number
  questionCount?: number
  completionRate: number
  source?: 'smart_notes' | 'syllabus' | 'chapter'
  noteId?: string
  questions?: QuizQuestion[]
}

export interface McqMistakeTeachingItem {
  question: string
  userChoice: string
  answer: string
  conceptExplanation: string
  whyUserChoiceWrong: string
  correctReasoning: string
  memoryTip: string
}

export interface VivaQuestionItem {
  question: string
  topicArea: string
  targetConcept: string
  isFollowUp: boolean
}

export interface VivaEvaluationResult {
  verdict: 'Correct' | 'Partially Correct' | 'Incorrect'
  score: number
  strengths: string
  missingOrErrors: string
  correction: string
}

export interface VivaSummaryResult {
  overallScore: number
  performanceRating: string
  weakConcepts: string[]
  summaryTeaching: string
}

export interface WrittenExamQuestionItem {
  id: string
  number: number
  question: string
  marks: number
  section: string
  markingScheme: {
    keyPoints: string[]
    deductionRules: string[]
  }
}

export interface WrittenExamPaperResponse {
  attemptId: string
  subjectName: string
  chapterNames: string[]
  totalMarks: number
  timeLimitMinutes: number
  minutesPerMark: number
  questionPaper: WrittenExamQuestionItem[]
  hasNotes?: boolean
  noteCount?: number
  groundingPromptMessage?: string
}

export interface WrittenExamGradingResponse {
  attemptId: string
  totalMarks: number
  timeLimitMinutes: number
  rawScore: number
  overtimeMinutes: number
  negativeMarkingDeducted: number
  score: number
  perQuestionResults: Array<{
    questionNumber: number
    maxMarks: number
    marksAwarded: number
    feedback: string
    modelAnswer: string
    studentMissing: string
  }>
  teacherCritique: string
}

export interface FlashcardItem {
  id: string
  front: string
  back: string
  subject: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  isMastered: boolean
}

export interface UserStats {
  learningScore: number
  streak: number
  questionsAnswered: number
  accuracy: number
  studyTime: string
  rawSeconds?: number
  hasActivity?: boolean
  deltas?: {
    learningScore: string
    streak: string
    questionsAnswered: string
    accuracy: string
    studyTime: string
  }
}

export interface AiCoachingData {
  windowText: string
  windowTime: string
  topicSuggestion: string
  weakestChapterId: string | null
}

export interface SmartStudyPlanData {
  highYield: {
    title: string
    subject: string
    chapterId: string
    quizId: string
    description: string
    hasSyllabus: boolean
  }
  recallDeck: {
    title: string
    subject: string
    dueCount: number
    description: string
    hasDueCards: boolean
  }
}

export interface DashboardRecentChat {
  id: string
  title: string
  updated_at: string
  last_message: string
  message_count: number
}

export interface DashboardData {
  stats: UserStats
  coaching: AiCoachingData
  studyPlan: SmartStudyPlanData
  recentChats?: DashboardRecentChat[]
  subjects: SubjectItem[]
}

export interface UserProfileActivityItem {
  id: string
  title: string
  time: string
  rawTime: string
  link: string
  type: 'quiz' | 'note' | 'flashcard' | 'chat' | 'viva' | 'written'
}

export interface UserProfileData {
  stats: UserStats
  rank: {
    title: string
    nextTitle: string
    level: number
    xp: number
    progressPercent: number
    xpToNextLevel: number
  }
  badges: {
    streak7: { earned: boolean; left: number }
    questions100: { earned: boolean; left: number }
    quiz90: { earned: boolean; status: 'Earned' | 'Locked' }
    streak30: { earned: boolean; left: number }
  }
  recentActivities: UserProfileActivityItem[]
}

export interface WeaknessItem {
  topic: string
  subject: string
  chapterId?: string
  subjectId?: string
  score: number
  accuracy?: number
  delta: number
  deltaStr?: string
  trend: 'up' | 'down'
  focus: string
  recommendation?: string
}

export interface DifficultyTierStats {
  total: number
  correct: number
  accuracy: number
}

export interface DifficultyComparison {
  easy: DifficultyTierStats
  medium: DifficultyTierStats
  hard: DifficultyTierStats
}

export interface ConceptItem {
  id: string
  userId: string
  subjectId?: string
  chapterId: string
  chapterTitle?: string
  name: string
  source: 'note' | 'syllabus'
  importanceScore: number
  masteryScore: number
  timesTested: number
  timesWrong: number
  lastTestedAt?: string | null
  createdAt: string
  noteCount: number
  linkedNoteIds: string[]
}

export interface ConceptWeaknessItem {
  id: string
  name: string
  chapterId: string
  chapterTitle: string
  subjectId?: string
  subjectName: string
  masteryScore: number
  importanceScore: number
  timesTested: number
  timesWrong: number
  sourceNoteId?: string | null
  sourceNoteTitle?: string | null
  lastTestedAt?: string | null
  isFrequentlyAsked?: boolean
  frequentlyAskedCount?: number
  frequentlyAskedText?: string | null
  untested?: boolean
  remediation?: {
    conceptName: string
    whatWasMissed: string
    conceptReExplanation: string
    recommendedAction: string
    concreteTip: string
  }
}

export interface AssessmentBreakdownCounts {
  mcq: number
  viva: number
  written: number
  total: number
}

export interface FullAnalyticsData {
  stats: UserStats
  progressSeries: Array<{ week: string; score: number; hours: number }>
  delta: string
  trend: 'up' | 'down'
  difficultyComparison: DifficultyComparison
  difficultyInsight: string
  weaknesses: WeaknessItem[]
  assessmentCounts?: AssessmentBreakdownCounts
}

export interface DueFlashcardsResponse {
  cards: FlashcardItem[]
  totalCount: number
  masteredCount: number
  dueCount: number
}

export interface AdaptiveQuizSubmissionResult {
  score: number
  totalQuestions: number
  percentage: number
  detailedResults: Array<{
    questionId: string
    question: string
    userAnswer: string
    correctAnswer: string
    isCorrect: boolean
    explanation: string
    difficulty: string
  }>
  tierBreakdown: Record<string, { total: number; correct: number }>
  feedback: string
}

export type AIPersonality = 'professional' | 'friendly' | 'genz'

export interface UserSettings {
  user_id: string
  ai_personality: AIPersonality
  theme_palette:
    | 'dreamy_mauve'
    | 'forest_sage'
    | 'royal_purple'
    | 'deep_ocean'
    | 'azure_sky'
    | 'berry_rose'
    | 'midnight_dark'
    | string
  bio: string
  avatar_url?: string | null
  updated_at: string
  study_buddy_enabled?: number
  proactive_nudges_enabled?: number
}

export interface UserActivityItem {
  id: string
  type: 'chat' | 'quiz' | 'note' | 'voice'
  title: string
  subtitle: string
  timestamp: string
  accent: string
}

export function getActiveUserId(): string {
  try {
    const raw = localStorage.getItem('prflux_google_user')
    if (raw) {
      const u = JSON.parse(raw)
      return u.email || u.uid || 'default-user'
    }
  } catch {}
  return 'default-user'
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    'x-user-id': getActiveUserId(),
    ...(extra || {}),
  }
}

export const api = {
  // Composite Dashboard Data (Fast Single Request)
  async getDashboardData(userId?: string): Promise<DashboardData> {
    const uid = userId || getActiveUserId()
    const res = await fetch(`/api/dashboard?userId=${encodeURIComponent(uid)}`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load dashboard data')
    return res.json()
  },

  async getDashboardRecentChats(limit = 6): Promise<DashboardRecentChat[]> {
    const res = await fetch(`/api/dashboard/recent-chats?limit=${limit}`, {
      headers: authHeaders(),
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.chats || []
  },

  async getAiCoaching(userId?: string): Promise<AiCoachingData> {
    const uid = userId || getActiveUserId()
    const res = await fetch(`/api/coaching?userId=${encodeURIComponent(uid)}`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load coaching data')
    return res.json()
  },

  async getSmartStudyPlan(userId?: string): Promise<SmartStudyPlanData> {
    const uid = userId || getActiveUserId()
    const res = await fetch(`/api/study-plan?userId=${encodeURIComponent(uid)}`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load study plan')
    return res.json()
  },

  async getUserProfile(userId?: string): Promise<UserProfileData> {
    const uid = userId || getActiveUserId()
    const res = await fetch(`/api/user/profile?userId=${encodeURIComponent(uid)}`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load user profile')
    return res.json()
  },

  async getUserProfileActivities(limit = 8, userId?: string): Promise<UserProfileActivityItem[]> {
    const uid = userId || getActiveUserId()
    const res = await fetch(`/api/user/activity?limit=${limit}&userId=${encodeURIComponent(uid)}`, {
      headers: authHeaders(),
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.activities || []
  },

  async logStudySession(page: string, durationSeconds: number, subjectId?: string): Promise<void> {
    const uid = getActiveUserId()
    await fetch('/api/study-sessions', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ userId: uid, page, durationSeconds, subjectId }),
    }).catch(() => {})
  },

  async recordQuizAttempt(data: {
    questionId: string
    isCorrect: boolean
    difficulty?: 'Easy' | 'Medium' | 'Hard'
    timeTaken?: number
    chapterId?: string
    subjectId?: string
    quizId?: string
  }): Promise<{ recommendedDifficulty: string }> {
    const uid = getActiveUserId()
    const res = await fetch('/api/quiz/attempt', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...data, userId: uid }),
    })
    if (!res.ok) throw new Error('Failed to record attempt')
    return res.json()
  },

  async extractSyllabus(fileOrText: { text?: string; file?: File }): Promise<SubjectItem> {
    const uid = getActiveUserId()
    const formData = new FormData()
    formData.append('userId', uid)
    if (fileOrText.text) formData.append('text', fileOrText.text)
    if (fileOrText.file) formData.append('file', fileOrText.file)

    const res = await fetch('/api/subjects/extract-syllabus', {
      method: 'POST',
      headers: { 'x-user-id': uid },
      body: formData,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Failed to extract syllabus')
    }
    const data = await res.json()
    return data.subject
  },

  async seedStarterCurriculum(): Promise<SubjectItem[]> {
    const uid = getActiveUserId()
    const res = await fetch('/api/subjects/seed', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ userId: uid }),
    })
    if (!res.ok) throw new Error('Failed to seed curriculum')
    const data = await res.json()
    return data.subjects
  },

  // Subjects
  async getSubjects(userId?: string): Promise<SubjectItem[]> {
    const uid = userId || getActiveUserId()
    const res = await fetch(`/api/subjects?userId=${encodeURIComponent(uid)}`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load subjects')
    return res.json()
  },

  async getSubject(id: string): Promise<SubjectItem> {
    const res = await fetch(`/api/subjects/${id}`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load subject')
    return res.json()
  },

  async updateSubjectExamDate(id: string, nextExamDate: string | null): Promise<SubjectItem> {
    const res = await fetch(`/api/subjects/${id}/exam-date`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ nextExamDate }),
    })
    if (!res.ok) throw new Error('Failed to update exam date')
    const data = await res.json()
    return data.subject
  },

  async createSubject(data: {
    name: string
    code: string
    accent?: string
    nextExamDate?: string | null
    chapters?: Array<{ name: string; syllabusWeight?: number } | any>
    progress?: number
  }): Promise<SubjectItem> {
    const uid = getActiveUserId()
    const res = await fetch('/api/subjects', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...data, userId: uid }),
    })
    if (!res.ok) throw new Error('Failed to create subject')
    return res.json()
  },

  async deleteSubject(id: string): Promise<void> {
    const res = await fetch(`/api/subjects/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to delete subject')
  },

  // Personal Subject Files
  async getSubjectFiles(
    subjectId: string,
    params?: { chapterId?: string; q?: string; sortBy?: string },
  ): Promise<SubjectFileItem[]> {
    const searchParams = new URLSearchParams()
    if (params?.chapterId) searchParams.append('chapterId', params.chapterId)
    if (params?.q) searchParams.append('q', params.q)
    if (params?.sortBy) searchParams.append('sortBy', params.sortBy)

    const queryStr = searchParams.toString()
    const url = `/api/subjects/${subjectId}/files${queryStr ? `?${queryStr}` : ''}`
    const res = await fetch(url, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load subject files')
    const data = await res.json()
    return data.files || []
  },

  async uploadSubjectFile(
    subjectId: string,
    file: File,
    chapterId?: string | null,
  ): Promise<SubjectFileItem> {
    const uid = getActiveUserId()
    const formData = new FormData()
    formData.append('file', file)
    formData.append('userId', uid)
    if (chapterId) formData.append('chapterId', chapterId)

    const res = await fetch(`/api/subjects/${subjectId}/files`, {
      method: 'POST',
      headers: { 'x-user-id': uid },
      body: formData,
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Failed to upload file')
    }
    const data = await res.json()
    return data.file
  },

  async analyzeSubjectFile(
    fileId: string,
    forceReanalyze = false,
  ): Promise<{ aiSummary: string; aiExplanation: string; cached: boolean; file?: SubjectFileItem }> {
    const res = await fetch(`/api/files/${fileId}/analyze`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ forceReanalyze }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Failed to analyze file')
    }
    return res.json()
  },

  async deleteSubjectFile(fileId: string): Promise<void> {
    const res = await fetch(`/api/files/${fileId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to delete file')
  },

  // Notes
  async getNotes(subjectId?: string, query?: string): Promise<NoteItem[]> {
    let url = '/api/notes'
    const params = new URLSearchParams()
    if (subjectId) params.append('subjectId', subjectId)
    if (query) params.append('q', query)
    const queryString = params.toString()
    if (queryString) url += `?${queryString}`

    const res = await fetch(url, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load notes')
    return res.json()
  },

  async getNote(id: string): Promise<NoteItem> {
    const res = await fetch(`/api/notes/${id}`, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load note')
    return res.json()
  },

  async createNote(data: Partial<NoteItem>): Promise<NoteItem> {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to create note')
    return res.json()
  },

  async generateStructuredNote(formData: FormData): Promise<{ success: boolean; note: NoteItem }> {
    const res = await fetch('/api/notes/generate', {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    })
    if (!res.ok) throw new Error('Failed to generate study note')
    return res.json()
  },

  async generateFlashcardsFromNote(noteId: string): Promise<{ success: boolean; count: number; cards: FlashcardItem[] }> {
    const res = await fetch(`/api/notes/${noteId}/generate-flashcards`, {
      method: 'POST',
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to generate flashcards from note')
    return res.json()
  },

  async generateQuizFromNote(noteId: string): Promise<{
    success: boolean
    quiz: {
      id: string
      title: string
      subject: string
      chapter: string
      difficulty: string
      source: string
      noteId: string
      questions: Array<{
        question: string
        options: string[]
        answer: string
        explanation: string
        difficulty: string
        conceptTested?: string
      }>
    }
  }> {
    const res = await fetch(`/api/notes/${noteId}/generate-quiz`, {
      method: 'POST',
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to generate quiz from note')
    return res.json()
  },

  async updateNote(id: string, data: Partial<NoteItem>): Promise<NoteItem> {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to update note')
    return res.json()
  },

  async deleteNote(id: string): Promise<boolean> {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to delete note')
    const data = await res.json()
    return data.success
  },

  // Quizzes
  async getQuizzes(subjectId?: string): Promise<QuizItem[]> {
    const url = subjectId ? `/api/quizzes?subjectId=${encodeURIComponent(subjectId)}` : '/api/quizzes'
    const res = await fetch(url, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load quizzes')
    return res.json()
  },

  async getAdaptiveCatalog(): Promise<QuizItem[]> {
    const res = await fetch('/api/quizzes/adaptive-catalog', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load adaptive quizzes')
    return res.json()
  },

  async getQuiz(id: string, conceptIds?: string[]): Promise<QuizItem & { hasNotes?: boolean; noteCount?: number; groundingPromptMessage?: string }> {
    const qParam = conceptIds && conceptIds.length > 0 ? `?conceptIds=${encodeURIComponent(conceptIds.join(','))}` : ''
    const res = await fetch(`/api/quizzes/${id}${qParam}`, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load quiz')
    return res.json()
  },

  // Concepts Shared Data Layer
  async getConceptsByChapter(chapterId: string): Promise<{
    chapterId: string
    concepts: ConceptItem[]
    noteCount: number
    hasNotes: boolean
    notes: Array<{ id: string; title: string }>
  }> {
    const res = await fetch(`/api/concepts/chapter/${chapterId}`, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load concepts for chapter')
    return res.json()
  },

  async getConceptsBySubject(subjectId: string): Promise<{
    subjectId: string
    concepts: ConceptItem[]
  }> {
    const res = await fetch(`/api/concepts/subject/${subjectId}`, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load concepts for subject')
    return res.json()
  },

  async getConceptWeaknesses(): Promise<ConceptWeaknessItem[]> {
    const res = await fetch('/api/weaknesses/concepts', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load concept weaknesses')
    return res.json()
  },

  async getConceptRemediation(conceptId: string): Promise<{ remediation: any }> {
    const res = await fetch(`/api/weaknesses/concepts/${encodeURIComponent(conceptId)}/remediation`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load concept remediation')
    return res.json()
  },

  async submitQuiz(quizId: string, answers: Record<string, string>): Promise<{
    score: number
    totalQuestions: number
    percentage: number
    detailedResults: Array<{
      questionId: string
      question: string
      userAnswer: string
      correctAnswer: string
      isCorrect: boolean
      explanation: string
    }>
  }> {
    const res = await fetch(`/api/quizzes/${quizId}/submit`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ answers }),
    })
    if (!res.ok) throw new Error('Failed to submit quiz')
    return res.json()
  },

  async submitAdaptiveQuiz(payload: {
    quizId: string
    chapterId?: string
    subjectId?: string
    answers: Record<string, string>
    questions: any[]
    timeTaken?: number
  }): Promise<AdaptiveQuizSubmissionResult> {
    const res = await fetch('/api/quizzes/submit-adaptive', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error('Failed to submit adaptive quiz')
    return res.json()
  },

  // Flashcards
  async getFlashcards(subject?: string): Promise<FlashcardItem[]> {
    const url = subject ? `/api/flashcards?subject=${encodeURIComponent(subject)}` : '/api/flashcards'
    const res = await fetch(url, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load flashcards')
    return res.json()
  },

  async getDueFlashcards(subject?: string): Promise<DueFlashcardsResponse> {
    const url = subject && subject !== 'All Subjects'
      ? `/api/flashcards/due?subject=${encodeURIComponent(subject)}`
      : '/api/flashcards/due'
    const res = await fetch(url, { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load due flashcards')
    return res.json()
  },

  async updateFlashcardMastery(id: string, isMastered: boolean): Promise<boolean> {
    const res = await fetch(`/api/flashcards/${id}/mastery`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ isMastered }),
    })
    if (!res.ok) throw new Error('Failed to update flashcard')
    const data = await res.json()
    return data.success
  },

  async reviewFlashcard(id: string, isMastered: boolean): Promise<any> {
    const res = await fetch(`/api/flashcards/${id}/review`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ isMastered }),
    })
    if (!res.ok) throw new Error('Failed to record flashcard review')
    return res.json()
  },

  // User stats & analytics
  async getUserStats(): Promise<UserStats> {
    const res = await fetch('/api/user/stats', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load user stats')
    return res.json()
  },

  async getAnalytics(): Promise<{
    stats: UserStats
    weaknesses: WeaknessItem[]
    progressSeries: Array<{ week: string; score: number; hours: number }>
  }> {
    const res = await fetch('/api/analytics', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load analytics')
    return res.json()
  },

  async getFullAnalytics(): Promise<FullAnalyticsData> {
    const res = await fetch('/api/analytics/full', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load full analytics')
    return res.json()
  },

  // Weaknesses
  async getDiagnosticWeaknesses(): Promise<WeaknessItem[]> {
    const res = await fetch('/api/weaknesses/diagnostic', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load diagnostic weaknesses')
    return res.json()
  },

  // Global Search
  async searchAll(query: string): Promise<{
    notes: NoteItem[]
    quizzes: QuizItem[]
    subjects: SubjectItem[]
  }> {
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { headers: authHeaders() })
    if (!res.ok) throw new Error('Search failed')
    return res.json()
  },

  // User Settings & Personalization
  async getUserSettings(userId?: string): Promise<UserSettings> {
    const activeId = userId || getActiveUserId()
    const url = `/api/user/settings?userId=${encodeURIComponent(activeId)}`
    const res = await fetch(url, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to load user settings')
    return res.json()
  },

  async updateUserSettings(settings: Partial<UserSettings>, userId?: string): Promise<UserSettings> {
    const activeId = userId || getActiveUserId()
    const res = await fetch('/api/user/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ ...settings, userId: activeId }),
    })
    if (!res.ok) throw new Error('Failed to update user settings')
    return res.json()
  },

  async updateAiPersonality(
    personality: AIPersonality,
    userId?: string,
  ): Promise<{ success: boolean; ai_personality: AIPersonality; settings: UserSettings }> {
    const activeId = userId || getActiveUserId()
    const res = await fetch('/api/settings/ai-personality', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ aiPersonality: personality, userId: activeId }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Failed to update AI personality')
    }
    return res.json()
  },

  // -----------------------------------------------------------
  // Voice Note & Lecture Processing Pipeline
  // -----------------------------------------------------------
  async processVoiceNote(formData: FormData): Promise<{
    success: boolean
    noteId: string
    note: any
    chatId: string
    chatTitle: string
    userMessage: any
    assistantMessage: any
    transcription: string
    summary: string
    queryAnswer?: string
    buddyXp?: any
  }> {
    const res = await fetch('/api/voice-notes/process', {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || `Voice note processing failed (Status: ${res.status})`)
    }
    return res.json()
  },

  // Recent Activity Feed
  async getUserActivity(userId?: string): Promise<UserActivityItem[]> {
    const url = userId ? `/api/user/activity?userId=${encodeURIComponent(userId)}` : '/api/user/activity'
    const res = await fetch(url)
    if (!res.ok) throw new Error('Failed to load user activity')
    return res.json()
  },

  // -----------------------------------------------------------
  // Assessment Hub: Mode 1 — MCQ Mistake Teaching
  // -----------------------------------------------------------
  async getMcqMistakeTeaching(missedQuestions: any[]): Promise<McqMistakeTeachingItem[]> {
    const res = await fetch('/api/assessment/mcq/mistake-teaching', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ missedQuestions }),
    })
    if (!res.ok) throw new Error('Failed to generate mistake teaching')
    const data = await res.json()
    return data.teachingBlocks || []
  },

  // -----------------------------------------------------------
  // Assessment Hub: Mode 2 — Viva (Oral Exam)
  // -----------------------------------------------------------
  async getNextVivaQuestion(params: {
    subjectId?: string
    chapterId?: string
    questionIndex: number
    totalQuestions: number
    history: any[]
    conceptIds?: string[]
  }): Promise<VivaQuestionItem & { hasNotes?: boolean; noteCount?: number; groundingPromptMessage?: string }> {
    const res = await fetch('/api/assessment/viva/next-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(params),
    })
    if (!res.ok) throw new Error('Failed to generate viva question')
    return res.json()
  },

  async evaluateVivaAnswer(params: {
    subjectId?: string
    chapterId?: string
    question: string
    answer: string
    conceptId?: string
  }): Promise<VivaEvaluationResult> {
    const res = await fetch('/api/assessment/viva/evaluate-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(params),
    })
    if (!res.ok) throw new Error('Failed to evaluate viva answer')
    return res.json()
  },

  async getVivaSummary(params: {
    subjectId?: string
    chapterId?: string
    history: any[]
  }): Promise<VivaSummaryResult> {
    const res = await fetch('/api/assessment/viva/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(params),
    })
    if (!res.ok) throw new Error('Failed to generate viva summary')
    return res.json()
  },

  // -----------------------------------------------------------
  // Assessment Hub: Mode 3 — Written Exam
  // -----------------------------------------------------------
  async generateWrittenExamPaper(params: {
    subjectId?: string
    chapterIds?: string[]
    totalMarks: number
    conceptIds?: string[]
  }): Promise<WrittenExamPaperResponse & { hasNotes?: boolean; noteCount?: number; groundingPromptMessage?: string }> {
    const res = await fetch('/api/assessment/written/generate-paper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(params),
    })
    if (!res.ok) throw new Error('Failed to generate written exam paper')
    return res.json()
  },

  async gradeWrittenExam(formData: FormData): Promise<WrittenExamGradingResponse> {
    const res = await fetch('/api/assessment/written/grade-paper', {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Failed to grade written exam')
    }
    return res.json()
  },

  // -----------------------------------------------------------
  // STUDY BUDDY: Companion API Methods
  // -----------------------------------------------------------
  async getStudyBuddy(): Promise<StudyBuddyProfile> {
    const res = await fetch('/api/study-buddy', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load study buddy')
    return res.json()
  },

  async processStudyBuddyLogin(): Promise<StudyBuddyDailyLoginResult> {
    const res = await fetch('/api/study-buddy/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
    })
    if (!res.ok) throw new Error('Failed to process study buddy login')
    return res.json()
  },

  async getStudyBuddyGreeting(): Promise<StudyBuddyGreetingResponse> {
    const res = await fetch('/api/study-buddy/greeting', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
    })
    if (!res.ok) throw new Error('Failed to get study buddy greeting')
    return res.json()
  },

  async getStudyBuddyFarewell(sessionActivity?: string): Promise<StudyBuddyFarewellResponse> {
    const res = await fetch('/api/study-buddy/farewell', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ sessionActivity: sessionActivity || '' }),
    })
    if (!res.ok) throw new Error('Failed to get study buddy farewell')
    return res.json()
  },

  async sendStudyBuddyMessage(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = [],
  ): Promise<StudyBuddyChatResponse> {
    const res = await fetch('/api/study-buddy/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ message, history }),
    })
    if (!res.ok) throw new Error('Failed to chat with study buddy')
    return res.json()
  },

  async getStudyBuddyXpLogs(): Promise<{ logs: StudyBuddyXpLog[] }> {
    const res = await fetch('/api/study-buddy/xp-history', { headers: authHeaders() })
    if (!res.ok) throw new Error('Failed to load XP history')
    return res.json()
  },

  async getFluxVaultItems(): Promise<FluxVaultItem[]> {
    try {
      const res = await fetch('/api/flux-vault', { headers: authHeaders() })
      if (res.ok) {
        const data = await res.json()
        try {
          localStorage.setItem('flux_vault_items', JSON.stringify(data))
        } catch {}
        return data
      }
    } catch {}
    try {
      const stored = localStorage.getItem('flux_vault_items')
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  },

  async saveFluxVaultItem(item: Partial<FluxVaultItem>): Promise<FluxVaultItem> {
    const res = await fetch('/api/flux-vault', {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Failed to save to Flux Vault')
    }
    const saved = await res.json()
    try {
      const stored = localStorage.getItem('flux_vault_items')
      const items: FluxVaultItem[] = stored ? JSON.parse(stored) : []
      localStorage.setItem(
        'flux_vault_items',
        JSON.stringify([saved, ...items.filter((i) => i.id !== saved.id)]),
      )
    } catch {}
    return saved
  },

  async deleteFluxVaultItem(id: string): Promise<boolean> {
    const res = await fetch(`/api/flux-vault/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    try {
      const stored = localStorage.getItem('flux_vault_items')
      if (stored) {
        const items: FluxVaultItem[] = JSON.parse(stored)
        localStorage.setItem('flux_vault_items', JSON.stringify(items.filter((i) => i.id !== id)))
      }
    } catch {}
    return res.ok
  },

  // -------------------------------------------------------------
  // Student Attendance
  // -------------------------------------------------------------
  async getAttendance(): Promise<AttendanceRecord[]> {
    const res = await fetch(`/api/attendance?userId=${encodeURIComponent(getActiveUserId())}`, {
      headers: authHeaders(),
    })
    if (!res.ok) return []
    return res.json()
  },

  async saveAttendance(data: { id?: string; subjectName: string; attendedClasses: number; totalClasses: number; targetPercentage?: number }): Promise<AttendanceRecord> {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...data, userId: getActiveUserId() }),
    })
    if (!res.ok) throw new Error('Failed to save attendance')
    return res.json()
  },

  async deleteAttendance(id: string): Promise<boolean> {
    const res = await fetch(`/api/attendance/${id}?userId=${encodeURIComponent(getActiveUserId())}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    return res.ok
  },

  // -------------------------------------------------------------
  // Planner Tasks
  // -------------------------------------------------------------
  async getTasks(): Promise<PlannerTask[]> {
    const res = await fetch(`/api/planner/tasks?userId=${encodeURIComponent(getActiveUserId())}`, {
      headers: authHeaders(),
    })
    if (!res.ok) return []
    return res.json()
  },

  async createTask(task: { title: string; subject?: string; dueDate?: string; priority?: string; estimatedMinutes?: number }): Promise<PlannerTask> {
    const res = await fetch('/api/planner/tasks', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...task, userId: getActiveUserId() }),
    })
    if (!res.ok) throw new Error('Failed to create task')
    return res.json()
  },

  async toggleTask(id: string): Promise<PlannerTask> {
    const res = await fetch(`/api/planner/tasks/${id}/toggle`, {
      method: 'PATCH',
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to toggle task')
    return res.json()
  },

  async deleteTask(id: string): Promise<boolean> {
    const res = await fetch(`/api/planner/tasks/${id}?userId=${encodeURIComponent(getActiveUserId())}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    return res.ok
  },

  // -------------------------------------------------------------
  // College GPA
  // -------------------------------------------------------------
  async getGpaCourses(): Promise<CollegeGpaCourse[]> {
    const res = await fetch(`/api/college/gpa?userId=${encodeURIComponent(getActiveUserId())}`, {
      headers: authHeaders(),
    })
    if (!res.ok) return []
    return res.json()
  },

  async saveGpaCourse(data: { id?: string; semester: string; courseName: string; credits: number; gradePoint: number }): Promise<CollegeGpaCourse> {
    const res = await fetch('/api/college/gpa', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...data, userId: getActiveUserId() }),
    })
    if (!res.ok) throw new Error('Failed to save course')
    return res.json()
  },

  async deleteGpaCourse(id: string): Promise<boolean> {
    const res = await fetch(`/api/college/gpa/${id}?userId=${encodeURIComponent(getActiveUserId())}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    return res.ok
  },

  // -------------------------------------------------------------
  // Revision Queue
  // -------------------------------------------------------------
  async getRevisionQueue(): Promise<RevisionQueueData> {
    const res = await fetch(`/api/revision/queue?userId=${encodeURIComponent(getActiveUserId())}`, {
      headers: authHeaders(),
    })
    if (!res.ok) return { dueFlashcards: [], weakConcepts: [], totalDue: 0 }
    return res.json()
  },

  // -------------------------------------------------------------
  // Formula & Definition Extractors
  // -------------------------------------------------------------
  async extractFormulas(text: string): Promise<Array<{ formula: string; explanation: string; topic: string }>> {
    const res = await fetch('/api/extract/formulas', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text }),
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.formulas || []
  },

  async extractDefinitions(text: string): Promise<Array<{ term: string; definition: string; category: string }>> {
    const res = await fetch('/api/extract/definitions', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text }),
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.definitions || []
  },

  // -------------------------------------------------------------
  // Live Code Execution & Compilation Runner
  // -------------------------------------------------------------
  async runCode(data: { language: string; code: string; stdin?: string }): Promise<CodeExecutionResponse> {
    const res = await fetch('/api/code/run', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return {
        stdout: '',
        stderr: err.error || 'Failed to execute code',
        exitCode: 1,
        executionTimeMs: 0,
        language: data.language,
      }
    }
    return res.json()
  },
}

export interface CodeExecutionResponse {
  stdout: string
  stderr: string
  exitCode: number
  executionTimeMs: number
  timedOut?: boolean
  language: string
}

export interface AttendanceRecord {
  id: string
  userId: string
  subjectName: string
  attendedClasses: number
  totalClasses: number
  targetPercentage: number
  updatedAt: string
}

export interface PlannerTask {
  id: string
  userId: string
  title: string
  subject?: string
  dueDate?: string
  priority?: string
  estimatedMinutes?: number
  completed: boolean
  createdAt: string
}

export interface CollegeGpaCourse {
  id: string
  userId: string
  semester: string
  courseName: string
  credits: number
  gradePoint: number
  createdAt: string
}

export interface RevisionQueueData {
  dueFlashcards: FlashcardItem[]
  weakConcepts: Array<{
    chapterName: string
    subjectName: string
    masteryScore: number
    accuracy: number
    recommendation?: string
  }>
  totalDue: number
}

export interface FluxVaultItem {
  id: string
  userId: string
  title: string
  sourceFilename?: string | null
  chatId?: string | null
  summary?: string | null
  contentMarkdown?: string | null
  pdfDataUrl?: string | null
  sizeBytes: number
  pageCount: number
  createdAt: string
  createdAtIst: string
}

export interface StudyBuddyXpLog {
  id: string
  amount: number
  reason: string
  created_at: string
}

export interface StudyBuddyProfile {
  userId: string
  level: number
  xp: number
  loginStreak: number
  lastLoginDate: string
  totalLogins: number
  currentLevelXp: number
  nextLevelThresholdXp: number
  progressPercent: number
  recentLogs?: StudyBuddyXpLog[]
  studyBuddyEnabled?: number
  proactiveNudgesEnabled?: number
}

export interface StudyBuddyDailyLoginResult extends StudyBuddyProfile {
  isNewDay: boolean
  xpAwarded: number
  streakBonus: number
  streakMilestoneAwarded: number
  leveledUp?: boolean
  newLevel?: number
  celebrationMessage?: string | null
}

export interface StudyBuddyGreetingResponse {
  message: string
  streak: number
  level: number
  xp: number
  weakestConcept?: { id: string; name: string; chapterTitle: string; masteryScore: number } | null
  dueFlashcards: number
}

export interface StudyBuddyFarewellResponse {
  message: string
}

export interface StudyBuddyChatResponse {
  reply: string
  navigationSuggestions: Array<{ route: string; label: string }>
  buddy: StudyBuddyProfile
}
