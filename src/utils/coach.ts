import type {
  ActivityCategory,
  ActivityEntry,
  CoachRecommendation,
  CoachRecommendationState,
  PersonalCarbonAnalysis,
  ReductionGoal,
  ReductionGoalProgress,
  UserSettings,
} from '../types/ecotrack';
import {
  CAR_FUEL_FACTORS_KG_PER_KM,
  ELECTRICITY_FACTORS_KG_PER_KWH,
  FOOD_FACTORS_KG_PER_MEAL,
  NON_VEG_SUBTYPE_FACTORS,
  TRANSPORT_FACTORS_KG_PER_KM,
  offsetDateString,
  getLocalDateString,
  round2,
} from './carbon.ts';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidPersonalActivity(entry: ActivityEntry | null | undefined): entry is ActivityEntry {
  if (!entry || entry.isDemo) return false;
  if (typeof entry.date !== 'string' || !DATE_RE.test(entry.date)) return false;
  if (
    entry.category !== 'transportation' &&
    entry.category !== 'food' &&
    entry.category !== 'electricity'
  ) {
    return false;
  }
  if (typeof entry.co2Kg !== 'number' || !Number.isFinite(entry.co2Kg) || entry.co2Kg < 0) {
    return false;
  }
  if (typeof entry.quantity !== 'number' || !Number.isFinite(entry.quantity) || entry.quantity < 0) {
    return false;
  }
  return true;
}

/**
 * Analyzes ONLY real, non-demo authenticated user records over rolling 30-day windows.
 * Gracefully skips malformed/incomplete records and never mixes demo activities.
 */
