import { useEffect, useMemo, useState } from 'react';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { TrackActivityView } from './components/TrackActivityView';
import { AnalyticsView } from './components/AnalyticsView';
import { CoachView } from './components/CoachView';
import { BudgetView } from './components/BudgetView';
import { AchievementsView } from './components/AchievementsView';
import { SettingsView } from './components/SettingsView';
import { AuthScreen } from './components/AuthScreen';
import { VerifyEmailScreen } from './components/VerifyEmailScreen';
import { OnboardingView } from './components/OnboardingView';
import { WorkspaceSkeleton } from './components/Skeletons';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useToast } from './components/Toast';
import { useAuth } from './context/AuthContext';
import { DEFAULT_BUDGET, DEFAULT_SETTINGS, generateSeedActivities } from './data/seedActivities';
import {
  addUserActivity,
  clearAllUserActivities,
  completeUserOnboarding,
  deleteCoachRecommendationState,
  deleteUserActivity,
  ensureUserWorkspace,
  loadReductionGoal,
  removeUserPhotoURL,
  saveCoachRecommendationState,
  saveReductionGoal,
  saveUserBudget,
  saveUserPhotoURL,
  saveUserProfile,
  subscribeCoachRecommendations,
  subscribeUserActivities,
} from './services/firestoreRepository';
import { formatFirestoreErrorMessage } from './services/firebase';
import {
  deleteOwnedStorageAvatar,
  uploadUserAvatar,
} from './services/profilePhotoService';
import type {
  ActivityEntry,
  CarbonBudget,
  CoachRecommendation,
  CoachRecommendationState,
  NavSection,
  ReductionGoal,
  TransportMode,
  UserSettings,
} from './types/ecotrack';
import {
  buildDailySeries,
  calculateLoggingStreak,
  evaluateAchievements,
  filterActivitiesByMode,
  generateRecommendations,
  summarizeActivities,
} from './utils/carbon';
import {
  analyzePersonalFootprint,
  estimateTotalActiveSavings,
  evaluateReductionGoal,
  generateCoachRecommendations,
} from './utils/coach';
import { shouldShowOnboarding } from './utils/onboarding';

const PROTECTED_SECTIONS = new Set<NavSection>([
  'track',
  'coach',
  'budget',
  'settings',
]);

