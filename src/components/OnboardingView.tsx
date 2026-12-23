import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Bus,
  Car,
  Check,
  Footprints,
  Globe,
  Leaf,
  Loader2,
  LogOut,
  Minus,
  Moon,
  Plus,
  Sun,
  Target,
  TrainFront,
  TrendingDown,
  Users,
  Utensils,
  Zap,
} from 'lucide-react';
import type { CarbonBudget, TransportMode, UserSettings } from '../types/ecotrack';
import { useTheme } from '../context/ThemeContext';
import {
  COUNTRY_OPTIONS,
  TARGET_PRESETS,
  TRANSPORT_MODE_OPTIONS,
  buildBudgetFromMonthlyTarget,
  validateGoalsStep,
  validateProfileStep,
  type OnboardingValidationErrors,
} from '../utils/onboarding';

interface OnboardingViewProps {
  initialSettings: UserSettings;
  initialBudget: CarbonBudget;
  onComplete: (payload: {
    displayName: string;
    country: string;
    householdSize: number;
    preferredTransport: TransportMode;
    budget: CarbonBudget;
  }) => Promise<void>;
  onSignOut: () => void;
}

const STEPS = [
  { number: 1, label: 'Welcome' },
  { number: 2, label: 'Profile' },
  { number: 3, label: 'Goals' },
] as const;

const TRANSPORT_ICONS: Record<TransportMode, typeof Car> = {
  walking: Footprints,
  bike: Bike,
  train: TrainFront,
  bus: Bus,
  car: Car,
};

