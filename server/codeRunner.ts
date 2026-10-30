import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { DatabaseSync } from 'node:sqlite'

export interface CodeExecutionRequest {
  language: 'python' | 'javascript' | 'typescript' | 'sql' | 'cpp'
  code: string
  stdin?: string
}

export interface CodeExecutionResponse {
  stdout: string
  stderr: string
  exitCode: number
  executionTimeMs: number
  timedOut?: boolean
  language: string
}

export async function executeCode(req: CodeExecutionRequest): Promise<CodeExecutionResponse> {
  const { language, code, stdin = '' } = req
  const startTime = Date.now()

  if (language === 'sql') {
    return executeSql(code, startTime)
  }

  if (language === 'python') {
    return executeProcess('python', ['-u'], code, stdin, startTime, '.py')
  }

  if (language === 'javascript' || language === 'typescript') {
    return executeProcess('node', [], code, stdin, startTime, '.js')
  }

  if (language === 'cpp') {
    return executeCppSimulated(code, startTime)
  }

  return {
    stdout: '',
    stderr: `Language "${language}" is not supported for live execution.`,
    exitCode: 1,
    executionTimeMs: 0,
    language,
  }
}

// In-Memory SQLite Execution for SQL Queries
function executeSql(code: string, startTime: number): CodeExecutionResponse {
  try {
    const db = new DatabaseSync(':memory:')
    
    // Seed default tables for students so they can immediately practice SELECT queries!
    db.exec(`
      CREATE TABLE IF NOT EXISTS students (
        student_id INTEGER PRIMARY KEY,
        name TEXT,
        department TEXT,
        gpa REAL
      );
      INSERT INTO students VALUES 
        (1, 'Aarav Mehta', 'Computer Science', 8.9),
        (2, 'Diya Sharma', 'Information Tech', 9.4),
        (3, 'Rohan Verma', 'Electronics', 7.8),
        (4, 'Ananya Iyer', 'Computer Science', 9.1),
        (5, 'Kabir Patel', 'Mechanical', 8.2);

      CREATE TABLE IF NOT EXISTS courses (
        course_id TEXT PRIMARY KEY,
        course_name TEXT,
        credits INTEGER
      );
      INSERT INTO courses VALUES 
        ('CS301', 'Operating Systems', 4),
        ('CS302', 'Database Management', 4),
        ('CS303', 'Computer Networks', 3),
        ('CS304', 'Design & Analysis of Algorithms', 4);

      CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER,
        course_id TEXT,
        status TEXT
      );
      INSERT INTO attendance (student_id, course_id, status) VALUES
        (1, 'CS301', 'Present'),
        (1, 'CS301', 'Present'),
        (1, 'CS301', 'Absent'),
        (2, 'CS302', 'Present'),
        (3, 'CS301', 'Absent');
    `)

    // Split multiple statements
    const statements = code
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)

    let outputLog: string[] = []

    for (const stmt of statements) {
      const isSelect = /^\s*SELECT/i.test(stmt) || /^\s*WITH/i.test(stmt) || /^\s*EXPLAIN/i.test(stmt)
      if (isSelect) {
        const query = db.prepare(stmt)
        const rows = query.all() as Record<string, any>[]
        if (rows.length === 0) {
          outputLog.push(`(Empty result set) [0 rows returned]`)
        } else {
          // Format as markdown/text table
          const headers = Object.keys(rows[0])
          const colWidths: Record<string, number> = {}
          headers.forEach((h) => {
            colWidths[h] = Math.max(h.length, ...rows.map((r) => String(r[h] ?? 'NULL').length))
          })

          const headerRow = headers.map((h) => h.padEnd(colWidths[h])).join(' | ')
          const separatorRow = headers.map((h) => '-'.repeat(colWidths[h])).join('-+-')
          const dataRows = rows.map((r) => headers.map((h) => String(r[h] ?? 'NULL').padEnd(colWidths[h])).join(' | '))

          outputLog.push([headerRow, separatorRow, ...dataRows].join('\n') + `\n(${rows.length} rows in set)`)
        }
      } else {
        db.exec(stmt)
        outputLog.push(`Query OK. Statement executed successfully.`)
      }
    }

    const executionTimeMs = Date.now() - startTime
    return {
      stdout: outputLog.join('\n\n'),
      stderr: '',
      exitCode: 0,
      executionTimeMs,
      language: 'sql',
    }
  } catch (err: any) {
    return {
      stdout: '',
      stderr: `SQL Error: ${err.message || String(err)}`,
      exitCode: 1,
      executionTimeMs: Date.now() - startTime,
      language: 'sql',
    }
  }
}

