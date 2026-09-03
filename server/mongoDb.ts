import { MongoClient, type Db } from 'mongodb'
import dotenv from 'dotenv'

dotenv.config()

export interface SubjectItem {
  id: string
  userId?: string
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

export interface NoteItem {
  id: string
  userId?: string
  title: string
  subjectId: string
  subjectName: string
  chapter: string
  duration: string
  summary: string
  content: string
  tags: string[]
  updatedAt: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  answer: string
  explanation: string
}

export interface QuizItem {
  id: string
  title: string
  subjectId: string
  subjectName: string
  chapter: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  estimatedMinutes: number
  completionRate: number
  questions: QuizQuestion[]
}

export interface FlashcardItem {
  id: string
  userId?: string
  front: string
  back: string
  subject: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  isMastered: boolean
}

export interface WeaknessItem {
  topic: string
  subject: string
  score: number
  delta: number
  trend: 'up' | 'down'
  focus: string
}

export interface UserStats {
  learningScore: number
  streak: number
  questionsAnswered: number
  accuracy: number
  studyTime: string
}

// -------------------------------------------------------------
// Seed Data (Real Academic Curricula for CS Degree)
// -------------------------------------------------------------
const INITIAL_SUBJECTS: SubjectItem[] = [
  {
    id: 'os-core',
    name: 'Operating Systems',
    code: 'CS301',
    accent: 'indigo',
    progress: 84,
    streak: 8,
    nextExam: '18 Oct',
    chapters: [
      { id: 'os-1', title: 'Processes & Multi-threading', progress: 95, completed: 19, total: 20, nextTopic: 'Thread synchronization & mutex locks' },
      { id: 'os-2', title: 'CPU Scheduling Algorithms', progress: 88, completed: 15, total: 17, nextTopic: 'Multi-level feedback queues' },
      { id: 'os-3', title: 'Memory Management & Paging', progress: 78, completed: 14, total: 18, nextTopic: 'Inverted page tables & TLB misses' },
      { id: 'os-4', title: 'Virtual Memory & Page Replacement', progress: 72, completed: 13, total: 18, nextTopic: 'Belady anomaly in FIFO' },
      { id: 'os-5', title: 'File Systems & Disk Scheduling', progress: 65, completed: 11, total: 17, nextTopic: 'SSTF vs SCAN algorithms' },
    ],
  },
  {
    id: 'dbms-core',
    name: 'Database Management Systems',
    code: 'CS302',
    accent: 'violet',
    progress: 79,
    streak: 6,
    nextExam: '24 Oct',
    chapters: [
      { id: 'db-1', title: 'Relational Algebra & Normalization', progress: 90, completed: 18, total: 20, nextTopic: 'BCNF vs 3NF trade-offs' },
      { id: 'db-2', title: 'SQL Queries, Joins & Subqueries', progress: 85, completed: 17, total: 20, nextTopic: 'Correlated subqueries optimization' },
      { id: 'db-3', title: 'Transaction Management & ACID', progress: 74, completed: 14, total: 19, nextTopic: 'Conflict serializability & precedence graphs' },
      { id: 'db-4', title: 'Concurrency Control & Locking', progress: 70, completed: 12, total: 17, nextTopic: 'Two-phase locking (2PL) protocols' },
      { id: 'db-5', title: 'Indexing & B+ Trees', progress: 60, completed: 9, total: 15, nextTopic: 'B+ tree splitting and deletion' },
    ],
  },
  {
    id: 'algo-core',
    name: 'Design & Analysis of Algorithms',
    code: 'CS303',
    accent: 'emerald',
    progress: 88,
    streak: 11,
    nextExam: '02 Nov',
    chapters: [
      { id: 'algo-1', title: 'Asymptotic Analysis & Recurrences', progress: 96, completed: 24, total: 25, nextTopic: 'Master theorem corner cases' },
      { id: 'algo-2', title: 'Divide & Conquer (Quicksort/Merge)', progress: 92, completed: 22, total: 24, nextTopic: 'Randomized pivot selection' },
      { id: 'algo-3', title: 'Greedy Strategy & MST', progress: 85, completed: 17, total: 20, nextTopic: 'Kruskal vs Prim with Disjoint Sets' },
      { id: 'algo-4', title: 'Dynamic Programming', progress: 78, completed: 18, total: 23, nextTopic: '0/1 Knapsack & Matrix Chain Mult' },
      { id: 'algo-5', title: 'Graph Traversal & Shortest Paths', progress: 82, completed: 23, total: 28, nextTopic: 'Bellman-Ford negative cycles' },
    ],
  },
  {
    id: 'cn-core',
    name: 'Computer Networks',
    code: 'CS304',
    accent: 'sky',
    progress: 71,
    streak: 4,
    nextExam: '11 Nov',
    chapters: [
      { id: 'cn-1', title: 'OSI & TCP/IP Layered Architecture', progress: 90, completed: 18, total: 20, nextTopic: 'Encapsulation and PDU headers' },
      { id: 'cn-2', title: 'Data Link Layer & Error Control', progress: 75, completed: 15, total: 20, nextTopic: 'CRC polynomial division' },
      { id: 'cn-3', title: 'Network Layer & IP Addressing', progress: 70, completed: 14, total: 20, nextTopic: 'CIDR subnetting and VLSM' },
      { id: 'cn-4', title: 'Routing Protocols (OSPF / BGP)', progress: 62, completed: 11, total: 18, nextTopic: 'Dijkstra in link-state routing' },
      { id: 'cn-5', title: 'Transport Layer (TCP / UDP)', progress: 68, completed: 13, total: 19, nextTopic: 'TCP 3-way handshake & congestion control' },
    ],
  },
]

const INITIAL_NOTES: NoteItem[] = [
  {
    id: 'note-1',
    title: 'Virtual Memory, Page Faults & Inverted Page Tables',
    subjectId: 'os-core',
    subjectName: 'Operating Systems',
    chapter: 'Virtual Memory & Paging',
    duration: '18 min read',
    summary: 'Hardware translation mechanisms, TLB hit/miss handling, demand paging cycles, and the mathematics of effective memory access time.',
    content: `# Virtual Memory & Demand Paging

## 1. Core Mechanics
Virtual memory bridges the gap between limited physical RAM and large address spaces requested by modern processes.
- **MMU (Memory Management Unit)**: Translates virtual addresses $(p, d)$ to physical addresses $(f, d)$.
- **Page Table**: Stores frame mappings and valid/invalid protection bits.

## 2. Page Fault Handling Sequence
1. Trap to OS on invalid bit access.
2. Check internal process table if page is legal on disk swap.
3. Find free frame (or execute Page Replacement: LRU / Clock).
4. Issue disk I/O to read page into frame.
5. Update page table and restart instruction.`,
    tags: ['Operating Systems', 'Paging', 'Memory', 'Exam Prep'],
    updatedAt: 'Today, 4:20 PM',
  },
  {
    id: 'note-2',
    title: 'B+ Tree Indexing & Disk I/O Minimization in DBMS',
    subjectId: 'dbms-core',
    subjectName: 'Database Management Systems',
    chapter: 'Indexing & B+ Trees',
    duration: '14 min read',
    summary: 'Why relational databases use B+ trees instead of binary search trees or red-black trees for secondary storage indexes.',
    content: `# B+ Tree Indexing in Relational Databases

## 1. Why B+ Trees over Binary Trees?
1. **High Fan-out**: Nodes match disk block sizes (typically 4KB–16KB), reducing tree height to $3$–$4$ levels even for millions of records.
2. **Linked Leaf Nodes**: Leaf nodes form a doubly linked list, providing $\\mathcal{O}(k)$ sequential range queries without tree traversals.
3. **Internal Nodes as Route Maps**: Store only search keys and child pointers, maximizing keys per disk block.`,
    tags: ['DBMS', 'Indexing', 'B+ Tree', 'High Yield'],
    updatedAt: 'Yesterday, 8:15 PM',
  },
  {
    id: 'note-3',
    title: 'Dijkstra vs Bellman-Ford Shortest Path Comparison',
    subjectId: 'algo-core',
    subjectName: 'Algorithms',
    chapter: 'Graph Algorithms',
    duration: '12 min read',
    summary: 'Algorithmic trade-offs: greedy min-heap approach vs dynamic relaxation of edges with negative weights.',
    content: `# Single-Source Shortest Paths

| Metric | Dijkstra's Algorithm | Bellman-Ford Algorithm |
| :--- | :--- | :--- |
| **Strategy** | Greedy (Min-Priority Queue) | Dynamic Programming (Edge Relaxation) |
| **Time Complexity** | $\\mathcal{O}((V + E) \\log V)$ with binary heap | $\\mathcal{O}(V \\cdot E)$ |
| **Negative Edges** | ❌ Fails on negative weights | ✅ Handles negative edges & detects cycles |
| **Edge Relaxations** | Exactly 1 per node | $V - 1$ rounds over all edges |`,
    tags: ['Algorithms', 'Graphs', 'Complexity', 'Cheat Sheet'],
    updatedAt: '2 days ago',
  },
  {
    id: 'note-4',
    title: 'TCP 3-Way Handshake, Teardown & Sliding Window',
    subjectId: 'cn-core',
    subjectName: 'Computer Networks',
    chapter: 'Transport Layer',
    duration: '15 min read',
    summary: 'SYN, SYN-ACK, ACK handshake state transitions, flow control windows, and TIME_WAIT socket semantics.',
    content: `# Transport Layer: TCP Protocol

## 1. Three-Way Handshake Connection
- **Client $\\rightarrow$ Server**: \`SYN\` (seq = x)
- **Server $\\rightarrow$ Client**: \`SYN-ACK\` (seq = y, ack = x + 1)
- **Client $\\rightarrow$ Server**: \`ACK\` (seq = x + 1, ack = y + 1)

## 2. Why 3 Steps Instead of 2?
Prevents old duplicate connection requests from tying up server resources and synchronizes sequence numbers in both transmission directions.`,
    tags: ['Networks', 'TCP/IP', 'Handshake', 'Protocols'],
    updatedAt: '3 days ago',
  },
]

const INITIAL_QUIZZES: QuizItem[] = [
  {
    id: 'quiz-os-vm',
    title: 'Virtual Memory & Page Replacement',
    subjectId: 'os-core',
    subjectName: 'Operating Systems',
    chapter: 'Virtual Memory',
    difficulty: 'Medium',
    estimatedMinutes: 8,
    completionRate: 85,
    questions: [
      {
        id: 'q1',
        question: 'Which page replacement algorithm suffers from Belady\'s Anomaly (where increasing page frames increases page faults)?',
        options: ['LRU (Least Recently Used)', 'FIFO (First-In, First-Out)', 'Optimal (OPT)', 'Clock Algorithm'],
        answer: 'FIFO (First-In, First-Out)',
        explanation: 'Belady\'s anomaly specifically affects non-stack algorithms like FIFO where a larger memory allocation can counterintuitively cause more page faults.',
      },
      {
        id: 'q2',
        question: 'What is the primary role of the Translation Lookaside Buffer (TLB)?',
        options: ['To cache frequently accessed page table entries in hardware', 'To store dirty bits for disk writes', 'To resolve thread deadlocks', 'To allocate heap memory'],
        answer: 'To cache frequently accessed page table entries in hardware',
        explanation: 'The TLB is an associative, high-speed hardware cache that stores recent virtual-to-physical address translations to prevent multiple memory lookups per access.',
      },
      {
        id: 'q3',
        question: 'What happens during "Thrashing" in an operating system?',
        options: ['CPU utilization approaches 100% due to computation', 'Processes spend more time paging in/out than executing code', 'The system experiences a deadlocked mutex cycle', 'All processes terminate abnormally'],
        answer: 'Processes spend more time paging in/out than executing code',
        explanation: 'Thrashing occurs when the total working sets of active processes exceed available physical memory, causing continuous page fault cascades.',
      },
    ],
  },
  {
    id: 'quiz-algo-graphs',
    title: 'Graph Traversal & Shortest Paths',
    subjectId: 'algo-core',
    subjectName: 'Algorithms',
    chapter: 'Graph Algorithms',
    difficulty: 'Hard',
    estimatedMinutes: 10,
    completionRate: 78,
    questions: [
      {
        id: 'q4',
        question: 'What is the time complexity of Dijkstra\'s algorithm implemented with a Min-Binary Heap?',
        options: ['O(V^2)', 'O((V + E) log V)', 'O(V * E)', 'O(E log E)'],
        answer: 'O((V + E) log V)',
        explanation: 'Extract-Min takes O(log V) across V vertices, and decrease-key takes O(log V) across at most E edge relaxations, resulting in O((V + E) log V).',
      },
      {
        id: 'q5',
        question: 'Can Dijkstra\'s algorithm correctly calculate shortest paths in graphs with negative edge weights?',
        options: ['Yes, always', 'No, greedy choice assumption is violated', 'Yes, if all cycles are positive', 'Only with an adjacency matrix'],
        answer: 'No, greedy choice assumption is violated',
        explanation: 'Dijkstra assumes that once a node is visited/settled, its distance cannot be reduced further. A negative edge can invalidate this assumption.',
      },
      {
        id: 'q6',
        question: 'Which algorithm is capable of detecting negative-weight cycles in a directed graph?',
        options: ['Breadth-First Search (BFS)', 'Bellman-Ford Algorithm', 'Prim\'s Algorithm', 'Kruskal\'s Algorithm'],
        answer: 'Bellman-Ford Algorithm',
        explanation: 'After relaxing all edges V - 1 times, if any edge can still be relaxed on the V-th pass, a negative cycle exists.',
      },
    ],
  },
]

const INITIAL_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-1',
    subject: 'Operating Systems',
    front: 'What are the four necessary conditions for Deadlock to occur?',
    back: '1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait (Coffman conditions)',
    difficulty: 'Medium',
    isMastered: true,
  },
  {
    id: 'fc-2',
    subject: 'Database Systems',
    front: 'What are the ACID properties in database transactions?',
    back: '• Atomicity: All or nothing\n• Consistency: Database remains in valid state\n• Isolation: Concurrent transactions do not interfere\n• Durability: Committed updates survive system crashes',
    difficulty: 'Easy',
    isMastered: true,
  },
  {
    id: 'fc-3',
    subject: 'Algorithms',
    front: 'What is the Master Theorem formula for T(n) = aT(n/b) + f(n)?',
    back: 'Compare f(n) with n^(log_b a):\n1. f(n) = O(n^(log_b a - ε)) ⇒ T(n) = Θ(n^(log_b a))\n2. f(n) = Θ(n^(log_b a) * log^k n) ⇒ T(n) = Θ(n^(log_b a) * log^(k+1) n)\n3. f(n) = Ω(n^(log_b a + ε)) ⇒ T(n) = Θ(f(n))',
    difficulty: 'Hard',
    isMastered: false,
  },
  {
    id: 'fc-4',
    subject: 'Computer Networks',
    front: 'What is the purpose of ARP (Address Resolution Protocol)?',
    back: 'Maps a known logical IP address (32-bit) to a physical hardware MAC address (48-bit) on the local Ethernet link.',
    difficulty: 'Easy',
    isMastered: true,
  },
]

