import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Car, Download, Search, Trash2, Utensils, Zap } from 'lucide-react';
import type { ActivityCategory, ActivityEntry } from '../types/ecotrack';
import { useTheme } from '../context/ThemeContext';
import {
  CATEGORY_LABELS,
  activitiesToCsv,
  buildDailySeries,
  formatShortDate,
  round2,
} from '../utils/carbon';

interface AnalyticsViewProps {
  activities: ActivityEntry[];
  onRequestDeleteActivity: (entry: ActivityEntry) => void;
  onLogActivity: () => void;
}

const CAT_ICON: Record<ActivityCategory, typeof Car> = {
  transportation: Car,
  food: Utensils,
  electricity: Zap,
};

export function AnalyticsView({
  activities,
  onRequestDeleteActivity,
  onLogActivity,
}: AnalyticsViewProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(30);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const chartPalette = {
    transportation: isDark ? '#C6F36B' : '#123D2A',
    food: '#4CAF70',
    electricity: isDark ? '#7FC49A' : '#85C49E',
    grid: isDark ? '#1F3328' : '#E7EEE8',
    tick: isDark ? '#8FA597' : '#66776B',
    tooltipBg: isDark ? '#13221B' : '#FFFFFF',
    tooltipBorder: isDark ? '#274032' : '#E2E8E0',
    tooltipText: isDark ? '#EDF4EF' : '#102018',
  };

  const dailySeries = useMemo(
    () => buildDailySeries(activities, rangeDays),
    [activities, rangeDays],
  );

  const rangeTotal = useMemo(
    () => round2(dailySeries.reduce((sum, p) => sum + p.total, 0)),
    [dailySeries],
  );

  const rangeAvg = useMemo(
    () => round2(rangeDays > 0 ? rangeTotal / rangeDays : 0),
    [rangeTotal, rangeDays],
  );

  const peakDay = useMemo(() => {
    if (dailySeries.length === 0) return null;
    return dailySeries.reduce((best, cur) => (cur.total > best.total ? cur : best), dailySeries[0]);
  }, [dailySeries]);

  const cumulativeSeries = useMemo(() => {
    let running = 0;
    return dailySeries.map((point) => {
      running = round2(running + point.total);
      return {
        label: point.label,
        daily: point.total,
        cumulative: running,
      };
    });
  }, [dailySeries]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        entry.label.toLowerCase().includes(q) ||
        CATEGORY_LABELS[entry.category].toLowerCase().includes(q) ||
        (entry.notes?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [activities, categoryFilter, searchQuery]);

  const filteredTotal = useMemo(
    () => round2(filteredActivities.reduce((sum, a) => sum + a.co2Kg, 0)),
    [filteredActivities],
  );

  const handleExportCsv = () => {
    const csv = activitiesToCsv(filteredActivities);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecotrack-emissions-${rangeDays}d.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E8EEE9] dark:bg-[#13221B] border border-[#DDE6DE] dark:border-[#22352A] self-start">
          {([7, 14, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                rangeDays === days
                  ? 'bg-[#123D2A] text-white shadow-sm dark:bg-[#C6F36B] dark:text-[#0B2318]'
                  : 'text-[#4A5D51] dark:text-[#A4B8AA] hover:text-[#102018] dark:hover:text-white'
              }`}
            >
              Last {days} days
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredActivities.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#111E17] text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] hover:bg-[#F3F6F3] dark:hover:bg-[#17281F] transition-colors disabled:opacity-50 self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Period Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5">
          <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">
            {rangeDays}-day cumulative
          </div>
          <div className="mt-1.5 font-mono text-[26px] font-semibold text-[#102018] dark:text-[#EDF4EF] tabular-nums">
            {rangeTotal.toFixed(1)} kg
          </div>
        </div>
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5">
          <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">Daily average</div>
          <div className="mt-1.5 font-mono text-[26px] font-semibold text-[#102018] dark:text-[#EDF4EF] tabular-nums">
            {rangeAvg.toFixed(1)} kg/day
          </div>
        </div>
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5">
          <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">Highest single day</div>
          <div className="mt-1.5 font-mono text-[26px] font-semibold text-[#102018] dark:text-[#EDF4EF] tabular-nums">
            {peakDay ? `${peakDay.total.toFixed(1)} kg` : '0.0 kg'}
          </div>
          <div className="text-[12px] text-[#66776B] dark:text-[#8CA092]">
            {peakDay && peakDay.total > 0 ? peakDay.label : 'No activity yet'}
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6">
          <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
            Daily emissions by category
          </h2>
          <p className="text-[13px] text-[#66776B] dark:text-[#8CA092] mb-5">
            Stacked kg CO₂e across the last {rangeDays} days
          </p>
          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: chartPalette.tick }}
                  axisLine={false}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : rangeDays === 14 ? 1 : 0}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: chartPalette.tick }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartPalette.tooltipBg,
                    border: `1px solid ${chartPalette.tooltipBorder}`,
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: chartPalette.tooltipText,
                  }}
                  itemStyle={{ color: chartPalette.tooltipText }}
                  labelStyle={{ color: chartPalette.tooltipText, fontWeight: 600 }}
                  formatter={(val: unknown, name: unknown) => [
                    `${Number(val ?? 0).toFixed(2)} kg`,
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: chartPalette.tick }} />
                <Bar
                  dataKey="transportation"
                  name="Transportation"
                  stackId="a"
                  fill={chartPalette.transportation}
                />
                <Bar dataKey="food" name="Food" stackId="a" fill={chartPalette.food} />
                <Bar
                  dataKey="electricity"
                  name="Electricity"
                  stackId="a"
                  fill={chartPalette.electricity}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6">
          <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
            Cumulative emissions curve
          </h2>
          <p className="text-[13px] text-[#66776B] dark:text-[#8CA092] mb-5">
            Running total kg CO₂e accumulated over {rangeDays} days
          </p>
          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cumulativeSeries} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: chartPalette.tick }}
                  axisLine={false}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : rangeDays === 14 ? 1 : 0}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: chartPalette.tick }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartPalette.tooltipBg,
                    border: `1px solid ${chartPalette.tooltipBorder}`,
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: chartPalette.tooltipText,
                  }}
                  itemStyle={{ color: chartPalette.tooltipText }}
                  labelStyle={{ color: chartPalette.tooltipText, fontWeight: 600 }}
                  formatter={(val: unknown) => [`${Number(val ?? 0).toFixed(2)} kg CO₂e`, 'Cumulative']}
                />
                <Line
                  type="monotone"
                  dataKey="cumulative"
                  stroke={chartPalette.transportation}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: chartPalette.transportation }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Complete Activity History */}
      <section className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E8EEE9] dark:border-[#1E3126] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Activity history
            </h2>
            <p className="text-[13px] text-[#66776B] dark:text-[#8CA092] tabular-nums">
              {filteredActivities.length} {filteredActivities.length === 1 ? 'entry' : 'entries'} ·{' '}
              {filteredTotal.toFixed(2)} kg CO₂e total
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#66776B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search activities..."
                aria-label="Search activities"
                className="w-full sm:w-56 h-9 pl-9 pr-3 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EEF3EE] dark:bg-[#16261E] overflow-x-auto">
              {(['all', 'transportation', 'food', 'electricity'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#123D2A] text-white dark:bg-[#C6F36B] dark:text-[#0B2318]'
                      : 'text-[#4A5D51] dark:text-[#A4B8AA] hover:text-[#102018] dark:hover:text-white'
                  }`}
                >
                  {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredActivities.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8EEE9] dark:border-[#1E3126] bg-[#FAFBF9] dark:bg-[#0E1913] text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
                  <th className="py-2.5 px-5 sm:px-6">Date</th>
                  <th className="py-2.5 px-3">Activity</th>
                  <th className="py-2.5 px-3 hidden sm:table-cell">Source</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-right">CO₂e</th>
                  <th className="py-2.5 px-4 text-right w-12">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EE] dark:divide-[#1A2D23] text-[13px]">
                {filteredActivities.map((entry) => {
                  const Icon = CAT_ICON[entry.category];
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-[#F7FAF7] dark:hover:bg-[#15251D] transition-colors"
                    >
                      <td className="py-3 px-5 sm:px-6 text-[#4A5D51] dark:text-[#A4B8AA] whitespace-nowrap tabular-nums">
                        {formatShortDate(entry.date)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="font-medium text-[#102018] dark:text-[#EDF4EF]">
                              {entry.label}
                            </div>
                            {entry.notes && (
                              <div className="text-[12px] text-[#66776B] dark:text-[#8CA092] truncate max-w-[260px]">
                                {entry.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#66776B] dark:text-[#8CA092] hidden sm:table-cell whitespace-nowrap">
                        {entry.isDemo ? 'Demo' : 'Personal'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4A5D51] dark:text-[#A4B8AA] whitespace-nowrap">
                        {entry.quantity}{' '}
                        {entry.unit === 'meals' && entry.quantity === 1 ? 'meal' : entry.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#102018] dark:text-[#EDF4EF] whitespace-nowrap">
                        {entry.co2Kg.toFixed(2)} kg
                      </td>
                      <td className="py-3 px-4 text-right">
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
              No matching entries
            </p>
            <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092]">
              Adjust your search or category filter, or record a new activity.
            </p>
            <button
              type="button"
              onClick={onLogActivity}
              className="mt-4 px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors"
            >
              Log activity
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
