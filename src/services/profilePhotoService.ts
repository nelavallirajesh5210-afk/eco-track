import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage, storageBucket } from './firebase';
import { isOwnedStorageAvatarUrl, processAvatarImage, validateAvatarFile } from '../utils/avatar';

export interface UploadAvatarResult {
  downloadURL: string;
  contentType: string;
  bytesUploaded: number;
}

function formatStorageError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'storage/unauthorized':
      return 'Permission denied by Firebase Storage rules. Verify your account email is verified and Storage security rules are deployed.';
    case 'storage/canceled':
      return 'Upload was cancelled.';
    case 'storage/quota-exceeded':
      return 'Firebase Storage quota has been exceeded.';
    case 'storage/retry-limit-exceeded':
      return 'Network timeout while uploading. Please check your connection and try again.';
    case 'storage/bucket-not-found':
    case 'storage/project-not-found':
      return 'Firebase Cloud Storage bucket is not yet initialized for coral-freedom-8dtd0. Enable Storage in the Firebase Console.';
    case 'storage/unauthenticated':
      return 'Please sign in again before uploading a profile photo.';
    default:
      if (error instanceof Error && error.message) {
        if (error.message.toLowerCase().includes('network') || error.message.toLowerCase().includes('cors')) {
          return 'Network or Storage configuration error. Confirm Firebase Storage is enabled for coral-freedom-8dtd0.';
        }
        return error.message;
      }
      return 'Unable to upload profile photo right now. Please try again.';
  }
}

export function getUserAvatarStoragePath(uid: string): string {
  return `users/${uid}/profile/avatar`;
}

/**
 * Validates, center-crops to a square, compresses, and uploads the image to
 * users/{uid}/profile/avatar in Firebase Cloud Storage with real progress updates.
 * Note: uploading to the exact same path replaces the previous custom avatar cleanly.
 */
export async function uploadUserAvatar(
  uid: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<UploadAvatarResult> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  onProgress?.(5);
  const processed = await processAvatarImage(file);
  onProgress?.(15);

  const objectPath = getUserAvatarStoragePath(uid);
  const storageRef = ref(storage, objectPath);

  return new Promise<UploadAvatarResult>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, processed.blob, {
      contentType: processed.contentType,
      cacheControl: 'public, max-age=3600',
      customMetadata: {
        ownerId: uid,
      },
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const ratio = snapshot.bytesTransferred / snapshot.totalBytes;
          const mapped = Math.min(96, Math.max(15, Math.round(15 + ratio * 81)));
          onProgress?.(mapped);
        }
      },
      (err) => {
        reject(new Error(formatStorageError(err)));
      },
      () => {
        void (async () => {
          try {
            const downloadURL = await getDownloadURL(task.snapshot.ref);
            if (downloadURL.length > 512) {
              throw new Error('Generated Storage URL exceeds profile schema length limit (512 chars).');
            }
            onProgress?.(100);
            resolve({
              downloadURL,
              contentType: processed.contentType,
              bytesUploaded: processed.blob.size,
            });
          } catch (err) {
            reject(new Error(formatStorageError(err)));
          }
        })();
      },
    );
  });
}

/**
 * Safely deletes the user's custom uploaded avatar ONLY when the URL points to
 * users/{uid}/profile/avatar inside this app's Firebase Storage bucket.
 * Never attempts to delete Google-hosted profile images or unrelated files.
 */
export async function deleteOwnedStorageAvatar(
  uid: string,
  currentPhotoURL?: string | null,
): Promise<boolean> {
  if (!isOwnedStorageAvatarUrl(currentPhotoURL, uid, storageBucket)) {
    return false;
  }

  const storageRef = ref(storage, getUserAvatarStoragePath(uid));
  try {
    await deleteObject(storageRef);
    return true;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'storage/object-not-found') {
      return false;
    }
    throw new Error(formatStorageError(err));
  }
}
