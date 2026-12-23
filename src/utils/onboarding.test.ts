import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildBudgetFromMonthlyTarget,
  getTransportLabel,
  isValidTransportMode,
  shouldShowOnboarding,
  validateGoalsStep,
  validateProfileStep,
} from './onboarding.ts';

describe('onboarding helpers', () => {
  it('validates transport modes strictly', () => {
    assert.equal(isValidTransportMode('train'), true);
    assert.equal(isValidTransportMode('walking'), true);
    assert.equal(isValidTransportMode('bike'), true);
    assert.equal(isValidTransportMode('bus'), true);
    assert.equal(isValidTransportMode('car'), true);
    assert.equal(isValidTransportMode('helicopter'), false);
    assert.equal(isValidTransportMode(''), false);
    assert.equal(isValidTransportMode(undefined), false);
  });

  it('validates step 2 profile fields', () => {
    const valid = validateProfileStep({
      displayName: 'Maya Patel',
      country: 'Canada',
      householdSize: 3,
    });
    assert.deepEqual(valid, {});

    const missing = validateProfileStep({
      displayName: 'A',
      country: '',
      householdSize: 0,
    });
    assert.ok(missing.displayName);
    assert.ok(missing.country);
    assert.ok(missing.householdSize);

    const fractional = validateProfileStep({
      displayName: 'Alex Green',
      country: 'United States',
      householdSize: 2.5,
    });
    assert.ok(fractional.householdSize);

    const tooLarge = validateProfileStep({
      displayName: 'x'.repeat(81),
      country: 'Germany',
      householdSize: 25,
    });
    assert.ok(tooLarge.displayName);
    assert.ok(tooLarge.householdSize);
  });

  it('validates step 3 commute and monthly target fields', () => {
    assert.deepEqual(
      validateGoalsStep({ preferredTransport: 'bus', monthlyTargetKg: 240 }),
      {},
    );

    const invalid = validateGoalsStep({
      preferredTransport: '',
      monthlyTargetKg: 5,
    });
    assert.ok(invalid.preferredTransport);
    assert.ok(invalid.monthlyTargetKg);

    const tooHigh = validateGoalsStep({
      preferredTransport: 'car',
      monthlyTargetKg: 20000,
    });
    assert.ok(tooHigh.monthlyTargetKg);
  });

  it('derives consistent weekly, daily, and category caps from monthly target', () => {
    const budget = buildBudgetFromMonthlyTarget(240);
    assert.equal(budget.monthlyTargetKg, 240);
    assert.equal(budget.dailyTargetKg, 8);
    assert.ok(budget.weeklyTargetKg > 50 && budget.weeklyTargetKg < 60);
    const sum =
      budget.categoryCaps.transportation +
      budget.categoryCaps.food +
      budget.categoryCaps.electricity;
    assert.equal(Math.round(sum * 10) / 10, 240);
  });

  it('determines onboarding visibility for new, returning, and legacy accounts', () => {
    assert.equal(shouldShowOnboarding(false, 0), true);
    assert.equal(shouldShowOnboarding(false, 5), true);
    assert.equal(shouldShowOnboarding(true, 0), false);
    assert.equal(shouldShowOnboarding(true, 10), false);
    // Legacy user without flag: skip only if they already have activities
    assert.equal(shouldShowOnboarding(undefined, 0), true);
    assert.equal(shouldShowOnboarding(undefined, 3), false);
  });

  it('formats readable transport labels', () => {
    assert.equal(getTransportLabel('train'), 'Train / Rail');
    assert.equal(getTransportLabel('walking'), 'Walking');
    assert.equal(getTransportLabel(undefined), 'Not set');
  });
});
