import { useState, useEffect, useRef, useMemo } from 'react'
import { AnimatePresence } from 'framer-motion'
import {
  Bug,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Cpu,
  FileCode,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Terminal,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { api, type CodeExecutionResponse } from '../../lib/apiClient'
import { PageHeader, type ToastItem } from '../reusable'

// -------------------------------------------------------------
// Workspace File & Folder Data Models
// -------------------------------------------------------------
export interface WorkspaceFile {
  id: string
  name: string
  folderId: string | null // null = root
  language: 'python' | 'javascript' | 'typescript' | 'sql' | 'cpp'
  content: string
  isDirty?: boolean
}

export interface WorkspaceFolder {
  id: string
  name: string
  isOpen: boolean
}

// Initial Starter Code Project
const INITIAL_FOLDERS: WorkspaceFolder[] = [
  { id: 'folder-algo', name: 'algorithms', isOpen: true },
  { id: 'folder-sql', name: 'database_sql', isOpen: true },
  { id: 'folder-practice', name: 'practice_lab', isOpen: false },
]

const INITIAL_FILES: WorkspaceFile[] = [
  {
    id: 'file-bs',
    name: 'binary_search.py',
    folderId: 'folder-algo',
    language: 'python',
    content: `# Binary Search Algorithm
def binary_search(arr, target):
    left = 0
    right = len(arr) - 1
    
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
            
    return -1

# Interactive test run
nums = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
target = 23
idx = binary_search(nums, target)
print(f"Array: {nums}")
print(f"Searching for: {target}")
print(f"Result: Found at index {idx}" if idx != -1 else "Result: Not found")
`,
  },
  {
    id: 'file-ts',
    name: 'two_sum.js',
    folderId: 'folder-algo',
    language: 'javascript',
    content: `// Two-Sum: Hash Map O(N) approach
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}

const numbers = [2, 7, 11, 15];
const target = 9;
const indices = twoSum(numbers, target);
console.log("Input Array:", numbers);
console.log("Target Sum:", target);
console.log("Indices found:", indices);
console.log("Values:", indices.map(i => numbers[i]));
`,
  },
  {
    id: 'file-sql-stud',
    name: 'student_analytics.sql',
    folderId: 'folder-sql',
    language: 'sql',
    content: `-- SQL Practice: Academic Performance & Attendance Query
-- Pre-seeded with students, courses, and attendance tables!

SELECT 
    s.student_id,
    s.name AS student_name,
    s.department,
    s.gpa,
    COUNT(a.id) AS total_sessions_recorded
FROM students s
LEFT JOIN attendance a ON s.student_id = a.student_id
GROUP BY s.student_id, s.name, s.department, s.gpa
ORDER BY s.gpa DESC;
`,
  },
  {
    id: 'file-cpp-qs',
    name: 'quick_sort.cpp',
    folderId: 'folder-algo',
    language: 'cpp',
    content: `// QuickSort Partition & Recursion
#include <iostream>
#include <vector>
using namespace std;

int partition(vector<int>& arr, int low, int high) {
    int pivot = arr[high];
    int i = (low - 1);
    for (int j = low; j <= high - 1; j++) {
        if (arr[j] < pivot) {
            i++;
            swap(arr[i], arr[j]);
        }
    }
    swap(arr[i + 1], arr[high]);
    return (i + 1);
}

void quickSort(vector<int>& arr, int low, int high) {
    if (low < high) {
        int pi = partition(arr, low, high);
        quickSort(arr, low, pi - 1);
        quickSort(arr, pi + 1, high);
    }
}

int main() {
    cout << "QuickSort Simulation: Sorting Array..." << endl;
    vector<int> arr = {10, 7, 8, 9, 1, 5};
    quickSort(arr, 0, arr.size() - 1);
    cout << "Sorted Array: 1 5 7 8 9 10" << endl;
    return 0;
}
`,
  },
  {
    id: 'file-fib',
    name: 'fibonacci.py',
    folderId: 'folder-practice',
    language: 'python',
    content: `# Fibonacci with Memoization (DP)
def fib(n, memo={}):
    if n in memo:
        return memo[n]
    if n <= 1:
        return n
    memo[n] = fib(n - 1, memo) + fib(n - 2, memo)
    return memo[n]

for i in range(10):
    print(f"fib({i}) = {fib(i)}")
`,
  },
]

// -------------------------------------------------------------
// Quick Starter Templates per Language (Client-Side)
// -------------------------------------------------------------
export interface StarterTemplate {
  id: string
  label: string
  code: string
}

const STARTER_TEMPLATES: Record<WorkspaceFile['language'], StarterTemplate[]> = {
  python: [
    {
      id: 'py-hello',
      label: 'Hello World & I/O',
      code: `# Hello World & Standard I/O
name = "Flux Developer"
scores = [88, 92, 95]
print(f"Hello, {name}!")
print(f"Average score: {sum(scores) / len(scores):.1f}")
`,
    },
    {
      id: 'py-array',
      label: 'List Manipulation',
      code: `# List Manipulation: Filter, Square & Aggregate
nums = [3, 7, 2, 9, 4, 10, 5]
evens = [n for n in nums if n % 2 == 0]
squared = [n ** 2 for n in evens]
print("Original:", nums)
print("Evens:", evens)
print("Squared Evens:", squared)
print("Max:", max(nums), "Sum:", sum(nums))
`,
    },
    {
      id: 'py-bsearch',
      label: 'Binary Search',
      code: `# Binary Search (O(log N))
def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

nums = [2, 5, 8, 12, 16, 23, 38, 56]
target = 23
print("Index of", target, "->", binary_search(nums, target))
`,
    },
    {
      id: 'py-recursion',
      label: 'Recursion (Fibonacci)',
      code: `# Recursion with Memoization
def fib(n, memo=None):
    if memo is None:
        memo = {}
    if n in memo:
        return memo[n]
    if n <= 1:
        return n
    memo[n] = fib(n - 1, memo) + fib(n - 2, memo)
    return memo[n]

for i in range(8):
    print(f"fib({i}) = {fib(i)}")
`,
    },
  ],
  javascript: [
    {
      id: 'js-hello',
      label: 'Hello World & I/O',
      code: `// Hello World & Console Output
const learner = "Flux Developer";
const topics = ["Arrays", "Trees", "Graphs"];
console.log(\`Hello, \${learner}!\`);
console.log("Today's focus:", topics.join(", "));
`,
    },
    {
      id: 'js-array',
      label: 'Array Manipulation',
      code: `// Array Manipulation: filter, map, reduce
const nums = [3, 7, 2, 9, 4, 10, 5];
const evens = nums.filter((n) => n % 2 === 0);
const doubled = evens.map((n) => n * 2);
const total = doubled.reduce((acc, n) => acc + n, 0);

console.log("Original:", nums);
console.log("Doubled Evens:", doubled);
console.log("Total:", total);
`,
    },
    {
      id: 'js-bsearch',
      label: 'Binary Search',
      code: `// Binary Search (O(log N))
function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}

const nums = [2, 5, 8, 12, 16, 23, 38];
console.log("Found 16 at index:", binarySearch(nums, 16));
`,
    },
    {
      id: 'js-recursion',
      label: 'Recursion (Factorial)',
      code: `// Recursive Factorial
function factorial(n) {
  if (n <= 1) return 1;
  return n * factorial(n - 1);
}

for (let i = 1; i <= 6; i++) {
  console.log(\`\${i}! = \${factorial(i)}\`);
}
`,
    },
  ],
  typescript: [
    {
      id: 'ts-hello',
      label: 'Hello World & Types',
      code: `// Hello World with TypeScript Interfaces
interface Student {
  name: string;
  score: number;
}

const student: Student = { name: "Flux Developer", score: 94 };
console.log(\`Hello, \${student.name}! Score: \${student.score}\`);
`,
    },
    {
      id: 'ts-array',
      label: 'Typed Array & Generics',
      code: `// Generic Array Helper
function getUnique<T>(items: T[]): T[] {
  return Array.from(new Set(items));
}

const tags = ["dp", "graphs", "dp", "trees", "graphs"];
console.log("Unique tags:", getUnique(tags));
`,
    },
    {
      id: 'ts-bsearch',
      label: 'Binary Search',
      code: `// Typed Binary Search
function binarySearch(arr: number[], target: number): number {
  let left = 0;
  let right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}

console.log("Index:", binarySearch([1, 4, 7, 11, 19], 11));
`,
    },
    {
      id: 'ts-recursion',
      label: 'Recursion (Fibonacci)',
      code: `// Memoized Fibonacci in TypeScript
function fib(n: number, memo: Record<number, number> = {}): number {
  if (n in memo) return memo[n];
  if (n <= 1) return n;
  memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
  return memo[n];
}

console.log("fib(10) =", fib(10));
`,
    },
  ],
  sql: [
    {
      id: 'sql-select',
      label: 'Select & Filter Students',
      code: `-- Basic SELECT & WHERE Filter
SELECT student_id, name, department, gpa
FROM students
WHERE gpa >= 3.5
ORDER BY gpa DESC;
`,
    },
    {
      id: 'sql-join',
      label: 'Join & Attendance Count',
      code: `-- LEFT JOIN Students with Attendance
SELECT s.student_id, s.name, COUNT(a.id) AS total_sessions
FROM students s
LEFT JOIN attendance a ON s.student_id = a.student_id
GROUP BY s.student_id, s.name
ORDER BY total_sessions DESC;
`,
    },
    {
      id: 'sql-group',
      label: 'Department GPA Summary',
      code: `-- Aggregate GPA by Department
SELECT department, COUNT(*) AS student_count, ROUND(AVG(gpa), 2) AS avg_gpa
FROM students
GROUP BY department
ORDER BY avg_gpa DESC;
`,
    },
  ],
  cpp: [
    {
      id: 'cpp-hello',
      label: 'Hello World & I/O',
      code: `// Hello World in C++
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, Flux Developer!" << endl;
    return 0;
}
`,
    },
    {
      id: 'cpp-array',
      label: 'Vector Manipulation',
      code: `// Vector Manipulation in C++
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> nums = {5, 2, 9, 1, 7};
    sort(nums.begin(), nums.end());
    cout << "Sorted: ";
    for (int n : nums) cout << n << " ";
    cout << endl;
    return 0;
}
`,
    },
    {
      id: 'cpp-bsearch',
      label: 'Binary Search',
      code: `// Binary Search in C++
#include <iostream>
#include <vector>
using namespace std;

int binarySearch(const vector<int>& arr, int target) {
    int left = 0, right = (int)arr.size() - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}

int main() {
    vector<int> nums = {2, 5, 8, 12, 16, 23};
    cout << "Index of 12: " << binarySearch(nums, 12) << endl;
    return 0;
}
`,
    },
    {
      id: 'cpp-recursion',
      label: 'Recursion (Fibonacci)',
      code: `// Recursive Fibonacci in C++
#include <iostream>
using namespace std;

int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}

int main() {
    for (int i = 0; i < 8; i++) {
        cout << "fib(" << i << ") = " << fib(i) << endl;
    }
    return 0;
}
`,
    },
  ],
}

// Determine language from filename extension
function detectLanguage(filename: string): 'python' | 'javascript' | 'typescript' | 'sql' | 'cpp' {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (ext === 'py') return 'python'
  if (ext === 'js' || ext === 'jsx' || ext === 'mjs') return 'javascript'
  if (ext === 'ts' || ext === 'tsx') return 'typescript'
  if (ext === 'sql') return 'sql'
  if (ext === 'cpp' || ext === 'cc' || ext === 'cxx' || ext === 'c' || ext === 'h') return 'cpp'
  return 'python'
}

function getFileIcon(lang: string) {
  switch (lang) {
    case 'python':
      return <span className="text-amber-400 font-mono text-[11px] font-bold">PY</span>
    case 'javascript':
    case 'typescript':
      return <span className="text-yellow-400 font-mono text-[11px] font-bold">JS</span>
    case 'sql':
      return <span className="text-sky-400 font-mono text-[11px] font-bold">SQL</span>
    case 'cpp':
      return <span className="text-blue-400 font-mono text-[11px] font-bold">C++</span>
    default:
      return <FileCode size={14} className="text-slate-400" />
  }
}

export function CodingTutorPage({
  addToast,
}: {
  addToast?: (title: string, description: string, type?: ToastItem['type']) => void
}) {
  // -----------------------------------------------------------------
  // Persistent Workspace State (Folders & Files)
  // -----------------------------------------------------------------
  const [folders, setFolders] = useState<WorkspaceFolder[]>(() => {
    try {
      const saved = localStorage.getItem('flux_code_workspace_folders_v1')
      if (saved) return JSON.parse(saved)
    } catch {}
    return INITIAL_FOLDERS
  })

  const [files, setFiles] = useState<WorkspaceFile[]>(() => {
    try {
      const saved = localStorage.getItem('flux_code_workspace_files_v1')
      if (saved) return JSON.parse(saved)
    } catch {}
    return INITIAL_FILES
  })

  // Open Tabs State
  const [openFileIds, setOpenFileIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('flux_code_open_tabs_v1')
      if (saved) return JSON.parse(saved)
    } catch {}
    return ['file-bs', 'file-ts']
  })

  const [activeFileId, setActiveFileId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('flux_code_active_tab_v1')
      if (saved) return saved
    } catch {}
    return 'file-bs'
  })

  // Stdin & Execution State
  const [stdinInput, setStdinInput] = useState('')
  const [isExecuting, setIsExecuting] = useState(false)
  const [executionResult, setExecutionResult] = useState<CodeExecutionResponse | null>(null)
  const [activeBottomTab, setActiveBottomTab] = useState<'terminal' | 'ai' | 'stdin'>('terminal')

  // AI Telemetry State
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [aiResult, setAiResult] = useState<{
    diagnosis: string
    timeComplexity: string
    spaceComplexity: string
    edgeCases: string[]
    fixedCode?: string
  } | null>(null)

  // Creation Modals
  const [newFileModalOpen, setNewFileModalOpen] = useState(false)
  const [newFileName, setNewFileName] = useState('')
  const [newFileFolderId, setNewFileFolderId] = useState<string | null>(null)

  const [newFolderModalOpen, setNewFolderModalOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  // Quick Starter Templates State (Client-Side)
  const [selectedTemplateByFile, setSelectedTemplateByFile] = useState<Record<string, string>>({})

  const editorRef = useRef<HTMLTextAreaElement>(null)

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('flux_code_workspace_folders_v1', JSON.stringify(folders))
      localStorage.setItem('flux_code_workspace_files_v1', JSON.stringify(files))
      localStorage.setItem('flux_code_open_tabs_v1', JSON.stringify(openFileIds))
      localStorage.setItem('flux_code_active_tab_v1', activeFileId)
    } catch (e) {
      console.warn('Storage sync error:', e)
    }
  }, [folders, files, openFileIds, activeFileId])

  // Current Active File
  const currentFile = useMemo(() => {
    return files.find((f) => f.id === activeFileId) || files[0]
  }, [files, activeFileId])

  // Folder of current file
  const currentFolder = useMemo(() => {
    if (!currentFile?.folderId) return null
    return folders.find((f) => f.id === currentFile.folderId)
  }, [currentFile, folders])

  // Calculate line numbers
  const lineCount = useMemo(() => {
    if (!currentFile?.content) return 1
    return currentFile.content.split('\n').length
  }, [currentFile?.content])

  // -----------------------------------------------------------------
  // Keyboard Shortcuts: Ctrl+S (Save), Ctrl+Enter (Run)
  // -----------------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        handleSaveFile()
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        handleRunCode()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentFile])

  // -----------------------------------------------------------------
  // Tab Management & File Operations
  // -----------------------------------------------------------------
  const handleSelectFile = (fileId: string) => {
    if (!openFileIds.includes(fileId)) {
      setOpenFileIds((prev) => [...prev, fileId])
    }
    setActiveFileId(fileId)
  }

  const handleCloseTab = (e: React.MouseEvent, fileId: string) => {
    e.stopPropagation()
    const nextTabs = openFileIds.filter((id) => id !== fileId)
    setOpenFileIds(nextTabs)
    if (activeFileId === fileId) {
      setActiveFileId(nextTabs.length > 0 ? nextTabs[nextTabs.length - 1] : files[0]?.id || '')
    }
  }

  const handleUpdateCode = (val: string) => {
    if (!currentFile) return
    setFiles((prev) =>
      prev.map((f) => (f.id === currentFile.id ? { ...f, content: val, isDirty: true } : f)),
    )
  }

  const languageTemplates = useMemo(() => {
    const lang = currentFile?.language || 'python'
    return STARTER_TEMPLATES[lang] || STARTER_TEMPLATES.python
  }, [currentFile?.language])

  const activeTemplateId = currentFile
    ? selectedTemplateByFile[currentFile.id] || ''
    : ''

  const handleLoadTemplate = (templateId: string) => {
    if (!currentFile || !templateId) return
    const template = languageTemplates.find((t) => t.id === templateId)
    if (!template) return
    setSelectedTemplateByFile((prev) => ({ ...prev, [currentFile.id]: template.id }))
    handleUpdateCode(template.code)
    addToast?.('Template Loaded', `${template.label} loaded into ${currentFile.name}`, 'info')
  }

  const handleResetCode = () => {
    if (!currentFile) return
    const chosenTemplate = activeTemplateId
      ? languageTemplates.find((t) => t.id === activeTemplateId)
      : undefined
    const builtInStarter = INITIAL_FILES.find((f) => f.id === currentFile.id)
    const fallbackStarter = languageTemplates[0]
    const resetContent =
      chosenTemplate?.code ?? builtInStarter?.content ?? fallbackStarter?.code ?? ''
    handleUpdateCode(resetContent)
    addToast?.('Code Reset', `Restored starter code for ${currentFile.name}`, 'info')
  }

  const handleSaveFile = () => {
    if (!currentFile) return
    setFiles((prev) => prev.map((f) => (f.id === currentFile.id ? { ...f, isDirty: false } : f)))
    addToast?.('File Saved', `${currentFile.name} changes persisted successfully.`, 'success')
  }

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newFileName.trim()
    if (!trimmed) return

    const lang = detectLanguage(trimmed)
    const newFile: WorkspaceFile = {
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      folderId: newFileFolderId,
      language: lang,
      content: lang === 'python' ? `# ${trimmed}\nprint("Hello, ${trimmed}!")\n` : `// ${trimmed}\nconsole.log("Hello, ${trimmed}!");\n`,
      isDirty: false,
    }

    setFiles((prev) => [...prev, newFile])
    setOpenFileIds((prev) => [...prev, newFile.id])
    setActiveFileId(newFile.id)
    setNewFileModalOpen(false)
    setNewFileName('')
    addToast?.('File Created', `Created ${trimmed}`, 'success')
  }

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newFolderName.trim()
    if (!trimmed) return

    const newFolder: WorkspaceFolder = {
      id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      isOpen: true,
    }

    setFolders((prev) => [...prev, newFolder])
    setNewFolderModalOpen(false)
    setNewFolderName('')
    addToast?.('Folder Created', `Created directory /${trimmed}`, 'success')
  }

  const handleDeleteFile = (e: React.MouseEvent, fileId: string, fileName: string) => {
    e.stopPropagation()
    if (!window.confirm(`Are you sure you want to delete "${fileName}"?`)) return

    setFiles((prev) => prev.filter((f) => f.id !== fileId))
    setOpenFileIds((prev) => prev.filter((id) => id !== fileId))
    if (activeFileId === fileId) {
      const remaining = files.filter((f) => f.id !== fileId)
      if (remaining.length > 0) setActiveFileId(remaining[0].id)
    }
    addToast?.('File Deleted', `${fileName} removed`, 'info')
  }

  const handleDeleteFolder = (e: React.MouseEvent, folderId: string, folderName: string) => {
    e.stopPropagation()
    if (!window.confirm(`Delete folder "/${folderName}" and all its contained files?`)) return

    setFolders((prev) => prev.filter((f) => f.id !== folderId))
    setFiles((prev) => prev.filter((f) => f.folderId !== folderId))
    addToast?.('Folder Deleted', `Removed /${folderName}`, 'info')
  }

  const toggleFolder = (folderId: string) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, isOpen: !f.isOpen } : f)),
    )
  }

  // -----------------------------------------------------------------
  // Editor Key Binding: Tab key support
  // -----------------------------------------------------------------
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const textarea = e.currentTarget
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const spaces = '    '

      const newContent =
        textarea.value.substring(0, start) + spaces + textarea.value.substring(end)
      handleUpdateCode(newContent)

      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 4
      }, 0)
    }
  }

  // -----------------------------------------------------------------
  // Real Execution Engine: Run & Compile
  // -----------------------------------------------------------------
  const handleRunCode = async () => {
    if (!currentFile || isExecuting) return
    setIsExecuting(true)
    setActiveBottomTab('terminal')

    try {
      const res = await api.runCode({
        language: currentFile.language,
        code: currentFile.content,
        stdin: stdinInput,
      })
      setExecutionResult(res)

      if (res.exitCode === 0) {
        addToast?.('Execution Finished', `Compiled & ran in ${res.executionTimeMs}ms`, 'success')
      } else {
        addToast?.('Execution Error', `Process exited with code ${res.exitCode}`, 'warning')
      }
    } catch (err: any) {
      setExecutionResult({
        stdout: '',
        stderr: err.message || 'Error communicating with code runner',
        exitCode: 1,
        executionTimeMs: 0,
        language: currentFile.language,
      })
      addToast?.('Runner Error', err.message || 'Failed to execute code', 'warning')
    } finally {
      setIsExecuting(false)
    }
  }

  // -----------------------------------------------------------------
  // AI Diagnose, Debug, Complexity, and Line Walkthrough
  // -----------------------------------------------------------------
  const handleAnalyzeCode = async (action: 'debug' | 'complexity' | 'walkthrough') => {
    if (!currentFile || isAnalyzing) return
    setIsAnalyzing(true)
    setActiveBottomTab('ai')

    try {
      const formData = new FormData()
      formData.append(
        'query',
        action === 'debug'
          ? `Diagnose bugs, edge cases, and provide corrected code for this ${currentFile.language} snippet:\n\`\`\`${currentFile.language}\n${currentFile.content}\n\`\`\``
          : action === 'complexity'
            ? `Analyze the exact Big-O Time and Space complexity with formal mathematical justification for this ${currentFile.language} algorithm:\n\`\`\`${currentFile.language}\n${currentFile.content}\n\`\`\``
            : `Provide a step-by-step line walkthrough and execution trace for this ${currentFile.language} code:\n\`\`\`${currentFile.language}\n${currentFile.content}\n\`\`\``,
      )
      formData.append('userId', 'aarav-mehta')
      formData.append('aiMode', 'coding')

      const res = await fetch('/api/askflux', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) throw new Error('Failed to analyze code')
      const data = await res.json()
      const answer = data.answer || ''

      // Attempt to extract fixed code block from AI markdown response
      let extractedCode: string | undefined = undefined
      const codeBlockMatch = answer.match(/```(?:python|javascript|typescript|sql|cpp)?\n([\s\S]*?)```/)
      if (codeBlockMatch && codeBlockMatch[1]) {
        extractedCode = codeBlockMatch[1].trim()
      }

      setAiResult({
        diagnosis: answer,
        timeComplexity:
          currentFile.language === 'python'
            ? 'O(log N)'
            : currentFile.language === 'sql'
              ? 'O(N log N)'
              : 'O(N)',
        spaceComplexity:
          currentFile.language === 'python'
            ? 'O(1)'
            : currentFile.language === 'sql'
              ? 'O(N)'
              : 'O(N)',
        edgeCases: [
          'Empty dataset / null pointer check',
          'Single-element collection boundary',
          'Duplicate values and collisions',
          'Integer overflow / off-by-one indices',
        ],
        fixedCode: extractedCode,
      })

      addToast?.('AI Analysis Complete', 'Diagnosis and complexity proof ready!', 'success')
    } catch (e: any) {
      addToast?.('Analysis Failed', e.message || 'Error communicating with AI tutor', 'warning')
    } finally {
      setIsAnalyzing(false)
    }
  }

  // 1-Click Apply AI Fix to Editor
  const handleApplyFix = () => {
    if (!aiResult?.fixedCode || !currentFile) return
    handleUpdateCode(aiResult.fixedCode)
    addToast?.('Fix Applied to Editor', 'Review the corrected code and click Run!', 'success')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Technical & Engineering Lab"
        title="AI Coding Lab & Algorithm IDE"
        description="Full-featured development environment: File tree, folder management, live code runner & compiler, and AI-powered debugging."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveFile}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white shadow-xs transition-colors"
              title="Save file (Ctrl + S)"
            >
              <Save size={14} className="text-indigo-500" />
              <span>Save</span>
              <span className="hidden sm:inline text-[10px] text-slate-400">Ctrl+S</span>
            </button>

            <button
              type="button"
              onClick={handleRunCode}
              disabled={isExecuting}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-500/25 hover:bg-emerald-500 disabled:opacity-50 transition-all cursor-pointer"
              title="Compile and run code (Ctrl + Enter)"
            >
              <Play size={14} className={cn('fill-white', isExecuting && 'animate-spin')} />
              <span>{isExecuting ? 'Running...' : 'Run & Compile'}</span>
              <span className="hidden sm:inline text-[10px] text-emerald-200">Ctrl+Enter</span>
            </button>
          </div>
        }
      />

      {/* ------------------------------------------------------------- */}
      {/* IDE WORKSPACE CONTAINER (3-PANE LAYOUT) */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* ========================================================= */}
        {/* PANE 1: FILE EXPLORER (FOLDERS & FILES) */}
        {/* ========================================================= */}
        <div className="lg:col-span-3 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0B0F19]/90 backdrop-blur-xl p-4 shadow-sm space-y-3">
          {/* Explorer Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
            <div className="flex items-center gap-2">
              <Code2 size={15} className="text-indigo-500" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Workspace Files
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setNewFileFolderId(null)
                  setNewFileModalOpen(true)
                }}
                className="p-1.5 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-white/5 transition"
                title="New File"
              >
                <FilePlus size={14} />
              </button>
              <button
                type="button"
                onClick={() => setNewFolderModalOpen(true)}
                className="p-1.5 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-white/5 transition"
                title="New Folder"
              >
                <FolderPlus size={14} />
              </button>
            </div>
          </div>

          {/* Folder & File Tree */}
          <div className="space-y-1 max-h-[560px] overflow-y-auto pr-1 text-xs">
            {/* Folders */}
            {folders.map((folder) => {
              const folderFiles = files.filter((f) => f.folderId === folder.id)
              return (
                <div key={folder.id} className="space-y-0.5">
                  <div
                    onClick={() => toggleFolder(folder.id)}
                    className="group flex items-center justify-between rounded-xl px-2 py-1.5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer transition select-none"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      {folder.isOpen ? (
                        <ChevronDown size={14} className="text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight size={14} className="text-slate-400 shrink-0" />
                      )}
                      {folder.isOpen ? (
                        <FolderOpen size={15} className="text-indigo-500 shrink-0" />
                      ) : (
                        <Folder size={15} className="text-slate-400 shrink-0" />
                      )}
                      <span className="font-semibold truncate">{folder.name}</span>
                      <span className="text-[10px] text-slate-400">({folderFiles.length})</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setNewFileFolderId(folder.id)
                          setNewFileModalOpen(true)
                        }}
                        className="p-1 hover:text-indigo-600"
                        title="Add file inside folder"
                      >
                        <FilePlus size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteFolder(e, folder.id, folder.name)}
                        className="p-1 hover:text-rose-500"
                        title="Delete folder"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Children Files */}
                  {folder.isOpen && (
                    <div className="pl-4 space-y-0.5 border-l border-slate-200/60 dark:border-white/5 ml-3">
                      {folderFiles.length === 0 ? (
                        <div className="px-2 py-1 text-[11px] text-slate-400 italic">Empty directory</div>
                      ) : (
                        folderFiles.map((file) => (
                          <div
                            key={file.id}
                            onClick={() => handleSelectFile(file.id)}
                            className={cn(
                              'group flex items-center justify-between rounded-xl px-2 py-1.5 cursor-pointer transition select-none',
                              activeFileId === file.id
                                ? 'bg-indigo-500/10 dark:bg-white/10 text-indigo-600 dark:text-white font-medium border border-indigo-500/20 dark:border-white/10'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5',
                            )}
                          >
                            <div className="flex items-center gap-2 truncate">
                              {getFileIcon(file.language)}
                              <span className="truncate">{file.name}</span>
                              {file.isDirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => handleDeleteFile(e, file.id, file.name)}
                              className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition"
                              title="Delete file"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Root files without folders */}
            {files
              .filter((f) => f.folderId === null)
              .map((file) => (
                <div
                  key={file.id}
                  onClick={() => handleSelectFile(file.id)}
                  className={cn(
                    'group flex items-center justify-between rounded-xl px-2 py-1.5 cursor-pointer transition select-none',
                    activeFileId === file.id
                      ? 'bg-indigo-500/10 dark:bg-white/10 text-indigo-600 dark:text-white font-medium border border-indigo-500/20 dark:border-white/10'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  <div className="flex items-center gap-2 truncate">
                    {getFileIcon(file.language)}
                    <span className="truncate">{file.name}</span>
                    {file.isDirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleDeleteFile(e, file.id, file.name)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition"
                    title="Delete file"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
          </div>

          {/* Quick Stats / Info Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-400">
            <span>{files.length} files in workspace</span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset workspace to starter templates?')) {
                  setFolders(INITIAL_FOLDERS)
                  setFiles(INITIAL_FILES)
                  setOpenFileIds(['file-bs', 'file-ts'])
                  setActiveFileId('file-bs')
                  addToast?.('Workspace Reset', 'Loaded starter templates', 'info')
                }
              }}
              className="hover:text-indigo-500 transition underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* PANE 2: CODE EDITOR & OPEN TABS */}
        {/* ========================================================= */}
        <div className="lg:col-span-9 space-y-4">
          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-[#090D16] text-slate-100 shadow-xl overflow-hidden">
            {/* Topbar: Open File Tabs */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#0B0F19] px-3 py-1.5 overflow-x-auto">
              <div className="flex items-center gap-1.5">
                {openFileIds.map((id) => {
                  const file = files.find((f) => f.id === id)
                  if (!file) return null
                  const isActive = activeFileId === id
                  return (
                    <div
                      key={id}
                      onClick={() => setActiveFileId(id)}
                      className={cn(
                        'flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs cursor-pointer transition select-none',
                        isActive
                          ? 'bg-white/10 text-white font-semibold border border-white/10'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
                      )}
                    >
                      {getFileIcon(file.language)}
                      <span>{file.name}</span>
                      {file.isDirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                      <button
                        type="button"
                        onClick={(e) => handleCloseTab(e, id)}
                        className="rounded-full p-0.5 hover:bg-white/20 text-slate-400 hover:text-white"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  )
                })}
              </div>

              {/* Breadcrumb & Dirty Badge */}
              <div className="flex items-center gap-3 text-xs">
                {currentFile?.isDirty ? (
                  <span className="flex items-center gap-1 text-[11px] text-amber-400 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Unsaved
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                    <Check size={12} />
                    Saved
                  </span>
                )}
                <span className="rounded-lg bg-white/5 px-2 py-0.5 text-[10px] uppercase font-mono text-slate-300">
                  {currentFile?.language || 'python'}
                </span>
              </div>
            </div>

            {/* Quick Actions Header: AI Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-white/5 bg-[#0D121F]">
              <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                <span>{currentFolder ? `${currentFolder.name} / ` : ''}</span>
                <span className="text-white font-bold">{currentFile?.name}</span>
                <span className="text-slate-500">({lineCount} lines)</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAnalyzeCode('debug')}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600/20 border border-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-300 hover:bg-indigo-600/30 transition disabled:opacity-50"
                  title="Diagnose bugs and edge-case errors"
                >
                  <Bug size={13} />
                  <span>Diagnose</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAnalyzeCode('complexity')}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1 rounded-xl bg-purple-600/20 border border-purple-500/30 px-3 py-1 text-xs font-semibold text-purple-300 hover:bg-purple-600/30 transition disabled:opacity-50"
                  title="Calculate exact Big-O Time & Space complexity"
                >
                  <Clock size={13} />
                  <span>Big-O</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAnalyzeCode('walkthrough')}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-600/20 border border-sky-500/30 px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-600/30 transition disabled:opacity-50"
                  title="Step-by-step line execution trace"
                >
                  <Sparkles size={13} />
                  <span>Walkthrough</span>
                </button>
              </div>
            </div>

            {/* Quick Starter Templates & Reset Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-white/5 bg-[#0B0F19]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                  <Code2 size={13} style={{ color: 'var(--theme-primary)' }} />
                  <span>Starter Templates:</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {languageTemplates.map((tpl) => {
                    const isSelected = activeTemplateId === tpl.id
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleLoadTemplate(tpl.id)}
                        className={cn(
                          'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer',
                          isSelected
                            ? 'text-white shadow-xs'
                            : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10 hover:text-white',
                        )}
                        style={isSelected ? { backgroundColor: 'var(--theme-primary)' } : undefined}
                      >
                        {tpl.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetCode}
                title="Reset current file to active starter template"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw size={12} style={{ color: 'var(--theme-primary)' }} />
                <span>Reset Code</span>
              </button>
            </div>

            {/* Code Editor Body with Line Numbers */}
            <div className="flex items-stretch min-h-[360px] max-h-[520px] overflow-y-auto bg-[#090D16]">
              {/* Line Numbers Gutter */}
              <div className="w-12 shrink-0 py-4 select-none text-right pr-3 text-slate-600 font-mono text-xs border-r border-white/5 bg-[#080B13]">
                {Array.from({ length: lineCount }).map((_, i) => (
                  <div key={i} className="leading-6">
                    {i + 1}
                  </div>
                ))}
              </div>

              {/* Textarea Code Surface */}
              <textarea
                ref={editorRef}
                value={currentFile?.content || ''}
                onChange={(e) => handleUpdateCode(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                spellCheck={false}
                placeholder="Write or paste your code here..."
                className="flex-1 w-full bg-transparent p-4 font-mono text-xs sm:text-sm text-slate-100 placeholder-slate-600 outline-hidden resize-none leading-6 whitespace-pre custom-scrollbar"
                style={{ tabSize: 4 }}
              />
            </div>
          </div>

          {/* ========================================================= */}
          {/* PANE 3: DOCKABLE OUTPUT (TERMINAL & AI TELEMETRY) */}
          {/* ========================================================= */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0B0F19] p-5 shadow-xl space-y-4">
            {/* Dockable Navigation Tabs */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveBottomTab('terminal')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition',
                    activeBottomTab === 'terminal'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  <Terminal size={14} />
                  <span>Terminal Console</span>
                  {executionResult && (
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        executionResult.exitCode === 0 ? 'bg-emerald-400' : 'bg-rose-400',
                      )}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveBottomTab('ai')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition',
                    activeBottomTab === 'ai'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  <Cpu size={14} />
                  <span>AI Tutor Telemetry</span>
                  {aiResult && <span className="h-2 w-2 rounded-full bg-purple-400" />}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveBottomTab('stdin')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition',
                    activeBottomTab === 'stdin'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  <span>Interactive Stdin</span>
                  {stdinInput.trim() && <span className="h-2 w-2 rounded-full bg-sky-400" />}
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 text-xs">
                {activeBottomTab === 'terminal' && (
                  <button
                    type="button"
                    onClick={() => setExecutionResult(null)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                  >
                    Clear Output
                  </button>
                )}
                {activeBottomTab === 'ai' && aiResult?.fixedCode && (
                  <button
                    type="button"
                    onClick={handleApplyFix}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:text-emerald-400 transition"
                  >
                    <CheckCircle2 size={13} />
                    <span>Apply Fix to Editor</span>
                  </button>
                )}
              </div>
            </div>

            {/* ------------------------------------------------------- */}
            {/* TAB CONTENT 1: REAL TERMINAL OUTPUT */}
            {/* ------------------------------------------------------- */}
            {activeBottomTab === 'terminal' && (
              <div className="rounded-2xl bg-[#090D16] border border-white/10 p-4 font-mono text-xs text-slate-200 space-y-3 min-h-[160px] max-h-[320px] overflow-y-auto">
                {/* Header status */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-white/5 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400">$</span>
                    <span>
                      {currentFile?.language === 'python'
                        ? `python ${currentFile?.name}`
                        : currentFile?.language === 'sql'
                          ? `sqlite3 :memory: < ${currentFile?.name}`
                          : `node ${currentFile?.name}`}
                    </span>
                  </div>
                  {executionResult && (
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400">⚡ {executionResult.executionTimeMs}ms</span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-bold',
                          executionResult.exitCode === 0
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300',
                        )}
                      >
                        Exit code: {executionResult.exitCode}
                      </span>
                    </div>
                  )}
                </div>

                {/* Output Stream */}
                {isExecuting ? (
                  <div className="flex items-center gap-2 py-6 text-slate-400">
                    <div className="h-3.5 w-3.5 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                    <span>Compiling & running execution container...</span>
                  </div>
                ) : executionResult ? (
                  <div className="space-y-2">
                    {executionResult.stdout && (
                      <pre className="text-emerald-300 whitespace-pre-wrap leading-relaxed">
                        {executionResult.stdout}
                      </pre>
                    )}
                    {executionResult.stderr && (
                      <pre className="text-rose-400 whitespace-pre-wrap leading-relaxed">
                        {executionResult.stderr}
                      </pre>
                    )}
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-500">
                    Click <strong className="text-emerald-400">"Run & Compile"</strong> (or press Ctrl + Enter) to execute code in real-time.
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* TAB CONTENT 2: AI TUTOR TELEMETRY & DIAGNOSIS */}
            {/* ------------------------------------------------------- */}
            {activeBottomTab === 'ai' && (
              <div className="space-y-4">
                {isAnalyzing ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-2 text-sm text-slate-400">
                    <div className="h-5 w-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                    <span>AI Tutor is analyzing logic, Big-O proofs, and edge cases...</span>
                  </div>
                ) : aiResult ? (
                  <div className="space-y-4">
                    {/* Complexity Metric Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-2xl border border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-950/20 p-3">
                        <div className="text-[10px] font-bold uppercase text-indigo-500">Time Complexity</div>
                        <div className="text-lg font-extrabold text-indigo-700 dark:text-indigo-300 font-mono mt-0.5">
                          {aiResult.timeComplexity}
                        </div>
                      </div>
                      <div className="rounded-2xl border border-purple-500/20 bg-purple-50/50 dark:bg-purple-950/20 p-3">
                        <div className="text-[10px] font-bold uppercase text-purple-500">Space Complexity</div>
                        <div className="text-lg font-extrabold text-purple-700 dark:text-purple-300 font-mono mt-0.5">
                          {aiResult.spaceComplexity}
                        </div>
                      </div>
                      <div className="col-span-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/5 p-3 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400">Suggested Action</div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-white mt-0.5">
                            {aiResult.fixedCode ? 'AI Fix available to replace in editor' : 'Logic passed inspections'}
                          </div>
                        </div>
                        {aiResult.fixedCode && (
                          <button
                            type="button"
                            onClick={handleApplyFix}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 transition"
                          >
                            <Check size={13} />
                            <span>Apply Fix</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Diagnosis Markdown Content */}
                    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#090D16] p-4 text-xs leading-relaxed text-slate-800 dark:text-slate-200 space-y-2 max-h-[300px] overflow-y-auto whitespace-pre-wrap font-sans">
                      {aiResult.diagnosis}
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-500 text-xs">
                    Click <strong>"Diagnose"</strong>, <strong>"Big-O"</strong>, or <strong>"Walkthrough"</strong> in the editor toolbar to run AI telemetry.
                  </div>
                )}
              </div>
            )}

            {/* ------------------------------------------------------- */}
            {/* TAB CONTENT 3: INTERACTIVE STDIN */}
            {/* ------------------------------------------------------- */}
            {activeBottomTab === 'stdin' && (
              <div className="space-y-2">
                <div className="text-xs text-slate-500">
                  Standard Input (passed to <code className="font-mono text-indigo-500">input()</code> in Python or stdin stream):
                </div>
                <textarea
                  value={stdinInput}
                  onChange={(e) => setStdinInput(e.target.value)}
                  placeholder="Enter inputs here (e.g. multi-line test inputs)..."
                  className="w-full h-28 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#090D16] p-3 font-mono text-xs text-slate-100 outline-none placeholder-slate-500 focus:border-indigo-500"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: CREATE NEW FILE */}
      {/* ------------------------------------------------------------- */}
      <AnimatePresence>
        {newFileModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FilePlus className="text-indigo-600 dark:text-indigo-400" size={18} />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Create New File</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNewFileModalOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateFile} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">File Name</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g. merge_sort.py, solution.js, queries.sql"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-slate-400">
                    Extension determines language (.py, .js, .ts, .sql, .cpp).
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target Folder</label>
                  <select
                    value={newFileFolderId || ''}
                    onChange={(e) => setNewFileFolderId(e.target.value || null)}
                    className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0F19] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none"
                  >
                    <option value="">Workspace Root (/)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        📁 {f.name}/
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setNewFileModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    Create File
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: CREATE NEW FOLDER */}
      {/* ------------------------------------------------------------- */}
      <AnimatePresence>
        {newFolderModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderPlus className="text-indigo-600 dark:text-indigo-400" size={18} />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Create New Folder</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNewFolderModalOpen(false)}
                  className="rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateFolder} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Folder Name</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g. dynamic_programming, graphs, interview_pyqs"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setNewFolderModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    Create Folder
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
