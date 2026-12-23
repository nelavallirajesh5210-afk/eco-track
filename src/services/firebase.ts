import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Force HTTP long-polling with a shorter hanging-GET timeout (20s vs default 30s)
// so Cloud Firestore stays reachable behind proxies, VPNs, and sandboxed iframes
// without triggering premature 10-second offline errors.
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
    experimentalLongPollingOptions: { timeoutSeconds: 20 },
    ignoreUndefinedProperties: true,
  },
  firebaseConfig.firestoreDatabaseId,
);

export const auth = getAuth(app);
export const storage = getStorage(app, `gs://${firebaseConfig.storageBucket}`);
export const storageBucket = firebaseConfig.storageBucket;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerIds?: (string | null | undefined)[];
  };
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code = typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  return (
    code === 'unavailable' ||
    lower.includes('client is offline') ||
    lower.includes('could not reach cloud firestore backend') ||
    lower.includes('failed to get document because the client is offline') ||
    lower.includes('network error')
  );
}

export function formatFirestoreErrorMessage(raw: unknown): string {
  const text = raw instanceof Error ? raw.message : String(raw ?? '');
  let inner = text;
  try {
    const parsed = JSON.parse(text) as { error?: string };
    if (typeof parsed?.error === 'string' && parsed.error.length > 0) {
      inner = parsed.error;
    }
  } catch {
    // Plain error message
  }
  if (isFirestoreOfflineError(inner)) {
    return 'Could not reach Cloud Firestore. Check your internet connection or disable extensions/VPNs blocking firestore.googleapis.com, then click Retry.';
  }
  return inner || 'Unable to reach your Cloud Firestore workspace.';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: rawMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerIds: auth.currentUser?.providerData?.map((provider) => provider.providerId) || [],
    },
    operationType,
    path,
  };
  if (isFirestoreOfflineError(error)) {
    console.warn('Firestore offline:', errInfo.operationType, errInfo.path ?? '', errInfo.error);
  } else {
    console.error('Firestore Error:', errInfo.operationType, errInfo.path ?? '', errInfo.error);
  }
  throw new Error(JSON.stringify(errInfo));
}

// Avoid unauthenticated boot-time probes against default-denied Firestore paths
// (which cause noisy browser 403 logs or premature 10-second offline warnings
// before sign-in). Real workspace calls validate connectivity with retries and
// surface clear error/retry feedback once the user authenticates.
