import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { AuthActionResult } from '../context/AuthContext';
import {
  evaluatePasswordStrength,
  validateEmail,
  validateFullName,
  validateRegistrationPassword,
} from '../utils/authValidation';
import {
  AuthForestBackdrop,
  AuthHeroContent,
  AuthHeroFooter,
  AuthHeroHeader,
  AuthHeroPillars,
  EcoSmallLeafIcon,
} from './AuthHeroPanel';

type AuthMode = 'login' | 'register' | 'forgot';

interface AuthScreenProps {
  busy: boolean;
  error: string | null;
  onClearError: () => void;
  onSignInGoogle: (remember: boolean) => Promise<AuthActionResult>;
  onLoginEmail: (email: string, password: string, remember: boolean) => Promise<AuthActionResult>;
  onRegisterEmail: (
    fullName: string,
    email: string,
    password: string,
    remember: boolean,
  ) => Promise<AuthActionResult>;
  onSendPasswordReset: (email: string) => Promise<AuthActionResult>;
  onEnterDemoPreview: () => void;
}

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

const STRENGTH_BAR_COLORS = [
  'bg-[#F87171]',
  'bg-[#FB923C]',
  'bg-[#FBBF24]',
  'bg-[#6EE7B7]',
  'bg-[#A4F75D]',
];

const STRENGTH_TEXT_COLORS = [
  'text-[#FCA5A5]',
  'text-[#FDBA74]',
  'text-[#FCD34D]',
  'text-[#86EFAC]',
  'text-[#B9F766]',
];

const GLASS_INPUT_CLASS =
  'eco-glass-input w-full h-11 px-4 rounded-xl border border-white/24 bg-white/[0.06] hover:bg-white/[0.09] hover:border-white/36 text-[14px] text-white placeholder:text-white/55 focus:outline-none focus:bg-[#0A2617]/55 focus:border-[#9EF066]/85 focus:shadow-[0_0_0_3px_rgba(154,245,90,0.20),0_0_18px_rgba(124,232,88,0.16)] transition-all duration-200';

const PRIMARY_BTN_CLASS =
  'eco-btn-glow w-full h-11 px-4 rounded-xl bg-gradient-to-r from-[#8BE957] via-[#BAF864] to-[#7BE45E] hover:from-[#9CF264] hover:via-[#C8FB76] hover:to-[#8CEE6E] text-[#072114] text-[14px] font-semibold flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#A4F75D] focus-visible:ring-offset-[#082215] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100';

const GOOGLE_BTN_CLASS =
  'w-full h-11 px-4 rounded-xl border border-white/24 bg-white/[0.06] hover:bg-white/[0.13] hover:border-[#9AF55A]/45 text-white text-[14px] font-medium flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9AF55A]/70 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100';

const LABEL_CLASS = 'inline-flex items-center gap-1.5 text-[13px] font-medium text-white/92';

