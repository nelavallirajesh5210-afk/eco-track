import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_BUDGET, DEFAULT_SETTINGS } from '../data/seedActivities';
import type {
  ActivityCategory,
  ActivityEntry,
  CarbonBudget,
  CarFuelType,
  CoachRecommendationState,
  CoachRecommendationStatus,
  DataMode,
  FoodType,
  GridProfile,
  NonVegSubtype,
  ReductionGoal,
  TransportMode,
  UserSettings,
} from '../types/ecotrack';
import { getBudgetProgress, round2 } from '../utils/carbon';
import { isValidTransportMode } from '../utils/onboarding';
import { db, handleFirestoreError, isFirestoreOfflineError, OperationType } from './firebase';

async function retryOnOffline<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= maxRetries || !isFirestoreOfflineError(error)) {
        throw error;
      }
      const delayMs = 800 * (attempt + 1);
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

interface FirestoreActivityData {
  ownerId: string;
  date: string;
  category: ActivityCategory;
  label: string;
  quantity: number;
  unit: 'km' | 'meals' | 'kWh';
  co2Kg: number;
  notes?: string;
  transportMode?: TransportMode;
  carFuelType?: CarFuelType;
  foodType?: FoodType;
  nonVegSubtype?: NonVegSubtype;
  gridProfile?: GridProfile;
  createdAt?: { toDate?: () => Date } | null;
}

function toActivityEntry(id: string, data: FirestoreActivityData): ActivityEntry {
  const createdIso =
    data.createdAt && typeof data.createdAt.toDate === 'function'
      ? data.createdAt.toDate().toISOString()
      : new Date().toISOString();

  return {
    id,
    date: data.date,
    category: data.category,
    label: data.label,
    quantity: data.quantity,
    unit: data.unit,
    co2Kg: data.co2Kg,
    ...(data.notes ? { notes: data.notes } : {}),
    isDemo: false,
    createdAt: createdIso,
    meta: {
      ...(data.transportMode ? { transportMode: data.transportMode } : {}),
      ...(data.carFuelType ? { carFuelType: data.carFuelType } : {}),
      ...(data.foodType ? { foodType: data.foodType } : {}),
      ...(data.nonVegSubtype ? { nonVegSubtype: data.nonVegSubtype } : {}),
      ...(data.gridProfile ? { gridProfile: data.gridProfile } : {}),
    },
  };
}

