export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export type Chapter = {
  id: string
  title: string
  progress: number
  completed: number
  total: number
  nextTopic: string
}

export type Subject = {
  id: string
  name: string
  code: string
  accent: string
  progress: number
  chapters: Chapter[]
  streak: number
  nextExam: string
}

export type NoteItem = {
  id: string
  title: string
  subjectId: string
  subjectName: string
  chapter: string
  duration: string
  summary: string
  tags: string[]
  updatedAt: string
}

export type QuizQuestion = {
  id: string
  question: string
  options: string[]
  answer: string
  explanation: string
}

export type Quiz = {
  id: string
  title: string
  subjectId: string
  subjectName: string
  chapter: string
  difficulty: Difficulty
  estimatedMinutes: number
  questions: QuizQuestion[]
  completionRate: number
}

export type Flashcard = {
  id: string
  front: string
  back: string
  subject: string
  difficulty: Difficulty
}

export type Weakness = {
  topic: string
  subject: string
  score: number
  delta: number
  trend: 'up' | 'down'
  focus: string
}

export type Recommendation = {
  title: string
  text: string
  tag: string
  action: string
}

export type Goal = {
  title: string
  due: string
  progress: number
  target: string
}

export const studentProfile = {
  name: 'Aarav Mehta',
  major: 'Computer Science · 2nd Year',
  cohort: 'Semester 5',
  avatar: 'AM',
  email: 'aarav.mehta@campus.edu',
  learningScore: 88,
  streak: 14,
  questionsAnswered: 1284,
  accuracy: 82,
  studyTime: '8h 45m',
}

export const dashboardStats = [
  { label: 'Overall learning score', value: '88%', delta: '+6.2%', tone: 'indigo' },
  { label: 'Study streak', value: '14 days', delta: '+2 days', tone: 'emerald' },
  { label: 'Questions answered', value: '1,284', delta: '+118', tone: 'violet' },
  { label: 'Accuracy', value: '82%', delta: '+4.3%', tone: 'sky' },
  { label: 'Study time', value: '8h 45m', delta: '+1h 12m', tone: 'amber' },
]

export const subjects: Subject[] = [
  {
    id: 'dsa',
    name: 'Data Structures & Algorithms',
    code: 'CS201',
    accent: 'from-indigo-500 to-violet-500',
    progress: 81,
    streak: 12,
    nextExam: 'Graphs quiz · Fri',
    chapters: [
      { id: 'graphs', title: 'Graphs & Traversal', progress: 72, completed: 11, total: 15, nextTopic: 'Shortest path algorithms' },
      { id: 'trees', title: 'Binary Trees', progress: 84, completed: 9, total: 11, nextTopic: 'AVL rotations' },
      { id: 'hashing', title: 'Hashing', progress: 69, completed: 7, total: 10, nextTopic: 'Open addressing' },
    ],
  },
  {
    id: 'os',
    name: 'Operating Systems',
    code: 'CS210',
    accent: 'from-sky-500 to-cyan-500',
    progress: 76,
    streak: 10,
    nextExam: 'Threads mock · Mon',
    chapters: [
      { id: 'process', title: 'Process Scheduling', progress: 78, completed: 6, total: 8, nextTopic: 'Priority scheduling' },
      { id: 'memory', title: 'Memory Management', progress: 74, completed: 9, total: 12, nextTopic: 'Paging vs segmentation' },
      { id: 'sync', title: 'Synchronization', progress: 68, completed: 8, total: 12, nextTopic: 'Semaphores practice' },
    ],
  },
  {
    id: 'dbms',
    name: 'Database Management',
    code: 'CS303',
    accent: 'from-emerald-500 to-teal-500',
    progress: 88,
    streak: 15,
    nextExam: 'Normalization test · Wed',
    chapters: [
      { id: 'normalization', title: 'Normalization', progress: 90, completed: 10, total: 11, nextTopic: 'BCNF cases' },
      { id: 'transactions', title: 'Transactions', progress: 86, completed: 8, total: 9, nextTopic: 'Isolation levels' },
      { id: 'joins', title: 'Joins & Query Plans', progress: 82, completed: 12, total: 15, nextTopic: 'Hash join optimization' },
    ],
  },
  {
    id: 'ml',
    name: 'Machine Learning',
    code: 'AI301',
    accent: 'from-fuchsia-500 to-purple-500',
    progress: 73,
    streak: 9,
    nextExam: 'Classification recap · Thu',
    chapters: [
      { id: 'supervised', title: 'Supervised Learning', progress: 77, completed: 8, total: 10, nextTopic: 'Bias-variance tradeoff' },
      { id: 'metrics', title: 'Evaluation Metrics', progress: 71, completed: 7, total: 10, nextTopic: 'F1-score drills' },
      { id: 'neural', title: 'Neural Networks', progress: 66, completed: 5, total: 8, nextTopic: 'Backprop debugging' },
    ],
  },
]

