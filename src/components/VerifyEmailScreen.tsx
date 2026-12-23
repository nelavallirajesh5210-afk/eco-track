import { useState } from 'react';
import { CheckCircle2, Loader2, LogOut, MailCheck, Moon, RefreshCw, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { AuthActionResult } from '../context/AuthContext';

interface VerifyEmailScreenProps {
  email: string;
  busy: boolean;
  onResend: () => Promise<AuthActionResult>;
  onCheckVerified: () => Promise<boolean>;
  onSignOut: () => void;
}

export function VerifyEmailScreen({
  email,
  busy,
  onResend,
  onCheckVerified,
  onSignOut,
}: VerifyEmailScreenProps) {
  const { theme, toggleTheme } = useTheme();
  const [notice, setNotice] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  const handleResend = async () => {
    setNotice(null);
    const result = await onResend();
    if (result.ok) {
      setNotice({
        type: 'info',
        text: result.message || 'Verification email sent. Check your inbox and spam folder.',
      });
    } else {
      setNotice({
        type: 'error',
        text: result.error || 'Could not send verification email right now.',
      });
    }
  };

  const handleCheck = async () => {
    setNotice(null);
    const verified = await onCheckVerified();
    if (!verified) {
      setNotice({
        type: 'error',
        text: 'Your email is not verified yet. Open the verification link in your inbox, then click again.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F6] dark:bg-[#0A1410] flex items-center justify-center p-6 relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="absolute top-5 right-5 p-2.5 rounded-xl border border-[#E2E8E0] dark:border-[#23372B] bg-white dark:bg-[#111E17] text-[#4A5D51] dark:text-[#C5D6CA] hover:bg-[#EEF3EE] dark:hover:bg-[#192A21] transition-colors"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-md bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-7 sm:p-8 space-y-6 shadow-[0_8px_30px_rgba(18,61,42,0.06)] dark:shadow-none animate-page-enter">
        <div className="w-12 h-12 rounded-2xl bg-[#123D2A] text-[#C6F36B] flex items-center justify-center">
          <MailCheck className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display font-semibold text-[22px] tracking-tight text-[#102018] dark:text-[#EDF4EF]">
            Verify your email address
          </h1>
          <p className="text-[14px] text-[#55685C] dark:text-[#A4B8AA] leading-relaxed">
            For account security, EcoTrack requires email verification before unlocking your private Cloud Firestore workspace. We sent a link to{' '}
            <strong className="text-[#102018] dark:text-[#EDF4EF]">{email}</strong>.
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-[13px] leading-snug ${
              notice.type === 'error'
                ? 'bg-[#FEF2F2] dark:bg-[#2A1414] border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5]'
                : 'bg-[#EEF7F0] dark:bg-[#142D20] border-[#BFE0C8] dark:border-[#25573B] text-[#123D2A] dark:text-[#C6F36B]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice.text}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => void handleCheck()}
            disabled={busy}
            className="w-full h-11 px-4 rounded-xl bg-[#123D2A] hover:bg-[#195138] dark:bg-[#C6F36B] dark:hover:bg-[#B5E556] text-white dark:text-[#0B2318] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>I&apos;ve verified my email</span>
          </button>

          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={busy}
            className="w-full h-10 px-4 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] hover:bg-[#F3F6F3] dark:hover:bg-[#16271E] text-[#102018] dark:text-[#EDF4EF] text-[13px] font-medium transition-colors disabled:opacity-60"
          >
            Resend verification email
          </button>
        </div>

        <div className="pt-4 border-t border-[#E8EEE9] dark:border-[#1E3126] flex items-center justify-between text-[13px]">
          <span className="text-[#66776B] dark:text-[#96AA9C]">Wrong account?</span>
          <button
            type="button"
            onClick={onSignOut}
            disabled={busy}
            className="inline-flex items-center gap-1.5 font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:underline"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
