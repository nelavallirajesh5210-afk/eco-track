import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  message?: string;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  linkedProviders: string[];
  signInWithGoogle: (remember?: boolean) => Promise<AuthActionResult>;
  loginWithEmail: (email: string, password: string, remember: boolean) => Promise<AuthActionResult>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string,
    remember: boolean,
  ) => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  resendVerificationEmail: () => Promise<AuthActionResult>;
  refreshVerificationStatus: () => Promise<boolean>;
  linkGoogleAccount: () => Promise<AuthActionResult>;
  linkEmailPassword: (password: string) => Promise<AuthActionResult>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication settings.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in with that account first to link sign-in methods.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with letters and numbers.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Enable it under Authentication > Sign-in method.';
    case 'auth/credential-already-in-use':
      return 'This Google account is already linked to another EcoTrack user. For security, accounts are never merged automatically.';
    case 'auth/provider-already-linked':
      return 'This sign-in method is already linked to your account.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before linking a new login method.';
    default:
      return error instanceof Error ? error.message : 'Unable to complete authentication. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [providerTick, setProviderTick] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
      },
      (err) => {
        setAuthError(formatAuthError(err));
        setAuthReady(true);
      },
    );
    return unsubscribe;
  }, []);

  const linkedProviders = (() => {
    void providerTick;
    if (!user) return [];
    return Array.from(new Set(user.providerData.map((p) => p.providerId)));
  })();

  const applyPersistence = async (remember: boolean) => {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  };

  const signInWithGoogle = async (remember = true): Promise<AuthActionResult> => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await applyPersistence(remember);
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      return { ok: false, error: msg };
    } finally {
      setAuthBusy(false);
    }
  };

  const loginWithEmail = async (
    email: string,
    password: string,
    remember: boolean,
  ): Promise<AuthActionResult> => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await applyPersistence(remember);
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return { ok: true };
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      return { ok: false, error: msg };
    } finally {
      setAuthBusy(false);
    }
  };

  const registerWithEmail = async (
    fullName: string,
    email: string,
    password: string,
    remember: boolean,
  ): Promise<AuthActionResult> => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await applyPersistence(remember);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: fullName.trim().slice(0, 80) });
      await sendEmailVerification(cred.user);
      setUser(auth.currentUser);
      setProviderTick((n) => n + 1);
      return {
        ok: true,
        message: 'Account created. Check your inbox for a verification link to unlock cloud sync.',
      };
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      return { ok: false, error: msg };
    } finally {
      setAuthBusy(false);
    }
  };

  const sendPasswordReset = async (email: string): Promise<AuthActionResult> => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return {
        ok: true,
        message: 'Password reset link sent. Check your inbox (and spam folder).',
      };
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      return { ok: false, error: msg };
    } finally {
      setAuthBusy(false);
    }
  };

  const resendVerificationEmail = async (): Promise<AuthActionResult> => {
    if (!auth.currentUser) {
      return { ok: false, error: 'You are not signed in.' };
    }
    setAuthBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true, message: 'Verification email sent. Please check your inbox.' };
    } catch (err) {
      const msg = formatAuthError(err);
      return { ok: false, error: msg };
    } finally {
      setAuthBusy(false);
    }
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        await auth.currentUser.getIdToken(true);
        setUser(auth.currentUser);
        setProviderTick((n) => n + 1);
        return true;
      }
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const linkGoogleAccount = async (): Promise<AuthActionResult> => {
    if (!auth.currentUser) return { ok: false, error: 'Please sign in first.' };
    setAuthBusy(true);
    try {
      await linkWithPopup(auth.currentUser, googleProvider);
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      setProviderTick((n) => n + 1);
      return { ok: true, message: 'Google Sign-In is now linked to your account.' };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    } finally {
      setAuthBusy(false);
    }
  };

  const linkEmailPassword = async (password: string): Promise<AuthActionResult> => {
    if (!auth.currentUser || !auth.currentUser.email) {
      return { ok: false, error: 'An active account email is required to link password sign-in.' };
    }
    setAuthBusy(true);
    try {
      const credential = EmailAuthProvider.credential(auth.currentUser.email, password);
      await linkWithCredential(auth.currentUser, credential);
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      setProviderTick((n) => n + 1);
      return { ok: true, message: 'Email & password sign-in linked to your account.' };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    } finally {
      setAuthBusy(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
      setProviderTick((n) => n + 1);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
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
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
