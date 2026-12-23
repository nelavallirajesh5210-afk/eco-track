import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activitiesToCsv,
  calculateElectricityEmission,
  calculateFoodEmission,
  calculateLoggingStreak,
  calculateTransportEmission,
  evaluateAchievements,
  getBudgetProgress,
  summarizeActivities,
  validatePositiveNumber,
} from './carbon';
import type { ActivityEntry, CarbonBudget } from '../types/ecotrack';

const sampleBudget: CarbonBudget = {
  monthlyTargetKg: 250,
  weeklyTargetKg: 60,
  dailyTargetKg: 8.5,
  categoryCaps: { transportation: 100, food: 80, electricity: 70 },
};

function makeEntry(overrides: Partial<ActivityEntry>): ActivityEntry {
  return {
    id: overrides.id ?? 'e1',
    date: overrides.date ?? '2026-12-20',
    category: overrides.category ?? 'transportation',
    label: overrides.label ?? 'Car commute',
    quantity: overrides.quantity ?? 10,
    unit: overrides.unit ?? 'km',
    co2Kg: overrides.co2Kg ?? 1.92,
    isDemo: overrides.isDemo ?? false,
    createdAt: overrides.createdAt ?? '2026-12-20T09:00:00.000Z',
    meta: overrides.meta ?? { transportMode: 'car', carFuelType: 'petrol' },
  };
}

test('calculateTransportEmission computes accurate values per mode', () => {
  assert.equal(calculateTransportEmission('car', 10, 'petrol'), 1.92);
  assert.equal(calculateTransportEmission('car', 10, 'hybrid'), 1.15);
  assert.equal(calculateTransportEmission('car', 10, 'electric'), 0.53);
  assert.equal(calculateTransportEmission('bus', 10), 0.89);
  assert.equal(calculateTransportEmission('train', 20), 0.82);
  assert.equal(calculateTransportEmission('bike', 15), 0);
  assert.equal(calculateTransportEmission('walking', 5), 0);
  assert.equal(calculateTransportEmission('car', -4), 0);
});

test('calculateFoodEmission computes vegetarian, non-veg subtypes, and other', () => {
  assert.equal(calculateFoodEmission('vegetarian', 2), 2);
  assert.equal(calculateFoodEmission('non-vegetarian', 1, 'poultry-fish'), 2.2);
  assert.equal(calculateFoodEmission('non-vegetarian', 2, 'beef-heavy'), 9.2);
  assert.equal(calculateFoodEmission('other', 2), 3.1);
  assert.equal(calculateFoodEmission('vegetarian', 0), 0);
});

test('calculateElectricityEmission accounts for grid profile and household share', () => {
  assert.equal(calculateElectricityEmission(10, 'average', 1), 3.86);
  assert.equal(calculateElectricityEmission(10, 'renewable', 1), 1.2);
  assert.equal(calculateElectricityEmission(10, 'coal-heavy', 2), 3.6);
});

test('validatePositiveNumber catches empty, negative, NaN, and oversized values', () => {
  assert.equal(validatePositiveNumber('12.5'), null);
  assert.ok(validatePositiveNumber('') !== null);
  assert.ok(validatePositiveNumber('-5') !== null);
  assert.ok(validatePositiveNumber('abc') !== null);
  assert.ok(validatePositiveNumber('999999', 0.1, 5000) !== null);
});

test('summarizeActivities aggregates today, weekly, prev week, and monthly totals', () => {
  const ref = new Date(2026, 11, 20); // 2026-12-20
  const entries: ActivityEntry[] = [
    makeEntry({ id: '1', date: '2026-12-20', category: 'transportation', co2Kg: 5 }),
    makeEntry({ id: '2', date: '2026-12-16', category: 'food', co2Kg: 3 }),
    makeEntry({ id: '3', date: '2026-12-10', category: 'electricity', co2Kg: 10 }), // prev week
    makeEntry({ id: '4', date: '2026-11-28', category: 'food', co2Kg: 4 }), // inside 30d window
    makeEntry({ id: '5', date: '2026-10-01', category: 'electricity', co2Kg: 20 }), // outside 30d window
  ];

  const summary = summarizeActivities(entries, ref);
  assert.equal(summary.todayKg, 5);
  assert.equal(summary.weeklyKg, 8);
  assert.equal(summary.prevWeeklyKg, 10);
  assert.equal(summary.weeklyDeltaPct, -20);
  assert.equal(summary.monthlyKg, 22);
  assert.equal(summary.allTimeKg, 42);
  assert.deepEqual(summary.byCategory, {
    transportation: 5,
    food: 7,
    electricity: 10,
  });
});

test('getBudgetProgress maps status thresholds accurately', () => {
  assert.equal(getBudgetProgress(125, 250).status, 'nominal');
  assert.equal(getBudgetProgress(210, 250).status, 'approaching');
  assert.equal(getBudgetProgress(260, 250).status, 'exceeded');
  assert.equal(getBudgetProgress(260, 250).remainingKg, -10);
});

test('calculateLoggingStreak and evaluateAchievements track milestones', () => {
  const ref = new Date(2026, 11, 20);
  const entries: ActivityEntry[] = [
    makeEntry({ id: 's1', date: '2026-12-19', meta: { transportMode: 'bike' }, co2Kg: 0 }),
    makeEntry({ id: 's2', date: '2026-12-18', meta: { transportMode: 'walking' }, co2Kg: 0 }),
    makeEntry({ id: 's3', date: '2026-12-17', meta: { transportMode: 'bike' }, co2Kg: 0 }),
  ];
  assert.equal(calculateLoggingStreak(entries, ref), 3);

  const summary = summarizeActivities(entries, ref);
  const achievements = evaluateAchievements(entries, sampleBudget, summary, ref);
  assert.equal(achievements.find((a) => a.id === 'first-log')?.unlocked, true);
  assert.equal(achievements.find((a) => a.id === 'streak-7')?.unlocked, false);
});

test('activitiesToCsv escapes commas and tags source honestly', () => {
  const csv = activitiesToCsv([
    makeEntry({ label: 'Train, express', notes: 'Downtown office', isDemo: true, co2Kg: 1.23 }),
  ]);
  assert.ok(csv.includes('"Train, express"'));
  assert.ok(csv.includes('Demo'));
  assert.ok(csv.includes('1.23'));
});
