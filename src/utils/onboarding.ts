import type { CarbonBudget, TransportMode } from '../types/ecotrack';

export const TRANSPORT_MODE_OPTIONS: ReadonlyArray<{
  value: TransportMode;
  label: string;
  hint: string;
}> = [
  { value: 'walking', label: 'Walking', hint: '0.00 kg/km · Zero emission' },
  { value: 'bike', label: 'Bicycle', hint: '0.00 kg/km · Zero emission' },
  { value: 'train', label: 'Train / Rail', hint: '0.04 kg/km · Low emission' },
  { value: 'bus', label: 'Bus / Transit', hint: '0.09 kg/km · Shared transit' },
  { value: 'car', label: 'Car', hint: '0.19 kg/km avg · Personal vehicle' },
];

export const COUNTRY_OPTIONS: ReadonlyArray<string> = [
  'Argentina',
  'Australia',
  'Austria',
  'Bangladesh',
  'Belgium',
  'Brazil',
  'Canada',
  'Chile',
  'China',
  'Colombia',
  'Czech Republic',
  'Denmark',
  'Egypt',
  'Finland',
  'France',
  'Germany',
  'Greece',
  'Hong Kong',
  'India',
  'Indonesia',
  'Ireland',
  'Israel',
  'Italy',
  'Japan',
  'Kenya',
  'Malaysia',
  'Mexico',
  'Netherlands',
  'New Zealand',
  'Nigeria',
  'Norway',
  'Pakistan',
  'Philippines',
  'Poland',
  'Portugal',
  'Singapore',
  'South Africa',
  'South Korea',
  'Spain',
  'Sweden',
  'Switzerland',
  'Taiwan',
  'Thailand',
  'Turkey',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Vietnam',
  'Other',
];

export const TARGET_PRESETS: ReadonlyArray<{
  monthlyKg: number;
  label: string;
  description: string;
}> = [
  { monthlyKg: 150, label: 'Low impact', description: 'Transit-first & plant-forward' },
  { monthlyKg: 240, label: 'Balanced', description: 'Realistic starting goal' },
  { monthlyKg: 350, label: 'Standard', description: 'Gradual reduction pace' },
];

const VALID_TRANSPORT_MODES = new Set<string>(['car', 'bus', 'train', 'bike', 'walking']);

export interface OnboardingDraft {
  displayName: string;
  country: string;
  householdSize: number | string;
  preferredTransport: TransportMode | '';
  monthlyTargetKg: number | string;
}

export interface OnboardingValidationErrors {
  displayName?: string;
  country?: string;
  householdSize?: string;
  preferredTransport?: string;
  monthlyTargetKg?: string;
}

export function isValidTransportMode(value: unknown): value is TransportMode {
  return typeof value === 'string' && VALID_TRANSPORT_MODES.has(value);
}

export function validateProfileStep(draft: Pick<OnboardingDraft, 'displayName' | 'country' | 'householdSize'>): OnboardingValidationErrors {
  const errors: OnboardingValidationErrors = {};

  const name = draft.displayName.trim();
  if (name.length < 2) {
    errors.displayName = 'Please enter a display name (at least 2 characters).';
  } else if (name.length > 80) {
    errors.displayName = 'Display name must be 80 characters or fewer.';
  }

  const country = draft.country.trim();
  if (country.length === 0) {
    errors.country = 'Please select your country.';
  } else if (country.length > 80) {
    errors.country = 'Country name must be 80 characters or fewer.';
  }

  const sizeNum = Number(draft.householdSize);
  if (
    draft.householdSize === '' ||
    !Number.isFinite(sizeNum) ||
    !Number.isInteger(sizeNum) ||
    sizeNum < 1 ||
    sizeNum > 20
  ) {
    errors.householdSize = 'Enter a whole number between 1 and 20.';
  }

  return errors;
}

export function validateGoalsStep(
  draft: Pick<OnboardingDraft, 'preferredTransport' | 'monthlyTargetKg'>,
): OnboardingValidationErrors {
  const errors: OnboardingValidationErrors = {};

  if (!isValidTransportMode(draft.preferredTransport)) {
    errors.preferredTransport = 'Please select your preferred mode of transportation.';
  }

  const targetNum = Number(draft.monthlyTargetKg);
  if (
    draft.monthlyTargetKg === '' ||
    !Number.isFinite(targetNum) ||
    targetNum < 10 ||
    targetNum > 10000
  ) {
    errors.monthlyTargetKg = 'Enter a monthly target between 10 and 10,000 kg CO₂e.';
  }

  return errors;
}

export function buildBudgetFromMonthlyTarget(monthlyTargetKg: number): CarbonBudget {
  const clamped = Math.max(10, Math.min(10000, Math.round(monthlyTargetKg * 10) / 10));
  const weeklyTargetKg = Math.round((clamped / 4.33) * 10) / 10;
  const dailyTargetKg = Math.round((clamped / 30) * 10) / 10;
  const transportation = Math.max(1, Math.round(clamped * 0.42 * 10) / 10);
  const food = Math.max(1, Math.round(clamped * 0.35 * 10) / 10);
  const electricity = Math.max(1, Math.round((clamped - transportation - food) * 10) / 10);

  return {
    monthlyTargetKg: clamped,
    weeklyTargetKg: Math.max(1, weeklyTargetKg),
    dailyTargetKg: Math.max(0.3, dailyTargetKg),
    categoryCaps: {
      transportation,
      food,
      electricity,
    },
  };
}

export function shouldShowOnboarding(
  onboardingCompleted: boolean | undefined,
  personalActivityCount: number,
): boolean {
  if (onboardingCompleted === true) return false;
  if (onboardingCompleted === false) return true;
  // Legacy user documents without an explicit onboarding flag:
  // skip if they already have saved activities.
  return personalActivityCount === 0;
}

export function getTransportLabel(mode: TransportMode | undefined): string {
  if (!mode) return 'Not set';
  const match = TRANSPORT_MODE_OPTIONS.find((item) => item.value === mode);
  return match ? match.label : mode;
}
