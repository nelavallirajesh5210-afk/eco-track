export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    symbol: boolean;
  };
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) return 'Please enter your full name (at least 2 characters).';
  if (trimmed.length > 80) return 'Full name must be 80 characters or fewer.';
  return null;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  if (password.length === 0) {
    return { score: 0, label: 'Too weak', checks };
  }

  let points = 0;
  if (checks.length) points += 1;
  if (checks.uppercase && checks.lowercase) points += 1;
  if (checks.number) points += 1;
  if (checks.symbol) points += 1;
  if (password.length >= 14 && points < 4) points += 1;

  const clamped = Math.min(4, Math.max(0, points)) as 0 | 1 | 2 | 3 | 4;
  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    0: 'Too weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score: clamped,
    label: labels[clamped],
    checks,
  };
}

export function validateRegistrationPassword(password: string, confirm: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Include both letters and numbers for a stronger password.';
  }
  if (password !== confirm) {
    return 'Passwords do not match.';
  }
  return null;
}