// -------------------------------------------------------------
// Database Store Engine with MongoDB + Resilient In-Memory Fallback
// -------------------------------------------------------------
class DataStore {
  private client: MongoClient | null = null
  private db: Db | null = null
  private isMongoConnected = false

  // In-memory collections as zero-failure fallback
  private subjects = [...INITIAL_SUBJECTS]
  private notes = [...INITIAL_NOTES]
  private quizzes = [...INITIAL_QUIZZES]
  private flashcards = [...INITIAL_FLASHCARDS]
  private userStats: UserStats = {
    learningScore: 88,
    streak: 14,
    questionsAnswered: 1284,
    accuracy: 82,
    studyTime: '8h 45m',
  }

  async init() {
    const uri = process.env.MONGODB_URI
    if (!uri || uri.trim() === '' || uri.includes('your_mongodb_uri')) {
      console.log('⚡ MongoDB URI not configured in .env. Using fast, resilient local data engine.')
      return
    }

    try {
      this.client = new MongoClient(uri)
      await this.client.connect()
      this.db = this.client.db('study_assistant')
      this.isMongoConnected = true
      console.log('✅ Connected to MongoDB Atlas/Database successfully.')

      // Auto-seed collections if empty
      await this.seedMongoIfEmpty()
    } catch (err: any) {
      console.warn('⚠️ MongoDB connection attempt failed, continuing with local engine:', err.message)
      this.isMongoConnected = false
    }
  }

