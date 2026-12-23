import type { ActivityEntry, CarbonBudget, UserSettings } from '../types/ecotrack';
import { DEFAULT_BUDGET, DEFAULT_SETTINGS } from '../data/seedActivities';

const STORAGE_KEYS = {
  personalActivities: 'ecotrack.personal_activities.v1',
  budget: 'ecotrack.budget.v1',
  settings: 'ecotrack.settings.v1',
};

export interface PersistedSnapshot {
  personalActivities: ActivityEntry[];
  budget: CarbonBudget;
  settings: UserSettings;
}

/**
 * Storage repository interface structured so a Cloud Firestore adapter can be
 * swapped in cleanly once Firebase Authentication & Firestore are provisioned.
 */
export interface EcoTrackRepository {
  loadAll(): PersistedSnapshot;
  savePersonalActivities(entries: ActivityEntry[]): void;
  saveBudget(budget: CarbonBudget): void;
  saveSettings(settings: UserSettings): void;
  clearPersonalActivities(): void;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const localRepository: EcoTrackRepository = {
  loadAll(): PersistedSnapshot {
    if (typeof window === 'undefined') {
      return {
        personalActivities: [],
        budget: DEFAULT_BUDGET,
        settings: DEFAULT_SETTINGS,
      };
    }

    const personalActivities = safeParse<ActivityEntry[]>(
      window.localStorage.getItem(STORAGE_KEYS.personalActivities),
      [],
    ).filter((a) => a && typeof a.id === 'string' && typeof a.co2Kg === 'number');

    const storedBudget = safeParse<Partial<CarbonBudget>>(
      window.localStorage.getItem(STORAGE_KEYS.budget),
      {},
    );
    const budget: CarbonBudget = {
      ...DEFAULT_BUDGET,
      ...storedBudget,
      categoryCaps: {
        ...DEFAULT_BUDGET.categoryCaps,
        ...(storedBudget.categoryCaps ?? {}),
      },
    };

    const storedSettings = safeParse<Partial<UserSettings>>(
      window.localStorage.getItem(STORAGE_KEYS.settings),
      {},
    );
    const settings: UserSettings = {
      ...DEFAULT_SETTINGS,
      ...storedSettings,
    };

    return { personalActivities, budget, settings };
  },

  savePersonalActivities(entries: ActivityEntry[]) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.personalActivities, JSON.stringify(entries));
  },

  saveBudget(budget: CarbonBudget) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.budget, JSON.stringify(budget));
  },

  saveSettings(settings: UserSettings) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  },

  clearPersonalActivities() {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(STORAGE_KEYS.personalActivities);
  },
};