export function OnboardingView({
  initialSettings,
  initialBudget,
  onComplete,
  onSignOut,
}: OnboardingViewProps) {
  const { theme, toggleTheme } = useTheme();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(
    initialSettings.displayName === 'EcoTrack User' ? '' : initialSettings.displayName,
  );
  const [country, setCountry] = useState(initialSettings.country || '');
  const [householdSize, setHouseholdSize] = useState<string>(
    String(Math.max(1, Math.min(20, Math.round(initialSettings.householdSize || 1)))),
  );
  const [preferredTransport, setPreferredTransport] = useState<TransportMode | ''>(
    initialSettings.preferredTransport || '',
  );
  const [monthlyTargetKg, setMonthlyTargetKg] = useState<string>(
    String(Math.round(initialBudget.monthlyTargetKg || 240)),
  );

  const [errors, setErrors] = useState<OnboardingValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parsedTarget = Number(monthlyTargetKg);
  const previewBudget = useMemo(
    () =>
      buildBudgetFromMonthlyTarget(
        Number.isFinite(parsedTarget) && parsedTarget >= 10 && parsedTarget <= 10000
          ? parsedTarget
          : 240,
      ),
    [parsedTarget],
  );

  const progressPct = step === 1 ? 33 : step === 2 ? 66 : 100;

  const handleNextFromProfile = () => {
    const nextErrors = validateProfileStep({ displayName, country, householdSize });
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length === 0) {
      setStep(3);
    }
  };

  const handleAdjustHousehold = (delta: number) => {
    const current = Number(householdSize);
    const safeCurrent = Number.isFinite(current) && current >= 1 ? Math.round(current) : 1;
    const next = Math.max(1, Math.min(20, safeCurrent + delta));
    setHouseholdSize(String(next));
    if (errors.householdSize) {
      setErrors((prev) => ({ ...prev, householdSize: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const profileErrors = validateProfileStep({ displayName, country, householdSize });
    if (Object.keys(profileErrors).length > 0) {
      setErrors(profileErrors);
      setStep(2);
      return;
    }

    const goalErrors = validateGoalsStep({ preferredTransport, monthlyTargetKg });
    if (Object.keys(goalErrors).length > 0) {
      setErrors(goalErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSaving(true);
    try {
      await onComplete({
        displayName: displayName.trim(),
        country: country.trim(),
        householdSize: Math.round(Number(householdSize)),
        preferredTransport: preferredTransport as TransportMode,
        budget: buildBudgetFromMonthlyTarget(Number(monthlyTargetKg)),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not save your preferences right now. Please try again.';
      setSubmitError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F6] dark:bg-[#0A1410] text-[#102018] dark:text-[#EDF4EF] flex flex-col">
      {/* Top Bar */}
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#123D2A] text-[#C6F36B] flex items-center justify-center shrink-0">
            <Leaf className="w-5 h-5" />
          </div>
          <span className="font-display font-semibold text-[16px] tracking-tight text-[#102018] dark:text-[#EDF4EF]">
            EcoTrack
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 rounded-xl border border-[#DCE4DC] dark:border-[#23372B] bg-white dark:bg-[#111E17] text-[#4A5D51] dark:text-[#A4B8AA] hover:text-[#123D2A] dark:hover:text-[#C6F36B] flex items-center justify-center transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            disabled={saving}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#DCE4DC] dark:border-[#23372B] bg-white dark:bg-[#111E17] text-[12px] font-medium text-[#4A5D51] dark:text-[#A4B8AA] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] transition-colors disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      {/* Main Wizard Container */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-4 sm:py-8 flex flex-col justify-center">
        {/* Progress Header */}
        <div className="mb-6 space-y-3" aria-label="Onboarding progress">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#5A6D60] dark:text-[#9AB0A1]">
            <span>Step {step} of 3</span>
            <div className="flex items-center gap-3 sm:gap-5">
              {STEPS.map((item) => {
                const active = item.number === step;
                const done = item.number < step;
                return (
                  <span
                    key={item.number}
                    className={`inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'text-[#123D2A] dark:text-[#C6F36B] font-semibold'
                        : done
                          ? 'text-[#2E7D4A] dark:text-[#7FC49A]'
                          : 'text-[#849589] dark:text-[#5B7062]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-mono ${
                        active
                          ? 'bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318]'
                          : done
                            ? 'bg-[#4CAF70]/20 text-[#123D2A] dark:text-[#C6F36B]'
                            : 'bg-[#E5ECE6] dark:bg-[#1B2C22] text-[#66776B] dark:text-[#7A9182]'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3" /> : item.number}
                    </span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </span>
                );
              })}
            </div>
          </div>
          <div
            className="h-1.5 w-full rounded-full bg-[#E3EBE4] dark:bg-[#1D3025] overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Onboarding step ${step} of 3`}
          >
            <div
              className="h-full rounded-full bg-[#123D2A] dark:bg-[#C6F36B] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Wizard Card */}
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-3xl overflow-hidden shadow-[0_12px_40px_rgba(18,61,42,0.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.28)]">
          {/* STEP 1: Welcome */}
          {step === 1 && (
            <div className="p-6 sm:p-10 space-y-8 animate-page-enter">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#123D2A] text-[#C6F36B] flex items-center justify-center">
                  <Leaf className="w-6 h-6" />
                </div>
                <div className="space-y-2.5">
                  <h1 className="font-display text-[28px] sm:text-[34px] font-semibold tracking-tight leading-tight text-[#102018] dark:text-[#EDF4EF]">
                    Welcome to EcoTrack
                  </h1>
                  <p className="text-[15px] leading-relaxed text-[#4A5D51] dark:text-[#A4B8AA] max-w-xl">
                    Understanding your everyday carbon footprint is the simplest way to lower it.
                    In two quick steps, we will personalize your dashboard and set a realistic
                    monthly CO₂e target tailored to your lifestyle.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-2xl bg-[#F7F9F6] dark:bg-[#0E1913] border border-[#E4ECE5] dark:border-[#1E3126] space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center">
                    <Car className="w-4 h-4" />
                  </div>
                  <h2 className="text-[14px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                    Track daily impact
                  </h2>
                  <p className="text-[12.5px] leading-relaxed text-[#5A6D60] dark:text-[#96ACA0]">
                    Log commuting, meals, and electricity usage in seconds with automatic CO₂e math.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F7F9F6] dark:bg-[#0E1913] border border-[#E4ECE5] dark:border-[#1E3126] space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center">
                    <Target className="w-4 h-4" />
                  </div>
                  <h2 className="text-[14px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                    Stay within target
                  </h2>
                  <p className="text-[12.5px] leading-relaxed text-[#5A6D60] dark:text-[#96ACA0]">
                    Follow a clear monthly carbon budget with live progress and daily pace checks.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F7F9F6] dark:bg-[#0E1913] border border-[#E4ECE5] dark:border-[#1E3126] space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF5EF] dark:bg-[#183024] text-[#123D2A] dark:text-[#C6F36B] flex items-center justify-center">
                    <TrendingDown className="w-4 h-4" />
                  </div>
                  <h2 className="text-[14px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                    See real progress
                  </h2>
                  <p className="text-[12.5px] leading-relaxed text-[#5A6D60] dark:text-[#96ACA0]">
                     Spot your largest emission sources and get practical ways to cut back each month.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E8EEE9] dark:border-[#1E3126]">
                <p className="text-[12.5px] text-[#66776B] dark:text-[#8CA092]">
                  Takes less than a minute · You can update these anytime in Settings.
                </p>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[14px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors shrink-0"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Profile Preferences */}
          {step === 2 && (
            <div className="p-6 sm:p-10 space-y-6 animate-page-enter">
              <div className="space-y-1.5">
                <h1 className="font-display text-[24px] sm:text-[28px] font-semibold tracking-tight text-[#102018] dark:text-[#EDF4EF]">
                  Tell us about yourself
                </h1>
                <p className="text-[14px] text-[#5A6D60] dark:text-[#9AB0A1]">
                  We use these details to personalize your dashboard and household context.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="onboarding-name"
                    className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5"
                  >
                    Display name
                  </label>
                  <input
                    id="onboarding-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    placeholder="e.g. Maya Patel"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (errors.displayName) {
                        setErrors((prev) => ({ ...prev, displayName: undefined }));
                      }
                    }}
                    className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF] placeholder:text-[#8E9F93] dark:placeholder:text-[#586D5F] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/40 ${
                      errors.displayName
                        ? 'border-[#DC2626] dark:border-[#F87171]'
                        : 'border-[#CBD6CE] dark:border-[#2B4335]'
                    }`}
                  />
                  {errors.displayName && (
                    <p role="alert" className="mt-1.5 text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">
                      {errors.displayName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="onboarding-country"
                      className="flex items-center gap-1.5 text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#4CAF70]" aria-hidden="true" />
                      <span>Country</span>
                    </label>
                    <select
                      id="onboarding-country"
                      value={country}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        if (errors.country) {
                          setErrors((prev) => ({ ...prev, country: undefined }));
                        }
                      }}
                      className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/40 ${
                        errors.country
                          ? 'border-[#DC2626] dark:border-[#F87171]'
                          : 'border-[#CBD6CE] dark:border-[#2B4335]'
                      }`}
                    >
                      <option value="">Select your country</option>
                      {COUNTRY_OPTIONS.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                    {errors.country && (
                      <p role="alert" className="mt-1.5 text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">
                        {errors.country}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="onboarding-household"
                      className="flex items-center gap-1.5 text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5"
                    >
                      <Users className="w-3.5 h-3.5 text-[#4CAF70]" aria-hidden="true" />
                      <span>Household size</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdjustHousehold(-1)}
                        aria-label="Decrease household size"
                        className="w-11 h-11 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-[#F7F9F6] dark:bg-[#0E1913] hover:bg-[#EAF1EB] dark:hover:bg-[#17291F] flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        id="onboarding-household"
                        type="number"
                        min={1}
                        max={20}
                        step={1}
                        value={householdSize}
                        onChange={(e) => {
                          setHouseholdSize(e.target.value);
                          if (errors.householdSize) {
                            setErrors((prev) => ({ ...prev, householdSize: undefined }));
                          }
                        }}
                        className={`w-full h-11 px-3 rounded-xl border bg-white dark:bg-[#0E1913] text-center font-mono tabular-nums text-[15px] font-medium text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/40 ${
                          errors.householdSize
                            ? 'border-[#DC2626] dark:border-[#F87171]'
                            : 'border-[#CBD6CE] dark:border-[#2B4335]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => handleAdjustHousehold(1)}
                        aria-label="Increase household size"
                        className="w-11 h-11 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-[#F7F9F6] dark:bg-[#0E1913] hover:bg-[#EAF1EB] dark:hover:bg-[#17291F] flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    {errors.householdSize ? (
                      <p role="alert" className="mt-1.5 text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">
                        {errors.householdSize}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[12px] text-[#66776B] dark:text-[#8CA092]">
                        Number of people sharing your home (1–20).
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8EEE9] dark:border-[#1E3126] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setErrors({});
                    setStep(1);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF] hover:bg-[#F3F6F3] dark:hover:bg-[#16271E] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextFromProfile}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Preferred Transport & Monthly Target */}
          {step === 3 && (
            <form onSubmit={handleSubmit} className="p-6 sm:p-10 space-y-6 animate-page-enter">
              <div className="space-y-1.5">
                <h1 className="font-display text-[24px] sm:text-[28px] font-semibold tracking-tight text-[#102018] dark:text-[#EDF4EF]">
                  Set your commute & target
                </h1>
                <p className="text-[14px] text-[#5A6D60] dark:text-[#9AB0A1]">
                  Pick your main way of getting around and your monthly CO₂e goal.
                </p>
              </div>

              {/* Preferred Transportation */}
              <div className="space-y-2.5">
                <span className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF]">
                  Preferred transportation
                </span>
                <div
                  role="radiogroup"
                  aria-label="Preferred transportation"
                  className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                >
                  {TRANSPORT_MODE_OPTIONS.map((opt) => {
                    const Icon = TRANSPORT_ICONS[opt.value];
                    const selected = preferredTransport === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setPreferredTransport(opt.value);
                          if (errors.preferredTransport) {
                            setErrors((prev) => ({ ...prev, preferredTransport: undefined }));
                          }
                        }}
                        className={`text-left p-3.5 rounded-2xl border transition-all ${
                          selected
                            ? 'bg-[#123D2A] border-[#123D2A] text-white dark:bg-[#194C35] dark:border-[#C6F36B]'
                            : 'bg-[#F7F9F6] dark:bg-[#0E1913] border-[#E2E8E0] dark:border-[#23372B] text-[#102018] dark:text-[#EDF4EF] hover:border-[#8DB99A] dark:hover:border-[#3A5D47]'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                            selected
                              ? 'bg-[#C6F36B] text-[#0B2318]'
                              : 'bg-white dark:bg-[#16271E] text-[#123D2A] dark:text-[#C6F36B] border border-[#E2E8E0] dark:border-[#23372B]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="text-[13px] font-semibold leading-snug">{opt.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 leading-snug ${
                            selected ? 'text-[#CBE0D1]' : 'text-[#66776B] dark:text-[#8CA092]'
                          }`}
                        >
                          {opt.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {errors.preferredTransport && (
                  <p role="alert" className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">
                    {errors.preferredTransport}
                  </p>
                )}
              </div>

              {/* Monthly Target */}
              <div className="space-y-3">
                <label
                  htmlFor="onboarding-target"
                  className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF]"
                >
                  Monthly carbon emission target (kg CO₂e)
                </label>

                <div className="grid grid-cols-3 gap-2.5">
                  {TARGET_PRESETS.map((preset) => {
                    const active = Number(monthlyTargetKg) === preset.monthlyKg;
                    return (
                      <button
                        key={preset.monthlyKg}
                        type="button"
                        onClick={() => {
                          setMonthlyTargetKg(String(preset.monthlyKg));
                          if (errors.monthlyTargetKg) {
                            setErrors((prev) => ({ ...prev, monthlyTargetKg: undefined }));
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-[#EEF7F0] dark:bg-[#163425] border-[#4CAF70] dark:border-[#C6F36B]'
                            : 'bg-white dark:bg-[#0E1913] border-[#DCE4DC] dark:border-[#23372B] hover:border-[#8DB99A]'
                        }`}
                      >
                        <div className="font-mono text-[15px] font-semibold text-[#102018] dark:text-[#EDF4EF] tabular-nums">
                          {preset.monthlyKg} kg
                        </div>
                        <div className="text-[11.5px] font-medium text-[#2E7D4A] dark:text-[#C6F36B]">
                          {preset.label}
                        </div>
                        <div className="text-[11px] text-[#66776B] dark:text-[#8CA092] hidden sm:block mt-0.5">
                          {preset.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="relative max-w-xs">
                  <input
                    id="onboarding-target"
                    type="number"
                    min={10}
                    max={10000}
                    step={5}
                    value={monthlyTargetKg}
                    onChange={(e) => {
                      setMonthlyTargetKg(e.target.value);
                      if (errors.monthlyTargetKg) {
                        setErrors((prev) => ({ ...prev, monthlyTargetKg: undefined }));
                      }
                    }}
                    className={`w-full h-11 pl-3.5 pr-16 rounded-xl border bg-white dark:bg-[#0E1913] font-mono tabular-nums text-[15px] font-medium text-[#102018] dark:text-[#EDF4EF] focus:outline-none focus:ring-2 focus:ring-[#4CAF70]/40 ${
                      errors.monthlyTargetKg
                        ? 'border-[#DC2626] dark:border-[#F87171]'
                        : 'border-[#CBD6CE] dark:border-[#2B4335]'
                    }`}
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-[#66776B] dark:text-[#8CA092]">
                    kg / mo
                  </span>
                </div>
                {errors.monthlyTargetKg && (
                  <p role="alert" className="text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">
                    {errors.monthlyTargetKg}
                  </p>
                )}
              </div>

              {/* Pace Preview Banner */}
              <div className="rounded-2xl bg-[#123D2A] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-[12px] text-[#C9DFD0]">Your monthly pace</div>
                  <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-[26px] font-semibold leading-none text-white">
                      {previewBudget.dailyTargetKg.toFixed(1)}
                    </span>
                    <span className="text-[13px] text-[#C6F36B]">kg / day</span>
                    <span className="text-white/40 mx-1">·</span>
                    <span className="text-[14px] text-[#D8E7DC]">
                      {previewBudget.weeklyTargetKg.toFixed(0)} kg / week
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#D8E7DC] font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-[#C6F36B]" aria-hidden="true" />
                    {previewBudget.categoryCaps.transportation.toFixed(0)} kg
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-[#C6F36B]" aria-hidden="true" />
                    {previewBudget.categoryCaps.food.toFixed(0)} kg
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#C6F36B]" aria-hidden="true" />
                    {previewBudget.categoryCaps.electricity.toFixed(0)} kg
                  </span>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-[#FEF2F2] dark:bg-[#2A1414] border border-[#FECACA] dark:border-[#7F1D1D] text-[13px] text-[#B91C1C] dark:text-[#FCA5A5]"
                >
                  {submitError}
                </div>
              )}

              <div className="pt-4 border-t border-[#E8EEE9] dark:border-[#1E3126] flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setErrors({});
                    setSubmitError(null);
                    setStep(2);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF] hover:bg-[#F3F6F3] dark:hover:bg-[#16271E] transition-colors disabled:opacity-50"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Setup</span>
                      <Check className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