  private async seedMongoIfEmpty() {
    if (!this.db) return
    try {
      const subjectCount = await this.db.collection('subjects').countDocuments()
      if (subjectCount === 0) {
        await this.db.collection('subjects').insertMany(INITIAL_SUBJECTS)
        console.log('🌱 Seeded MongoDB "subjects" collection.')
      }

      const noteCount = await this.db.collection('notes').countDocuments()
      if (noteCount === 0) {
        await this.db.collection('notes').insertMany(INITIAL_NOTES)
        console.log('🌱 Seeded MongoDB "notes" collection.')
      }

      const quizCount = await this.db.collection('quizzes').countDocuments()
      if (quizCount === 0) {
        await this.db.collection('quizzes').insertMany(INITIAL_QUIZZES)
        console.log('🌱 Seeded MongoDB "quizzes" collection.')
      }

      const flashcardCount = await this.db.collection('flashcards').countDocuments()
      if (flashcardCount === 0) {
        await this.db.collection('flashcards').insertMany(INITIAL_FLASHCARDS)
        console.log('🌱 Seeded MongoDB "flashcards" collection.')
      }
    } catch (err) {
      console.warn('Could not auto-seed MongoDB collections:', err)
    }
  }

  // --- Subjects ---
  async getSubjects(_userId?: string): Promise<SubjectItem[]> {
    if (this.isMongoConnected && this.db) {
      try {
        const list = await this.db.collection<SubjectItem>('subjects').find({}).toArray()
        if (list.length > 0) return list
      } catch {}
    }
    return this.subjects
  }