export function analyzePersonalFootprint(
  activities: ActivityEntry[],
  referenceDate: Date = new Date(),
): PersonalCarbonAnalysis {
  const today = getLocalDateString(referenceDate);
  const recentStart = offsetDateString(referenceDate, -29);
  const prevStart = offsetDateString(referenceDate, -59);
  const prevEnd = offsetDateString(referenceDate, -30);

  let validActivityCount = 0;
  let skippedInvalidCount = 0;
  let recentActivityCount = 0;
  let previousActivityCount = 0;
  let totalAllTimeKg = 0;
  let recentPeriodKg = 0;
  let previousPeriodKg = 0;

  const byCategory = {
    transportation: 0,
    food: 0,
    electricity: 0,
  };

  const patterns = {
    petrolCarKm: 0,
    petrolCarTrips: 0,
    hybridCarKm: 0,
    electricCarKm: 0,
    shortCarTrips: 0,
    transitTrips: 0,
    activeTrips: 0,
    beefMeals: 0,
    poultryFishMeals: 0,
    otherMeals: 0,
    vegMeals: 0,
    electricityKwh: 0,
    electricityEntries: 0,
    coalHeavyKwh: 0,
    averageGridKwh: 0,
  };

  for (const raw of activities) {
    if (raw && raw.isDemo) {
      // Strictly exclude demo records from personal analysis
      continue;
    }
    if (!isValidPersonalActivity(raw)) {
      skippedInvalidCount += 1;
      continue;
    }

    validActivityCount += 1;
    totalAllTimeKg += raw.co2Kg;

    if (raw.date >= recentStart && raw.date <= today) {
      recentActivityCount += 1;
      recentPeriodKg += raw.co2Kg;
      byCategory[raw.category] += raw.co2Kg;

      const meta = raw.meta ?? {};
      if (raw.category === 'transportation') {
        if (meta.transportMode === 'car') {
          const fuel = meta.carFuelType ?? 'petrol';
          if (fuel === 'petrol') {
            patterns.petrolCarKm += raw.quantity;
            patterns.petrolCarTrips += 1;
          } else if (fuel === 'hybrid') {
            patterns.hybridCarKm += raw.quantity;
          } else if (fuel === 'electric') {
            patterns.electricCarKm += raw.quantity;
          }
          if (raw.quantity <= 5) {
            patterns.shortCarTrips += 1;
          }
        } else if (meta.transportMode === 'bus' || meta.transportMode === 'train') {
          patterns.transitTrips += 1;
        } else if (meta.transportMode === 'bike' || meta.transportMode === 'walking') {
          patterns.activeTrips += 1;
        }
      } else if (raw.category === 'food') {
        if (meta.foodType === 'non-vegetarian') {
          if (meta.nonVegSubtype === 'beef-heavy') {
            patterns.beefMeals += raw.quantity;
          } else {
            patterns.poultryFishMeals += raw.quantity;
          }
        } else if (meta.foodType === 'other') {
          patterns.otherMeals += raw.quantity;
        } else if (meta.foodType === 'vegetarian') {
          patterns.vegMeals += raw.quantity;
        }
      } else if (raw.category === 'electricity') {
        patterns.electricityKwh += raw.quantity;
        patterns.electricityEntries += 1;
        if (meta.gridProfile === 'coal-heavy') {
          patterns.coalHeavyKwh += raw.quantity;
        } else if (!meta.gridProfile || meta.gridProfile === 'average') {
          patterns.averageGridKwh += raw.quantity;
        }
      }
    } else if (raw.date >= prevStart && raw.date <= prevEnd) {
      previousActivityCount += 1;
      previousPeriodKg += raw.co2Kg;
    }
  }

  const roundedTotalAll = round2(totalAllTimeKg);
  const roundedRecent = round2(recentPeriodKg);
  const roundedPrev = round2(previousPeriodKg);
  const roundedCat = {
    transportation: round2(byCategory.transportation),
    food: round2(byCategory.food),
    electricity: round2(byCategory.electricity),
  };

  const categoryShares = {
    transportation: roundedRecent > 0 ? round2((roundedCat.transportation / roundedRecent) * 100) : 0,
    food: roundedRecent > 0 ? round2((roundedCat.food / roundedRecent) * 100) : 0,
    electricity: roundedRecent > 0 ? round2((roundedCat.electricity / roundedRecent) * 100) : 0,
  };

  let highestCategory: ActivityCategory | null = null;
  if (roundedRecent > 0) {
    const entries: Array<[ActivityCategory, number]> = [
      ['transportation', roundedCat.transportation],
      ['food', roundedCat.food],
      ['electricity', roundedCat.electricity],
    ];
    entries.sort((a, b) => b[1] - a[1]);
    if (entries[0][1] > 0) highestCategory = entries[0][0];
  }

  const hasComparisonData = previousActivityCount > 0 && roundedPrev > 0;
  const periodDeltaKg = hasComparisonData ? round2(roundedRecent - roundedPrev) : null;
  const periodDeltaPct =
    hasComparisonData && roundedPrev > 0
      ? round2(((roundedRecent - roundedPrev) / roundedPrev) * 100)
      : null;

  return {
    validActivityCount,
    skippedInvalidCount,
    recentActivityCount,
    previousActivityCount,
    totalAllTimeKg: roundedTotalAll,
    recentPeriodKg: roundedRecent,
    previousPeriodKg: roundedPrev,
    hasComparisonData,
    periodDeltaKg,
    periodDeltaPct,
    byCategory: roundedCat,
    categoryShares,
    highestCategory,
    patterns: {
      petrolCarKm: round2(patterns.petrolCarKm),
      petrolCarTrips: patterns.petrolCarTrips,
      hybridCarKm: round2(patterns.hybridCarKm),
      electricCarKm: round2(patterns.electricCarKm),
      shortCarTrips: patterns.shortCarTrips,
      transitTrips: patterns.transitTrips,
      activeTrips: patterns.activeTrips,
      beefMeals: round2(patterns.beefMeals),
      poultryFishMeals: round2(patterns.poultryFishMeals),
      otherMeals: round2(patterns.otherMeals),
      vegMeals: round2(patterns.vegMeals),
      electricityKwh: round2(patterns.electricityKwh),
      electricityEntries: patterns.electricityEntries,
      coalHeavyKwh: round2(patterns.coalHeavyKwh),
      averageGridKwh: round2(patterns.averageGridKwh),
    },
  };
}

/**
 * Generates deduplicated, data-grounded carbon reduction recommendations derived
 * exclusively from the user's logged activity patterns and existing DEFRA/EPA factors.
 */