export const notes: NoteItem[] = [
  {
    id: 'n1',
    title: 'Graph traversal cheat sheet',
    subjectId: 'dsa',
    subjectName: 'Data Structures & Algorithms',
    chapter: 'Graphs & Traversal',
    duration: '12 min',
    summary: 'BFS vs DFS, queue logic, connected components, cycle detection, and shortest path intuition explained with examples.',
    tags: ['BFS', 'DFS', 'Graph'],
    updatedAt: 'Today, 08:10 AM',
  },
  {
    id: 'n2',
    title: 'Process scheduling revision',
    subjectId: 'os',
    subjectName: 'Operating Systems',
    chapter: 'Process Scheduling',
    duration: '9 min',
    summary: 'FCFS, SJF, Round Robin scheduling, turnaround time formulas, and starvations in real-time contexts.',
    tags: ['SJF', 'CPU', 'Scheduling'],
    updatedAt: 'Yesterday',
  },
  {
    id: 'n3',
    title: 'Normalization decision tree',
    subjectId: 'dbms',
    subjectName: 'Database Management',
    chapter: 'Normalization',
    duration: '15 min',
    summary: '1NF-3NF-BCNF conversion patterns and dependency analysis for exam questions and database design.',
    tags: ['DBMS', 'BCNF', 'Schema'],
    updatedAt: '2 days ago',
  },
  {
    id: 'n4',
    title: 'Bias-variance quick notes',
    subjectId: 'ml',
    subjectName: 'Machine Learning',
    chapter: 'Supervised Learning',
    duration: '8 min',
    summary: 'Overfitting, underfitting, validation curves, and selecting model complexity using learning curves.',
    tags: ['Bias', 'Variance', 'Modeling'],
    updatedAt: '3 days ago',
  },
]

export const quizBank: Quiz[] = [
  {
    id: 'q1',
    title: 'Graph Algorithms Sprint',
    subjectId: 'dsa',
    subjectName: 'Data Structures & Algorithms',
    chapter: 'Graphs & Traversal',
    difficulty: 'Medium',
    estimatedMinutes: 14,
    completionRate: 74,
    questions: [
      {
        id: 'q1-1',
        question: 'Which traversal guarantees the shortest path in an unweighted graph?',
        options: ['Depth First Search', 'Breadth First Search', 'Dijkstra', 'Preorder Traversal'],
        answer: 'Breadth First Search',
        explanation: 'BFS explores neighbors level by level and is optimal for shortest path in unweighted graphs.',
      },
      {
        id: 'q1-2',
        question: 'A graph with no cycles and connected vertices is called a:',
        options: ['Tree', 'Forest', 'Complete Graph', 'Weighted Graph'],
        answer: 'Tree',
        explanation: 'A connected acyclic graph is a tree; a forest may contain multiple disconnected trees.',
      },
      {
        id: 'q1-3',
        question: 'In adjacency list representation, the space complexity for a sparse graph is:',
        options: ['O(V)', 'O(E)', 'O(V + E)', 'O(V^2)'],
        answer: 'O(V + E)',
        explanation: 'Adjacency lists store each vertex once and each edge once, giving O(V + E) space.',
      },
    ],
  },
  {
    id: 'q2',
    title: 'Operating Systems Drill',
    subjectId: 'os',
    subjectName: 'Operating Systems',
    chapter: 'Process Scheduling',
    difficulty: 'Hard',
    estimatedMinutes: 18,
    completionRate: 61,
    questions: [
      {
        id: 'q2-1',
        question: 'Round Robin scheduling primarily improves:',
        options: ['Throughput', 'Response time', 'Disk utilization', 'Memory locality'],
        answer: 'Response time',
        explanation: 'Round Robin gives each process a time slice, reducing waiting and improving responsiveness.',
      },
      {
        id: 'q2-2',
        question: 'Priority inversion occurs when:',
        options: ['A low priority process blocks a high priority one', 'CPU utilization exceeds 100%', 'Memory is fragmented', 'A process enters deadlock'],
        answer: 'A low priority process blocks a high priority one',
        explanation: 'Priority inversion arises when a high-priority task waits on a lower-priority task holding a needed lock.',
      },
      {
        id: 'q2-3',
        question: 'Which scheduler decides which process runs next in the CPU?',
        options: ['Long-term scheduler', 'Short-term scheduler', 'Medium-term scheduler', 'I/O scheduler'],
        answer: 'Short-term scheduler',
        explanation: 'The short-term scheduler, or CPU scheduler, selects the next process to run.',
      },
    ],
  },
  {
    id: 'q3',
    title: 'DBMS Normalization Practice',
    subjectId: 'dbms',
    subjectName: 'Database Management',
    chapter: 'Normalization',
    difficulty: 'Easy',
    estimatedMinutes: 12,
    completionRate: 88,
    questions: [
      {
        id: 'q3-1',
        question: 'A relation is in 1NF if:',
        options: ['All attributes are atomic', 'All keys are unique', 'There are no transitive dependencies', 'It has no redundant data'],
        answer: 'All attributes are atomic',
        explanation: '1NF requires each attribute value to be atomic, with no repeating groups or arrays.',
      },
      {
        id: 'q3-2',
        question: 'BCNF is stricter than 3NF because it requires:',
        options: ['No partial dependencies', 'Every determinant to be a candidate key', 'No duplicate rows', 'Single valued attributes'],
        answer: 'Every determinant to be a candidate key',
        explanation: 'BCNF eliminates redundancy by ensuring every determinant is a key for the relation.',
      },
      {
        id: 'q3-3',
        question: 'Which dependency is removed in 3NF but not necessarily in BCNF?',
        options: ['Full dependency', 'Transitive dependency', 'Multivalued dependency', 'Functional dependency'],
        answer: 'Transitive dependency',
        explanation: '3NF removes transitive dependencies, while BCNF further restricts candidate key conditions.',
      },
    ],
  },
]

