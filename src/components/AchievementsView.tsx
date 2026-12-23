import { Award, CheckCircle2, Flame, Lock, Target, TrendingDown } from 'lucide-react';
import type { Achievement } from '../types/ecotrack';

interface AchievementsViewProps {
  achievements: Achievement[];
  streakDays: number;
  activityCount: number;
}

function getCategoryIcon(category: Achievement['category']) {
  switch (category) {
    case 'reduction':
      return TrendingDown;
    case 'budget':
      return Target;
    case 'streak':
      return Flame;
    case 'tracking':
      return Award;
  }
}

export function AchievementsView({
  achievements,
  streakDays,
  activityCount,
}: AchievementsViewProps) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const overallPct =
    achievements.length > 0 ? Math.round((unlockedCount / achievements.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Dark Forest Streak Hero */}
      <section className="rounded-3xl bg-[#123D2A] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 text-[#C6F36B] flex items-center justify-center shrink-0">
            <Flame className="w-7 h-7" />
          </div>
          <div>
            <div className="text-[12px] font-medium text-[#C9DFD0]">Active logging streak</div>
            <div className="font-mono text-[36px] font-semibold leading-tight tabular-nums">
              {streakDays} {streakDays === 1 ? 'day' : 'days'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-4 sm:gap-8">
          <div className="min-w-[160px]">
            <div className="flex justify-between text-[12px] text-[#C9DFD0] mb-1.5">
              <span>Milestones earned</span>
              <span className="font-mono text-[#C6F36B]">
                {unlockedCount}/{achievements.length}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C6F36B] transition-all duration-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15">
            <div className="text-[11px] text-[#C9DFD0]">Entries tracked</div>
            <div className="font-mono text-[22px] font-semibold tabular-nums leading-tight">
              {activityCount}
            </div>
          </div>
        </div>
      </section>

      {/* Badges Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {achievements.map((item) => {
          const Icon = getCategoryIcon(item.category);
          return (
            <article
              key={item.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                item.unlocked
                  ? 'bg-white dark:bg-[#111E17] border-[#BBD6C1] dark:border-[#2F5B40] shadow-[0_4px_20px_rgba(18,61,42,0.05)] dark:shadow-none'
                  : 'bg-[#FAFBF9] dark:bg-[#0D1813] border-[#E2E8E0] dark:border-[#1E3126]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      item.unlocked
                        ? 'bg-[#123D2A] text-[#C6F36B]'
                        : 'bg-[#EEF3EE] dark:bg-[#17281F] text-[#7A8F80] dark:text-[#6B8474]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {item.unlocked ? (
                    <CheckCircle2
                      className="w-5 h-5 text-[#4CAF70] dark:text-[#C6F36B] shrink-0"
                      aria-label="Unlocked"
                    />
                  ) : (
                    <Lock className="w-4 h-4 text-[#9EB0A2] dark:text-[#556E5E] shrink-0" aria-label="Locked" />
                  )}
                </div>

                <div className="mt-4 text-[12px] text-[#66776B] dark:text-[#8CA092] capitalize">
                  {item.category} · {item.unlocked ? 'Unlocked' : 'In progress'}
                </div>
                <h3 className="mt-1 font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 space-y-1.5">
                <div className="flex justify-between text-[12px] font-mono tabular-nums text-[#55685C] dark:text-[#A4B8AA]">
                  <span>{item.currentLabel}</span>
                  <span>{item.targetLabel}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#E8EFE9] dark:bg-[#1A2D23] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.unlocked
                        ? 'bg-[#123D2A] dark:bg-[#C6F36B]'
                        : 'bg-[#4CAF70]/70'
                    }`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
