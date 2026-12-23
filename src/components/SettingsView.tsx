import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  ActivityEntry,
  CarFuelType,
  DataMode,
  GridProfile,
  TransportMode,
  UserSettings,
} from '../types/ecotrack';
import type { AuthActionResult } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from './Toast';
import { ProfilePhotoCard } from './ProfilePhotoCard';
import { GRID_PROFILE_LABELS, activitiesToCsv } from '../utils/carbon';
import { COUNTRY_OPTIONS, TRANSPORT_MODE_OPTIONS } from '../utils/onboarding';
import { evaluatePasswordStrength, validateRegistrationPassword } from '../utils/authValidation';

interface SettingsViewProps {
  userId: string;
  settings: UserSettings;
  personalActivities: ActivityEntry[];
  isAuthenticated: boolean;
  userEmail: string;
  emailVerified: boolean;
  linkedProviders: string[];
  authBusy: boolean;
  onUpdateSettings: (next: UserSettings) => Promise<void>;
  onUploadPhoto: (file: File, onProgress: (pct: number) => void) => Promise<void>;
  onRemovePhoto: () => Promise<void>;
  onRequestClearData: () => void;
  onLinkGoogle: () => Promise<AuthActionResult>;
  onLinkEmailPassword: (password: string) => Promise<AuthActionResult>;
  onSendPasswordReset: (email: string) => Promise<AuthActionResult>;
  onSignOut: () => void;
}