export function AuthScreen({
  busy,
  error,
  onClearError,
  onSignInGoogle,
  onLoginEmail,
  onRegisterEmail,
  onSendPasswordReset,
  onEnterDemoPreview,
}: AuthScreenProps) {
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<AuthMode>('login');
  const [pagePaused, setPagePaused] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [remember, setRemember] = useState(true);

  const [localError, setLocalError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => setPagePaused(document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);
  const activeError = localError || error;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setSuccessMsg(null);
    onClearError();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMsg(null);
    onClearError();

    const emailErr = validateEmail(email);
    if (emailErr) {
      setLocalError(emailErr);
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }
    await onLoginEmail(email, password, remember);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMsg(null);
    onClearError();

    const nameErr = validateFullName(fullName);
    if (nameErr) {
      setLocalError(nameErr);
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setLocalError(emailErr);
      return;
    }
    const pwdErr = validateRegistrationPassword(password, confirmPassword);
    if (pwdErr) {
      setLocalError(pwdErr);
      return;
    }
    const result = await onRegisterEmail(fullName, email, password, remember);
    if (result.ok && result.message) {
      setSuccessMsg(result.message);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMsg(null);
    onClearError();

    const emailErr = validateEmail(email);
    if (emailErr) {
      setLocalError(emailErr);
      return;
    }
    const result = await onSendPasswordReset(email);
    if (result.ok && result.message) {
      setSuccessMsg(result.message);
    }
  };

  return (
    <AuthForestBackdrop paused={pagePaused} darkMode={theme === 'dark'}>
      {/* Circular Glass Theme Toggle (pinned top-right) */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="absolute top-5 right-5 sm:top-7 sm:right-8 z-30 w-10 h-10 rounded-full border border-white/25 bg-[#082215]/55 backdrop-blur-md text-white/92 hover:bg-[#0C2F1E]/75 hover:border-[#9AF55A]/55 hover:text-[#B9F766] flex items-center justify-center shadow-[0_8px_24px_-10px_rgba(0,0,0,0.55)] transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9AF55A]"
      >
        <span className="block transition-transform duration-300 ease-out" key={theme}>
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </span>
      </button>

      {/* Full-bleed responsive content shell */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 xl:px-14 pt-5 sm:pt-7 pb-5 sm:pb-6 flex flex-col justify-between gap-6 lg:gap-4">
        {/* Top Brand Bar */}
        <AuthHeroHeader />

        {/* Center Two-Column Stage over Massive Ancient Tree */}
        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[1.22fr_430px] xl:grid-cols-[1.28fr_446px] items-center justify-center gap-6 lg:gap-10 xl:gap-14">
          {/* Left Hero Storytelling */}
          <div className="w-full flex flex-col justify-center">
            <AuthHeroContent />
          </div>

          {/* Right Glassmorphic Login Column */}
          <div className="w-full max-w-[430px] xl:max-w-[446px] space-y-3 eco-card-enter">
            {/* Translucent Dark-Emerald Glass Card */}
            <div className="relative overflow-hidden rounded-[26px] border border-[#9AF55A]/28 bg-[#092417]/48 backdrop-blur-md p-5 sm:p-6 shadow-[0_26px_64px_-22px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.22),0_0_40px_-16px_rgba(122,232,92,0.28)] space-y-3.5 transition-colors duration-300">
              {/* Luminous emerald rim highlights */}
              <div
                className="eco-emerald-edge absolute top-0 inset-x-6 h-px bg-gradient-to-r from-transparent via-[#B8FB70]/75 to-transparent pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 pointer-events-none rounded-[26px]"
                style={{
                  background:
                    'linear-gradient(155deg, rgba(164,247,93,0.10) 0%, rgba(16,66,40,0.04) 42%, rgba(5,22,14,0.24) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Animated Mode Container */}
              <div key={mode} className="relative z-10 eco-form-swap space-y-4">
                {/* Heading */}
                <div>
                  {mode === 'forgot' && (
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="group inline-flex items-center gap-1.5 text-[12px] font-medium text-[#A8F764] hover:text-[#C8FB86] hover:underline mb-2.5 transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                      Back to sign in
                    </button>
                  )}
                  <h1 className="font-display font-semibold text-[26px] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)]">
                    {mode === 'login'
                      ? 'Welcome back'
                      : mode === 'register'
                        ? 'Create your account'
                        : 'Reset your password'}
                  </h1>
                  <p className="mt-1.5 text-[13.5px] text-white/78 leading-relaxed">
                    {mode === 'login'
                      ? 'Sign in to access your carbon dashboard, goals, and cloud-synced history.'
                      : mode === 'register'
                        ? 'Start tracking your personal emissions securely with email or Google.'
                        : 'Enter your account email and we will send you a password reset link.'}
                  </p>
                </div>

                {/* Validation / Auth Alerts */}
                {activeError && (
                  <div
                    role="alert"
                    className="eco-alert-enter flex items-start gap-2.5 p-3 rounded-xl bg-[#451313]/72 backdrop-blur-sm border border-[#FCA5A5]/45 text-[13px] text-[#FECACA] leading-snug"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FCA5A5]" />
                    <span>{activeError}</span>
                  </div>
                )}

                {successMsg && (
                  <div
                    role="status"
                    className="eco-alert-enter flex items-start gap-2.5 p-3 rounded-xl bg-[#113A24]/72 backdrop-blur-sm border border-[#9AF55A]/45 text-[13px] text-[#D8FFAC] leading-snug"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#A4F75D]" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {/* LOGIN FORM */}
                {mode === 'login' && (
                  <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                    <div>
                      <label htmlFor="login-email" className={`${LABEL_CLASS} mb-1.5`}>
                        <Mail className="w-3.5 h-3.5 text-white/85" />
                        <span>Email address</span>
                      </label>
                      <div className="relative eco-input-wrap">
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={GLASS_INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5 gap-2">
                        <label htmlFor="login-password" className={LABEL_CLASS}>
                          <Lock className="w-3.5 h-3.5 text-white/85" />
                          <span>Password</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-[12px] font-medium text-[#A8F764] hover:text-[#CEFC8D] hover:underline transition-colors"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative eco-input-wrap">
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className={`${GLASS_INPUT_CLASS} pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/70 hover:text-[#B9F766] hover:bg-white/10 rounded-lg transition-all duration-200 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9AF55A]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2.5 text-[13px] text-white/84 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="w-4 h-4 rounded border-white/40 bg-white/10 accent-[#98F54E] focus:ring-[#98F54E] transition-transform active:scale-95"
                      />
                      <span>Remember my session on this device</span>
                    </label>

                    <button type="submit" disabled={busy} className={PRIMARY_BTN_CLASS}>
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <EcoSmallLeafIcon className="w-4 h-4 text-[#072114]" />
                      )}
                      <span>{busy ? 'Signing in…' : 'Sign in'}</span>
                    </button>
                  </form>
                )}

                {/* REGISTRATION FORM */}
                {mode === 'register' && (
                  <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3">
                    <div>
                      <label htmlFor="reg-name" className={`${LABEL_CLASS} mb-1`}>
                        <User className="w-3.5 h-3.5 text-white/85" />
                        <span>Full name</span>
                      </label>
                      <div className="relative eco-input-wrap">
                        <input
                          id="reg-name"
                          type="text"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Jordan Patel"
                          className={GLASS_INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-email" className={`${LABEL_CLASS} mb-1`}>
                        <Mail className="w-3.5 h-3.5 text-white/85" />
                        <span>Email address</span>
                      </label>
                      <div className="relative eco-input-wrap">
                        <input
                          id="reg-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={GLASS_INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-password" className={`${LABEL_CLASS} mb-1`}>
                        <Lock className="w-3.5 h-3.5 text-white/85" />
                        <span>Password</span>
                      </label>
                      <div className="relative eco-input-wrap">
                        <input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 8 characters"
                          className={`${GLASS_INPUT_CLASS} pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/70 hover:text-[#B9F766] hover:bg-white/10 rounded-lg transition-all duration-200 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9AF55A]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {/* Password strength meter */}
                      {password.length > 0 && (
                        <div className="mt-2 space-y-1 eco-alert-enter" data-testid="password-strength">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4].map((seg) => (
                              <div
                                key={seg}
                                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                                  seg <= strength.score
                                    ? STRENGTH_BAR_COLORS[strength.score]
                                    : 'bg-white/18'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className={`font-semibold ${STRENGTH_TEXT_COLORS[strength.score]}`}>
                              Strength: {strength.label}
                            </span>
                            <span className="text-white/72">
                              {strength.checks.length ? '8+ chars ✓' : '8+ chars'} ·{' '}
                              {strength.checks.number ? 'number ✓' : 'number'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-confirm" className={`${LABEL_CLASS} mb-1`}>
                        <Lock className="w-3.5 h-3.5 text-white/85" />
                        <span>Confirm password</span>
                      </label>
                      <div className="relative eco-input-wrap">
                        <input
                          id="reg-confirm"
                          type={showConfirm ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className={`${GLASS_INPUT_CLASS} pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((v) => !v)}
                          aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                          aria-pressed={showConfirm}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/70 hover:text-[#B9F766] hover:bg-white/10 rounded-lg transition-all duration-200 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9AF55A]"
                        >
                          {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2.5 text-[13px] text-white/84 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="w-4 h-4 rounded border-white/40 bg-white/10 accent-[#98F54E] focus:ring-[#98F54E] transition-transform active:scale-95"
                      />
                      <span>Keep me signed in on this device</span>
                    </label>

                    <button type="submit" disabled={busy} className={PRIMARY_BTN_CLASS}>
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <EcoSmallLeafIcon className="w-4 h-4 text-[#072114]" />
                      )}
                      <span>{busy ? 'Creating account…' : 'Create account'}</span>
                    </button>
                  </form>
                )}

                {/* FORGOT PASSWORD FORM */}
                {mode === 'forgot' && (
                  <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                    <div>
                      <label htmlFor="forgot-email" className={`${LABEL_CLASS} mb-1.5`}>
                        <Mail className="w-3.5 h-3.5 text-white/85" />
                        <span>Account email address</span>
                      </label>
                      <div className="relative eco-input-wrap">
                        <input
                          id="forgot-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={GLASS_INPUT_CLASS}
                        />
                      </div>
                    </div>
                    <button type="submit" disabled={busy} className={PRIMARY_BTN_CLASS}>
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <EcoSmallLeafIcon className="w-4 h-4 text-[#072114]" />
                      )}
                      <span>{busy ? 'Sending link…' : 'Send reset link'}</span>
                    </button>
                  </form>
                )}
              </div>

              {/* Google Divider & Button */}
              {mode !== 'forgot' && (
                <div className="relative z-10 space-y-3.5">
                  <div className="relative flex items-center">
                    <div className="flex-1 border-t border-white/18" />
                    <span className="px-3 text-[12px] text-white/75">or</span>
                    <div className="flex-1 border-t border-white/18" />
                  </div>

                  <button
                    type="button"
                    onClick={() => void onSignInGoogle(remember)}
                    disabled={busy}
                    className={GOOGLE_BTN_CLASS}
                  >
                    <GoogleMark />
                    <span>Continue with Google</span>
                  </button>
                </div>
              )}

              {/* Mode Switch Footer */}
              <div className="relative z-10 text-center text-[13px] text-white/80">
                {mode === 'login' ? (
                  <>
                    New to EcoTrack?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-semibold text-[#A8F764] hover:text-[#CEFC8D] hover:underline transition-colors"
                    >
                      Create an account
                    </button>
                  </>
                ) : mode === 'register' ? (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-[#A8F764] hover:text-[#CEFC8D] hover:underline transition-colors"
                    >
                      Sign in
                    </button>
                  </>
                ) : null}
              </div>

              {/* Demo preview */}
              <div className="relative z-10 pt-3 border-t border-white/16">
                <button
                  type="button"
                  onClick={onEnterDemoPreview}
                  disabled={busy}
                  className="group w-full py-2 px-3 rounded-xl text-[13px] font-medium text-[#A8F764] hover:text-[#CEFC8D] hover:bg-white/[0.08] transition-all duration-200 active:scale-[0.99] inline-flex items-center justify-center gap-1.5"
                >
                  <span>Explore read-only demo preview</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>

            {/* Quiet privacy reassurance note matching mockup */}
            <p className="inline-flex items-center justify-center gap-1.5 w-full text-[11.5px] sm:text-[12px] text-center text-white/78 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
              <ShieldCheck className="w-3.5 h-3.5 text-white/80 shrink-0" />
              <span>Demo data stays strictly separate from verified Cloud Firestore accounts.</span>
            </p>
          </div>

          {/* Mobile-only Glass Pillar Cards placed below the login form */}
          <AuthHeroPillars className="grid sm:hidden w-full max-w-[430px]" />
        </div>

        {/* Bottom Quiet Footer */}
        <div className="flex items-center justify-between">
          <AuthHeroFooter />
        </div>
      </div>
    </AuthForestBackdrop>
  );
}
