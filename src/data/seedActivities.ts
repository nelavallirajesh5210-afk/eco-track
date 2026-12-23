import type { ActivityEntry, CarbonBudget, UserSettings } from '../types/ecotrack';
import {
  calculateElectricityEmission,
  calculateFoodEmission,
  calculateTransportEmission,
  offsetDateString,
} from '../utils/carbon';

export const DEFAULT_BUDGET: CarbonBudget = {
  monthlyTargetKg: 240,
  weeklyTargetKg: 58,
  dailyTargetKg: 8,
  categoryCaps: {
    transportation: 95,
    food: 80,
    electricity: 65,
  },
};

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Hannah Patel',
  email: 'hannah@ecotrack.demo',
  householdSize: 2,
  gridProfile: 'average',
  defaultCarFuel: 'petrol',
  dataMode: 'demo',
  distanceUnit: 'km',
};

/**
 * Generates deterministic 30-day realistic sample activities anchored to today.
 * All entries carry isDemo: true so the UI always distinguishes preview data.
 */
export function generateSeedActivities(referenceDate: Date = new Date()): ActivityEntry[] {
  const entries: ActivityEntry[] = [];
  let idCounter = 1;

  const push = (
    daysAgo: number,
    entry: Omit<ActivityEntry, 'id' | 'date' | 'isDemo' | 'createdAt'>,
    hour = 12,
  ) => {
    const date = offsetDateString(referenceDate, -daysAgo);
    entries.push({
      ...entry,
      id: `demo-${idCounter++}`,
      date,
      isDemo: true,
      createdAt: `${date}T${String(hour).padStart(2, '0')}:15:00.000Z`,
    });
  };

  for (let day = 0; day < 30; day += 1) {
    // Transportation pattern: mix of petrol car, train, bus, bike, walking
    if (day % 6 === 0) {
      push(
        day,
        {
          category: 'transportation',
          label: 'Car commute (Petrol)',
          quantity: 18,
          unit: 'km',
          co2Kg: calculateTransportEmission('car', 18, 'petrol'),
          notes: 'Round-trip office commute',
          meta: { transportMode: 'car', carFuelType: 'petrol' },
        },
        8,
      );
    } else if (day % 5 === 1) {
      push(
        day,
        {
          category: 'transportation',
          label: 'Regional train',
          quantity: 28,
          unit: 'km',
          co2Kg: calculateTransportEmission('train', 28),
          notes: 'Morning transit',
          meta: { transportMode: 'train' },
        },
        8,
      );
    } else if (day % 4 === 2) {
      push(
        day,
        {
          category: 'transportation',
          label: 'City bus',
          quantity: 12,
          unit: 'km',
          co2Kg: calculateTransportEmission('bus', 12),
          notes: 'Errands downtown',
          meta: { transportMode: 'bus' },
        },
        17,
      );
    } else if (day % 3 === 0) {
      push(
        day,
        {
          category: 'transportation',
          label: 'Bicycle ride',
          quantity: 9,
          unit: 'km',
          co2Kg: 0,
          notes: 'Zero-emission commute',
          meta: { transportMode: 'bike' },
        },
        9,
      );
    } else if (day % 7 === 4) {
      push(
        day,
        {
          category: 'transportation',
          label: 'Walk to market',
          quantity: 3.5,
          unit: 'km',
          co2Kg: 0,
          notes: 'Neighborhood errands',
          meta: { transportMode: 'walking' },
        },
        11,
      );
    }

    // Food entries (rotate vegetarian, poultry/fish, beef-heavy, other)
    if (day % 3 === 0) {
      push(
        day,
        {
          category: 'food',
          label: 'Vegetarian meals',
          quantity: 2,
          unit: 'meals',
          co2Kg: calculateFoodEmission('vegetarian', 2),
          notes: 'Seasonal grain bowl & lentil soup',
          meta: { foodType: 'vegetarian' },
        },
        13,
      );
    } else if (day % 4 === 0) {
      push(
        day,
        {
          category: 'food',
          label: 'Non-vegetarian (Poultry/Fish)',
          quantity: 1,
          unit: 'meals',
          co2Kg: calculateFoodEmission('non-vegetarian', 1, 'poultry-fish'),
          notes: 'Dinner',
          meta: { foodType: 'non-vegetarian', nonVegSubtype: 'poultry-fish' },
        },
        19,
      );
    } else if (day === 4 || day === 13 || day === 22) {
      push(
        day,
        {
          category: 'food',
          label: 'Non-vegetarian (Beef-heavy)',
          quantity: 1,
          unit: 'meals',
          co2Kg: calculateFoodEmission('non-vegetarian', 1, 'beef-heavy'),
          notes: 'Weekend dinner out',
          meta: { foodType: 'non-vegetarian', nonVegSubtype: 'beef-heavy' },
        },
        20,
      );
    } else {
      push(
        day,
        {
          category: 'food',
          label: 'Other / Mixed meal',
          quantity: 1,
          unit: 'meals',
          co2Kg: calculateFoodEmission('other', 1),
          notes: 'Dairy & bakery lunch',
          meta: { foodType: 'other' },
        },
        12,
      );
    }

    // Household electricity logged every 2 days (or today)
    if (day === 0 || day % 2 === 0) {
      const kwh = day % 6 === 0 ? 11.4 : day % 4 === 0 ? 8.6 : 9.5;
      push(
        day,
        {
          category: 'electricity',
          label: 'Household electricity',
          quantity: kwh,
          unit: 'kWh',
          co2Kg: calculateElectricityEmission(kwh, 'average', 2),
          notes: 'Shared 2-person home meter reading',
          meta: { gridProfile: 'average' },
        },
        21,
      );
    }
  }

  return entries;
}