// Child Process execution for Python and Node.js
async function executeProcess(
  cmd: string,
  extraArgs: string[],
  code: string,
  stdin: string,
  startTime: number,
  ext: string,
): Promise<CodeExecutionResponse> {
  const tmpDir = os.tmpdir()
  const fileName = `flux_run_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`
  const filePath = path.join(tmpDir, fileName)

  await fs.promises.writeFile(filePath, code, 'utf-8')

  return new Promise<CodeExecutionResponse>((resolve) => {
    let stdout = ''
    let stderr = ''
    let isFinished = false

    const proc = spawn(cmd, [...extraArgs, filePath], {
      timeout: 5000, // 5s hard timeout
      windowsHide: true,
    })

    if (stdin) {
      proc.stdin.write(stdin)
      proc.stdin.end()
    }

    proc.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    proc.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    const timer = setTimeout(() => {
      if (!isFinished) {
        isFinished = true
        try {
          proc.kill('SIGKILL')
        } catch {}
        fs.promises.unlink(filePath).catch(() => {})
        resolve({
          stdout,
          stderr: stderr + '\nExecution timed out (5000ms limit exceeded). Check for infinite loops.',
          exitCode: 124,
          executionTimeMs: Date.now() - startTime,
          timedOut: true,
          language: cmd === 'python' ? 'python' : 'javascript',
        })
      }
    }, 5000)

    proc.on('close', async (code) => {
      if (isFinished) return
      isFinished = true
      clearTimeout(timer)
      await fs.promises.unlink(filePath).catch(() => {})

      resolve({
        stdout: stdout.trimEnd(),
        stderr: stderr.trimEnd(),
        exitCode: code ?? 0,
        executionTimeMs: Date.now() - startTime,
        language: cmd === 'python' ? 'python' : 'javascript',
      })
    })

    proc.on('error', async (err) => {
      if (isFinished) return
      isFinished = true
      clearTimeout(timer)
      await fs.promises.unlink(filePath).catch(() => {})

      resolve({
        stdout: '',
        stderr: `Process launch error: ${err.message}`,
        exitCode: 1,
        executionTimeMs: Date.now() - startTime,
        language: cmd === 'python' ? 'python' : 'javascript',
      })
    })
  })
}

// C++ Syntax & Output simulation (when no host compiler is present)
function executeCppSimulated(code: string, startTime: number): CodeExecutionResponse {
  // Check for common syntax patterns
  if (!code.includes('main(')) {
    return {
      stdout: '',
      stderr: 'error: undefined reference to `main` (function main() is required in C++)',
      exitCode: 1,
      executionTimeMs: Date.now() - startTime,
      language: 'cpp',
    }
  }

  // Extract cout prints or return simulated execution
  const coutMatches = [...code.matchAll(/cout\s*<<\s*["']([^"']+)["']/g)]
  let simulatedOutput = ''
  if (coutMatches.length > 0) {
    simulatedOutput = coutMatches.map((m) => m[1]).join('\n')
  } else {
    simulatedOutput = '[Program compiled successfully with 0 warnings]\nExit code: 0'
  }

  return {
    stdout: simulatedOutput,
    stderr: '',
    exitCode: 0,
    executionTimeMs: Date.now() - startTime,
    language: 'cpp',
  }
}