function buildActivityPayload(
  uid: string,
  entry: Omit<ActivityEntry, 'id' | 'createdAt' | 'isDemo'>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    date: entry.date,
    category: entry.category,
    label: entry.label.trim().slice(0, 120),
    quantity: round2(entry.quantity),
    unit: entry.unit,
    co2Kg: round2(Math.max(0, entry.co2Kg)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (entry.notes && entry.notes.trim().length > 0) {
    payload.notes = entry.notes.trim().slice(0, 240);
  }
  if (entry.meta.transportMode) payload.transportMode = entry.meta.transportMode;
  if (entry.meta.carFuelType) payload.carFuelType = entry.meta.carFuelType;
  if (entry.meta.foodType) payload.foodType = entry.meta.foodType;
  if (entry.meta.nonVegSubtype) payload.nonVegSubtype = entry.meta.nonVegSubtype;
  if (entry.meta.gridProfile) payload.gridProfile = entry.meta.gridProfile;

  return payload;
}

export async function ensureUserWorkspace(user: User): Promise<{
  settings: UserSettings;
  budget: CarbonBudget;
}> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/account`;
  const budgetPath = `users/${uid}/budgets/current`;

  const displayName = (user.displayName?.trim() || user.email?.split('@')[0] || 'EcoTrack User').slice(0, 80);
  const photoURL = user.photoURL && user.photoURL.length <= 512 ? user.photoURL : undefined;

  let settings: UserSettings = {
    ...DEFAULT_SETTINGS,
    displayName,
    email: user.email || '',
    ...(photoURL ? { photoURL } : {}),
    dataMode: 'personal',
  };

  try {
    const userRef = doc(db, 'users', uid);
    const snap = await retryOnOffline(() => getDoc(userRef));

    if (!snap.exists()) {
      settings.onboardingCompleted = false;
      await setDoc(userRef, {
        ownerId: uid,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        onboardingCompleted: false,
        householdSize: DEFAULT_SETTINGS.householdSize,
        gridProfile: DEFAULT_SETTINGS.gridProfile,
        defaultCarFuel: DEFAULT_SETTINGS.defaultCarFuel,
        dataMode: 'personal' as DataMode,
        distanceUnit: DEFAULT_SETTINGS.distanceUnit,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      settings = {
        displayName: typeof data.displayName === 'string' ? data.displayName : displayName,
        email: user.email || '',
        ...(typeof data.photoURL === 'string' && data.photoURL.length > 0
          ? { photoURL: data.photoURL }
          : {}),
        ...(typeof data.country === 'string' && data.country.length > 0
          ? { country: data.country }
          : {}),
        ...(isValidTransportMode(data.preferredTransport)
          ? { preferredTransport: data.preferredTransport }
          : {}),
        ...(typeof data.onboardingCompleted === 'boolean'
          ? { onboardingCompleted: data.onboardingCompleted }
          : {}),
        householdSize: typeof data.householdSize === 'number' ? data.householdSize : DEFAULT_SETTINGS.householdSize,
        gridProfile: data.gridProfile ?? DEFAULT_SETTINGS.gridProfile,
        defaultCarFuel: data.defaultCarFuel ?? DEFAULT_SETTINGS.defaultCarFuel,
        dataMode: data.dataMode ?? 'personal',
        distanceUnit: data.distanceUnit ?? DEFAULT_SETTINGS.distanceUnit,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Isolated PII account document (created after parent user doc satisfies Master Gate)
  if (user.email) {
    try {
      const privateRef = doc(db, 'users', uid, 'private', 'account');
      const privateSnap = await retryOnOffline(() => getDoc(privateRef));
      if (!privateSnap.exists()) {
        await setDoc(privateRef, {
          ownerId: uid,
          email: user.email,
          emailVerified: user.emailVerified,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }

  let budget: CarbonBudget = DEFAULT_BUDGET;
  try {
    const budgetRef = doc(db, 'users', uid, 'budgets', 'current');
    const budgetSnap = await retryOnOffline(() => getDoc(budgetRef));
    if (!budgetSnap.exists()) {
      await setDoc(budgetRef, {
        ownerId: uid,
        monthlyTargetKg: DEFAULT_BUDGET.monthlyTargetKg,
        weeklyTargetKg: DEFAULT_BUDGET.weeklyTargetKg,
        dailyTargetKg: DEFAULT_BUDGET.dailyTargetKg,
        transportationCapKg: DEFAULT_BUDGET.categoryCaps.transportation,
        foodCapKg: DEFAULT_BUDGET.categoryCaps.food,
        electricityCapKg: DEFAULT_BUDGET.categoryCaps.electricity,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const d = budgetSnap.data();
      budget = {
        monthlyTargetKg: Number(d.monthlyTargetKg) || DEFAULT_BUDGET.monthlyTargetKg,
        weeklyTargetKg: Number(d.weeklyTargetKg) || DEFAULT_BUDGET.weeklyTargetKg,
        dailyTargetKg: Number(d.dailyTargetKg) || DEFAULT_BUDGET.dailyTargetKg,
        categoryCaps: {
          transportation: Number(d.transportationCapKg) || DEFAULT_BUDGET.categoryCaps.transportation,
          food: Number(d.foodCapKg) || DEFAULT_BUDGET.categoryCaps.food,
          electricity: Number(d.electricityCapKg) || DEFAULT_BUDGET.categoryCaps.electricity,
        },
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, budgetPath);
  }

  return { settings, budget };
}

export function subscribeUserActivities(
  uid: string,
  onData: (activities: ActivityEntry[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = `users/${uid}/activities`;
  const q = query(
    collection(db, 'users', uid, 'activities'),
    where('ownerId', '==', uid),
    orderBy('date', 'desc'),
    limit(500),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries = snapshot.docs.map((d) =>
        toActivityEntry(d.id, d.data() as FirestoreActivityData),
      );
      entries.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
      onData(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

async function syncDerivedAggregates(
  uid: string,
  dateKey: string,
  allActivities: ActivityEntry[],
  budget: CarbonBudget,
): Promise<void> {
  // 1. Daily summary for dateKey
  const dayItems = allActivities.filter((a) => a.date === dateKey);
  const dailyRef = doc(db, 'users', uid, 'dailySummaries', dateKey);
  const dailyPath = `users/${uid}/dailySummaries/${dateKey}`;

  try {
    if (dayItems.length === 0) {
      await deleteDoc(dailyRef);
    } else {
      let transportationKg = 0;
      let foodKg = 0;
      let electricityKg = 0;
      for (const item of dayItems) {
        if (item.category === 'transportation') transportationKg += item.co2Kg;
        else if (item.category === 'food') foodKg += item.co2Kg;
        else if (item.category === 'electricity') electricityKg += item.co2Kg;
      }
      const totalKg = round2(transportationKg + foodKg + electricityKg);
      const existingDaily = await getDoc(dailyRef);
      if (existingDaily.exists()) {
        await updateDoc(dailyRef, {
          transportationKg: round2(transportationKg),
          foodKg: round2(foodKg),
          electricityKg: round2(electricityKg),
          totalKg,
          entryCount: dayItems.length,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(dailyRef, {
          ownerId: uid,
          date: dateKey,
          transportationKg: round2(transportationKg),
          foodKg: round2(foodKg),
          electricityKg: round2(electricityKg),
          totalKg,
          entryCount: dayItems.length,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, dailyPath);
  }

  // 2. Monthly analytics snapshot for YYYY-MM
  const monthKey = dateKey.slice(0, 7);
  const monthItems = allActivities.filter((a) => a.date.startsWith(monthKey));
  const monthRef = doc(db, 'users', uid, 'monthlyAnalytics', monthKey);
  const monthPath = `users/${uid}/monthlyAnalytics/${monthKey}`;

  try {
    if (monthItems.length === 0) {
      await deleteDoc(monthRef);
    } else {
      let transportationKg = 0;
      let foodKg = 0;
      let electricityKg = 0;
      for (const item of monthItems) {
        if (item.category === 'transportation') transportationKg += item.co2Kg;
        else if (item.category === 'food') foodKg += item.co2Kg;
        else if (item.category === 'electricity') electricityKg += item.co2Kg;
      }
      const totalKg = round2(transportationKg + foodKg + electricityKg);
      const { pct } = getBudgetProgress(totalKg, budget.monthlyTargetKg);
      const existingMonth = await getDoc(monthRef);
      if (existingMonth.exists()) {
        await updateDoc(monthRef, {
          transportationKg: round2(transportationKg),
          foodKg: round2(foodKg),
          electricityKg: round2(electricityKg),
          totalKg,
          entryCount: monthItems.length,
          monthlyTargetKg: budget.monthlyTargetKg,
          budgetUsagePct: pct,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(monthRef, {
          ownerId: uid,
          month: monthKey,
          transportationKg: round2(transportationKg),
          foodKg: round2(foodKg),
          electricityKg: round2(electricityKg),
          totalKg,
          entryCount: monthItems.length,
          monthlyTargetKg: budget.monthlyTargetKg,
          budgetUsagePct: pct,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, monthPath);
  }
}

export async function addUserActivity(
  uid: string,
  draft: Omit<ActivityEntry, 'id' | 'createdAt' | 'isDemo'>,
  existingActivities: ActivityEntry[],
  budget: CarbonBudget,
): Promise<string> {
  const activityId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/activities/${activityId}`;

  try {
    await setDoc(doc(db, 'users', uid, 'activities', activityId), buildActivityPayload(uid, draft));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const nextActivities: ActivityEntry[] = [
    {
      ...draft,
      id: activityId,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    ...existingActivities,
  ];
  await syncDerivedAggregates(uid, draft.date, nextActivities, budget);
  return activityId;
}

export async function deleteUserActivity(
  uid: string,
  activity: ActivityEntry,
  existingActivities: ActivityEntry[],
  budget: CarbonBudget,
): Promise<void> {
  const path = `users/${uid}/activities/${activity.id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'activities', activity.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  const remaining = existingActivities.filter((item) => item.id !== activity.id);
  await syncDerivedAggregates(uid, activity.date, remaining, budget);
}

export async function saveUserBudget(
  uid: string,
  budget: CarbonBudget,
  existingActivities: ActivityEntry[],
): Promise<void> {
  const path = `users/${uid}/budgets/current`;
  const ref = doc(db, 'users', uid, 'budgets', 'current');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        monthlyTargetKg: budget.monthlyTargetKg,
        weeklyTargetKg: budget.weeklyTargetKg,
        dailyTargetKg: budget.dailyTargetKg,
        transportationCapKg: budget.categoryCaps.transportation,
        foodCapKg: budget.categoryCaps.food,
        electricityCapKg: budget.categoryCaps.electricity,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        monthlyTargetKg: budget.monthlyTargetKg,
        weeklyTargetKg: budget.weeklyTargetKg,
        dailyTargetKg: budget.dailyTargetKg,
        transportationCapKg: budget.categoryCaps.transportation,
        foodCapKg: budget.categoryCaps.food,
        electricityCapKg: budget.categoryCaps.electricity,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  // Re-sync current month's analytics budget percentage if any activities exist in current month
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const sampleActivity = existingActivities.find((a) => a.date.startsWith(currentMonthKey));
  if (sampleActivity) {
    await syncDerivedAggregates(uid, sampleActivity.date, existingActivities, budget);
  }
}

export async function saveUserProfile(uid: string, settings: UserSettings): Promise<void> {
  const path = `users/${uid}`;
  const updatePayload: Record<string, unknown> = {
    displayName: settings.displayName.trim().slice(0, 80) || 'EcoTrack User',
    householdSize: Math.max(1, Math.min(20, Math.round(settings.householdSize || 1))),
    gridProfile: settings.gridProfile,
    defaultCarFuel: settings.defaultCarFuel,
    dataMode: settings.dataMode,
    distanceUnit: settings.distanceUnit,
    updatedAt: serverTimestamp(),
  };

  if (typeof settings.country === 'string' && settings.country.trim().length > 0) {
    updatePayload.country = settings.country.trim().slice(0, 80);
  }
  if (isValidTransportMode(settings.preferredTransport)) {
    updatePayload.preferredTransport = settings.preferredTransport;
  }

  try {
    await updateDoc(doc(db, 'users', uid), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface OnboardingSavePayload {
  displayName: string;
  country: string;
  householdSize: number;
  preferredTransport: TransportMode;
  budget: CarbonBudget;
}

export async function completeUserOnboarding(
  uid: string,
  payload: OnboardingSavePayload,
  existingActivities: ActivityEntry[],
): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = payload.displayName.trim().slice(0, 80);
  const cleanCountry = payload.country.trim().slice(0, 80);
  const cleanHousehold = Math.max(1, Math.min(20, Math.round(payload.householdSize)));

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      country: cleanCountry,
      householdSize: cleanHousehold,
      preferredTransport: payload.preferredTransport,
      dataMode: 'personal' as DataMode,
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await saveUserBudget(uid, payload.budget, existingActivities);
}

export async function saveUserPhotoURL(uid: string, photoURL: string): Promise<void> {
  const path = `users/${uid}`;
  if (photoURL.length === 0 || photoURL.length > 512) {
    throw new Error('Invalid profile photo URL length.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoURL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeUserPhotoURL(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      photoURL: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function clearAllUserActivities(uid: string): Promise<void> {
  const subcollections = ['activities', 'dailySummaries', 'monthlyAnalytics'] as const;
  for (const colName of subcollections) {
    const path = `users/${uid}/${colName}`;
    try {
      const q = query(
        collection(db, 'users', uid, colName),
        where('ownerId', '==', uid),
        limit(400),
      );
      const snap = await getDocs(q);
      if (snap.empty) continue;
      const batch = writeBatch(db);
      for (const d of snap.docs) {
        batch.delete(d.ref);
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

const VALID_REC_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const VALID_REC_STATUSES = new Set<CoachRecommendationStatus>(['active', 'completed', 'dismissed']);
const VALID_CATEGORIES = new Set<ActivityCategory>(['transportation', 'food', 'electricity']);

export async function loadReductionGoal(uid: string): Promise<ReductionGoal | null> {
  const path = `users/${uid}/goals/reduction`;
  try {
    const ref = doc(db, 'users', uid, 'goals', 'reduction');
    const snap = await retryOnOffline(() => getDoc(ref));
    if (!snap.exists()) return null;
    const d = snap.data();
    const targetMonthlyKg = Number(d.targetMonthlyKg);
    const baselineMonthlyKg = Number(d.baselineMonthlyKg);
    if (!Number.isFinite(targetMonthlyKg) || targetMonthlyKg <= 0) return null;
    const updatedAt =
      d.updatedAt && typeof d.updatedAt.toDate === 'function'
        ? d.updatedAt.toDate().toISOString()
        : undefined;
    return {
      targetMonthlyKg: round2(targetMonthlyKg),
      baselineMonthlyKg: Number.isFinite(baselineMonthlyKg) && baselineMonthlyKg >= 0 ? round2(baselineMonthlyKg) : 0,
      ...(typeof d.note === 'string' && d.note.length > 0 ? { note: d.note.slice(0, 120) } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function saveReductionGoal(uid: string, goal: ReductionGoal): Promise<ReductionGoal> {
  const path = `users/${uid}/goals/reduction`;
  const ref = doc(db, 'users', uid, 'goals', 'reduction');
  const cleanTarget = round2(Math.max(1, Math.min(10000, goal.targetMonthlyKg)));
  const cleanBaseline = round2(Math.max(0, Math.min(100000, goal.baselineMonthlyKg)));
  const cleanNote = typeof goal.note === 'string' ? goal.note.trim().slice(0, 120) : '';

  try {
    const snap = await retryOnOffline(() => getDoc(ref));
    if (snap.exists()) {
      const payload: Record<string, unknown> = {
        targetMonthlyKg: cleanTarget,
        baselineMonthlyKg: cleanBaseline,
        updatedAt: serverTimestamp(),
      };
      if (cleanNote.length > 0) {
        payload.note = cleanNote;
      } else {
        payload.note = deleteField();
      }
      await updateDoc(ref, payload);
    } else {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        targetMonthlyKg: cleanTarget,
        baselineMonthlyKg: cleanBaseline,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanNote.length > 0) {
        payload.note = cleanNote;
      }
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    targetMonthlyKg: cleanTarget,
    baselineMonthlyKg: cleanBaseline,
    ...(cleanNote.length > 0 ? { note: cleanNote } : {}),
    updatedAt: new Date().toISOString(),
  };
}

export function subscribeCoachRecommendations(
  uid: string,
  onData: (states: Record<string, CoachRecommendationState>) => void,
  onError: (err: Error) => void,
): () => void {
  const path = `users/${uid}/coachRecommendations`;
  const q = query(
    collection(db, 'users', uid, 'coachRecommendations'),
    where('ownerId', '==', uid),
    limit(100),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, CoachRecommendationState> = {};
      for (const d of snapshot.docs) {
        const data = d.data();
        const recId = typeof data.recommendationId === 'string' ? data.recommendationId : d.id;
        if (!VALID_REC_ID_RE.test(recId)) continue;
        const status = VALID_REC_STATUSES.has(data.status) ? (data.status as CoachRecommendationStatus) : 'active';
        const category = VALID_CATEGORIES.has(data.category) ? (data.category as ActivityCategory) : 'transportation';
        const estimatedSavingKg =
          typeof data.estimatedSavingKg === 'number' && Number.isFinite(data.estimatedSavingKg)
            ? round2(Math.max(0, Math.min(10000, data.estimatedSavingKg)))
            : 0;
        const updatedAt =
          data.updatedAt && typeof data.updatedAt.toDate === 'function'
            ? data.updatedAt.toDate().toISOString()
            : undefined;
        map[recId] = {
          recommendationId: recId,
          status,
          category,
          estimatedSavingKg,
          ...(updatedAt ? { updatedAt } : {}),
        };
      }
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveCoachRecommendationState(
  uid: string,
  state: Omit<CoachRecommendationState, 'updatedAt'>,
): Promise<void> {
  if (!VALID_REC_ID_RE.test(state.recommendationId)) {
    throw new Error('Invalid recommendation identifier.');
  }
  const path = `users/${uid}/coachRecommendations/${state.recommendationId}`;
  const ref = doc(db, 'users', uid, 'coachRecommendations', state.recommendationId);
  const cleanSaving = round2(Math.max(0, Math.min(10000, state.estimatedSavingKg)));

  try {
    const snap = await retryOnOffline(() => getDoc(ref));
    if (snap.exists()) {
      await updateDoc(ref, {
        status: state.status,
        category: state.category,
        estimatedSavingKg: cleanSaving,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        recommendationId: state.recommendationId,
        status: state.status,
        category: state.category,
        estimatedSavingKg: cleanSaving,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCoachRecommendationState(
  uid: string,
  recommendationId: string,
): Promise<void> {
  if (!VALID_REC_ID_RE.test(recommendationId)) {
    throw new Error('Invalid recommendation identifier.');
  }
  const path = `users/${uid}/coachRecommendations/${recommendationId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'coachRecommendations', recommendationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