export function generateCoachRecommendations(
  analysis: PersonalCarbonAnalysis,
  settings: Pick<UserSettings, 'householdSize' | 'gridProfile'>,
  savedStates: Record<string, CoachRecommendationState> = {},
): CoachRecommendation[] {
  const candidates: Array<Omit<CoachRecommendation, 'status'>> = [];
  const household = Math.max(1, settings.householdSize || 1);
  const p = analysis.patterns;
  const catWeights = analysis.byCategory;

  const statusOf = (id: string) => savedStates[id]?.status ?? 'active';

  // --- EMPTY STATE (No recent personal activities) ---
  if (analysis.recentPeriodKg === 0 || analysis.recentActivityCount === 0) {
    candidates.push(
      {
        id: 'coach-start-transport',
        category: 'transportation',
        title: 'Log a typical commute or errand trip',
        whyRelevant:
          'You have not logged any recent transportation entries yet. Recording one regular trip lets EcoTrack calculate tailored savings estimates.',
        actionText:
          'Open Track Activity and log your next trip by car, bus, train, bike, or on foot.',
        difficulty: 'Easy',
        estimatedMonthlySavingKg: 0,
        isEstimate: true,
        actionLabel: 'Log a trip',
        targetSection: 'track',
        priorityScore: 30,
      },
      {
        id: 'coach-start-food',
        category: 'food',
        title: 'Record a day of meals to benchmark diet emissions',
        whyRelevant:
          'Food choices often make up a major share of personal footprints, and your food history is currently empty.',
        actionText:
          'Log your meals for one day to uncover lower-impact swap opportunities based on real entries.',
        difficulty: 'Easy',
        estimatedMonthlySavingKg: 0,
        isEstimate: true,
        actionLabel: 'Track meals',
        targetSection: 'track',
        priorityScore: 20,
      },
      {
        id: 'coach-start-electricity',
        category: 'electricity',
        title: 'Add a household electricity reading',
        whyRelevant:
          'No electricity usage has been recorded in the last 30 days. Adding kWh usage enables energy-efficiency recommendations tailored to your grid.',
        actionText:
          'Check your utility meter or recent bill and record a kWh reading in Track Activity.',
        difficulty: 'Easy',
        estimatedMonthlySavingKg: 0,
        isEstimate: true,
        actionLabel: 'Log electricity',
        targetSection: 'track',
        priorityScore: 10,
      },
    );
  } else {
    // --- TRANSPORTATION ---
    // Shift 25% of logged petrol car distance to rail (train) using exact factors from carbon.ts
    if (p.petrolCarKm > 0) {
      const shiftedKm = p.petrolCarKm * 0.25;
      const saving = round2(
        shiftedKm * (CAR_FUEL_FACTORS_KG_PER_KM.petrol - TRANSPORT_FACTORS_KG_PER_KM.train),
      );
      candidates.push({
        id: 'coach-car-to-transit',
        category: 'transportation',
        title: 'Shift a quarter of petrol car distance to public transit',
        whyRelevant: `You logged ${p.petrolCarKm.toFixed(1)} km of petrol car travel in the past 30 days (${analysis.categoryShares.transportation.toFixed(0)}% of your footprint comes from transportation).`,
        actionText:
          'Swap roughly 1 in 4 petrol car trips with train or bus where routes are practical.',
        difficulty: 'Moderate',
        estimatedMonthlySavingKg: Math.max(0.1, saving),
        isEstimate: true,
        actionLabel: 'Log transit trip',
        targetSection: 'track',
        priorityScore: catWeights.transportation + saving * 1.4,
      });

      const carpoolSaving = round2(p.petrolCarKm * 0.15 * CAR_FUEL_FACTORS_KG_PER_KM.petrol * 0.5);
      if (p.petrolCarKm >= 20) {
        candidates.push({
          id: 'coach-carpool',
          category: 'transportation',
          title: 'Carpool on recurring car trips',
          whyRelevant: `Sharing recurring drives across your ${p.petrolCarKm.toFixed(1)} km of petrol driving cuts per-person fuel emissions in half for each shared seat.`,
          actionText:
            'Coordinate one shared commute or errand per week with a coworker, neighbor, or family member.',
          difficulty: 'Moderate',
          estimatedMonthlySavingKg: Math.max(0.1, carpoolSaving),
          isEstimate: true,
          actionLabel: 'Review travel history',
          targetSection: 'analytics',
          priorityScore: catWeights.transportation * 0.75 + carpoolSaving,
        });
      }
    } else if (p.hybridCarKm > 0) {
      const shiftedKm = p.hybridCarKm * 0.2;
      const saving = round2(
        shiftedKm * (CAR_FUEL_FACTORS_KG_PER_KM.hybrid - TRANSPORT_FACTORS_KG_PER_KM.train),
      );
      candidates.push({
        id: 'coach-hybrid-to-transit',
        category: 'transportation',
        title: 'Replace a portion of hybrid driving with rail or bus',
        whyRelevant: `You logged ${p.hybridCarKm.toFixed(1)} km by hybrid car over the last 30 days. Public rail emits less per passenger-km.`,
        actionText:
          'Try taking the bus or train on your longest predictable weekly route when convenient.',
        difficulty: 'Moderate',
        estimatedMonthlySavingKg: Math.max(0.1, saving),
        isEstimate: true,
        actionLabel: 'Log transit trip',
        targetSection: 'track',
        priorityScore: catWeights.transportation * 0.8 + saving,
      });
    }

    if (p.shortCarTrips >= 1) {
      // Conservative estimate: 3 km per short trip replaced with walking/bike (0 kg/km)
      const shortKmEstimate = p.shortCarTrips * 3;
      const saving = round2(shortKmEstimate * CAR_FUEL_FACTORS_KG_PER_KM.petrol);
      candidates.push({
        id: 'coach-short-trips',
        category: 'transportation',
        title: 'Walk or cycle short car trips under 5 km',
        whyRelevant: `You recorded ${p.shortCarTrips} short car ${p.shortCarTrips === 1 ? 'trip' : 'trips'} (5 km or less) in the past 30 days. Walking and cycling emit 0 kg CO₂e.`,
        actionText:
          'Keep a reusable bag or bike ready for nearby errands and replace short drives with active travel.',
        difficulty: 'Easy',
        estimatedMonthlySavingKg: Math.max(0.1, saving),
        isEstimate: true,
        actionLabel: 'Log active trip',
        targetSection: 'track',
        priorityScore: catWeights.transportation * 0.9 + saving * 1.2,
      });
    }

    if (p.activeTrips > 0 && p.petrolCarKm === 0 && p.hybridCarKm === 0 && p.shortCarTrips === 0) {
      candidates.push({
        id: 'coach-keep-low-carbon-commute',
        category: 'transportation',
        title: 'Maintain your low-emission travel routine',
        whyRelevant: `You logged ${p.activeTrips} zero-emission walking or bike ${p.activeTrips === 1 ? 'trip' : 'trips'} in the past 30 days with no petrol or hybrid driving.`,
        actionText:
          'Keep tracking transit and active trips so your transportation baseline stays accurate.',
        difficulty: 'Easy',
        estimatedMonthlySavingKg: 0,
        isEstimate: true,
        actionLabel: 'View analytics',
        targetSection: 'analytics',
        priorityScore: 5,
      });
    }

    // --- FOOD ---
    if (p.beefMeals >= 1) {
      const swapCount = Math.max(1, Math.round(p.beefMeals * 0.5));
      const saving = round2(
        swapCount * (NON_VEG_SUBTYPE_FACTORS['beef-heavy'] - FOOD_FACTORS_KG_PER_MEAL.vegetarian),
      );
      candidates.push({
        id: 'coach-beef-to-veg',
        category: 'food',
        title: 'Swap half of beef-heavy meals for lower-impact choices',
        whyRelevant: `You logged ${p.beefMeals} beef-heavy ${p.beefMeals === 1 ? 'meal' : 'meals'} in the past 30 days. Replacing ${swapCount} with vegetarian meals uses existing reference factors showing the largest diet saving.`,
        actionText:
          'Plan bean, lentil, tofu, or poultry-based swaps for a couple of dinners each week.',
        difficulty: 'Easy',
        estimatedMonthlySavingKg: Math.max(0.1, saving),
        isEstimate: true,
        actionLabel: 'Track a meal',
        targetSection: 'track',
        priorityScore: catWeights.food + saving * 1.5,
      });
    }

    if (p.poultryFishMeals >= 2) {
      const swapCount = Math.max(1, Math.round(p.poultryFishMeals * 0.25));
      const saving = round2(
        swapCount * (NON_VEG_SUBTYPE_FACTORS['poultry-fish'] - FOOD_FACTORS_KG_PER_MEAL.vegetarian),
      );
      candidates.push({
        id: 'coach-poultry-to-veg',
        category: 'food',
        title: 'Add a few plant-based meals each week',
        whyRelevant: `You logged ${p.poultryFishMeals} poultry or fish meals in the last 30 days (${analysis.categoryShares.food.toFixed(0)}% of your 30-day footprint is food).`,
        actionText:
          `Try replacing ${swapCount} non-vegetarian ${swapCount === 1 ? 'meal' : 'meals'} this month with hearty vegetarian dishes.`,
        difficulty: 'Easy',
        estimatedMonthlySavingKg: Math.max(0.1, saving),
        isEstimate: true,
        actionLabel: 'Track a meal',
        targetSection: 'track',
        priorityScore: catWeights.food * 0.85 + saving * 1.1,
      });
    }

    if (p.otherMeals >= 2 || analysis.byCategory.food > 0) {
      // Conservative 10% reduction estimate from meal planning / reducing food waste
      const saving = round2(analysis.byCategory.food * 0.1);
      candidates.push({
        id: 'coach-food-waste',
        category: 'food',
        title: 'Plan meals ahead to cut food waste',
        whyRelevant: `Your food entries totaled ${analysis.byCategory.food.toFixed(1)} kg CO₂e in the last 30 days. Reducing avoidable waste lowers emissions without changing what you eat.`,
        actionText:
          'Check your fridge before grocery shopping, freeze leftovers promptly, and batch-cook staples.',
        difficulty: 'Easy',
        estimatedMonthlySavingKg: Math.max(0.1, saving),
        isEstimate: true,
        actionLabel: 'Review food logs',
        targetSection: 'analytics',
        priorityScore: catWeights.food * 0.7 + saving,
      });
    }

    // --- ELECTRICITY ---
    if (p.electricityKwh > 0 && analysis.byCategory.electricity > 0) {
      // Conservative 10% reduction on logged personal electricity emissions
      const saving10 = round2(analysis.byCategory.electricity * 0.1);
      const savedKwhPerPerson = round2(p.electricityKwh * 0.1);
      candidates.push({
        id: 'coach-elec-efficiency',
        category: 'electricity',
        title: 'Trim standby draw and improve everyday efficiency',
        whyRelevant: `Your household logged ${p.electricityKwh.toFixed(1)} kWh (${analysis.byCategory.electricity.toFixed(1)} kg CO₂e personal share across ${household} ${household === 1 ? 'person' : 'people'}) over the past 30 days.`,
        actionText: `Aim to trim ~10% (${savedKwhPerPerson.toFixed(1)} kWh household total): switch off idle strips, wash clothes cold, and adjust thermostat by 1–2°C.`,
        difficulty: 'Easy',
        estimatedMonthlySavingKg: Math.max(0.1, saving10),
        isEstimate: true,
        actionLabel: 'Adjust budget',
        targetSection: 'budget',
        priorityScore: catWeights.electricity + saving10 * 1.4,
      });

      if (p.coalHeavyKwh > 0 || (p.averageGridKwh > 0 && settings.gridProfile !== 'renewable')) {
        const currentFactor =
          p.coalHeavyKwh > 0
            ? ELECTRICITY_FACTORS_KG_PER_KWH['coal-heavy']
            : ELECTRICITY_FACTORS_KG_PER_KWH.average;
        const renewableFactor = ELECTRICITY_FACTORS_KG_PER_KWH.renewable;
        const personalKwh = p.electricityKwh / household;
        // Conservative estimate: 25% of electricity shifted to low-carbon tariff or rooftop solar
        const savingShift = round2(personalKwh * 0.25 * (currentFactor - renewableFactor));
        if (savingShift > 0.1) {
          candidates.push({
            id: 'coach-elec-grid',
            category: 'electricity',
            title: 'Explore a cleaner utility tariff or green power option',
            whyRelevant: `Part of your ${p.electricityKwh.toFixed(1)} kWh usage was logged on a higher-carbon grid profile. Moving even a quarter of demand to low-carbon power lowers emissions per kWh.`,
            actionText:
              'Check whether your electricity provider offers a certified renewable plan or off-peak tariff.',
            difficulty: 'Challenging',
            estimatedMonthlySavingKg: savingShift,
            isEstimate: true,
            actionLabel: 'Update grid profile',
            targetSection: 'settings',
            priorityScore: catWeights.electricity * 0.8 + savingShift * 0.9,
          });
        }
      }
    }
  }

  // Strictly deduplicate by ID
  const seen = new Set<string>();
  const deduped: CoachRecommendation[] = [];
  for (const item of candidates) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    deduped.push({
      ...item,
      status: statusOf(item.id),
    });
  }

  return deduped.sort((a, b) => b.priorityScore - a.priorityScore);
}

