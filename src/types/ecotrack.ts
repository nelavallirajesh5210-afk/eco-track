export type ActivityCategory = 'transportation' | 'food' | 'electricity';

export type TransportMode = 'car' | 'bike' | 'bus' | 'train' | 'walking';
export type CarFuelType = 'petrol' | 'hybrid' | 'electric';
export type FoodType = 'vegetarian' | 'non-vegetarian' | 'other';
export type NonVegSubtype = 'poultry-fish' | 'beef-heavy';
export type GridProfile = 'average' | 'renewable' | 'coal-heavy';

export type NavSection =
  | 'dashboard'
  | 'track'
  | 'analytics'
  | 'coach'
  | 'budget'
  | 'achievements'
  | 'settings';

export type DataMode = 'demo' | 'personal' | 'combined';

export interface ActivityEntry {
  id: string;
  date: string; // YYYY-MM-DD local date
  category: ActivityCategory;
  label: string;
  quantity: number;
  unit: 'km' | 'meals' | 'kWh';
  co2Kg: number;
  notes?: string;
  isDemo: boolean;
  createdAt: string; // ISO string
  meta: {
    transportMode?: TransportMode;
    carFuelType?: CarFuelType;
    foodType?: FoodType;
    nonVegSubtype?: NonVegSubtype;
    gridProfile?: GridProfile;
  };
}

export interface CarbonBudget {
  monthlyTargetKg: number;
  weeklyTargetKg: number;
  dailyTargetKg: number;
  categoryCaps: {
    transportation: number;
    food: number;
    electricity: number;
  };
}

export interface UserSettings {
  displayName: string;
  email: string;
  photoURL?: string;
  country?: string;
  preferredTransport?: TransportMode;
  onboardingCompleted?: boolean;
  householdSize: number;
  gridProfile: GridProfile;
  defaultCarFuel: CarFuelType;
  dataMode: DataMode;
  distanceUnit: 'km' | 'mi';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'streak' | 'reduction' | 'tracking' | 'budget';
  unlocked: boolean;
  progress: number; // 0 to 100
  currentLabel: string;
  targetLabel: string;
}

export interface Recommendation {
  id: string;
  category: ActivityCategory;
  title: string;
  summary: string;
  estimatedMonthlySavingKg: number;
  effort: 'Low' | 'Medium' | 'High';
  actionLabel: string;
  targetSection: NavSection;
}

export interface PeriodSummary {
  todayKg: number;
  weeklyKg: number;
  prevWeeklyKg: number;
  monthlyKg: number;
  allTimeKg: number;
  activityCount: number;
  byCategory: {
    transportation: number;
    food: number;
    electricity: number;
  };
  dailyAverageKg: number;
  weeklyDeltaPct: number;
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  transportation: number;
  food: number;
  electricity: number;
  total: number;
}

export type CoachDifficulty = 'Easy' | 'Moderate' | 'Challenging';

export type CoachRecommendationStatus = 'active' | 'completed' | 'dismissed';

export interface ReductionGoal {
  targetMonthlyKg: number;
  baselineMonthlyKg: number;
  note?: string;
  updatedAt?: string;
}

export interface CoachRecommendationState {
  recommendationId: string;
  status: CoachRecommendationStatus;
  category: ActivityCategory;
  estimatedSavingKg: number;
  updatedAt?: string;
}

export interface CoachRecommendation {
  id: string;
  category: ActivityCategory;
  title: string;
  whyRelevant: string;
  actionText: string;
  difficulty: CoachDifficulty;
  estimatedMonthlySavingKg: number;
  isEstimate: true;
  actionLabel: string;
  targetSection: NavSection;
  priorityScore: number;
  status: CoachRecommendationStatus;
}

export interface PersonalCarbonAnalysis {
  validActivityCount: number;
  skippedInvalidCount: number;
  recentActivityCount: number;
  previousActivityCount: number;
  totalAllTimeKg: number;
  recentPeriodKg: number;
  previousPeriodKg: number;
  hasComparisonData: boolean;
  periodDeltaKg: number | null;
  periodDeltaPct: number | null;
  byCategory: {
    transportation: number;
    food: number;
    electricity: number;
  };
  categoryShares: {
    transportation: number;
    food: number;
    electricity: number;
  };
  highestCategory: ActivityCategory | null;
  patterns: {
    petrolCarKm: number;
    petrolCarTrips: number;
    hybridCarKm: number;
    electricCarKm: number;
    shortCarTrips: number;
    transitTrips: number;
    activeTrips: number;
    beefMeals: number;
    poultryFishMeals: number;
    otherMeals: number;
    vegMeals: number;
    electricityKwh: number;
    electricityEntries: number;
    coalHeavyKwh: number;
    averageGridKwh: number;
  };
}

export interface ReductionGoalProgress {
  currentMonthlyKg: number;
  targetMonthlyKg: number;
  baselineMonthlyKg: number;
  remainingReductionKg: number;
  achievedReductionKg: number;
  plannedReductionKg: number;
  progressPct: number;
  status: 'no-data' | 'achieved' | 'in-progress' | 'above-target';
}
