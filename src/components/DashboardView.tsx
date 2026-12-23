import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  ArrowRight,
  Car,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import type {
  ActivityCategory,
  ActivityEntry,
  CarbonBudget,
  CoachRecommendation,
  DailySeriesPoint,
  DataMode,
  NavSection,
  PeriodSummary,
  PersonalCarbonAnalysis,
  Recommendation,
  ReductionGoalProgress,
  TransportMode,
} from '../types/ecotrack';
import { useTheme } from '../context/ThemeContext';
import {
  CATEGORY_LABELS,
  formatShortDate,
  getBudgetProgress,
} from '../utils/carbon';
import { getTransportLabel } from '../utils/onboarding';
import { DashboardCoachSection } from './DashboardCoachSection';

interface DashboardViewProps {
  displayName: string;
  country?: string;
  preferredTransport?: TransportMode;
  summary: PeriodSummary;
  budget: CarbonBudget;
  dailySeries: DailySeriesPoint[];
  recentActivities: ActivityEntry[];
  recommendations: Recommendation[];
  dataMode: DataMode;
  isAuthenticated: boolean;
  coachAnalysis: PersonalCarbonAnalysis;
  coachTopRecommendation: CoachRecommendation | null;
  coachEstimatedSavingKg: number;
  coachGoalProgress: ReductionGoalProgress;
  onNavigate: (section: NavSection) => void;
  onRequestDeleteActivity: (entry: ActivityEntry) => void;
  onSwitchToPersonal: () => void;
}

