// Structured App Map for Study Buddy Navigation Awareness
export interface AppMapRoute {
  route: string
  name: string
  purpose: string
  category: 'core' | 'assessment' | 'retention' | 'insights' | 'user'
}

export const APP_MAP: AppMapRoute[] = [
  {
    route: '/dashboard',
    name: 'Dashboard',
    purpose: 'Daily study overview, current streak counter, active study plan, and quick launchpad.',
    category: 'core',
  },
  {
    route: '/subjects',
    name: 'My Subjects',
    purpose: 'Manage enrolled courses, syllabus chapters, upcoming exam deadlines, and import syllabus via AI.',
    category: 'core',
  },
  {
    route: '/notes',
    name: 'Smart Notes',
    purpose: 'Create and review AI-generated comprehensive study notes from documents or syllabus topics.',
    category: 'core',
  },
  {
    route: '/assessment',
    name: 'Assessment Hub',
    purpose: 'Central testing suite offering 3 distinct evaluation modes: MCQ Tests, Viva Oral Exams, and Written Papers.',
    category: 'assessment',
  },
  {
    route: '/assessment/mcq',
    name: 'MCQ Assessment',
    purpose: 'Practice adaptive multiple-choice tests with fine-grained concept targeting and AI mistake teaching blocks.',
    category: 'assessment',
  },
  {
    route: '/assessment/viva',
    name: 'Viva Oral Exam',
    purpose: 'Spoken questions read aloud with AI speech, verbal speech recognition answering, and adaptive examiner probing.',
    category: 'assessment',
  },
  {
    route: '/assessment/written-exam',
    name: 'Written Exam',
    purpose: 'Simulate university question papers with strict timers, overtime penalty marking, and handwritten camera grading.',
    category: 'assessment',
  },
  {
    route: '/flashcards',
    name: 'Flashcards',
    purpose: 'Active recall spaced repetition (SM-2 Lite) curated from high-yield topics and assessment mistake reinforcement.',
    category: 'retention',
  },
  {
    route: '/analytics',
    name: 'Learning Analytics',
    purpose: 'Track weekly score progress, difficulty tier accuracy, and multi-mode assessment counts (MCQ, Viva, Written).',
    category: 'insights',
  },
  {
    route: '/weaknesses',
    name: 'Concept Weaknesses',
    purpose: 'Interactive Concept Mastery Map bar chart and step-by-step AI remediation blueprints with deep action links.',
    category: 'insights',
  },
  {
    route: '/profile',
    name: 'Student Profile',
    purpose: 'View academic rank progress, semester metrics, study velocity history, and student bio.',
    category: 'user',
  },
  {
    route: '/settings',
    name: 'Settings & Personalization',
    purpose: 'Configure workspace theme palettes, Ask Flux AI personality (Professional, Friendly, Gen-Z), and Study Buddy toggles.',
    category: 'user',
  },
]
