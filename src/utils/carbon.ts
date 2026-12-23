import type {
  Achievement,
  ActivityCategory,
  ActivityEntry,
  CarbonBudget,
  CarFuelType,
  DailySeriesPoint,
  DataMode,
  FoodType,
  GridProfile,
  NonVegSubtype,
  PeriodSummary,
  Recommendation,
  TransportMode,
} from '../types/ecotrack';

/**
 * Reference emission factors (kg CO2e per unit) derived from DEFRA / EPA averages.
 */
export const TRANSPORT_FACTORS_KG_PER_KM: Record<TransportMode, number> = {
  car: 0.192, // default petrol passenger car
  bus: 0.089, // average urban bus per passenger-km
  train: 0.041, // rail passenger-km
  bike: 0,
  walking: 0,
};

export const CAR_FUEL_FACTORS_KG_PER_KM: Record<CarFuelType, number> = {
  petrol: 0.192,
  hybrid: 0.115,
  electric: 0.053,
};

export const FOOD_FACTORS_KG_PER_MEAL: Record<FoodType, number> = {
  vegetarian: 1.0,
  'non-vegetarian': 2.6, // average mixed non-veg
  other: 1.55, // dairy/mixed/processed convenience meal
};

export const NON_VEG_SUBTYPE_FACTORS: Record<NonVegSubtype, number> = {
  'poultry-fish': 2.2,
  'beef-heavy': 4.6,
};

export const ELECTRICITY_FACTORS_KG_PER_KWH: Record<GridProfile, number> = {
  average: 0.386,
  renewable: 0.12,
  'coal-heavy': 0.72,
};

export const GRID_PROFILE_LABELS: Record<GridProfile, string> = {
  average: 'Mixed grid (0.386 kg/kWh)',
  renewable: 'Low-carbon grid (0.120 kg/kWh)',
  'coal-heavy': 'High-carbon grid (0.720 kg/kWh)',
};

export const TRANSPORT_LABELS: Record<TransportMode, string> = {
  car: 'Car',
  bus: 'Bus',
  train: 'Train',
  bike: 'Bike',
  walking: 'Walking',
};

export const FOOD_LABELS: Record<FoodType, string> = {
  vegetarian: 'Vegetarian',
  'non-vegetarian': 'Non-vegetarian',
  other: 'Other / Mixed',
};

export const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  transportation: 'Transportation',
  food: 'Food',
  electricity: 'Electricity',
};

export const CATEGORY_COLORS: Record<ActivityCategory, string> = {
  transportation: '#14532D',
  food: '#2E7D4A',
  electricity: '#6FA381',
};

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function kmToMiles(km: number): number {
  return km * 0.621371;
}

