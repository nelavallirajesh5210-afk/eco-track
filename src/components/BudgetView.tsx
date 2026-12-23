import React, { useState } from 'react';
import { Car, Utensils, Zap } from 'lucide-react';
import type { CarbonBudget, GridProfile, PeriodSummary } from '../types/ecotrack';
import {
  CAR_FUEL_FACTORS_KG_PER_KM,
  ELECTRICITY_FACTORS_KG_PER_KWH,
  NON_VEG_SUBTYPE_FACTORS,
  FOOD_FACTORS_KG_PER_MEAL,
  TRANSPORT_FACTORS_KG_PER_KM,
  getBudgetProgress,
  round2,
} from '../utils/carbon';
import { APP_IMAGES } from '../assets/images';

interface BudgetViewProps {
  budget: CarbonBudget;
  summary: PeriodSummary;
  gridProfile: GridProfile;
  onSaveBudget: (next: CarbonBudget) => void;
}

export function BudgetView({ budget, summary, gridProfile, onSaveBudget }: BudgetViewProps) {
  const [monthlyInput, setMonthlyInput] = useState(String(budget.monthlyTargetKg));
  const [transportCap, setTransportCap] = useState(String(budget.categoryCaps.transportation));
  const [foodCap, setFoodCap] = useState(String(budget.categoryCaps.food));
  const [elecCap, setElecCap] = useState(String(budget.categoryCaps.electricity));
  const [error, setError] = useState<string | null>(null);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  // What-if simulator
  const [carKmSwapped, setCarKmSwapped] = useState(40);
  const [beefMealsSwapped, setBeefMealsSwapped] = useState(4);
  const [kwhSavedMonthly, setKwhSavedMonthly] = useState(35);

  const simTransportSaving = round2(
    carKmSwapped * (CAR_FUEL_FACTORS_KG_PER_KM.petrol - TRANSPORT_FACTORS_KG_PER_KM.train),
  );
  const simFoodSaving = round2(
    beefMealsSwapped * (NON_VEG_SUBTYPE_FACTORS['beef-heavy'] - FOOD_FACTORS_KG_PER_MEAL.vegetarian),
  );
  const simElecSaving = round2(kwhSavedMonthly * ELECTRICITY_FACTORS_KG_PER_KWH[gridProfile]);
  const simTotalSaving = round2(simTransportSaving + simFoodSaving + simElecSaving);
  const projectedMonthly = Math.max(0, round2(summary.monthlyKg - simTotalSaving));

  const overall = getBudgetProgress(summary.monthlyKg, budget.monthlyTargetKg);
  const clampedPct = Math.min(100, Math.max(0, overall.pct));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const m = Number(monthlyInput);
    const t = Number(transportCap);
    const f = Number(foodCap);
    const el = Number(elecCap);

    if (![m, t, f, el].every((n) => Number.isFinite(n) && n > 0 && n <= 10000)) {
      setError('All targets must be positive numbers up to 10,000 kg.');
      return;
    }

    onSaveBudget({
      monthlyTargetKg: round2(m),
      weeklyTargetKg: round2(m / 4.285),
      dailyTargetKg: round2(m / 30),
      categoryCaps: {
        transportation: round2(t),
        food: round2(f),
        electricity: round2(el),
      },
    });
  };

  const categoryRows = [
    {
      label: 'Transportation',
      icon: Car,
      used: summary.byCategory.transportation,
      cap: budget.categoryCaps.transportation,
    },
    { label: 'Food', icon: Utensils, used: summary.byCategory.food, cap: budget.categoryCaps.food },
    {
      label: 'Electricity',
      icon: Zap,
      used: summary.byCategory.electricity,
      cap: budget.categoryCaps.electricity,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Forest Header Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-[#1E4F38] min-h-[200px] flex items-end bg-[#123D2A]">
        {!bannerImgFailed && (
          <img
            src={APP_IMAGES.forestCanopy}
            alt="Morning mist through an evergreen forest canopy"
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0A2619]/95 via-[#123D2A]/82 to-[#0E2F20]/72"
          aria-hidden="true"
        />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
          <div className="text-white max-w-xl space-y-2.5">
            <div className="text-[12px] font-semibold uppercase tracking-wide text-[#C6F36B]">
              Rolling 30-day carbon target
            </div>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="font-mono text-[42px] font-semibold tracking-tight tabular-nums leading-none">
                {summary.monthlyKg.toFixed(1)}
              </span>
              <span className="text-[16px] text-white/80 tabular-nums">
                / {budget.monthlyTargetKg.toFixed(0)} kg CO₂e ({overall.pct.toFixed(0)}%)
              </span>
            </div>
            <div className="h-2.5 w-full max-w-md rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  overall.status === 'exceeded'
                    ? 'bg-[#F87171]'
                    : overall.status === 'approaching'
                      ? 'bg-[#FBBF24]'
                      : 'bg-[#C6F36B]'
                }`}
                style={{ width: `${clampedPct}%` }}
              />
            </div>
            <p className="text-[13px] text-white/82">
              {overall.remainingKg >= 0
                ? `${overall.remainingKg.toFixed(1)} kg CO₂e remaining in your current rolling window.`
                : `${Math.abs(overall.remainingKg).toFixed(1)} kg CO₂e above your target limit.`}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-white shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
              <div className="text-[11px] text-white/75">Weekly pace</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-[#C6F36B]">
                {budget.weeklyTargetKg.toFixed(1)} kg
              </div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
              <div className="text-[11px] text-white/75">Daily pace</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums text-white">
                {budget.dailyTargetKg.toFixed(1)} kg
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Target Editor */}
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Adjust emission targets
            </h2>
            <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092]">
              Changes recalculate your Overview and category progress immediately.
            </p>
          </div>

          <div>
            <label
              htmlFor="monthly-target"
              className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5"
            >
              Overall monthly target (kg CO₂e)
            </label>
            <input
              id="monthly-target"
              type="number"
              min="1"
              step="1"
              value={monthlyInput}
              onChange={(e) => setMonthlyInput(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] font-mono tabular-nums text-[14px] text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/35"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cap-transport" className="block text-[12px] font-medium text-[#55685C] dark:text-[#A4B8AA] mb-1">
                Transport cap (kg)
              </label>
              <input
                id="cap-transport"
                type="number"
                min="1"
                value={transportCap}
                onChange={(e) => setTransportCap(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] font-mono tabular-nums text-[13px] text-[#102018] dark:text-[#EDF4EF]"
              />
            </div>
            <div>
              <label htmlFor="cap-food" className="block text-[12px] font-medium text-[#55685C] dark:text-[#A4B8AA] mb-1">
                Food cap (kg)
              </label>
              <input
                id="cap-food"
                type="number"
                min="1"
                value={foodCap}
                onChange={(e) => setFoodCap(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] font-mono tabular-nums text-[13px] text-[#102018] dark:text-[#EDF4EF]"
              />
            </div>
            <div>
              <label htmlFor="cap-elec" className="block text-[12px] font-medium text-[#55685C] dark:text-[#A4B8AA] mb-1">
                Electricity cap (kg)
              </label>
              <input
                id="cap-elec"
                type="number"
                min="1"
                value={elecCap}
                onChange={(e) => setElecCap(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] font-mono tabular-nums text-[13px] text-[#102018] dark:text-[#EDF4EF]"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="text-[13px] text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors"
            >
              Save targets
            </button>
          </div>

          {/* Category Caps */}
          <div className="pt-5 border-t border-[#E8EEE9] dark:border-[#1E3126] space-y-4">
            <h3 className="text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
              Category progress (rolling 30 days)
            </h3>
            {categoryRows.map((row) => {
              const Icon = row.icon;
              const p = getBudgetProgress(row.used, row.cap);
              const barColor =
                p.status === 'exceeded'
                  ? 'bg-[#DC2626]'
                  : p.status === 'approaching'
                    ? 'bg-[#D97706]'
                    : 'bg-[#123D2A] dark:bg-[#C6F36B]';
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="inline-flex items-center gap-2 font-medium text-[#102018] dark:text-[#EDF4EF]">
                      <Icon className="w-4 h-4 text-[#4CAF70]" />
                      {row.label}
                    </span>
                    <span className="font-mono tabular-nums text-[#55685C] dark:text-[#A4B8AA]">
                      {row.used.toFixed(1)} / {row.cap.toFixed(0)} kg ({p.pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E8EFE9] dark:bg-[#1A2D23] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, p.pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </form>

        {/* Interactive Simulator */}
        <section className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Reduction simulator
            </h2>
            <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092]">
              Model monthly CO₂e savings from realistic habit swaps.
            </p>
          </div>

          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-[13px] mb-1.5">
                <label htmlFor="sim-car" className="text-[#102018] dark:text-[#EDF4EF] font-medium">
                  Car km shifted to train / month
                </label>
                <span className="font-mono tabular-nums text-[#123D2A] dark:text-[#C6F36B] font-semibold">
                  {carKmSwapped} km (−{simTransportSaving.toFixed(1)} kg)
                </span>
              </div>
              <input
                id="sim-car"
                type="range"
                min="0"
                max="300"
                step="10"
                value={carKmSwapped}
                onChange={(e) => setCarKmSwapped(Number(e.target.value))}
                className="w-full accent-[#123D2A] dark:accent-[#C6F36B]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[13px] mb-1.5">
                <label htmlFor="sim-meals" className="text-[#102018] dark:text-[#EDF4EF] font-medium">
                  Beef-heavy meals swapped to vegetarian
                </label>
                <span className="font-mono tabular-nums text-[#123D2A] dark:text-[#C6F36B] font-semibold">
                  {beefMealsSwapped} meals (−{simFoodSaving.toFixed(1)} kg)
                </span>
              </div>
              <input
                id="sim-meals"
                type="range"
                min="0"
                max="20"
                step="1"
                value={beefMealsSwapped}
                onChange={(e) => setBeefMealsSwapped(Number(e.target.value))}
                className="w-full accent-[#123D2A] dark:accent-[#C6F36B]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[13px] mb-1.5">
                <label htmlFor="sim-elec" className="text-[#102018] dark:text-[#EDF4EF] font-medium">
                  Monthly electricity saved (kWh)
                </label>
                <span className="font-mono tabular-nums text-[#123D2A] dark:text-[#C6F36B] font-semibold">
                  {kwhSavedMonthly} kWh (−{simElecSaving.toFixed(1)} kg)
                </span>
              </div>
              <input
                id="sim-elec"
                type="range"
                min="0"
                max="200"
                step="5"
                value={kwhSavedMonthly}
                onChange={(e) => setKwhSavedMonthly(Number(e.target.value))}
                className="w-full accent-[#123D2A] dark:accent-[#C6F36B]"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#123D2A] text-white p-5 grid grid-cols-2 gap-4">
            <div>
              <div className="text-[12px] text-[#C9DFD0]">Estimated monthly saving</div>
              <div className="mt-1 font-mono text-[26px] font-semibold text-[#C6F36B] tabular-nums">
                −{simTotalSaving.toFixed(1)} kg
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#C9DFD0]">Projected 30-day total</div>
              <div className="mt-1 font-mono text-[26px] font-semibold text-white tabular-nums">
                {projectedMonthly.toFixed(1)} kg
              </div>
            </div>
          </div>

          <p className="text-[12px] text-[#66776B] dark:text-[#8CA092]">
            Annualized impact: approximately{' '}
            <strong className="font-mono tabular-nums text-[#102018] dark:text-[#EDF4EF]">
              {(simTotalSaving * 12).toFixed(0)} kg CO₂e
            </strong>{' '}
            avoided per year.
          </p>
        </section>
      </div>
    </div>
  );
}
