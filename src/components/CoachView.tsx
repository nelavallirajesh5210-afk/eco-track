import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  Compass,
  EyeOff,
  Loader2,
  RotateCcw,
  Target,
  TrendingDown,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import type {
  ActivityCategory,
  CoachRecommendation,
  NavSection,
  PersonalCarbonAnalysis,
  ReductionGoal,
  ReductionGoalProgress,
} from '../types/ecotrack';
import { CATEGORY_LABELS } from '../utils/carbon';
import { validateReductionGoalTarget } from '../utils/coach';
import { CoachSkeleton } from './Skeletons';

interface CoachViewProps {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  analysis: PersonalCarbonAnalysis;
  recommendations: CoachRecommendation[];
  estimatedActiveSavingKg: number;
  goal: ReductionGoal | null;
  goalProgress: ReductionGoalProgress;
  fallbackMonthlyTargetKg: number;
  onSaveGoal: (targetMonthlyKg: number, note?: string) => Promise<void>;
  onMarkCompleted: (rec: CoachRecommendation) => Promise<void>;
  onDismiss: (rec: CoachRecommendation) => Promise<void>;
  onRestore: (rec: CoachRecommendation) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

type FilterTab = 'active' | 'completed' | 'dismissed';

const CAT_ICON: Record<ActivityCategory, typeof Car> = {
  transportation: Car,
  food: Utensils,
  electricity: Zap,
};

const CATEGORIES: ActivityCategory[] = ['transportation', 'food', 'electricity'];

export function CoachView({
  loading,
  error,
  onRetry,
  analysis,
  recommendations,
  estimatedActiveSavingKg,
  goal,
  goalProgress,
  fallbackMonthlyTargetKg,
  onSaveGoal,
  onMarkCompleted,
  onDismiss,
  onRestore,
  onNavigate,
}: CoachViewProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('active');
  const [targetInput, setTargetInput] = useState<string>(
    String(Math.round((goal?.targetMonthlyKg ?? goalProgress.targetMonthlyKg) * 10) / 10),
  );
  const [noteInput, setNoteInput] = useState<string>(goal?.note ?? '');
  const [goalError, setGoalError] = useState<string | null>(null);
  const [goalFeedback, setGoalFeedback] = useState<string | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);
  const [busyRecId, setBusyRecId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setTargetInput(
      String(Math.round((goal?.targetMonthlyKg ?? goalProgress.targetMonthlyKg) * 10) / 10),
    );
    setNoteInput(goal?.note ?? '');
  }, [goal?.targetMonthlyKg, goal?.note, goalProgress.targetMonthlyKg]);

  if (loading) {
    return <CoachSkeleton />;
  }

  const activeRecs = recommendations.filter((r) => r.status === 'active');
  const completedRecs = recommendations.filter((r) => r.status === 'completed');
  const dismissedRecs = recommendations.filter((r) => r.status === 'dismissed');

  const filteredRecs =
    activeTab === 'active'
      ? activeRecs
      : activeTab === 'completed'
        ? completedRecs
        : dismissedRecs;

  const baseForPresets =
    analysis.recentPeriodKg > 0 ? analysis.recentPeriodKg : fallbackMonthlyTargetKg;

  const applyPreset = (reductionPct: number) => {
    const next = Math.max(1, Math.round(baseForPresets * (1 - reductionPct / 100) * 10) / 10);
    setTargetInput(String(next));
    setGoalError(null);
    setGoalFeedback(null);
  };

  const handleGoalSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setGoalFeedback(null);
    setGoalError(null);
    const validationError = validateReductionGoalTarget(targetInput);
    if (validationError) {
      setGoalError(validationError);
      return;
    }
    const cleanTarget = Number(targetInput);
    setSavingGoal(true);
    try {
      await onSaveGoal(cleanTarget, noteInput.trim() || undefined);
      setGoalFeedback('Reduction target saved to your account.');
    } catch (err) {
      setGoalError(err instanceof Error ? err.message : 'Unable to save reduction goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  const runRecAction = async (recId: string, fn: () => Promise<void>) => {
    setBusyRecId(recId);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not update recommendation status.',
      );
    } finally {
      setBusyRecId(null);
    }
  };

  const highestCat = analysis.highestCategory;
  const barWidth =
    goalProgress.status === 'no-data' ? 0 : Math.min(100, Math.max(0, goalProgress.progressPct));

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="px-4 py-3.5 rounded-2xl bg-[#FEF2F2] dark:bg-[#2A1414] border border-[#FECACA] dark:border-[#7F1D1D] text-[13px] text-[#B91C1C] dark:text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white font-semibold hover:bg-[#991B1B] transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Hero Personal Analysis Card */}
      <section className="rounded-3xl bg-[#123D2A] text-white p-6 sm:p-8 relative overflow-hidden">
        <div
          className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#4CAF70]/15 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[13px] text-[#C9DFD0] font-medium">
              <Compass className="w-4 h-4 text-[#C6F36B]" aria-hidden="true" />
              <span>Smart Carbon Reduction Coach · Personal records only</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-[42px] sm:text-[50px] font-semibold tracking-tight leading-none tabular-nums">
                {analysis.recentPeriodKg.toFixed(1)}
              </span>
              <span className="text-[17px] text-[#C6F36B] font-medium">
                kg CO₂e · last 30 days
              </span>
            </div>

            <div className="text-[13px] text-[#D8E7DC] leading-relaxed">
              {analysis.recentActivityCount === 0 ? (
                'No personal activities logged in the last 30 days. Demo preview data is strictly excluded from coaching.'
              ) : analysis.hasComparisonData && analysis.periodDeltaPct !== null ? (
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  {analysis.periodDeltaKg !== null && analysis.periodDeltaKg <= 0 ? (
                    <TrendingDown className="w-4 h-4 text-[#C6F36B]" aria-hidden="true" />
                  ) : (
                    <TrendingUp className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
                  )}
                  <span className="font-mono font-semibold tabular-nums">
                    {analysis.periodDeltaPct > 0 ? '+' : ''}
                    {analysis.periodDeltaPct.toFixed(1)}%
                  </span>
                  <span>
                    ({analysis.periodDeltaKg !== null && analysis.periodDeltaKg > 0 ? '+' : ''}
                    {(analysis.periodDeltaKg ?? 0).toFixed(1)} kg) vs previous 30-day period (
                    {analysis.previousPeriodKg.toFixed(1)} kg)
                  </span>
                </span>
              ) : (
                'Keep logging to unlock 30-day period-over-period comparisons once prior month data is available.'
              )}
            </div>

            {analysis.skippedInvalidCount > 0 && (
              <p className="text-[12px] text-[#FDE68A]">
                Skipped {analysis.skippedInvalidCount} incomplete or invalid{' '}
                {analysis.skippedInvalidCount === 1 ? 'record' : 'records'} during analysis.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0 w-full lg:w-auto lg:min-w-[300px]">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <div className="text-[12px] text-[#C9DFD0]">Highest source</div>
              <div className="mt-1 font-display text-[18px] font-semibold text-white truncate">
                {highestCat ? CATEGORY_LABELS[highestCat] : 'None yet'}
              </div>
              <div className="mt-0.5 text-[12px] font-mono tabular-nums text-[#C6F36B]">
                {highestCat ? `${analysis.categoryShares[highestCat].toFixed(0)}% of total` : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <div className="text-[12px] text-[#C9DFD0]">Est. active savings</div>
              <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-[#C6F36B]">
                {estimatedActiveSavingKg > 0 ? `~${estimatedActiveSavingKg.toFixed(1)} kg` : '0.0 kg'}
              </div>
              <div className="mt-0.5 text-[12px] text-white/75">Per month (estimate)</div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Breakdown Strip */}
      <section aria-label="Category emissions breakdown" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {CATEGORIES.map((cat) => {
          const Icon = CAT_ICON[cat];
          const kg = analysis.byCategory[cat];
          const share = analysis.categoryShares[cat];
          const isHighest = highestCat === cat && kg > 0;

          return (
            <div
              key={cat}
              className={`bg-white dark:bg-[#111E17] border rounded-2xl p-5 transition-colors ${
                isHighest
                  ? 'border-[#123D2A] dark:border-[#C6F36B]/70'
                  : 'border-[#E2E8E0] dark:border-[#23372B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[14px] font-semibold text-[#102018] dark:text-[#EDF4EF] truncate">
                    {CATEGORY_LABELS[cat]}
                  </span>
                </div>
                {isHighest && (
                  <span className="text-[11px] font-semibold text-[#123D2A] dark:text-[#C6F36B] whitespace-nowrap">
                    Highest
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-mono text-[26px] font-semibold text-[#102018] dark:text-[#EDF4EF] tabular-nums">
                  {kg.toFixed(1)}
                  <span className="ml-1 text-[13px] font-normal text-[#66776B] dark:text-[#8CA092]">
                    kg
                  </span>
                </span>
                <span className="font-mono text-[13px] text-[#66776B] dark:text-[#8CA092] tabular-nums">
                  {share.toFixed(0)}%
                </span>
              </div>

              <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#E8EEE9] dark:bg-[#1E3328] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#123D2A] dark:bg-[#C6F36B] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, share))}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* Carbon Reduction Goal Card */}
      <section
        aria-label="Carbon reduction goal"
        className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-start gap-6">
          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
                  Monthly carbon reduction goal
                </h2>
                <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
                  Tracks your live rolling 30-day personal footprint against your reduction target.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-[#102018] dark:text-[#EDF4EF]">
                  {goalProgress.status === 'no-data'
                    ? 'Awaiting personal activity data'
                    : goalProgress.status === 'achieved'
                      ? 'Goal achieved for this 30-day window'
                      : goalProgress.status === 'in-progress'
                        ? 'Reduction in progress'
                        : 'Above target'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#123D2A] dark:text-[#C6F36B]">
                  {goalProgress.status === 'no-data' ? '—' : `${goalProgress.progressPct}%`}
                </span>
              </div>

              <div
                className="h-2.5 w-full rounded-full bg-[#E8EEE9] dark:bg-[#1E3328] overflow-hidden"
                role="progressbar"
                aria-valuenow={barWidth}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Monthly reduction goal progress"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    goalProgress.status === 'achieved'
                      ? 'bg-[#4CAF70] dark:bg-[#C6F36B]'
                      : goalProgress.status === 'above-target'
                        ? 'bg-[#D97706]'
                        : 'bg-[#123D2A] dark:bg-[#C6F36B]'
                  }`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-[13px]">
                <div className="p-3 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428]">
                  <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">Current (30d)</div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#102018] dark:text-[#EDF4EF]">
                    {goalProgress.currentMonthlyKg.toFixed(1)} kg
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428]">
                  <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">Target</div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#102018] dark:text-[#EDF4EF]">
                    {goalProgress.targetMonthlyKg.toFixed(1)} kg
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428]">
                  <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">
                    Remaining reduction
                  </div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#102018] dark:text-[#EDF4EF]">
                    {goalProgress.status === 'no-data'
                      ? '—'
                      : `${goalProgress.remainingReductionKg.toFixed(1)} kg`}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleGoalSubmit(e)}
            className="w-full lg:w-[360px] shrink-0 p-4 rounded-2xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-[#E6ECE7] dark:border-[#203428] space-y-3.5"
            noValidate
          >
            <div>
              <label
                htmlFor="coach-target-input"
                className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5"
              >
                Target monthly emissions (kg CO₂e)
              </label>
              <input
                id="coach-target-input"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="1"
                max="10000"
                value={targetInput}
                onChange={(e) => {
                  setTargetInput(e.target.value);
                  setGoalError(null);
                  setGoalFeedback(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#111E17] border border-[#D4DDD6] dark:border-[#284032] text-[14px] font-mono tabular-nums text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]"
              />
            </div>

            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-[#66776B] dark:text-[#8CA092]">Quick trim:</span>
              {[10, 20, 30].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => applyPreset(pct)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111E17] border border-[#D4DDD6] dark:border-[#284032] text-[#123D2A] dark:text-[#C6F36B] font-mono font-semibold hover:bg-[#EEF5EF] dark:hover:bg-[#183024] transition-colors"
                >
                  −{pct}%
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="coach-note-input"
                className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5"
              >
                Focus note <span className="text-[#66776B] dark:text-[#8CA092] font-normal">(optional)</span>
              </label>
              <input
                id="coach-note-input"
                type="text"
                maxLength={120}
                placeholder="e.g., Bike to work twice a week"
                value={noteInput}
                onChange={(e) => {
                  setNoteInput(e.target.value);
                  setGoalFeedback(null);
                }}
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#111E17] border border-[#D4DDD6] dark:border-[#284032] text-[13px] text-[#102018] dark:text-[#EDF4EF] placeholder:text-[#8C9E92] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]"
              />
            </div>

            {goalError && (
              <p role="alert" className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">
                {goalError}
              </p>
            )}
            {goalFeedback && (
              <p role="status" className="text-[12px] text-[#2E7D4A] dark:text-[#C6F36B] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{goalFeedback}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={savingGoal}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60"
            >
              {savingGoal && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{savingGoal ? 'Saving goal…' : 'Save reduction goal'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Recommendations Tracker */}
      <section aria-label="Personalized recommendations" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-[18px] text-[#102018] dark:text-[#EDF4EF]">
              Action plan & recommendations
            </h2>
            <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
              All CO₂e savings are conservative estimates derived from existing DEFRA/EPA factors — not guaranteed reductions.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Recommendation status filter"
            className="inline-flex items-center p-1 rounded-xl bg-[#EEF3EE] dark:bg-[#13221B] border border-[#E2E8E0] dark:border-[#23372B] self-start sm:self-auto"
          >
            {(
              [
                { id: 'active', label: 'Active', count: activeRecs.length },
                { id: 'completed', label: 'Completed', count: completedRecs.length },
                { id: 'dismissed', label: 'Dismissed', count: dismissedRecs.length },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-white dark:bg-[#1D3227] text-[#102018] dark:text-[#EDF4EF] shadow-sm'
                      : 'text-[#55685C] dark:text-[#96AA9C] hover:text-[#102018] dark:hover:text-white'
                  }`}
                >
                  {tab.label}{' '}
                  <span className="font-mono text-[12px] text-[#66776B] dark:text-[#8CA092]">
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl bg-[#FEF2F2] dark:bg-[#2A1414] border border-[#FECACA] dark:border-[#7F1D1D] text-[13px] text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between gap-3"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="font-semibold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {filteredRecs.length === 0 ? (
          <div className="bg-white dark:bg-[#111E17] border border-dashed border-[#C9D5CB] dark:border-[#2A4234] rounded-2xl p-10 text-center">
            <p className="text-[15px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
              {activeTab === 'active'
                ? analysis.recentActivityCount === 0
                  ? 'No active recommendations yet'
                  : 'Every current recommendation is handled'
                : activeTab === 'completed'
                  ? 'No completed actions yet'
                  : 'No dismissed recommendations'}
            </p>
            <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092] max-w-md mx-auto">
              {activeTab === 'active'
                ? analysis.recentActivityCount === 0
                  ? 'Log a transportation, food, or electricity activity to generate tailored reduction steps.'
                  : 'Great work staying on top of your action plan. Review Completed or Dismissed items anytime.'
                : activeTab === 'completed'
                  ? 'Mark recommendations as completed from the Active tab to track your progress here.'
                  : 'Recommendations you dismiss are kept here so you can restore them later.'}
            </p>
            {activeTab === 'active' && analysis.recentActivityCount === 0 && (
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors"
              >
                <span>Track activity</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredRecs.map((rec) => {
              const Icon = CAT_ICON[rec.category];
              const isBusy = busyRecId === rec.id;

              return (
                <article
                  key={rec.id}
                  className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 transition-colors hover:border-[#BFD3C4] dark:hover:border-[#32513F]"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#66776B] dark:text-[#8CA092]">
                          <span className="font-semibold text-[#123D2A] dark:text-[#C6F36B]">
                            {CATEGORY_LABELS[rec.category]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Difficulty: {rec.difficulty}</span>
                          {rec.estimatedMonthlySavingKg > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-semibold tabular-nums text-[#2E7D4A] dark:text-[#C6F36B]">
                                Est. ~{rec.estimatedMonthlySavingKg.toFixed(1)} kg CO₂e/mo (estimate)
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF] leading-snug">
                          {rec.title}
                        </h3>

                        <p className="text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] leading-relaxed">
                          <span className="font-semibold text-[#102018] dark:text-[#EDF4EF]">
                            Why relevant:{' '}
                          </span>
                          {rec.whyRelevant}
                        </p>

                        <p className="text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] leading-relaxed">
                          <span className="font-semibold text-[#102018] dark:text-[#EDF4EF]">
                            Action:{' '}
                          </span>
                          {rec.actionText}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap lg:flex-col items-stretch gap-2 lg:min-w-[168px] shrink-0 lg:pl-4">
                      {rec.status === 'active' ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void runRecAction(rec.id, () => onMarkCompleted(rec))}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60 whitespace-nowrap"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Mark completed</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void runRecAction(rec.id, () => onDismiss(rec))}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F7F9F6] dark:bg-[#13221B] border border-[#E2E8E0] dark:border-[#23372B] text-[#4A5D51] dark:text-[#A4B8AA] text-[13px] font-medium hover:text-[#102018] dark:hover:text-white transition-colors disabled:opacity-60 whitespace-nowrap"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Dismiss</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void runRecAction(rec.id, () => onRestore(rec))}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F7F9F6] dark:bg-[#13221B] border border-[#E2E8E0] dark:border-[#23372B] text-[#102018] dark:text-[#EDF4EF] text-[13px] font-medium hover:bg-[#EEF5EF] dark:hover:bg-[#183024] transition-colors disabled:opacity-60 whitespace-nowrap"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="w-3.5 h-3.5" />
                          )}
                          <span>Restore to active</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onNavigate(rec.targetSection)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-[12px] font-semibold text-[#123D2A] dark:text-[#C6F36B] hover:underline whitespace-nowrap"
                      >
                        <span>{rec.actionLabel}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