export function milesToKm(mi: number): number {
  return mi / 0.621371;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDateString(baseDate: Date, deltaDays: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  d.setDate(d.getDate() + deltaDays);
  return getLocalDateString(d);
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function calculateTransportEmission(
  mode: TransportMode,
  distanceKm: number,
  carFuelType: CarFuelType = 'petrol',
): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 0;
  const factor =
    mode === 'car' ? CAR_FUEL_FACTORS_KG_PER_KM[carFuelType] : TRANSPORT_FACTORS_KG_PER_KM[mode];
  return round2(distanceKm * factor);
}

export function calculateFoodEmission(
  foodType: FoodType,
  servings: number,
  nonVegSubtype: NonVegSubtype = 'poultry-fish',
): number {
  if (!Number.isFinite(servings) || servings <= 0) return 0;
  const factor =
    foodType === 'non-vegetarian'
      ? NON_VEG_SUBTYPE_FACTORS[nonVegSubtype]
      : FOOD_FACTORS_KG_PER_MEAL[foodType];
  return round2(servings * factor);
}

export function calculateElectricityEmission(
  kwh: number,
  gridProfile: GridProfile = 'average',
  householdShare = 1,
): number {
  if (!Number.isFinite(kwh) || kwh <= 0) return 0;
  const share = householdShare > 0 ? householdShare : 1;
  return round2((kwh / share) * ELECTRICITY_FACTORS_KG_PER_KWH[gridProfile]);
}

export function validatePositiveNumber(raw: string, min = 0.01, max = 100000): string | null {
  if (raw.trim() === '') return 'Please enter a numeric value.';
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 'Enter a valid number.';
  if (parsed < min) return `Value must be at least ${min}.`;
  if (parsed > max) return `Value must be no more than ${max.toLocaleString()}.`;
  return null;
}

export function filterActivitiesByMode(
  demoActivities: ActivityEntry[],
  personalActivities: ActivityEntry[],
  mode: DataMode,
): ActivityEntry[] {
  if (mode === 'demo') return [...demoActivities].sort(sortByDateDesc);
  if (mode === 'personal') return [...personalActivities].sort(sortByDateDesc);
  return [...personalActivities, ...demoActivities].sort(sortByDateDesc);
}

function sortByDateDesc(a: ActivityEntry, b: ActivityEntry): number {
  if (a.date !== b.date) return b.date.localeCompare(a.date);
  return b.createdAt.localeCompare(a.createdAt);
}

export function summarizeActivities(
  activities: ActivityEntry[],
  referenceDate: Date = new Date(),
): PeriodSummary {
  const today = getLocalDateString(referenceDate);
  const weekStart = offsetDateString(referenceDate, -6);
  const prevWeekStart = offsetDateString(referenceDate, -13);
  const prevWeekEnd = offsetDateString(referenceDate, -7);
  const monthStart = offsetDateString(referenceDate, -29);

  let todayKg = 0;
  let weeklyKg = 0;
  let prevWeeklyKg = 0;
  let monthlyKg = 0;
  let allTimeKg = 0;
  const byCategory = {
    transportation: 0,
    food: 0,
    electricity: 0,
  };

  for (const entry of activities) {
    allTimeKg += entry.co2Kg;
    if (entry.date === today) {
      todayKg += entry.co2Kg;
    }
    if (entry.date >= weekStart && entry.date <= today) {
      weeklyKg += entry.co2Kg;
    } else if (entry.date >= prevWeekStart && entry.date <= prevWeekEnd) {
      prevWeeklyKg += entry.co2Kg;
    }
    if (entry.date >= monthStart && entry.date <= today) {
      monthlyKg += entry.co2Kg;
      byCategory[entry.category] += entry.co2Kg;
    }
  }

  const weeklyDeltaPct =
    prevWeeklyKg > 0 ? round2(((weeklyKg - prevWeeklyKg) / prevWeeklyKg) * 100) : 0;

  return {
    todayKg: round2(todayKg),
    weeklyKg: round2(weeklyKg),
    prevWeeklyKg: round2(prevWeeklyKg),
    monthlyKg: round2(monthlyKg),
    allTimeKg: round2(allTimeKg),
    activityCount: activities.length,
    byCategory: {
      transportation: round2(byCategory.transportation),
      food: round2(byCategory.food),
      electricity: round2(byCategory.electricity),
    },
    dailyAverageKg: round2(monthlyKg / 30),
    weeklyDeltaPct,
  };
}

export function buildDailySeries(
  activities: ActivityEntry[],
  days = 14,
  referenceDate: Date = new Date(),
): DailySeriesPoint[] {
  const map = new Map<string, DailySeriesPoint>();
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = offsetDateString(referenceDate, -i);
    map.set(date, {
      date,
      label: formatShortDate(date),
      transportation: 0,
      food: 0,
      electricity: 0,
      total: 0,
    });
  }

  for (const entry of activities) {
    const bucket = map.get(entry.date);
    if (!bucket) continue;
    bucket[entry.category] = round2(bucket[entry.category] + entry.co2Kg);
    bucket.total = round2(bucket.total + entry.co2Kg);
  }

  return Array.from(map.values());
}

export type BudgetStatus = 'nominal' | 'approaching' | 'exceeded';

export function getBudgetProgress(
  emittedKg: number,
  targetKg: number,
): { pct: number; remainingKg: number; status: BudgetStatus } {
  if (targetKg <= 0) {
    return { pct: 0, remainingKg: 0, status: 'nominal' };
  }
  const pct = round2((emittedKg / targetKg) * 100);
  const remainingKg = round2(targetKg - emittedKg);
  let status: BudgetStatus = 'nominal';
  if (pct >= 100) status = 'exceeded';
  else if (pct >= 80) status = 'approaching';
  return { pct, remainingKg, status };
}