const CAT_ICON: Record<ActivityCategory, typeof Car> = {
  transportation: Car,
  food: Utensils,
  electricity: Zap,
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardView({
  displayName,
  country,
  preferredTransport,
  summary,
  budget,
  dailySeries,
  recentActivities,
  recommendations,
  dataMode,
  isAuthenticated,
  coachAnalysis,
  coachTopRecommendation,
  coachEstimatedSavingKg,
  coachGoalProgress,
  onNavigate,
  onRequestDeleteActivity,
  onSwitchToPersonal,
}: DashboardViewProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const budgetState = getBudgetProgress(summary.monthlyKg, budget.monthlyTargetKg);
  const clampedBarPct = Math.min(100, Math.max(0, budgetState.pct));

  const chartPalette = {
    transportation: isDark ? '#C6F36B' : '#123D2A',
    food: isDark ? '#4CAF70' : '#4CAF70',
    electricity: isDark ? '#7FC49A' : '#85C49E',
    grid: isDark ? '#1F3328' : '#E7EEE8',
    tick: isDark ? '#8FA597' : '#66776B',
    tooltipBg: isDark ? '#13221B' : '#FFFFFF',
    tooltipBorder: isDark ? '#274032' : '#E2E8E0',
    tooltipText: isDark ? '#EDF4EF' : '#102018',
  };

  const categoryData = [
    {
      name: 'Transportation',
      value: summary.byCategory.transportation,
      color: chartPalette.transportation,
    },
    { name: 'Food', value: summary.byCategory.food, color: chartPalette.food },
    {
      name: 'Electricity',
      value: summary.byCategory.electricity,
      color: chartPalette.electricity,
    },
  ];

  const totalCat = categoryData.reduce((acc, item) => acc + item.value, 0) || 0;

  const firstName = displayName.trim().split(' ')[0] || 'there';

  const statusText =
    budgetState.status === 'exceeded'
      ? 'Over target'
      : budgetState.status === 'approaching'
        ? 'Approaching limit'
        : 'On track';

  const heroBarColor =
    budgetState.status === 'exceeded'
      ? 'bg-[#F87171]'
      : budgetState.status === 'approaching'
        ? 'bg-[#FBBF24]'
        : 'bg-[#C6F36B]';

  return (
    <div className="space-y-6">
      {/* Demo / Combined Notice */}
      {dataMode !== 'personal' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#EEF7F0] dark:bg-[#13291E] border border-[#CFE4D4] dark:border-[#234733] text-[13px] text-[#1D3B26] dark:text-[#C9E3D0]">
          <p className="leading-relaxed">
            <span className="font-semibold">
              {dataMode === 'demo'
                ? 'Viewing demo preview data.'
                : 'Viewing combined demo and cloud data.'}
            </span>{' '}
            Preloaded 30-day sample activities stay strictly separate from personal Firestore records.
          </p>
          <button
            type="button"
            onClick={onSwitchToPersonal}
            className="text-[#123D2A] dark:text-[#C6F36B] font-semibold hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
          >
            Personal only
          </button>
        </div>
      )}

      {/* Hero Footprint Overview Banner */}
      <section className="rounded-3xl bg-[#123D2A] text-white p-6 sm:p-8 relative overflow-hidden">
        <div
          className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#4CAF70]/15 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="text-[13px] text-[#C9DFD0] font-medium">
              {displayName && displayName !== 'there'
                ? `${getGreeting()}, ${firstName} · Rolling 30-day carbon footprint`
                : `${getGreeting()} · Rolling 30-day carbon footprint`}
            </div>
            {(country || preferredTransport) && (
              <div className="text-[12px] text-[#A8C9B3]">
                {[
                  country,
                  preferredTransport ? `Primary commute: ${getTransportLabel(preferredTransport)}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-[44px] sm:text-[52px] font-semibold tracking-tight leading-none tabular-nums text-white">
                {summary.monthlyKg.toFixed(1)}
              </span>
              <span className="text-[18px] text-[#C6F36B] font-medium">kg CO₂e</span>
            </div>
            <div className="space-y-2 max-w-md pt-1">
              <div className="flex items-center justify-between text-[12px] text-[#D8E7DC]">
                <span>Monthly budget · {statusText}</span>
                <span className="font-mono tabular-nums text-[#C6F36B]">
                  {budgetState.pct.toFixed(0)}% of {budget.monthlyTargetKg.toFixed(0)} kg
                </span>
              </div>
              <div
                className="h-2 w-full rounded-full bg-white/15 overflow-hidden"
                role="progressbar"
                aria-valuenow={Math.round(clampedBarPct)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Monthly carbon budget usage"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${heroBarColor}`}
                  style={{ width: `${clampedBarPct}%` }}
                />
              </div>
              <div className="text-[12px] text-white/75 tabular-nums">
                {budgetState.remainingKg >= 0
                  ? `${budgetState.remainingKg.toFixed(1)} kg CO₂e remaining before monthly target`
                  : `${Math.abs(budgetState.remainingKg).toFixed(1)} kg CO₂e above monthly target`}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('track')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6F36B] hover:bg-[#B8E85A] text-[#0B2318] text-[13px] font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Track activity</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('budget')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-[13px] font-medium transition-colors whitespace-nowrap"
            >
              Adjust budget
            </button>
          </div>
        </div>
      </section>

      {/* Daily / Weekly / Monthly Comparison Strip */}
      <section
        aria-label="Emissions comparison metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 flex flex-col justify-between transition-colors hover:border-[#BFD3C4] dark:hover:border-[#32513F]">
          <div className="text-[13px] font-medium text-[#5A6D60] dark:text-[#9AB0A1]">Today</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-[28px] font-semibold tracking-tight text-[#102018] dark:text-[#EDF4EF] tabular-nums">
              {summary.todayKg.toFixed(1)}
            </span>
            <span className="text-[13px] text-[#66776B] dark:text-[#8CA092]">kg</span>
          </div>
          <div className="mt-2 text-[12px] text-[#66776B] dark:text-[#8CA092] tabular-nums">
            Daily target {budget.dailyTargetKg.toFixed(1)} kg
          </div>
        </div>

        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 flex flex-col justify-between transition-colors hover:border-[#BFD3C4] dark:hover:border-[#32513F]">
          <div className="text-[13px] font-medium text-[#5A6D60] dark:text-[#9AB0A1]">
            Last 7 days
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-[28px] font-semibold tracking-tight text-[#102018] dark:text-[#EDF4EF] tabular-nums">
              {summary.weeklyKg.toFixed(1)}
            </span>
            <span className="text-[13px] text-[#66776B] dark:text-[#8CA092]">kg</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[12px] tabular-nums">
            {summary.prevWeeklyKg > 0 ? (
              <>
                {summary.weeklyDeltaPct <= 0 ? (
                  <TrendingDown className="w-3.5 h-3.5 text-[#2E7D4A] dark:text-[#C6F36B]" aria-hidden="true" />
                ) : (
                  <TrendingUp className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                )}
                <span
                  className={
                    summary.weeklyDeltaPct <= 0
                      ? 'text-[#2E7D4A] dark:text-[#C6F36B] font-semibold'
                      : 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                  }
                >
                  {summary.weeklyDeltaPct > 0 ? '+' : ''}
                  {summary.weeklyDeltaPct.toFixed(1)}%
                </span>
                <span className="text-[#66776B] dark:text-[#8CA092]">vs prior week</span>
              </>
            ) : (
              <span className="text-[#66776B] dark:text-[#8CA092]">
                Weekly target {budget.weeklyTargetKg.toFixed(0)} kg
              </span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 flex flex-col justify-between transition-colors hover:border-[#BFD3C4] dark:hover:border-[#32513F]">
          <div className="text-[13px] font-medium text-[#5A6D60] dark:text-[#9AB0A1]">
            Daily average
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-[28px] font-semibold tracking-tight text-[#102018] dark:text-[#EDF4EF] tabular-nums">
              {summary.dailyAverageKg.toFixed(1)}
            </span>
            <span className="text-[13px] text-[#66776B] dark:text-[#8CA092]">kg / day</span>
          </div>
          <div className="mt-2 text-[12px] text-[#66776B] dark:text-[#8CA092] tabular-nums">
            Rolling 30-day average
          </div>
        </div>

        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 flex flex-col justify-between transition-colors hover:border-[#BFD3C4] dark:hover:border-[#32513F]">
          <div className="text-[13px] font-medium text-[#5A6D60] dark:text-[#9AB0A1]">
            Top source
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-[22px] font-semibold tracking-tight text-[#102018] dark:text-[#EDF4EF] truncate">
              {totalCat > 0
                ? categoryData.slice().sort((a, b) => b.value - a.value)[0].name
                : 'None yet'}
            </span>
          </div>
          <div className="mt-2 text-[12px] text-[#66776B] dark:text-[#8CA092] font-mono tabular-nums">
            {totalCat > 0
              ? `${((categoryData.slice().sort((a, b) => b.value - a.value)[0].value / totalCat) * 100).toFixed(0)}% of 30-day total`
              : 'Log an activity to measure'}
          </div>
        </div>
      </section>

      {/* Smart Carbon Coach Summary */}
      <DashboardCoachSection
        isAuthenticated={isAuthenticated}
        analysis={coachAnalysis}
        topRecommendation={coachTopRecommendation}
        estimatedActiveSavingKg={coachEstimatedSavingKg}
        goalProgress={coachGoalProgress}
        onNavigate={onNavigate}
      />

      {/* Main Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
                14-day emissions trend
              </h2>
              <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
                Daily CO₂e stacked by category · kg per day
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#123D2A] dark:text-[#C6F36B] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>Full analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-[272px] w-full min-w-0">
            {dailySeries.some((d) => d.total > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="v2Transport" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartPalette.transportation} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={chartPalette.transportation} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="v2Food" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartPalette.food} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={chartPalette.food} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="v2Elec" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartPalette.electricity} stopOpacity={0.24} />
                      <stop offset="95%" stopColor={chartPalette.electricity} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: chartPalette.tick }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: chartPalette.tick }}
                    axisLine={false}
                    tickLine={false}
                    unit=" kg"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartPalette.tooltipBg,
                      border: `1px solid ${chartPalette.tooltipBorder}`,
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: chartPalette.tooltipText,
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
                    }}
                    labelStyle={{ color: chartPalette.tooltipText, fontWeight: 600 }}
                    itemStyle={{ color: chartPalette.tooltipText }}
                    formatter={(val: unknown, name: unknown) => [
                      `${Number(val ?? 0).toFixed(2)} kg CO₂e`,
                      String(name),
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="transportation"
                    name="Transportation"
                    stackId="1"
                    stroke={chartPalette.transportation}
                    strokeWidth={2}
                    fill="url(#v2Transport)"
                  />
                  <Area
                    type="monotone"
                    dataKey="food"
                    name="Food"
                    stackId="1"
                    stroke={chartPalette.food}
                    strokeWidth={2}
                    fill="url(#v2Food)"
                  />
                  <Area
                    type="monotone"
                    dataKey="electricity"
                    name="Electricity"
                    stackId="1"
                    stroke={chartPalette.electricity}
                    strokeWidth={2}
                    fill="url(#v2Elec)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 rounded-2xl bg-[#F7F9F6] dark:bg-[#0D1813] border border-dashed border-[#C9D5CB] dark:border-[#2A4234]">
                <p className="text-[15px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                  Start your emissions timeline
                </p>
                <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092] max-w-sm">
                  Log your first trip, meal, or electricity reading to unlock trend charts and personalized insights.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="mt-4 px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors"
                >
                  Log first activity
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#E8EEE9] dark:border-[#1E3126] flex flex-wrap items-center gap-5 text-[12px] text-[#4A5D51] dark:text-[#A4B8AA]">
            {categoryData.map((c) => (
              <span key={c.name} className="inline-flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: c.color }}
                  aria-hidden="true"
                />
                {c.name}
              </span>
            ))}
          </div>
        </div>

        {/* Category Breakdown Donut */}
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 flex flex-col">
          <div>
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Breakdown by source
            </h2>
            <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
              Rolling 30-day distribution
            </p>
          </div>

          <div className="h-[190px] w-full mt-3 min-w-0">
            {totalCat > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartPalette.tooltipBg,
                      border: `1px solid ${chartPalette.tooltipBorder}`,
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: chartPalette.tooltipText,
                    }}
                    itemStyle={{ color: chartPalette.tooltipText }}
                    formatter={(val: unknown) => [`${Number(val ?? 0).toFixed(1)} kg CO₂e`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[13px] text-[#66776B] dark:text-[#8CA092]">
                No category data yet
              </div>
            )}
          </div>

          <div className="mt-auto pt-3 space-y-2.5 border-t border-[#E8EEE9] dark:border-[#1E3126]">
            {categoryData.map((item) => {
              const share = totalCat > 0 ? (item.value / totalCat) * 100 : 0;
              return (
                <div key={item.name} className="flex items-center justify-between gap-2 text-[13px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="text-[#102018] dark:text-[#EDF4EF] truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                    <span className="text-[#102018] dark:text-[#EDF4EF] font-medium">
                      {item.value.toFixed(1)} kg
                    </span>
                    <span className="text-[#66776B] dark:text-[#8CA092] w-10 text-right">
                      {share.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Split: Recent Activities + Suggestions */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 min-w-0 bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 sm:px-6 py-4 border-b border-[#E8EEE9] dark:border-[#1E3126] flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
                Recent activities
              </h2>
              <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
                Latest entries across transport, food, and electricity
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-[13px] font-semibold text-[#123D2A] dark:text-[#C6F36B] hover:underline whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </div>

          {recentActivities.length > 0 ? (
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EEE9] dark:border-[#1E3126] text-[12px] font-medium text-[#66776B] dark:text-[#8CA092] bg-[#FAFBF9] dark:bg-[#0E1913]">
                    <th className="py-2.5 px-4 sm:px-6">Activity</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell">Date</th>
                    <th className="py-2.5 px-3 text-right hidden sm:table-cell">Amount</th>
                    <th className="py-2.5 px-3 text-right">CO₂e</th>
                    <th className="py-2.5 px-3 text-right w-10">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EE] dark:divide-[#1A2D23] text-[13px]">
                  {recentActivities.slice(0, 7).map((entry) => {
                    const Icon = CAT_ICON[entry.category];
                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-[#F7FAF7] dark:hover:bg-[#15251D] transition-colors"
                      >
                        <td className="py-3 px-4 sm:px-6 max-w-[190px] sm:max-w-none">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-[#102018] dark:text-[#EDF4EF] truncate">
                                {entry.label}
                              </div>
                              <div className="text-[12px] text-[#66776B] dark:text-[#8CA092] truncate">
                                {CATEGORY_LABELS[entry.category]} ·{' '}
                                {entry.isDemo ? 'Demo' : 'Personal'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[#4A5D51] dark:text-[#A4B8AA] hidden sm:table-cell whitespace-nowrap tabular-nums">
                          {formatShortDate(entry.date)}
                        </td>
                        <td className="py-3 px-3 text-right text-[#4A5D51] dark:text-[#A4B8AA] hidden sm:table-cell whitespace-nowrap font-mono tabular-nums">
                          {entry.quantity}{' '}
                          {entry.unit === 'meals' && entry.quantity === 1 ? 'meal' : entry.unit}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-[#102018] dark:text-[#EDF4EF] whitespace-nowrap tabular-nums">
                          {entry.co2Kg.toFixed(2)} kg
                        </td>
                        <td className="py-3 px-3 text-right">
                          {!entry.isDemo ? (
                            <button
                              type="button"
                              onClick={() => onRequestDeleteActivity(entry)}
                              aria-label={`Delete ${entry.label} on ${entry.date}`}
                              className="p-1.5 text-[#66776B] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1414] rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#9EB0A2] dark:text-[#4D6656]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center">
              <p className="text-[15px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                No activities recorded yet
              </p>
              <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092] max-w-sm mx-auto">
                Add a transport trip, meal, or electricity reading to start building your personal carbon log.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="mt-4 px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors"
              >
                Log activity
              </button>
            </div>
          )}
        </div>

        {/* Personalized Sustainability Suggestions */}
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Suggested actions
            </h2>
            <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
              Prioritized by your highest emission sources
            </p>
          </div>

          <div className="divide-y divide-[#EEF3EE] dark:divide-[#1E3126] flex-1">
            {recommendations.slice(0, 3).map((rec) => (
              <div key={rec.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">
                  {CATEGORY_LABELS[rec.category]} · Est. −{rec.estimatedMonthlySavingKg} kg/mo ·{' '}
                  {rec.effort} effort
                </div>
                <h3 className="mt-1 text-[14px] font-semibold text-[#102018] dark:text-[#EDF4EF] leading-snug">
                  {rec.title}
                </h3>
                <p className="mt-1 text-[13px] text-[#4A5D51] dark:text-[#A4B8AA] leading-relaxed">
                  {rec.summary}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(rec.targetSection)}
                  className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[#123D2A] dark:text-[#C6F36B] hover:underline"
                >
                  <span>{rec.actionLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-[#E8EEE9] dark:border-[#1E3126]">
            <div className="flex items-center justify-between text-[12px] text-[#66776B] dark:text-[#8CA092] mb-2">
              <span>Last 7 days total</span>
              <span className="tabular-nums font-mono font-semibold text-[#102018] dark:text-[#EDF4EF]">
                {summary.weeklyKg.toFixed(1)} kg
              </span>
            </div>
            <div className="h-[72px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries.slice(-7)} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: chartPalette.tick }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartPalette.tooltipBg,
                      border: `1px solid ${chartPalette.tooltipBorder}`,
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: chartPalette.tooltipText,
                    }}
                    itemStyle={{ color: chartPalette.tooltipText }}
                    formatter={(val: unknown) => [`${Number(val ?? 0).toFixed(2)} kg`, 'Total']}
                  />
                  <Bar
                    dataKey="total"
                    fill={isDark ? '#C6F36B' : '#123D2A'}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
