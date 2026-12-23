import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={() => !busy && onCancel()}
        className="fixed inset-0 bg-[#07160F]/55 backdrop-blur-[2px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] shadow-2xl p-6 space-y-5 animate-toast-enter">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2
              id="confirm-dialog-title"
              className="font-display font-semibold text-[18px] text-[#102018] dark:text-[#EDF4EF]"
            >
              {title}
            </h2>
            <p className="text-[14px] text-[#4A5D51] dark:text-[#B5C7BA] leading-relaxed">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#66776B] hover:bg-[#F0F4F0] dark:hover:bg-[#1A2D22] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 rounded-xl border border-[#D4DDD5] dark:border-[#2A4234] text-[13px] font-medium text-[#102018] dark:text-[#EDF4EF] hover:bg-[#F3F6F3] dark:hover:bg-[#1A2D22] transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-4 py-2 rounded-xl text-[13px] font-medium text-white transition-colors disabled:opacity-60 ${
              destructive
                ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                : 'bg-[#123D2A] hover:bg-[#195138]'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