  async getSubjectById(id: string): Promise<SubjectItem | null> {
    const list = await this.getSubjects()
    return list.find((s) => s.id === id) || null
  }

  async createSubject(data: Partial<SubjectItem>): Promise<SubjectItem> {
    const newSubject: SubjectItem = {
      id: data.id || `sub-${Date.now()}`,
      name: data.name || 'New Subject',
      code: data.code || 'CS999',
      accent: data.accent || 'indigo',
      progress: data.progress || 0,
      streak: 1,
      nextExam: data.nextExam || 'TBD',
      chapters: data.chapters || [],
    }

    if (this.isMongoConnected && this.db) {
      try {
        await this.db.collection('subjects').insertOne(newSubject)
      } catch {}
    }
    this.subjects.push(newSubject)
    return newSubject
  }

  // --- Notes ---
  async getNotes(_userId?: string, subjectId?: string): Promise<NoteItem[]> {
    let list = this.notes
    if (this.isMongoConnected && this.db) {
      try {
        const q: any = {}
        if (subjectId) q.subjectId = subjectId
        const mongoNotes = await this.db.collection<NoteItem>('notes').find(q).sort({ updatedAt: -1 }).toArray()
        if (mongoNotes.length > 0) list = mongoNotes
      } catch {}
    }
    if (subjectId) {
      return list.filter((n) => n.subjectId === subjectId)
    }
    return list
  }

