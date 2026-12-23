import {
  ArrowRight,
  Car,
  Compass,
  TrendingDown,
  Utensils,
  Zap,
} from 'lucide-react';
import type {
  ActivityCategory,
  CoachRecommendation,
  NavSection,
  PersonalCarbonAnalysis,
  ReductionGoalProgress,
} from '../types/ecotrack';
import { CATEGORY_LABELS } from '../utils/carbon';

interface DashboardCoachSectionProps {
  isAuthenticated: boolean;
  analysis: PersonalCarbonAnalysis;
  topRecommendation: CoachRecommendation | null;
  estimatedActiveSavingKg: number;
  goalProgress: ReductionGoalProgress;
  onNavigate: (section: NavSection) => void;
}

const CAT_ICON: Record<ActivityCategory, typeof Car> = {
  transportation: Car,
  food: Utensils,
  electricity: Zap,
};

export function DashboardCoachSection({
  isAuthenticated,
  analysis,
  topRecommendation,
  estimatedActiveSavingKg,
  goalProgress,
  onNavigate,
}: DashboardCoachSectionProps) {
  const highestCat = analysis.highestCategory;
  const HighestIcon = highestCat ? CAT_ICON[highestCat] : Compass;

  const progressBarWidth = Math.min(100, Math.max(0, goalProgress.progressPct));
  const goalStatusLabel = !isAuthenticated
    ? 'Sign in to personalize'
    : goalProgress.status === 'no-data'
      ? 'Log personal activity to measure'
      : goalProgress.status === 'achieved'
        ? 'Target met'
        : goalProgress.status === 'in-progress'
          ? `${goalProgress.remainingReductionKg.toFixed(1)} kg to reduce`
          : `${goalProgress.remainingReductionKg.toFixed(1)} kg above target`;

  return (
    <section
      aria-label="Smart Carbon Reduction Coach summary"
      className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 transition-colors"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E8EEE9] dark:border-[#1E3126]">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#123D2A] text-[#C6F36B] flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Smart Carbon Coach
            </h2>
            <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
              {isAuthenticated
                ? 'Personalized plan based strictly on your saved personal activities'
                : 'Available after sign-in — demo entries are never mixed into personal coaching'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('coach')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <span>{isAuthenticated ? 'Open Coach' : 'Sign in for Coach'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {!isAuthenticated ? (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428]">
            <div className="text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
              Personal analysis
            </div>
            <p className="mt-1.5 text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] leading-relaxed">
              Identifies your highest-emission category and compares rolling 30-day periods from your real logs.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428]">
            <div className="text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
              Estimated savings
            </div>
            <p className="mt-1.5 text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] leading-relaxed">
              Surfaces practical actions grounded in DEFRA/EPA factors with clearly labeled estimates.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428]">
            <div className="text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
              Goal & action tracking
            </div>
            <p className="mt-1.5 text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] leading-relaxed">
              Set a monthly reduction target and track completed or dismissed recommendations in your account.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Biggest emission source */}
          <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428] flex flex-col justify-between">
            <div className="flex items-center justify-between text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
              <span>Biggest source</span>
              <HighestIcon className="w-4 h-4 text-[#123D2A] dark:text-[#C6F36B]" aria-hidden="true" />
            </div>
            <div className="mt-2 font-display text-[20px] font-semibold text-[#102018] dark:text-[#EDF4EF] truncate">
              {highestCat ? CATEGORY_LABELS[highestCat] : 'No data yet'}
            </div>
            <div className="mt-1 text-[12px] text-[#66776B] dark:text-[#8CA092] font-mono tabular-nums">
              {highestCat
                ? `${analysis.byCategory[highestCat].toFixed(1)} kg (${analysis.categoryShares[highestCat].toFixed(0)}% share)`
                : 'Log personal activities to analyze'}
            </div>
          </div>

          {/* Estimated reduction opportunity */}
          <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428] flex flex-col justify-between">
            <div className="flex items-center justify-between text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
              <span>Estimated opportunity</span>
              <TrendingDown className="w-4 h-4 text-[#2E7D4A] dark:text-[#C6F36B]" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-[22px] font-semibold text-[#102018] dark:text-[#EDF4EF] tabular-nums">
                {estimatedActiveSavingKg > 0 ? `~${estimatedActiveSavingKg.toFixed(1)}` : '0.0'}
              </span>
              <span className="text-[12px] text-[#66776B] dark:text-[#8CA092]">kg/mo</span>
            </div>
            <div className="mt-1 text-[12px] text-[#66776B] dark:text-[#8CA092]">
              Estimate across active tips (not guaranteed)
            </div>
          </div>

          {/* Reduction goal progress */}
          <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428] flex flex-col justify-between">
            <div className="flex items-center justify-between text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
              <span>Goal progress</span>
              <span className="font-mono tabular-nums text-[#123D2A] dark:text-[#C6F36B] font-semibold">
                {goalProgress.status === 'no-data' ? '—' : `${goalProgress.progressPct}%`}
              </span>
            </div>
            <div className="mt-2">
              <div
                className="h-2 w-full rounded-full bg-[#DCE6DE] dark:bg-[#1E3328] overflow-hidden"
                role="progressbar"
                aria-valuenow={goalProgress.status === 'no-data' ? 0 : progressBarWidth}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Carbon reduction goal progress"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    goalProgress.status === 'achieved'
                      ? 'bg-[#4CAF70] dark:bg-[#C6F36B]'
                      : goalProgress.status === 'above-target'
                        ? 'bg-[#D97706]'
                        : 'bg-[#123D2A] dark:bg-[#C6F36B]'
                  }`}
                  style={{ width: `${goalProgress.status === 'no-data' ? 0 : progressBarWidth}%` }}
                />
              </div>
            </div>
            <div className="mt-2 text-[12px] text-[#66776B] dark:text-[#8CA092] tabular-nums">
              {goalStatusLabel} · Target {goalProgress.targetMonthlyKg.toFixed(0)} kg/mo
            </div>
          </div>

          {/* Top recommendation */}
          <div className="p-4 rounded-xl bg-[#EEF6F0] dark:bg-[#14281E] border border-[#D4E6D8] dark:border-[#244432] flex flex-col justify-between">
            <div className="text-[12px] font-medium text-[#2E593C] dark:text-[#A9D5B6]">
              Top recommendation
            </div>
            {topRecommendation ? (
              <>
                <div className="mt-1.5 text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF] leading-snug line-clamp-2">
                  {topRecommendation.title}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-mono tabular-nums text-[#2E7D4A] dark:text-[#C6F36B]">
                    {topRecommendation.estimatedMonthlySavingKg > 0
                      ? `Est. ~${topRecommendation.estimatedMonthlySavingKg.toFixed(1)} kg/mo`
                      : topRecommendation.difficulty}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('coach')}
                    className="font-semibold text-[#123D2A] dark:text-[#C6F36B] hover:underline whitespace-nowrap"
                  >
                    Review
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-1.5 text-[13px] text-[#4A5D51] dark:text-[#A4B8AA]">
                All current recommendations are completed or dismissed.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
