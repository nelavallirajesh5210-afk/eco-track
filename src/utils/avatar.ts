export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
export const TARGET_AVATAR_SIZE_PX = 512;
export const ALLOWED_AVATAR_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedAvatarMimeType = (typeof ALLOWED_AVATAR_MIME_TYPES)[number];

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

export function validateAvatarFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    return 'Please select a valid image file.';
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mime = (file.type || '').toLowerCase();

  const hasAllowedMime = (ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(mime);
  const hasAllowedExt = ALLOWED_EXTENSIONS.has(ext);

  if (!hasAllowedMime && !hasAllowedExt) {
    return 'Only JPG, JPEG, PNG, and WebP images are supported.';
  }
  if (mime && !hasAllowedMime) {
    return 'Only JPG, JPEG, PNG, and WebP images are supported.';
  }

  if (file.size > MAX_AVATAR_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is too large (${mb} MB). Maximum allowed size is 5 MB.`;
  }

  return null;
}

export function getInitials(displayName: string, fallback = 'ET'): string {
  const cleaned = displayName.trim();
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function computeSquareCrop(width: number, height: number): {
  sx: number;
  sy: number;
  size: number;
} {
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));
  const size = Math.min(safeW, safeH);
  const sx = Math.floor((safeW - size) / 2);
  const sy = Math.floor((safeH - size) / 2);
  return { sx, sy, size };
}

/**
 * Checks whether a URL points to this user's custom avatar in Firebase Storage
 * (never returns true for Google-hosted profile images or unrelated URLs).
 */
export function isOwnedStorageAvatarUrl(
  url: string | undefined | null,
  uid: string,
  storageBucket: string,
): boolean {
  if (!url || !uid || !storageBucket) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== 'firebasestorage.googleapis.com') return false;

    const bucketSegment = `/v0/b/${storageBucket}/o/`;
    if (!parsed.pathname.startsWith(bucketSegment)) return false;

    const encodedObjectPath = parsed.pathname.slice(bucketSegment.length);
    const decodedObjectPath = decodeURIComponent(encodedObjectPath);
    return decodedObjectPath === `users/${uid}/profile/avatar`;
  } catch {
    return false;
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Resizes and center-crops an image file into a crisp square avatar blob (512x512).
 * Prefers WebP when supported for compact uploads, falling back to JPEG.
 */
export async function processAvatarImage(file: File): Promise<{
  blob: Blob;
  contentType: AllowedAvatarMimeType;
  width: number;
  height: number;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image file.'));
      el.src = objectUrl;
    });

    const { sx, sy, size } = computeSquareCrop(img.naturalWidth, img.naturalHeight);
    const targetDim = Math.min(TARGET_AVATAR_SIZE_PX, Math.max(128, size));

    const canvas = document.createElement('canvas');
    canvas.width = targetDim;
    canvas.height = targetDim;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, size, size, 0, 0, targetDim, targetDim);

    const preferWebP = file.type !== 'image/jpeg';
    const contentType: AllowedAvatarMimeType = preferWebP ? 'image/webp' : 'image/jpeg';

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Failed to compress profile image.'));
        },
        contentType,
        0.86,
      );
    });

    const actualType: AllowedAvatarMimeType =
      blob.type === 'image/webp' || blob.type === 'image/png' || blob.type === 'image/jpeg'
        ? blob.type
        : contentType;

    if (blob.size > MAX_AVATAR_BYTES) {
      throw new Error('Processed image still exceeds the 5 MB limit.');
    }

    return {
      blob,
      contentType: actualType,
      width: targetDim,
      height: targetDim,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
