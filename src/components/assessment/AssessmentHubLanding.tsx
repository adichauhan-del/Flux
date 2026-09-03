import { useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  FileText,
  ListChecks,
  Mic,
  Sparkles,
} from 'lucide-react'
import { PageHeader } from '../reusable'

export function AssessmentHubLanding() {
  const navigate = useNavigate()

  const modes = [
    {
      id: 'mcq',
      title: 'MCQ Test',
      subtitle: 'Multiple-choice, adaptive difficulty.',
      description:
        'Dynamic multiple-choice questions calibrated to your chapter mastery. At the end, receive comprehensive AI teaching blocks for any missed questions.',
      icon: ListChecks,
      route: '/assessment/mcq',
      badge: 'Adaptive Engine',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      gradient: 'from-indigo-600 via-indigo-700 to-violet-700',
      shadow: 'shadow-indigo-500/20 hover:shadow-indigo-500/30',
      accentBg: 'bg-indigo-50 text-indigo-600',
      actionText: 'Launch MCQ Mode',
      tags: ['Adaptive Tiers', 'AI Mistake Teaching', 'Instant Scoring'],
    },
    {
      id: 'viva',
      title: 'Viva',
      subtitle: 'Spoken questions, spoken answers.',
      description:
        'A realistic oral examination conducted by PR-FLUX AI. Questions are spoken aloud, you answer by voice, and receive instant verbal critiques and adaptive follow-up questions.',
      icon: Mic,
      route: '/assessment/viva',
      badge: 'Voice & Speech AI',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      gradient: 'from-amber-600 via-orange-600 to-rose-600',
      shadow: 'shadow-amber-500/20 hover:shadow-amber-500/30',
      accentBg: 'bg-amber-50 text-amber-600',
      actionText: 'Start Oral Viva',
      tags: ['Voice Readout (TTS)', 'Speech-to-Text', 'Immediate Feedback'],
    },
    {
      id: 'written',
      title: 'Written Exam',
      subtitle: 'Full question paper, pen-and-paper answers.',
      description:
        'Practice authentic university question papers on physical paper with proportional time limits, overtime negative marking, and multimodal Gemini Vision handwriting grading.',
      icon: FileText,
      route: '/assessment/written-exam',
      badge: 'Handwriting Vision AI',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
      shadow: 'shadow-emerald-500/20 hover:shadow-emerald-500/30',
      accentBg: 'bg-emerald-50 text-emerald-600',
      actionText: 'Begin Written Exam',
      tags: ['Photo/PDF Upload', 'Vision Grading', 'Overtime Deductions'],
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Evaluation & Testing Suite"
        title="Assessment Hub"
        description="Choose your evaluation mode to measure your subject mastery, identify knowledge gaps, and receive targeted AI feedback."
      />

      {/* 3 LARGE MODE SELECTOR CARDS */}
      <div className="grid gap-6 lg:grid-cols-3">
        {modes.map((mode) => {
          const Icon = mode.icon
          return (
            <div
              key={mode.id}
              onClick={() => navigate(mode.route)}
              className="group relative flex flex-col justify-between rounded-[32px] border border-slate-200 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${mode.accentBg} transition-transform group-hover:scale-110`}>
                    <Icon size={28} />
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${mode.badgeColor}`}>
                    {mode.badge}
                  </span>
                </div>

                <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">{mode.title}</h3>
                <p className="mt-1 text-sm font-semibold text-indigo-600">{mode.subtitle}</p>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {mode.description}
                </p>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {mode.tags.map((t) => (
                    <span key={t} className="rounded-xl bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(mode.route)
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl bg-gradient-to-r ${mode.gradient} px-5 py-3.5 text-xs font-bold text-white shadow-md ${mode.shadow} hover:brightness-110 active:scale-95 transition cursor-pointer`}
                >
                  <span>{mode.actionText}</span>
                  <ChevronRight size={16} className="transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* QUICK INSIGHT & STUDY TIP BANNER */}
      <div className="rounded-[28px] border border-indigo-100 bg-gradient-to-br from-indigo-50/60 via-white to-violet-50/60 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
              <Sparkles size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Multi-Modal Assessment Strategy</h4>
              <p className="mt-1 text-xs text-slate-600 max-w-2xl leading-relaxed">
                Combine <strong>MCQ Tests</strong> for broad conceptual recall, <strong>Viva</strong> for active verbal articulation, and <strong>Written Exams</strong> for physical exam endurance and handwriting presentation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/weaknesses')}
            className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <span>View Diagnosed Weaknesses</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