export const flashcards: Flashcard[] = [
  { id: 'f1', front: 'What is the time complexity of BFS in an unweighted graph?', back: 'O(V + E), because each vertex is visited once and each edge is examined once.', subject: 'Data Structures', difficulty: 'Medium' },
  { id: 'f2', front: 'What does a semaphore help manage?', back: 'Synchronization and access control for shared resources across threads or processes.', subject: 'Operating Systems', difficulty: 'Hard' },
  { id: 'f3', front: 'Define BCNF.', back: 'A table is in BCNF when every determinant is a candidate key, eliminating redundancy from functional dependencies.', subject: 'DBMS', difficulty: 'Medium' },
]

export const weaknesses: Weakness[] = [
  { topic: 'Shortest path algorithms', subject: 'Data Structures', score: 58, delta: -12, trend: 'down', focus: 'Work on Dijkstra vs Bellman-Ford tradeoffs.' },
  { topic: 'Semaphores', subject: 'Operating Systems', score: 63, delta: -8, trend: 'down', focus: 'Practice producer-consumer problems and mutex logic.' },
  { topic: 'Neural network backprop', subject: 'Machine Learning', score: 61, delta: -6, trend: 'down', focus: 'Review chain rule and gradient flow through layers.' },
]

export const aiRecommendations: Recommendation[] = [
  { title: 'Graph focused session', text: 'You tend to miss shortest-path questions under time pressure. Review 3 Dijkstra patterns before Friday.', tag: 'Priority', action: 'Start 15-min review' },
  { title: 'Adaptive quiz nudge', text: 'Your OS accuracy is improving, but semaphores still dip below target in timed tests.', tag: 'Quiz', action: 'Open semaphores quiz' },
  { title: 'Flashcard recap', text: 'Your active recall is strongest when using 20-minute intervals. Resume 2 short decks today.', tag: 'Recall', action: 'Review flashcards' },
]

export const recentQuizPerformance = [
  { title: 'Graphs Sprint', score: 84, date: 'Today', color: 'bg-indigo-500' },
  { title: 'OS Drill', score: 72, date: 'Yesterday', color: 'bg-sky-500' },
  { title: 'DBMS Quiz', score: 91, date: 'Mon', color: 'bg-emerald-500' },
  { title: 'ML Recall', score: 68, date: 'Sun', color: 'bg-violet-500' },
]

export const studyGoals: Goal[] = [
  { title: 'Finish graph revision', due: 'Due in 2 days', progress: 72, target: '3/4 modules' },
  { title: 'OS timed practice', due: 'Due in 4 days', progress: 59, target: '2 practice sets' },
  { title: 'DBMS normalization mastery', due: 'Due in 1 week', progress: 84, target: '4 mini-tests' },
]

export const progressSeries = [
  { day: 'Mon', score: 68 },
  { day: 'Tue', score: 74 },
  { day: 'Wed', score: 77 },
  { day: 'Thu', score: 80 },
  { day: 'Fri', score: 83 },
  { day: 'Sat', score: 85 },
  { day: 'Sun', score: 88 },
]

export const analyticsBreakdown = [
  { name: 'Concept recall', value: 88 },
  { name: 'Applied reasoning', value: 82 },
  { name: 'Quiz speed', value: 79 },
  { name: 'Syllabus coverage', value: 92 },
]
