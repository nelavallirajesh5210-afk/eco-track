import React, { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Trash2, Upload, X } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './Toast';
import { formatFileSize, isOwnedStorageAvatarUrl, validateAvatarFile } from '../utils/avatar';
import { storageBucket } from '../services/firebase';

interface ProfilePhotoCardProps {
  uid: string;
  displayName: string;
  photoURL?: string;
  onUploadPhoto: (file: File, onProgress: (pct: number) => void) => Promise<void>;
  onRemovePhoto: () => Promise<void>;
}

export function ProfilePhotoCard({
  uid,
  displayName,
  photoURL,
  onUploadPhoto,
  onRemovePhoto,
}: ProfilePhotoCardProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const isCustomStoragePhoto = isOwnedStorageAvatarUrl(photoURL, uid, storageBucket);
  const hasPhoto = Boolean(photoURL && photoURL.trim().length > 0);

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setError(validationError);
      showToast(validationError, 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setProgress(0);
  };

  const handleUploadConfirm = async () => {
    if (!selectedFile || uploading) return;
    setError(null);
    setUploading(true);
    setProgress(2);
    try {
      await onUploadPhoto(selectedFile, (pct) => setProgress(pct));
      clearSelection();
      showToast('Profile photo updated.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload profile photo.';
      setError(msg);
      showToast(msg, 'error');
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveConfirm = async () => {
    if (removing) return;
    setError(null);
    setRemoving(true);
    try {
      await onRemovePhoto();
      setConfirmRemoveOpen(false);
      showToast('Profile photo removed.', 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to remove profile photo.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <section
      aria-label="Profile photo"
      className="bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        {/* Current or Preview Avatar */}
        <div className="relative shrink-0 self-start sm:self-auto">
          <UserAvatar
            src={previewUrl || photoURL}
            displayName={displayName}
            size="xl"
            className="ring-4 ring-[#F2F6F2] dark:ring-[#192A21]"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || removing}
            aria-label={hasPhoto ? 'Change profile photo' : 'Upload profile photo'}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] border-2 border-white dark:border-[#111E17] flex items-center justify-center hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Info & Primary Actions */}
        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <h2 className="font-display font-semibold text-[16px] text-[#102018] dark:text-[#EDF4EF]">
              Profile photo
            </h2>
            <p className="mt-1 text-[13px] text-[#66776B] dark:text-[#8CA092] leading-relaxed">
              {selectedFile
                ? `Previewing ${selectedFile.name} (${formatFileSize(selectedFile.size)}). Crops to a square 512×512 avatar on upload.`
                : 'JPG, JPEG, PNG, or WebP up to 5 MB. Images are automatically resized to a square avatar.'}
            </p>
            {!selectedFile && hasPhoto && (
              <p className="mt-1 text-[12px] text-[#55685C] dark:text-[#96AA9C]">
                {isCustomStoragePhoto
                  ? 'Stored securely in your private Firebase Storage folder.'
                  : 'Currently using your linked account photo. Removing it does not delete your Google photo.'}
              </p>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Choose profile image file"
          />

          {!selectedFile ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || removing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>{hasPhoto ? 'Change Photo' : 'Upload Photo'}</span>
              </button>

              {hasPhoto && (
                <button
                  type="button"
                  onClick={() => setConfirmRemoveOpen(true)}
                  disabled={uploading || removing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] bg-white dark:bg-[#231414] text-[13px] font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2E1818] transition-colors disabled:opacity-60"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleUploadConfirm()}
                disabled={uploading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#123D2A] dark:bg-[#C6F36B] text-white dark:text-[#0B2318] text-[13px] font-semibold hover:bg-[#195138] dark:hover:bg-[#B5E556] transition-colors disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Upload className="w-4 h-4 shrink-0" />
                )}
                <span>{uploading ? `Uploading ${progress}%` : 'Save Photo'}</span>
              </button>

              <button
                type="button"
                onClick={clearSelection}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD6CE] dark:border-[#2B4335] bg-white dark:bg-[#0E1913] text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] hover:bg-[#F3F6F3] dark:hover:bg-[#16271E] transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 shrink-0" />
                <span>Cancel</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Upload Progress Indicator */}
      {uploading && (
        <div className="space-y-1.5" role="status" aria-live="polite">
          <div className="flex items-center justify-between text-[12px] text-[#55685C] dark:text-[#A4B8AA]">
            <span>Uploading compressed square avatar...</span>
            <span className="font-mono tabular-nums font-semibold text-[#123D2A] dark:text-[#C6F36B]">
              {progress}%
            </span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-[#E8EFE9] dark:bg-[#1A2D23] overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile photo upload progress"
          >
            <div
              className="h-full rounded-full bg-[#123D2A] dark:bg-[#C6F36B] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Validation / Upload Error */}
      {error && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#2A1414] border border-[#FECACA] dark:border-[#7F1D1D] text-[13px] text-[#B91C1C] dark:text-[#FCA5A5] leading-snug"
        >
          {error}
        </div>
      )}

      <ConfirmDialog
        open={confirmRemoveOpen}
        title="Remove profile photo?"
        description={
          isCustomStoragePhoto
            ? 'This deletes your uploaded avatar from Firebase Cloud Storage and clears it from your EcoTrack profile. Your initials will be shown instead.'
            : 'This removes the linked profile image URL from your EcoTrack profile and shows your initials instead. Your original Google account photo will not be deleted.'
        }
        confirmLabel="Remove photo"
        destructive
        busy={removing}
        onConfirm={() => void handleRemoveConfirm()}
        onCancel={() => !removing && setConfirmRemoveOpen(false)}
      />
    </section>
  );
}
