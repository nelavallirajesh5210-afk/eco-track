import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ActivityEntry } from '../types/ecotrack.ts';
import {
  analyzePersonalFootprint,
  estimateTotalActiveSavings,
  evaluateReductionGoal,
  generateCoachRecommendations,
  validateReductionGoalTarget,
} from './coach.ts';

const REF_DATE = new Date(2026, 11, 21); // Dec 21, 2026

function makeActivity(overrides: Partial<ActivityEntry>): ActivityEntry {
  return {
    id: `act-${Math.random().toString(36).slice(2, 8)}`,
    date: '2026-12-18',
    category: 'transportation',
    label: 'Test trip',
    quantity: 10,
    unit: 'km',
    co2Kg: 1.92,
    isDemo: false,
    createdAt: '2026-12-18T10:00:00.000Z',
    meta: { transportMode: 'car', carFuelType: 'petrol' },
    ...overrides,
  };
}

describe('EcoTrack 4.0 Smart Carbon Reduction Coach', () => {
  it('handles empty datasets cleanly without inventing data', () => {
    const analysis = analyzePersonalFootprint([], REF_DATE);
    assert.equal(analysis.validActivityCount, 0);
    assert.equal(analysis.recentPeriodKg, 0);
    assert.equal(analysis.highestCategory, null);
    assert.equal(analysis.hasComparisonData, false);
    assert.equal(analysis.periodDeltaKg, null);

    const recs = generateCoachRecommendations(analysis, { householdSize: 2, gridProfile: 'average' });
    assert.equal(recs.length, 3);
    assert.ok(recs.every((r) => r.estimatedMonthlySavingKg === 0));
    assert.ok(recs.every((r) => r.isEstimate === true));
  });

  it('strictly excludes demo records and skips malformed entries', () => {
    const badEntry = {
      id: 'bad-1',
      date: 'invalid-date',
      category: 'food',
      label: 'Broken',
      quantity: -5,
      unit: 'meals',
      co2Kg: Number.NaN,
      isDemo: false,
      createdAt: '2026-12-18T00:00:00.000Z',
      meta: {},
    } as ActivityEntry;

    const demoEntry = makeActivity({ id: 'demo-1', isDemo: true, co2Kg: 999 });
    const realEntry = makeActivity({ id: 'real-1', isDemo: false, co2Kg: 10 });

    const analysis = analyzePersonalFootprint([demoEntry, badEntry, realEntry], REF_DATE);
    assert.equal(analysis.validActivityCount, 1);
    assert.equal(analysis.skippedInvalidCount, 1);
    assert.equal(analysis.recentPeriodKg, 10);
    assert.equal(analysis.totalAllTimeKg, 10);
  });

  it('compares recent 30-day period to previous 30-day period accurately', () => {
    const entries: ActivityEntry[] = [
      makeActivity({ id: 'r1', date: '2026-12-15', category: 'transportation', co2Kg: 30 }),
      makeActivity({ id: 'r2', date: '2026-12-10', category: 'food', co2Kg: 50, unit: 'meals', quantity: 10, meta: { foodType: 'non-vegetarian', nonVegSubtype: 'beef-heavy' } }),
      makeActivity({ id: 'p1', date: '2026-11-10', category: 'electricity', co2Kg: 100, unit: 'kWh', quantity: 250, meta: { gridProfile: 'average' } }),
    ];

    const analysis = analyzePersonalFootprint(entries, REF_DATE);
    assert.equal(analysis.recentPeriodKg, 80);
    assert.equal(analysis.previousPeriodKg, 100);
    assert.equal(analysis.hasComparisonData, true);
    assert.equal(analysis.periodDeltaKg, -20);
    assert.equal(analysis.periodDeltaPct, -20);
    assert.equal(analysis.highestCategory, 'food');
  });

  it('generates deduplicated, pattern-grounded recommendations with estimates', () => {
    const entries: ActivityEntry[] = [
      makeActivity({
        id: 't1',
        category: 'transportation',
        quantity: 40,
        co2Kg: 7.68,
        meta: { transportMode: 'car', carFuelType: 'petrol' },
      }),
      makeActivity({
        id: 't2',
        category: 'transportation',
        quantity: 3,
        co2Kg: 0.58,
        meta: { transportMode: 'car', carFuelType: 'petrol' },
      }),
      makeActivity({
        id: 'f1',
        category: 'food',
        quantity: 4,
        unit: 'meals',
        co2Kg: 18.4,
        meta: { foodType: 'non-vegetarian', nonVegSubtype: 'beef-heavy' },
      }),
      makeActivity({
        id: 'e1',
        category: 'electricity',
        quantity: 120,
        unit: 'kWh',
        co2Kg: 46.32,
        meta: { gridProfile: 'average' },
      }),
    ];

    const analysis = analyzePersonalFootprint(entries, REF_DATE);
    const recs = generateCoachRecommendations(
      analysis,
      { householdSize: 2, gridProfile: 'average' },
      {
        'coach-elec-efficiency': {
          recommendationId: 'coach-elec-efficiency',
          status: 'completed',
          category: 'electricity',
          estimatedSavingKg: 4.63,
        },
      },
    );

    const ids = new Set(recs.map((r) => r.id));
    assert.equal(ids.size, recs.length, 'recommendations must be deduplicated');
    assert.ok(recs.some((r) => r.id === 'coach-car-to-transit' && r.estimatedMonthlySavingKg > 0));
    assert.ok(recs.some((r) => r.id === 'coach-short-trips' && r.estimatedMonthlySavingKg > 0));
    assert.ok(recs.some((r) => r.id === 'coach-beef-to-veg' && r.estimatedMonthlySavingKg > 0));
    const elecRec = recs.find((r) => r.id === 'coach-elec-efficiency');
    assert.equal(elecRec?.status, 'completed');
    assert.ok(estimateTotalActiveSavings(recs) > 0);
  });

  it('evaluates reduction goal progress for empty, in-progress, and achieved states', () => {
    const emptyAnalysis = analyzePersonalFootprint([], REF_DATE);
    const emptyProgress = evaluateReductionGoal(
      emptyAnalysis,
      { targetMonthlyKg: 150, baselineMonthlyKg: 200 },
      240,
    );
    assert.equal(emptyProgress.status, 'no-data');
    assert.equal(emptyProgress.progressPct, 0);

    const midAnalysis = analyzePersonalFootprint(
      [makeActivity({ id: 'm1', co2Kg: 175 })],
      REF_DATE,
    );
    const midProgress = evaluateReductionGoal(
      midAnalysis,
      { targetMonthlyKg: 150, baselineMonthlyKg: 200 },
      240,
    );
    assert.equal(midProgress.status, 'in-progress');
    assert.equal(midProgress.progressPct, 50);
    assert.equal(midProgress.remainingReductionKg, 25);
    assert.equal(midProgress.achievedReductionKg, 25);

    const doneAnalysis = analyzePersonalFootprint(
      [makeActivity({ id: 'd1', co2Kg: 140 })],
      REF_DATE,
    );
    const doneProgress = evaluateReductionGoal(
      doneAnalysis,
      { targetMonthlyKg: 150, baselineMonthlyKg: 200 },
      240,
    );
    assert.equal(doneProgress.status, 'achieved');
    assert.equal(doneProgress.progressPct, 100);
    assert.equal(doneProgress.remainingReductionKg, 0);
  });

  it('validates reduction goal targets strictly', () => {
    assert.equal(validateReductionGoalTarget('180'), null);
    assert.ok(validateReductionGoalTarget(''));
    assert.ok(validateReductionGoalTarget('0'));
    assert.ok(validateReductionGoalTarget('-10'));
    assert.ok(validateReductionGoalTarget('99999'));
    assert.ok(validateReductionGoalTarget('abc'));
  });
});
