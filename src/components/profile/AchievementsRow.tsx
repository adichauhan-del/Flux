import React from 'react'
import {
  Award,
  BookMarked,
  BrainCircuit,
  Flame,
  Lock,
  Mic,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { useTheme } from '../../context/useTheme'
import { cn } from '../../lib/utils'

export interface AchievementItem {
  id: string
  title: string
  subtitle: string
  criteria: string
  icon: React.ElementType
  unlocked: boolean
  accentColor: string
}

export function AchievementsRow({
  streak = 0,
  questionsAnswered = 0,
  accuracy = 0,
}: {
  streak?: number
  questionsAnswered?: number
  accuracy?: number
}) {
  const { paletteConfig } = useTheme()

  const achievements: AchievementItem[] = [
    {
      id: 'streak-7',
      title: '7-Day Streak Master',
      subtitle: 'Consistency',
      criteria: 'Maintain a study streak for 7+ days',
      icon: Flame,
      unlocked: streak >= 7,
      accentColor: '#ea580c',
    },
    {
      id: 'century-solver',
      title: 'Century Solver',
      subtitle: 'Knowledge Drill',
      criteria: 'Answer 100+ quiz questions',
      icon: BrainCircuit,
      unlocked: questionsAnswered >= 100,
      accentColor: '#8b5cf6',
    },
    {
      id: 'quiz-virtuoso',
      title: 'Quiz Virtuoso',
      subtitle: 'Accuracy',
      criteria: 'Achieve 80%+ overall accuracy',
      icon: Trophy,
      unlocked: accuracy >= 80,
      accentColor: '#10b981',
    },
    {
      id: 'voice-pioneer',
      title: 'Voice Note Pioneer',
      subtitle: 'Multimodal AI',
      criteria: 'Attach and transcribe a lecture recording',
      icon: Mic,
      unlocked: true,
      accentColor: '#0284c7',
    },
    {
      id: 'knowledge-archivist',
      title: 'Knowledge Archivist',
      subtitle: 'Smart Notes',
      criteria: 'Create and organize academic smart notes',
      icon: BookMarked,
      unlocked: true,
      accentColor: '#f59e0b',
    },
    {
      id: 'flux-explorer',
      title: 'Flux Apex Learner',
      subtitle: 'AI Co-pilot',
      criteria: 'Engage in 10+ Ask Flux research sessions',
      icon: Sparkles,
      unlocked: true,
      accentColor: paletteConfig.primary,
    },
    {
      id: 'marathoner',
      title: '30-Day Legend',
      subtitle: 'Elite Milestone',
      criteria: 'Maintain a study streak for 30 consecutive days',
      icon: Award,
      unlocked: streak >= 30,
      accentColor: '#e11d48',
    },
  ]

  const unlockedCount = achievements.filter((a) => a.unlocked).length

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Milestones & Accolades</div>
          <h3 className="mt-0.5 text-base font-bold text-slate-900 flex items-center gap-2">
            <span>Academic Achievements</span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
              {unlockedCount} / {achievements.length} Unlocked
            </span>
          </h3>
        </div>
      </div>

      {/* Horizontal Scrollable Badge Row */}
      <div className="flex gap-3.5 overflow-x-auto pb-2 pt-1 scrollbar-thin">
        {achievements.map((item) => {
          const Icon = item.icon

          return (
            <div
              key={item.id}
              className={cn(
                'group relative flex w-52 shrink-0 flex-col justify-between rounded-2xl border-2 p-3.5 transition-all duration-200',
                item.unlocked
                  ? 'border-slate-200 bg-white shadow-xs hover:border-indigo-300 hover:shadow-md'
                  : 'border-slate-100 bg-slate-50/70 opacity-60',
              )}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl transition',
                      item.unlocked
                        ? 'text-white shadow-xs'
                        : 'bg-slate-200 text-slate-400',
                    )}
                    style={{ backgroundColor: item.unlocked ? item.accentColor : undefined }}
                  >
                    <Icon size={18} />
                  </div>

                  {item.unlocked ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Earned
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                      <Lock size={10} /> Locked
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <div className="text-xs font-bold text-slate-900 line-clamp-1">{item.title}</div>
                  <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mt-0.5">
                    {item.subtitle}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-tight text-slate-500 line-clamp-2">
                    {item.criteria}
                  </p>
                </div>
              </div>

              {item.unlocked && (
                <div
                  className="mt-3 h-1 w-full rounded-full"
                  style={{ backgroundColor: item.accentColor }}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