export default function App() {
  const {
    user,
    authReady,
    authBusy,
    authError,
    linkedProviders,
    signInWithGoogle,
    loginWithEmail,
    registerWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshVerificationStatus,
    linkGoogleAccount,
    linkEmailPassword,
    signOutUser,
    clearAuthError,
  } = useAuth();
  const { showToast } = useToast();

  const demoActivities = useMemo(() => generateSeedActivities(new Date()), []);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [demoPreviewMode, setDemoPreviewMode] = useState(false);

  const [personalActivities, setPersonalActivities] = useState<ActivityEntry[]>([]);
  const [budget, setBudget] = useState<CarbonBudget>(DEFAULT_BUDGET);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);

  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [workspaceRetryTick, setWorkspaceRetryTick] = useState(0);

  // Smart Carbon Reduction Coach state (strictly isolated to verified personal user)
  const [reductionGoal, setReductionGoal] = useState<ReductionGoal | null>(null);
  const [coachRecStates, setCoachRecStates] = useState<Record<string, CoachRecommendationState>>({});
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachRetryTick, setCoachRetryTick] = useState(0);

  // Confirmation dialogs
  const [pendingDelete, setPendingDelete] = useState<ActivityEntry | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [clearBusy, setClearBusy] = useState(false);

  const isVerifiedUser = Boolean(user && user.emailVerified);

  // Only attach Firestore workspace & listeners once user exists AND email is verified
  // (firestore.rules enforces request.auth.token.email_verified == true)
  useEffect(() => {
    if (!authReady) return;

    if (!user || !user.emailVerified) {
      setPersonalActivities([]);
      setBudget(DEFAULT_BUDGET);
      setSettings(DEFAULT_SETTINGS);
      setWorkspaceError(null);
      setWorkspaceLoading(false);
      return;
    }

    setDemoPreviewMode(false);
    setWorkspaceLoading(true);
    setWorkspaceError(null);

    let cancelled = false;
    let unsubscribeActivities: (() => void) | null = null;

    void (async () => {
      try {
        const loaded = await ensureUserWorkspace(user);
        if (cancelled) return;
        setSettings(loaded.settings);
        setBudget(loaded.budget);

        unsubscribeActivities = subscribeUserActivities(
          user.uid,
          (items) => {
            if (!cancelled) {
              setPersonalActivities(items);
              setWorkspaceLoading(false);
            }
          },
          (err) => {
            if (!cancelled) {
              setWorkspaceError(formatFirestoreErrorMessage(err));
              setWorkspaceLoading(false);
            }
          },
        );
      } catch (err) {
        if (!cancelled) {
          setWorkspaceError(formatFirestoreErrorMessage(err));
          setWorkspaceLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (unsubscribeActivities) unsubscribeActivities();
    };
  }, [authReady, user?.uid, user?.emailVerified, workspaceRetryTick]);

  // Load Coach reduction goal and subscribe to recommendation statuses separately
  useEffect(() => {
    if (!authReady) return;

    if (!user || !user.emailVerified) {
      setReductionGoal(null);
      setCoachRecStates({});
      setCoachError(null);
      setCoachLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribeCoach: (() => void) | null = null;
    setCoachLoading(true);
    setCoachError(null);

    void (async () => {
      try {
        const goal = await loadReductionGoal(user.uid);
        if (cancelled) return;
        setReductionGoal(goal);

        unsubscribeCoach = subscribeCoachRecommendations(
          user.uid,
          (states) => {
            if (!cancelled) {
              setCoachRecStates(states);
              setCoachLoading(false);
            }
          },
          (err) => {
            if (!cancelled) {
              setCoachError(formatFirestoreErrorMessage(err));
              setCoachLoading(false);
            }
          },
        );
      } catch (err) {
        if (!cancelled) {
          setCoachError(formatFirestoreErrorMessage(err));
          setCoachLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (unsubscribeCoach) unsubscribeCoach();
    };
  }, [authReady, user?.uid, user?.emailVerified, coachRetryTick]);

  const effectiveMode = isVerifiedUser ? settings.dataMode : 'demo';

  const visibleActivities = useMemo(
    () => filterActivitiesByMode(demoActivities, personalActivities, effectiveMode),
    [demoActivities, personalActivities, effectiveMode],
  );

  const summary = useMemo(() => summarizeActivities(visibleActivities), [visibleActivities]);

  const dailySeries14 = useMemo(() => buildDailySeries(visibleActivities, 14), [visibleActivities]);

  const streakDays = useMemo(() => calculateLoggingStreak(visibleActivities), [visibleActivities]);

  const achievements = useMemo(
    () => evaluateAchievements(visibleActivities, budget, summary),
    [visibleActivities, budget, summary],
  );

  const recommendations = useMemo(
    () => generateRecommendations(summary, budget),
    [summary, budget],
  );

  // Coach analysis MUST use ONLY real personalActivities (never demoActivities / visibleActivities)
  const personalAnalysis = useMemo(
    () => analyzePersonalFootprint(personalActivities),
    [personalActivities],
  );

  const coachRecommendations = useMemo(
    () => generateCoachRecommendations(personalAnalysis, settings, coachRecStates),
    [personalAnalysis, settings, coachRecStates],
  );

  const coachEstimatedSavingKg = useMemo(
    () => estimateTotalActiveSavings(coachRecommendations),
    [coachRecommendations],
  );

  const coachGoalProgress = useMemo(
    () => evaluateReductionGoal(personalAnalysis, reductionGoal, budget.monthlyTargetKg),
    [personalAnalysis, reductionGoal, budget.monthlyTargetKg],
  );

  const coachTopRecommendation = useMemo(
    () => coachRecommendations.find((r) => r.status === 'active') ?? null,
    [coachRecommendations],
  );

  const handleNavigate = (section: NavSection) => {
    if (!isVerifiedUser && PROTECTED_SECTIONS.has(section)) {
      setDemoPreviewMode(false);
      clearAuthError();
      return;
    }
    setActiveSection(section);
  };

  const handleAddActivity = async (draft: Omit<ActivityEntry, 'id' | 'createdAt' | 'isDemo'>) => {
    if (!user || !user.emailVerified) {
      setDemoPreviewMode(false);
      throw new Error('Please sign in with a verified account to save activities.');
    }
    await addUserActivity(user.uid, draft, personalActivities, budget);
    if (settings.dataMode === 'demo') {
      const nextSettings: UserSettings = { ...settings, dataMode: 'combined' };
      setSettings(nextSettings);
      await saveUserProfile(user.uid, nextSettings);
    }
    showToast(`Saved ${draft.label} (${draft.co2Kg.toFixed(2)} kg CO₂e).`, 'success');
  };

  const handleConfirmDeleteActivity = async () => {
    if (!user || !pendingDelete) return;
    setDeleteBusy(true);
    try {
      await deleteUserActivity(user.uid, pendingDelete, personalActivities, budget);
      showToast(`Deleted "${pendingDelete.label}".`, 'info');
      setPendingDelete(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete activity.';
      setWorkspaceError(msg);
      showToast(msg, 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSaveBudget = async (next: CarbonBudget) => {
    if (!user || !user.emailVerified) {
      setDemoPreviewMode(false);
      return;
    }
    const previous = budget;
    setBudget(next);
    try {
      await saveUserBudget(user.uid, next, personalActivities);
      showToast('Carbon budget targets saved.', 'success');
    } catch (err) {
      setBudget(previous);
      const msg = err instanceof Error ? err.message : 'Unable to save carbon budget.';
      setWorkspaceError(msg);
      showToast(msg, 'error');
    }
  };

  const handleUpdateSettings = async (next: UserSettings) => {
    if (!user || !user.emailVerified) {
      setDemoPreviewMode(false);
      return;
    }
    setSettings(next);
    await saveUserProfile(user.uid, next);
  };

  const handleSaveReductionGoal = async (targetMonthlyKg: number, note?: string) => {
    if (!user || !user.emailVerified) {
      setDemoPreviewMode(false);
      throw new Error('Please sign in with a verified account to save a reduction goal.');
    }
    const baseline =
      personalAnalysis.recentPeriodKg > 0
        ? Math.max(personalAnalysis.recentPeriodKg, reductionGoal?.baselineMonthlyKg ?? 0)
        : reductionGoal?.baselineMonthlyKg ?? budget.monthlyTargetKg;

    const saved = await saveReductionGoal(user.uid, {
      targetMonthlyKg,
      baselineMonthlyKg: baseline,
      ...(note ? { note } : {}),
    });
    setReductionGoal(saved);
    showToast(`Reduction target updated to ${saved.targetMonthlyKg.toFixed(1)} kg/month.`, 'success');
  };

  const handleUpdateCoachStatus = async (
    rec: CoachRecommendation,
    status: 'completed' | 'dismissed',
  ) => {
    if (!user || !user.emailVerified) {
      setDemoPreviewMode(false);
      throw new Error('Please sign in with a verified account to update recommendations.');
    }
    await saveCoachRecommendationState(user.uid, {
      recommendationId: rec.id,
      status,
      category: rec.category,
      estimatedSavingKg: rec.estimatedMonthlySavingKg,
    });
    showToast(
      status === 'completed'
        ? `Marked "${rec.title}" as completed.`
        : `Dismissed "${rec.title}".`,
      status === 'completed' ? 'success' : 'info',
    );
  };

  const handleRestoreCoachRecommendation = async (rec: CoachRecommendation) => {
    if (!user || !user.emailVerified) {
      setDemoPreviewMode(false);
      throw new Error('Please sign in with a verified account to restore recommendations.');
    }
    await deleteCoachRecommendationState(user.uid, rec.id);
    showToast(`Restored "${rec.title}" to active.`, 'info');
  };

  const handleCompleteOnboarding = async (payload: {
    displayName: string;
    country: string;
    householdSize: number;
    preferredTransport: TransportMode;
    budget: CarbonBudget;
  }) => {
    if (!user || !user.emailVerified) {
      throw new Error('Please sign in with a verified account to complete onboarding.');
    }
    await completeUserOnboarding(user.uid, payload, personalActivities);
    setSettings((prev) => ({
      ...prev,
      displayName: payload.displayName,
      country: payload.country,
      householdSize: payload.householdSize,
      preferredTransport: payload.preferredTransport,
      dataMode: 'personal',
      onboardingCompleted: true,
    }));
    setBudget(payload.budget);
    setActiveSection('dashboard');
    showToast(`Welcome to EcoTrack, ${payload.displayName.split(' ')[0]}!`, 'success');
  };

  const handleUploadPhoto = async (file: File, onProgress: (pct: number) => void) => {
    if (!user || !user.emailVerified) {
      throw new Error('Please sign in with a verified account to upload a profile photo.');
    }
    const { downloadURL } = await uploadUserAvatar(user.uid, file, onProgress);
    await saveUserPhotoURL(user.uid, downloadURL);
    setSettings((prev) => ({ ...prev, photoURL: downloadURL }));
  };

  const handleRemovePhoto = async () => {
    if (!user || !user.emailVerified) {
      throw new Error('Please sign in with a verified account to remove your profile photo.');
    }
    await deleteOwnedStorageAvatar(user.uid, settings.photoURL);
    await removeUserPhotoURL(user.uid);
    setSettings((prev) => {
      const next = { ...prev };
      delete next.photoURL;
      return next;
    });
  };

  const handleConfirmClearData = async () => {
    if (!user) return;
    setClearBusy(true);
    try {
      await clearAllUserActivities(user.uid);
      showToast('Cleared all personal cloud activities.', 'info');
      setClearConfirmOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to clear personal entries.';
      setWorkspaceError(msg);
      showToast(msg, 'error');
    } finally {
      setClearBusy(false);
    }
  };

  const handleSwitchToPersonal = async () => {
    if (!user || !user.emailVerified) {
      setDemoPreviewMode(false);
      return;
    }
    const next: UserSettings = { ...settings, dataMode: 'personal' };
    setSettings(next);
    try {
      await saveUserProfile(user.uid, next);
      showToast('Switched to personal entries only.', 'info');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to update view preference.');
    }
  };

  // Boot skeleton
  if (!authReady) {
    return <WorkspaceSkeleton />;
  }

  // Signed in via email/password but email not yet verified
  if (user && !user.emailVerified) {
    return (
      <VerifyEmailScreen
        email={user.email || 'your email address'}
        busy={authBusy}
        onResend={resendVerificationEmail}
        onCheckVerified={refreshVerificationStatus}
        onSignOut={() => void signOutUser()}
      />
    );
  }

  // Unauthenticated gate (shows AuthScreen unless user explores read-only demo)
  if (!user && !demoPreviewMode) {
    return (
      <AuthScreen
        busy={authBusy}
        error={authError}
        onClearError={clearAuthError}
        onSignInGoogle={signInWithGoogle}
        onLoginEmail={loginWithEmail}
        onRegisterEmail={registerWithEmail}
        onSendPasswordReset={sendPasswordReset}
        onEnterDemoPreview={() => {
          setActiveSection('dashboard');
          setDemoPreviewMode(true);
        }}
      />
    );
  }

  // Initial Firestore workspace skeleton
  if (isVerifiedUser && workspaceLoading) {
    return <WorkspaceSkeleton />;
  }

  // First-time user onboarding wizard (skipped for returning users who completed it)
  if (
    isVerifiedUser &&
    !workspaceError &&
    shouldShowOnboarding(settings.onboardingCompleted, personalActivities.length)
  ) {
    return (
      <OnboardingView
        initialSettings={settings}
        initialBudget={budget}
        onComplete={handleCompleteOnboarding}
        onSignOut={() => void signOutUser()}
      />
    );
  }

  return (
    <>
      <Layout
        activeSection={activeSection}
        onNavigate={handleNavigate}
        settings={settings}
        dataMode={effectiveMode}
        personalCount={personalActivities.length}
        isAuthenticated={isVerifiedUser}
        userPhotoUrl={user?.photoURL}
        authBusy={authBusy}
        onSignIn={() => {
          setDemoPreviewMode(false);
          clearAuthError();
        }}
        onSignOut={() => void signOutUser()}
        onQuickLog={() => handleNavigate('track')}
      >
        {workspaceError && (
          <div
            role="alert"
            className="mb-5 px-4 py-3 rounded-2xl bg-[#FEF2F2] dark:bg-[#2A1414] border border-[#FECACA] dark:border-[#7F1D1D] text-[13px] text-[#B91C1C] dark:text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="flex-1 min-w-[200px]">{workspaceError}</span>
            <div className="flex items-center gap-3 shrink-0">
              {isVerifiedUser && (
                <button
                  type="button"
                  onClick={() => setWorkspaceRetryTick((n) => n + 1)}
                  className="px-3 py-1 rounded-lg bg-[#B91C1C] text-white font-semibold hover:bg-[#991B1B] transition-colors"
                >
                  Retry
                </button>
              )}
              <button
                type="button"
                onClick={() => setWorkspaceError(null)}
                className="font-semibold hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div key={activeSection} className="animate-page-enter">
          {activeSection === 'dashboard' && (
            <DashboardView
              displayName={isVerifiedUser ? settings.displayName : 'there'}
              country={isVerifiedUser ? settings.country : undefined}
              preferredTransport={isVerifiedUser ? settings.preferredTransport : undefined}
              summary={summary}
              budget={budget}
              dailySeries={dailySeries14}
              recentActivities={visibleActivities}
              recommendations={recommendations}
              dataMode={effectiveMode}
              isAuthenticated={isVerifiedUser}
              coachAnalysis={personalAnalysis}
              coachTopRecommendation={coachTopRecommendation}
              coachEstimatedSavingKg={coachEstimatedSavingKg}
              coachGoalProgress={coachGoalProgress}
              onNavigate={handleNavigate}
              onRequestDeleteActivity={(entry) => setPendingDelete(entry)}
              onSwitchToPersonal={() => void handleSwitchToPersonal()}
            />
          )}

          {activeSection === 'track' && isVerifiedUser && (
            <TrackActivityView
              settings={settings}
              onAddActivity={handleAddActivity}
              onViewDashboard={() => setActiveSection('dashboard')}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView
              activities={visibleActivities}
              onRequestDeleteActivity={(entry) => setPendingDelete(entry)}
              onLogActivity={() => handleNavigate('track')}
            />
          )}

          {activeSection === 'coach' && isVerifiedUser && (
            <CoachView
              loading={coachLoading}
              error={coachError}
              onRetry={() => setCoachRetryTick((n) => n + 1)}
              analysis={personalAnalysis}
              recommendations={coachRecommendations}
              estimatedActiveSavingKg={coachEstimatedSavingKg}
              goal={reductionGoal}
              goalProgress={coachGoalProgress}
              fallbackMonthlyTargetKg={budget.monthlyTargetKg}
              onSaveGoal={handleSaveReductionGoal}
              onMarkCompleted={(rec) => handleUpdateCoachStatus(rec, 'completed')}
              onDismiss={(rec) => handleUpdateCoachStatus(rec, 'dismissed')}
              onRestore={handleRestoreCoachRecommendation}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'budget' && isVerifiedUser && (
            <BudgetView
              budget={budget}
              summary={summary}
              gridProfile={settings.gridProfile}
              onSaveBudget={(next) => void handleSaveBudget(next)}
            />
          )}

          {activeSection === 'achievements' && (
            <AchievementsView
              achievements={achievements}
              streakDays={streakDays}
              activityCount={visibleActivities.length}
            />
          )}

          {activeSection === 'settings' && isVerifiedUser && user && (
            <SettingsView
              userId={user.uid}
              settings={settings}
              personalActivities={personalActivities}
              isAuthenticated={isVerifiedUser}
              userEmail={user.email || settings.email}
              emailVerified={Boolean(user.emailVerified)}
              linkedProviders={linkedProviders}
              authBusy={authBusy}
              onUpdateSettings={handleUpdateSettings}
              onUploadPhoto={handleUploadPhoto}
              onRemovePhoto={handleRemovePhoto}
              onRequestClearData={() => setClearConfirmOpen(true)}
              onLinkGoogle={linkGoogleAccount}
              onLinkEmailPassword={linkEmailPassword}
              onSendPasswordReset={sendPasswordReset}
              onSignOut={() => void signOutUser()}
            />
          )}
        </div>
      </Layout>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete activity?"
        description={
          pendingDelete
            ? `This will permanently remove "${pendingDelete.label}" (${pendingDelete.co2Kg.toFixed(2)} kg CO₂e on ${pendingDelete.date}) from Cloud Firestore.`
            : ''
        }
        confirmLabel="Delete entry"
        destructive
        busy={deleteBusy}
        onConfirm={() => void handleConfirmDeleteActivity()}
        onCancel={() => !deleteBusy && setPendingDelete(null)}
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear all personal activities?"
        description="This permanently deletes every personal activity saved in your Cloud Firestore account. Preloaded demo preview records are not affected."
        confirmLabel="Delete all entries"
        destructive
        busy={clearBusy}
        onConfirm={() => void handleConfirmClearData()}
        onCancel={() => !clearBusy && setClearConfirmOpen(false)}
      />
    </>
  );
}