  async createNote(data: Partial<NoteItem>): Promise<NoteItem> {
    const newNote: NoteItem = {
      id: `note-${Date.now()}`,
      title: data.title || 'Untitled Study Note',
      subjectId: data.subjectId || 'os-core',
      subjectName: data.subjectName || 'Operating Systems',
      chapter: data.chapter || 'Core Concepts',
      duration: data.duration || '5 min read',
      summary: data.summary || 'Summary of key academic concepts.',
      content: data.content || '# Notes\n- Key points here.',
      tags: data.tags || ['Study Notes'],
      updatedAt: 'Just now',
    }

    if (this.isMongoConnected && this.db) {
      try {
        await this.db.collection('notes').insertOne(newNote)
      } catch {}
    }
    this.notes.unshift(newNote)
    return newNote
  }

  async updateNote(id: string, data: Partial<NoteItem>): Promise<NoteItem | null> {
    const idx = this.notes.findIndex((n) => n.id === id)
    if (idx !== -1) {
      this.notes[idx] = { ...this.notes[idx], ...data, updatedAt: 'Just now' }
      if (this.isMongoConnected && this.db) {
        try {
          await this.db.collection('notes').updateOne({ id }, { $set: { ...data, updatedAt: 'Just now' } })
        } catch {}
      }
      return this.notes[idx]
    }
    return null
  }

  async deleteNote(id: string): Promise<boolean> {
    this.notes = this.notes.filter((n) => n.id !== id)
    if (this.isMongoConnected && this.db) {
      try {
        await this.db.collection('notes').deleteOne({ id })
      } catch {}
    }
    return true
  }