export function SettingsView({
  userId,
  settings,
  personalActivities,
  isAuthenticated,
  userEmail,
  emailVerified,
  linkedProviders,
  authBusy,
  onUpdateSettings,
  onUploadPhoto,
  onRemovePhoto,
  onRequestClearData,
  onLinkGoogle,
  onLinkEmailPassword,
  onSendPasswordReset,
  onSignOut,
}: SettingsViewProps) {
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [draft, setDraft] = useState<UserSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Account linking form (for Google-only accounts wanting to add email/password)
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [linkingPwd, setLinkingPwd] = useState(false);
  const [securityMsg, setSecurityMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const hasGoogle = linkedProviders.includes('google.com');
  const hasPassword = linkedProviders.includes('password');
  const strength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onUpdateSettings({
        ...draft,
        displayName: draft.displayName.trim() || 'EcoTrack User',
        householdSize: Math.max(1, Math.min(20, Math.round(draft.householdSize || 1))),
      });
      showToast('Preferences saved.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save settings.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(personalActivities, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecotrack-personal-activities.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported personal activities as JSON.', 'info');
  };

  const handleExportCsv = () => {
    const csv = activitiesToCsv(personalActivities);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecotrack-personal-activities.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported personal activities as CSV.', 'info');
  };

  const handleLinkGoogleClick = async () => {
    setSecurityMsg(null);
    const res = await onLinkGoogle();
    if (res.ok) {
      setSecurityMsg({ type: 'ok', text: res.message || 'Google Sign-In linked.' });
      showToast(res.message || 'Google Sign-In linked.', 'success');
    } else {
      setSecurityMsg({ type: 'err', text: res.error || 'Could not link Google account.' });
    }
  };

  const handleLinkPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMsg(null);
    const err = validateRegistrationPassword(newPassword, confirmNewPassword);
    if (err) {
      setSecurityMsg({ type: 'err', text: err });
      return;
    }
    setLinkingPwd(true);
    try {
      const res = await onLinkEmailPassword(newPassword);
      if (res.ok) {
        setNewPassword('');
        setConfirmNewPassword('');
        setSecurityMsg({ type: 'ok', text: res.message || 'Password sign-in added.' });
        showToast(res.message || 'Password sign-in added.', 'success');
      } else {
        setSecurityMsg({ type: 'err', text: res.error || 'Could not link password sign-in.' });
      }
    } finally {
      setLinkingPwd(false);
    }
  };

  const handleResetPasswordClick = async () => {
    if (!userEmail) return;
    setSecurityMsg(null);
    const res = await onSendPasswordReset(userEmail);
    if (res.ok) {
      setSecurityMsg({ type: 'ok', text: res.message || 'Password reset email sent.' });
      showToast('Password reset link sent to your inbox.', 'info');
    } else {
      setSecurityMsg({ type: 'err', text: res.error || 'Unable to send reset email.' });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* Main Settings Column */}
      <div className="lg:col-span-2 space-y-6">
        {/* Profile Photo Management */}
        <ProfilePhotoCard
          uid={userId}
          displayName={settings.displayName}
          photoURL={settings.photoURL}
          onUploadPhoto={onUploadPhoto}
          onRemovePhoto={onRemovePhoto}
        />

        {/* Profile & Calculation Preferences */}
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 space-y-6"
        >
          <div>
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Profile & calculation defaults
            </h2>
            <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092]">
              Customize how EcoTrack calculates emissions and which dataset is active.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="display-name" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Display name
              </label>
              <input
                id="display-name"
                type="text"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              />
            </div>

            <div>
              <label htmlFor="household-size" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Household size (people)
              </label>
              <input
                id="household-size"
                type="number"
                min="1"
                max="20"
                value={draft.householdSize}
                onChange={(e) => setDraft({ ...draft, householdSize: Number(e.target.value) })}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] font-mono tabular-nums text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              />
            </div>

            <div>
              <label htmlFor="settings-country" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Country
              </label>
              <select
                id="settings-country"
                value={draft.country || ''}
                onChange={(e) => setDraft({ ...draft, country: e.target.value || undefined })}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              >
                <option value="">Not specified</option>
                {COUNTRY_OPTIONS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="preferred-transport" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Preferred transportation
              </label>
              <select
                id="preferred-transport"
                value={draft.preferredTransport || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preferredTransport: (e.target.value || undefined) as TransportMode | undefined,
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              >
                <option value="">Not specified</option>
                {TRANSPORT_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="default-grid" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Default electricity grid
              </label>
              <select
                id="default-grid"
                value={draft.gridProfile}
                onChange={(e) => setDraft({ ...draft, gridProfile: e.target.value as GridProfile })}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              >
                {(Object.keys(GRID_PROFILE_LABELS) as GridProfile[]).map((gp) => (
                  <option key={gp} value={gp}>
                    {GRID_PROFILE_LABELS[gp]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="default-car-fuel" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Default car drivetrain
              </label>
              <select
                id="default-car-fuel"
                value={draft.defaultCarFuel}
                onChange={(e) => setDraft({ ...draft, defaultCarFuel: e.target.value as CarFuelType })}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              >
                <option value="petrol">Petrol</option>
                <option value="hybrid">Hybrid</option>
                <option value="electric">Electric</option>
              </select>
            </div>

            <div>
              <label htmlFor="distance-unit" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Distance unit
              </label>
              <select
                id="distance-unit"
                value={draft.distanceUnit}
                onChange={(e) => setDraft({ ...draft, distanceUnit: e.target.value as 'km' | 'mi' })}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              >
                <option value="km">Kilometers (km)</option>
                <option value="mi">Miles (mi)</option>
              </select>
            </div>

            <div>
              <label htmlFor="data-mode" className="block text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] mb-1.5">
                Active data view
              </label>
              <select
                id="data-mode"
                value={draft.dataMode}
                onChange={(e) => setDraft({ ...draft, dataMode: e.target.value as DataMode })}
                className="w-full h-11 px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[14px] text-[#102018] dark:text-[#EDF4EF]"
              >
                <option value="demo">Demo preview data only</option>
                <option value="combined">Combined (personal + demo)</option>
                <option value="personal">Personal entries only</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8EEE9] dark:border-[#1E3126]">
            <div className="text-[13px] text-[#B91C1C] dark:text-[#FCA5A5]">{error || ''}</div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{saving ? 'Saving...' : 'Save preferences'}</span>
            </button>
          </div>
        </form>

        {/* Account & Security */}
        <section className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#123D2A] text-[#C6F36B] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
                  Account & security
                </h2>
                <p className="text-[13px] text-[#66776B] dark:text-[#8CA092]">
                  {userEmail || 'Signed-in account'} · {emailVerified ? 'Email verified' : 'Verification pending'}
                </p>
              </div>
            </div>
            {isAuthenticated && (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1414] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:border-[#FECACA] dark:hover:border-[#7F1D1D] transition-colors disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            )}
          </div>

          {securityMsg && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-xl border text-[13px] ${
                securityMsg.type === 'ok'
                  ? 'bg-[#EEF7F0] dark:bg-[#142D20] border-[#BFE0C8] dark:border-[#25573B] text-[#123D2A] dark:text-[#C6F36B]'
                  : 'bg-[#FEF2F2] dark:bg-[#2A1414] border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5]'
              }`}
            >
              {securityMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0E1913] border border-[#E2E8E0] dark:border-[#23372B] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                    Google Sign-In
                  </span>
                  {hasGoogle && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E7D4A] dark:text-[#C6F36B]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Linked
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[12px] text-[#66776B] dark:text-[#8CA092]">
                  {hasGoogle
                    ? 'You can sign in using your linked Google account.'
                    : 'Link Google for one-click sign-in without merging separate accounts.'}
                </p>
              </div>
              {!hasGoogle && (
                <button
                  type="button"
                  onClick={() => void handleLinkGoogleClick()}
                  disabled={authBusy}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#14231B] text-[12px] font-semibold text-[#102018] dark:text-[#EDF4EF] hover:bg-[#EEF3EE] dark:hover:bg-[#1B3126] disabled:opacity-60"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Link Google account</span>
                </button>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#F7F9F6] dark:bg-[#0E1913] border border-[#E2E8E0] dark:border-[#23372B] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                    Email & password
                  </span>
                  {hasPassword && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E7D4A] dark:text-[#C6F36B]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Active
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[12px] text-[#66776B] dark:text-[#8CA092]">
                  {hasPassword
                    ? 'Send a secure reset link if you want to rotate your password.'
                    : 'Add a password to also sign in using your email address.'}
                </p>
              </div>
              {hasPassword && (
                <button
                  type="button"
                  onClick={() => void handleResetPasswordClick()}
                  disabled={authBusy}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#14231B] text-[12px] font-semibold text-[#102018] dark:text-[#EDF4EF] hover:bg-[#EEF3EE] dark:hover:bg-[#1B3126] disabled:opacity-60"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Send password reset email</span>
                </button>
              )}
            </div>
          </div>

          {!hasPassword && (
            <form
              onSubmit={handleLinkPasswordSubmit}
              className="p-4 rounded-xl border border-dashed border-[#CBD6CE] dark:border-[#2B4335] space-y-3"
            >
              <div className="text-[13px] font-semibold text-[#102018] dark:text-[#EDF4EF]">
                Set a password for {userEmail}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (8+ chars)"
                    className="w-full h-10 pl-3 pr-10 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] text-[#102018] dark:text-[#EDF4EF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#66776B]"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm password"
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] text-[#102018] dark:text-[#EDF4EF]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-[#66776B] dark:text-[#8CA092]">
                  {newPassword ? `Strength: ${strength.label}` : 'Use letters and numbers'}
                </span>
                <button
                  type="submit"
                  disabled={linkingPwd || authBusy}
                  className="px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[12px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] disabled:opacity-60"
                >
                  {linkingPwd ? 'Linking...' : 'Enable password sign-in'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Sidebar Column: Appearance + Your Data */}
      <aside className="space-y-6">
        {/* Theme Selector */}
        <div className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display font-semibold text-[15px] text-[#102018] dark:text-[#EDF4EF]">
              Appearance
            </h3>
            <p className="mt-1 text-[12px] text-[#66776B] dark:text-[#8CA092]">
              Switch between light off-white and deep forest dark themes.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-[13px] font-semibold transition-colors ${
                theme === 'light'
                  ? 'bg-[#123D2A] border-[#123D2A] text-white'
                  : 'bg-[#F7F9F6] dark:bg-[#0E1913] border-[#E2E8E0] dark:border-[#23372B] text-[#4A5D51] dark:text-[#A4B8AA]'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-[13px] font-semibold transition-colors ${
                theme === 'dark'
                  ? 'bg-[#C6F36B] border-[#C6F36B] text-[#0B2318]'
                  : 'bg-[#F7F9F6] dark:bg-[#0E1913] border-[#E2E8E0] dark:border-[#23372B] text-[#4A5D51] dark:text-[#A4B8AA]'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        {/* Personal Data Export & Clear */}
        <section className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display font-semibold text-[15px] text-[#102018] dark:text-[#EDF4EF]">
              Your data
            </h3>
            <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092]">
              <strong className="text-[#102018] dark:text-[#EDF4EF] tabular-nums">
                {personalActivities.length}
              </strong>{' '}
              personal {personalActivities.length === 1 ? 'entry' : 'entries'} saved under your account.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={personalActivities.length === 0}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] hover:bg-[#F3F6F3] dark:hover:bg-[#16271E] disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                disabled={personalActivities.length === 0}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] hover:bg-[#F3F6F3] dark:hover:bg-[#16271E] disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>JSON</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onRequestClearData}
              disabled={personalActivities.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] bg-white dark:bg-[#231414] text-[13px] font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2E1818] disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear personal entries</span>
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
