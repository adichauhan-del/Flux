import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  X,
  Calculator,
  CalendarCheck,
  Sparkles,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { api, type AttendanceRecord, type CollegeGpaCourse } from '../../lib/apiClient'
import { PageHeader, type ToastItem } from '../reusable'

export function CollegeSuitePage({ addToast }: { addToast?: (title: string, description: string, type?: ToastItem['type']) => void }) {
  const [activeTab, setActiveTab] = useState<'attendance' | 'gpa'>('attendance')
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [courses, setCourses] = useState<CollegeGpaCourse[]>([])

  // Attendance Modal
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [newSubName, setNewSubName] = useState('')
  const [newAttended, setNewAttended] = useState(25)
  const [newTotal, setNewTotal] = useState(30)
  const [newTarget, setNewTarget] = useState(75)

  // GPA Modal
  const [gpaModalOpen, setGpaModalOpen] = useState(false)
  const [courseSem, setCourseSem] = useState('Sem 5 (Current)')
  const [courseName, setCourseName] = useState('')
  const [courseCredits, setCourseCredits] = useState(4)
  const [courseGrade, setCourseGrade] = useState(9.0)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [attData, gpaData] = await Promise.all([api.getAttendance(), api.getGpaCourses()])
      setAttendance(attData)
      setCourses(gpaData)
    } catch (e) {
      console.error(e)
    }
  }

  // Attendance Math
  const handleQuickAdjust = async (record: AttendanceRecord, deltaAttended: number, deltaTotal: number) => {
    const updatedAttended = Math.max(0, record.attendedClasses + deltaAttended)
    const updatedTotal = Math.max(updatedAttended, record.totalClasses + deltaTotal)
    try {
      const updated = await api.saveAttendance({
        id: record.id,
        subjectName: record.subjectName,
        attendedClasses: updatedAttended,
        totalClasses: updatedTotal,
        targetPercentage: record.targetPercentage,
      })
      setAttendance((prev) => prev.map((a) => (a.id === record.id ? updated : a)))
      addToast?.('Attendance Updated', `${record.subjectName}: ${updatedAttended}/${updatedTotal} classes`)
    } catch (err: any) {
      addToast?.('Update Failed', err.message || 'Could not update attendance', 'warning')
    }
  }

  const handleCreateAttendance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSubName.trim()) return
    try {
      const created = await api.saveAttendance({
        subjectName: newSubName.trim(),
        attendedClasses: Number(newAttended),
        totalClasses: Number(newTotal),
        targetPercentage: Number(newTarget),
      })
      setAttendance((prev) => [...prev, created])
      setAddModalOpen(false)
      setNewSubName('')
      addToast?.('Subject Tracked', `${newSubName} added to attendance monitoring`, 'success')
    } catch (err: any) {
      addToast?.('Error', err.message || 'Failed to add subject', 'warning')
    }
  }

  const handleDeleteAttendance = async (id: string, name: string) => {
    if (!window.confirm(`Stop tracking attendance for ${name}?`)) return
    await api.deleteAttendance(id)
    setAttendance((prev) => prev.filter((a) => a.id !== id))
    addToast?.('Removed', `${name} removed from tracking`, 'info')
  }

  // GPA Math
  const totalCredits = courses.reduce((acc, c) => acc + c.credits, 0)
  const weightedPoints = courses.reduce((acc, c) => acc + c.credits * c.gradePoint, 0)
  const cumulativeCgpa = totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : '0.00'

  const handleAddGpaCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!courseName.trim()) return
    try {
      const added = await api.saveGpaCourse({
        semester: courseSem,
        courseName: courseName.trim(),
        credits: Number(courseCredits),
        gradePoint: Number(courseGrade),
      })
      setCourses((prev) => [...prev, added])
      setGpaModalOpen(false)
      setCourseName('')
      addToast?.('Course Added', `${courseName} included in CGPA calculation`, 'success')
    } catch (err: any) {
      addToast?.('Error', err.message || 'Failed to add course', 'warning')
    }
  }

  const handleDeleteGpaCourse = async (id: string, name: string) => {
    await api.deleteGpaCourse(id)
    setCourses((prev) => prev.filter((c) => c.id !== id))
    addToast?.('Course Removed', `${name} deleted`, 'info')
  }

  // Compute Overall College Attendance
  const totalClassesAll = attendance.reduce((sum, a) => sum + a.totalClasses, 0)
  const totalAttendedAll = attendance.reduce((sum, a) => sum + a.attendedClasses, 0)
  const overallPercentage = totalClassesAll > 0 ? ((totalAttendedAll / totalClassesAll) * 100).toFixed(1) : '100.0'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academic Management"
        title="College & School Suite"
        description="Track subject-wise 75% attendance criteria, calculate bunk limits, and simulate your CGPA."
        action={
          <div className="flex items-center gap-2">
            {activeTab === 'attendance' ? (
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
              >
                <Plus size={14} />
                <span>Track Subject</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setGpaModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
              >
                <Plus size={14} />
                <span>Add Course</span>
              </button>
            )}
          </div>
        }
      />

      {/* Segmented Control Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-3">
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200/60 dark:border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
              activeTab === 'attendance'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <CalendarCheck size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>Attendance Guardrail (75%)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gpa')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-150',
              activeTab === 'gpa'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <Calculator size={14} className="text-violet-600 dark:text-violet-400" />
            <span>GPA / CGPA Calculator</span>
          </button>
        </div>

        {/* Global Summary Badge */}
        {activeTab === 'attendance' ? (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-xs">
            <span className="text-slate-500 dark:text-slate-400">Total Attendance:</span>
            <span className={cn('font-bold', Number(overallPercentage) >= 75 ? 'text-emerald-600' : 'text-rose-600')}>
              {overallPercentage}% ({totalAttendedAll}/{totalClassesAll})
            </span>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-xs">
            <span className="text-slate-500 dark:text-slate-400">Current CGPA:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400 text-sm">{cumulativeCgpa} / 10.0</span>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* TAB 1: ATTENDANCE TRACKER & BUNK CALCULATOR */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          {/* 75% Rule Alert Callout */}
          <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/40 bg-gradient-to-r from-indigo-50/70 via-violet-50/40 to-transparent dark:from-indigo-950/20 dark:via-purple-950/10 dark:to-transparent p-4 flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <CalendarCheck size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                University 75% Attendance Guardrail
              </h4>
              <p className="mt-0.5 text-xs text-indigo-800/80 dark:text-indigo-300/80">
                FLUX calculates exactly how many classes you can afford to skip without dropping below 75%, or how many consecutive lectures you must attend to regain exam eligibility.
              </p>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {attendance.map((rec) => {
              const currentPct = rec.totalClasses > 0 ? (rec.attendedClasses / rec.totalClasses) * 100 : 100
              const target = rec.targetPercentage || 75
              const isSafe = currentPct >= target

              // Bunk calculation
              let calculationMessage = ''
              if (isSafe) {
                const maxTotal = Math.floor(rec.attendedClasses / (target / 100))
                const safeBunks = Math.max(0, maxTotal - rec.totalClasses)
                calculationMessage =
                  safeBunks > 0
                    ? `Safe Zone: You can miss ${safeBunks} more class${safeBunks > 1 ? 'es' : ''} and stay at ${target}%.`
                    : `Borderline: Do not miss your next class to stay eligible!`
              } else {
                const mustAttend = Math.ceil(
                  ((target / 100) * rec.totalClasses - rec.attendedClasses) / (1 - target / 100),
                )
                calculationMessage = `Deficit Alert: Must attend the next ${mustAttend} consecutive class${mustAttend > 1 ? 'es' : ''}!`
              }

              return (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-4 shadow-xs space-y-3.5 hover:border-indigo-300/60 dark:hover:border-white/20 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">{rec.subjectName}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rec.attendedClasses} attended out of {rec.totalClasses} held
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-bold',
                          isSafe
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 animate-pulse',
                        )}
                      >
                        {currentPct.toFixed(1)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteAttendance(rec.id, rec.subjectName)}
                        className="rounded-lg p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete subject"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden relative">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          isSafe
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                            : 'bg-gradient-to-r from-amber-500 to-rose-500',
                        )}
                        style={{ width: `${Math.min(100, Math.max(0, currentPct))}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-900/60 dark:bg-white/80"
                        style={{ left: `${target}%` }}
                        title={`Target: ${target}%`}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0%</span>
                      <span>Target: {target}%</span>
                      <span>100%</span>
                    </div>
                  </div>

                  {/* Calculator Advice */}
                  <div
                    className={cn(
                      'rounded-xl px-3 py-2 text-xs flex items-center gap-2',
                      isSafe
                        ? 'bg-emerald-50/60 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/30'
                        : 'bg-rose-50/60 text-rose-800 dark:bg-rose-950/20 dark:text-rose-300 border border-rose-100 dark:border-rose-900/30',
                    )}
                  >
                    {isSafe ? <CheckCircle2 size={14} className="shrink-0" /> : <AlertTriangle size={14} className="shrink-0" />}
                    <span className="font-medium">{calculationMessage}</span>
                  </div>

                  {/* Quick Action Stepper */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5">
                    <span className="text-[11px] text-slate-400">Quick Record:</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(rec, 1, 1)}
                        className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                      >
                        +1 Attended
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjust(rec, 0, 1)}
                        className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-2.5 py-1 text-xs font-semibold hover:bg-rose-100 transition-colors"
                      >
                        +1 Missed
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* TAB 2: GPA / CGPA CALCULATOR */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'gpa' && (
        <div className="space-y-6">
          {/* CGPA Banner */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 text-white p-6 shadow-xl relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200 border border-white/10">
                  <Sparkles size={13} />
                  <span>Cumulative Academic Score</span>
                </div>
                <h3 className="text-2xl font-bold tracking-tight">Cumulative Grade Point Average (CGPA)</h3>
                <p className="text-xs text-slate-300 max-w-lg">
                  Weighted by course credits: CGPA = &Sigma;(Credits &times; Grade Point) / &Sigma;(Credits).
                </p>
              </div>

              <div className="flex items-center gap-6 bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md">
                <div className="text-center">
                  <div className="text-3xl font-extrabold text-white">{cumulativeCgpa}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Overall CGPA</div>
                </div>
                <div className="h-10 w-px bg-white/10" />
                <div className="text-center">
                  <div className="text-3xl font-extrabold text-indigo-300">{totalCredits}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Total Credits</div>
                </div>
              </div>
            </div>
          </div>

          {/* Courses Table */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Course Breakdown ({courses.length} Courses)
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Semester</th>
                    <th className="py-3 px-4 font-semibold">Course Title</th>
                    <th className="py-3 px-4 font-semibold">Credits</th>
                    <th className="py-3 px-4 font-semibold">Grade Point</th>
                    <th className="py-3 px-4 font-semibold">Weighted Points</th>
                    <th className="py-3 px-4 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-slate-700 dark:text-slate-300">
                  {courses.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60 dark:hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 font-medium text-indigo-600 dark:text-indigo-400">{c.semester}</td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{c.courseName}</td>
                      <td className="py-3 px-4">{c.credits}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 dark:text-white">{c.gradePoint.toFixed(1)}</span> / 10
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                        {(c.credits * c.gradePoint).toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteGpaCourse(c.id, c.courseName)}
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0F19] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Track New Subject</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateAttendance} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Systems"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white focus:outline-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Attended Classes</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newAttended}
                    onChange={(e) => setNewAttended(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Total Classes Held</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newTotal}
                    onChange={(e) => setNewTotal(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Minimum (%)</label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={newTarget}
                  onChange={(e) => setNewTarget(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Save Subject
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Add GPA Course Modal */}
      {gpaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0F19] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Add GPA Course</h3>
              <button
                type="button"
                onClick={() => setGpaModalOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddGpaCourse} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Semester / Term</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sem 5 (Current)"
                  value={courseSem}
                  onChange={(e) => setCourseSem(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Compiler Design"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Credits</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={courseCredits}
                    onChange={(e) => setCourseCredits(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Grade Point (out of 10)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    required
                    value={courseGrade}
                    onChange={(e) => setCourseGrade(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGpaModalOpen(false)}
                  className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Add Course
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