  // --- Quizzes ---
  async getQuizzes(subjectId?: string): Promise<QuizItem[]> {
    let list = this.quizzes
    if (this.isMongoConnected && this.db) {
      try {
        const q = subjectId ? { subjectId } : {}
        const mongoQuizzes = await this.db.collection<QuizItem>('quizzes').find(q).toArray()
        if (mongoQuizzes.length > 0) list = mongoQuizzes
      } catch {}
    }
    if (subjectId) {
      return list.filter((q) => q.subjectId === subjectId)
    }
    return list
  }

  async getQuizById(id: string): Promise<QuizItem | null> {
    const quizzes = await this.getQuizzes()
    return quizzes.find((q) => q.id === id) || null
  }

  async submitQuiz(
    _userId: string,
    quizId: string,
    answers: Record<string, string>,
  ): Promise<{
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
    const quiz = await this.getQuizById(quizId)
    if (!quiz) throw new Error('Quiz not found')

    let score = 0
    const detailedResults = quiz.questions.map((q) => {
      const userAns = answers[q.id] || ''
      const isCorrect = userAns.trim().toLowerCase() === q.answer.trim().toLowerCase()
      if (isCorrect) score++
      return {
        questionId: q.id,
        question: q.question,
        userAnswer: userAns,
        correctAnswer: q.answer,
        isCorrect,
        explanation: q.explanation,
      }
    })

    const percentage = Math.round((score / quiz.questions.length) * 100)

    // Update real user stats
    this.userStats.questionsAnswered += quiz.questions.length
    const currentCorrect = Math.round((this.userStats.accuracy / 100) * (this.userStats.questionsAnswered - quiz.questions.length))
    const totalCorrect = currentCorrect + score
    this.userStats.accuracy = Math.round((totalCorrect / this.userStats.questionsAnswered) * 100)
    this.userStats.learningScore = Math.min(99, Math.round((this.userStats.learningScore + percentage) / 2))

    if (this.isMongoConnected && this.db) {
      try {
        await this.db.collection('quiz_submissions').insertOne({
          userId: _userId,
          quizId,
          score,
          totalQuestions: quiz.questions.length,
          percentage,
          submittedAt: new Date(),
        })
      } catch {}
    }

    return {
      score,
      totalQuestions: quiz.questions.length,
      percentage,
      detailedResults,
    }
  }

  // --- Flashcards ---
  async getFlashcards(subject?: string): Promise<FlashcardItem[]> {
    let list = this.flashcards
    if (this.isMongoConnected && this.db) {
      try {
        const q = subject ? { subject } : {}
        const mongoCards = await this.db.collection<FlashcardItem>('flashcards').find(q).toArray()
        if (mongoCards.length > 0) list = mongoCards
      } catch {}
    }
    if (subject) {
      return list.filter((f) => f.subject.toLowerCase() === subject.toLowerCase())
    }
    return list
  }

  async updateFlashcardMastery(id: string, isMastered: boolean): Promise<boolean> {
    const card = this.flashcards.find((c) => c.id === id)
    if (card) {
      card.isMastered = isMastered
      if (this.isMongoConnected && this.db) {
        try {
          await this.db.collection('flashcards').updateOne({ id }, { $set: { isMastered } })
        } catch {}
      }
      return true
    }
    return false
  }

  // --- User Stats & Analytics ---
  async getUserStats(_userId?: string): Promise<UserStats> {
    return this.userStats
  }

  async getWeaknesses(): Promise<WeaknessItem[]> {
    return [
      {
        topic: 'Thread Mutex Locks & Monitors',
        subject: 'Operating Systems',
        score: 64,
        delta: -3.4,
        trend: 'down',
        focus: 'Review deadlocks & dining philosophers solutions',
      },
      {
        topic: 'BCNF vs 3NF Decomposition',
        subject: 'Database Management',
        score: 68,
        delta: +2.1,
        trend: 'up',
        focus: 'Drill dependency-preserving tests',
      },
      {
        topic: 'CIDR Subnetting & Supernetting',
        subject: 'Computer Networks',
        score: 71,
        delta: -1.2,
        trend: 'down',
        focus: 'Practice variable-length subnet masks (VLSM)',
      },
    ]
  }
}

export const dataStore = new DataStore()
dataStore.init()