/**
 * Calculates live progress against the user's carbon reduction goal.
 * Never reports 100% achieved when the user has zero logged personal activity.
 */
export function evaluateReductionGoal(
  analysis: PersonalCarbonAnalysis,
  goal: ReductionGoal | null,
  fallbackMonthlyTargetKg: number,
): ReductionGoalProgress {
  const currentMonthlyKg = analysis.recentPeriodKg;
  const targetMonthlyKg = round2(
    Math.max(1, goal?.targetMonthlyKg ?? Math.max(10, fallbackMonthlyTargetKg * 0.85)),
  );
  const baselineMonthlyKg = round2(
    Math.max(
      goal?.baselineMonthlyKg ?? 0,
      currentMonthlyKg > 0 ? currentMonthlyKg : fallbackMonthlyTargetKg,
    ),
  );

  if (analysis.recentActivityCount === 0 || currentMonthlyKg === 0) {
    return {
      currentMonthlyKg: 0,
      targetMonthlyKg,
      baselineMonthlyKg: round2(goal?.baselineMonthlyKg ?? fallbackMonthlyTargetKg),
      remainingReductionKg: 0,
      achievedReductionKg: 0,
      plannedReductionKg: round2(Math.max(0, (goal?.baselineMonthlyKg ?? fallbackMonthlyTargetKg) - targetMonthlyKg)),
      progressPct: 0,
      status: 'no-data',
    };
  }

  const remainingReductionKg = round2(Math.max(0, currentMonthlyKg - targetMonthlyKg));
  const plannedReductionKg = round2(Math.max(0, baselineMonthlyKg - targetMonthlyKg));
  const achievedReductionKg = round2(Math.max(0, baselineMonthlyKg - currentMonthlyKg));

  if (currentMonthlyKg <= targetMonthlyKg) {
    return {
      currentMonthlyKg,
      targetMonthlyKg,
      baselineMonthlyKg,
      remainingReductionKg: 0,
      achievedReductionKg,
      plannedReductionKg,
      progressPct: 100,
      status: 'achieved',
    };
  }

  if (plannedReductionKg > 0) {
    const pct = Math.max(0, Math.min(99, Math.round((achievedReductionKg / plannedReductionKg) * 100)));
    return {
      currentMonthlyKg,
      targetMonthlyKg,
      baselineMonthlyKg,
      remainingReductionKg,
      achievedReductionKg,
      plannedReductionKg,
      progressPct: pct,
      status: 'in-progress',
    };
  }

  const ratioPct = Math.max(0, Math.min(99, Math.round((targetMonthlyKg / currentMonthlyKg) * 100)));
  return {
    currentMonthlyKg,
    targetMonthlyKg,
    baselineMonthlyKg,
    remainingReductionKg,
    achievedReductionKg: 0,
    plannedReductionKg: 0,
    progressPct: ratioPct,
    status: 'above-target',
  };
}

export function validateReductionGoalTarget(raw: string): string | null {
  if (raw.trim() === '') return 'Please enter a monthly reduction target.';
  const val = Number(raw);
  if (!Number.isFinite(val)) return 'Enter a valid numeric target.';
  if (val < 1) return 'Target must be at least 1 kg CO₂e per month.';
  if (val > 10000) return 'Target cannot exceed 10,000 kg CO₂e per month.';
  return null;
}

export function estimateTotalActiveSavings(recommendations: CoachRecommendation[]): number {
  const sum = recommendations
    .filter((r) => r.status === 'active' && r.estimatedMonthlySavingKg > 0)
    .reduce((acc, r) => acc + r.estimatedMonthlySavingKg, 0);
  return round2(sum);
}