export function calculateLoggingStreak(
  activities: ActivityEntry[],
  referenceDate: Date = new Date(),
): number {
  const uniqueDates = new Set(activities.map((a) => a.date));
  let streak = 0;
  for (let i = 0; i < 365; i += 1) {
    const dateStr = offsetDateString(referenceDate, -i);
    if (uniqueDates.has(dateStr)) {
      streak += 1;
    } else if (i === 0) {
      // Allow streak to continue if user hasn't logged yet today
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function evaluateAchievements(
  activities: ActivityEntry[],
  budget: CarbonBudget,
  summary: PeriodSummary,
  referenceDate: Date = new Date(),
): Achievement[] {
  const streak = calculateLoggingStreak(activities, referenceDate);
  const zeroCarbonTrips = activities.filter(
    (a) =>
      a.category === 'transportation' &&
      (a.meta.transportMode === 'bike' || a.meta.transportMode === 'walking'),
  ).length;
  const vegMeals = activities.filter(
    (a) => a.category === 'food' && a.meta.foodType === 'vegetarian',
  ).length;
  const withinBudget = summary.monthlyKg > 0 && summary.monthlyKg <= budget.monthlyTargetKg;

  return [
    {
      id: 'first-log',
      title: 'First Footprint Logged',
      description: 'Record at least one activity across transport, food, or electricity.',
      category: 'tracking',
      unlocked: activities.length >= 1,
      progress: Math.min(100, activities.length >= 1 ? 100 : 0),
      currentLabel: `${Math.min(activities.length, 1)}`,
      targetLabel: '1 entry',
    },
    {
      id: 'streak-7',
      title: 'Seven-Day Consistency',
      description: 'Keep logging your daily activities for 7 consecutive days.',
      category: 'streak',
      unlocked: streak >= 7,
      progress: Math.min(100, Math.round((streak / 7) * 100)),
      currentLabel: `${streak} days`,
      targetLabel: '7 days',
    },
    {
      id: 'active-commuter',
      title: 'Active Commuter',
      description: 'Complete 5 zero-emission trips by bike or on foot.',
      category: 'reduction',
      unlocked: zeroCarbonTrips >= 5,
      progress: Math.min(100, Math.round((zeroCarbonTrips / 5) * 100)),
      currentLabel: `${zeroCarbonTrips} trips`,
      targetLabel: '5 trips',
    },
    {
      id: 'plant-forward',
      title: 'Plant-Forward Week',
      description: 'Log 10 vegetarian meals to cut dietary carbon intensity.',
      category: 'reduction',
      unlocked: vegMeals >= 10,
      progress: Math.min(100, Math.round((vegMeals / 10) * 100)),
      currentLabel: `${vegMeals} meals`,
      targetLabel: '10 meals',
    },
    {
      id: 'budget-keeper',
      title: 'Carbon Budget Keeper',
      description: 'Keep your 30-day rolling footprint within your monthly CO₂ target.',
      category: 'budget',
      unlocked: withinBudget,
      progress:
        summary.monthlyKg === 0
          ? 0
          : withinBudget
            ? 100
            : Math.max(0, Math.round((budget.monthlyTargetKg / summary.monthlyKg) * 100)),
      currentLabel: `${summary.monthlyKg.toFixed(1)} kg`,
      targetLabel: `<= ${budget.monthlyTargetKg.toFixed(0)} kg`,
    },
    {
      id: 'data-steward',
      title: 'Dedicated Tracker',
      description: 'Build a detailed history with 25 or more logged emission entries.',
      category: 'tracking',
      unlocked: activities.length >= 25,
      progress: Math.min(100, Math.round((activities.length / 25) * 100)),
      currentLabel: `${activities.length} entries`,
      targetLabel: '25 entries',
    },
  ];
}

export function generateRecommendations(
  summary: PeriodSummary,
  budget: CarbonBudget,
): Recommendation[] {
  const recs: Recommendation[] = [
    {
      id: 'rec-transit',
      category: 'transportation',
      title: 'Shift two car commutes a week to rail or bus',
      summary:
        'Swapping a 20 km round-trip petrol commute twice weekly cuts roughly 24 kg CO₂e per month while keeping schedules predictable.',
      estimatedMonthlySavingKg: 24,
      effort: 'Medium',
      actionLabel: 'Log a trip',
      targetSection: 'track',
    },
    {
      id: 'rec-food',
      category: 'food',
      title: 'Replace three beef-heavy meals with vegetarian options',
      summary:
        'Shifting just 3 meals a week from beef-heavy to vegetarian typically lowers household food emissions by ~43 kg CO₂e each month.',
      estimatedMonthlySavingKg: 43,
      effort: 'Low',
      actionLabel: 'Track meals',
      targetSection: 'track',
    },
    {
      id: 'rec-elec',
      category: 'electricity',
      title: 'Trim standby power and shift laundry off-peak',
      summary:
        'Reducing daily electricity draw by 2.5 kWh saves about 29 kg CO₂e per month on a standard mixed utility grid.',
      estimatedMonthlySavingKg: 29,
      effort: 'Low',
      actionLabel: 'Adjust target',
      targetSection: 'budget',
    },
    {
      id: 'rec-bike',
      category: 'transportation',
      title: 'Bike or walk errands under 3 km',
      summary:
        'Short cold-start car trips emit disproportionately more per kilometer. Active trips log 0.0 kg CO₂e.',
      estimatedMonthlySavingKg: 14,
      effort: 'Low',
      actionLabel: 'Compare modes',
      targetSection: 'budget',
    },
  ];

  // Prioritize the category with highest share of the user's footprint
  const weights = summary.byCategory;
  const budgetOver = summary.monthlyKg > budget.monthlyTargetKg;
  return recs.sort((a, b) => {
    const scoreA = weights[a.category] + (budgetOver ? a.estimatedMonthlySavingKg * 0.5 : 0);
    const scoreB = weights[b.category] + (budgetOver ? b.estimatedMonthlySavingKg * 0.5 : 0);
    return scoreB - scoreA;
  });
}

export function activitiesToCsv(activities: ActivityEntry[]): string {
  const header = ['Date', 'Category', 'Activity', 'Quantity', 'Unit', 'CO2e (kg)', 'Source', 'Notes'];
  const escape = (val: string | number) => {
    const s = String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = activities.map((a) =>
    [
      a.date,
      CATEGORY_LABELS[a.category],
      a.label,
      a.quantity,
      a.unit,
      a.co2Kg.toFixed(2),
      a.isDemo ? 'Demo' : 'Personal',
      a.notes ?? '',
    ]
      .map(escape)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}
