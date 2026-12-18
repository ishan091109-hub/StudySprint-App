import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md border border-atelier-border bg-atelier-surface p-6 text-atelier-ink shadow-sm">
        <div className="flex items-start justify-between gap-4 border-b border-atelier-border pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
              Confirmation Required
            </p>
            <h2 id="confirm-dialog-title" className="mt-1 font-serif text-xl font-semibold text-atelier-ink">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-transparent text-atelier-muted transition-colors hover:border-atelier-border hover:text-atelier-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p id="confirm-dialog-desc" className="mt-4 text-sm leading-relaxed text-atelier-muted">
          {description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-atelier-border pt-4">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="min-h-[40px] border border-atelier-border bg-transparent px-4 py-2 text-sm font-medium text-atelier-ink transition-colors hover:bg-atelier-bg whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[40px] px-4 py-2 text-sm font-medium text-[#F4F1E9] transition-colors whitespace-nowrap shrink-0 ${
              destructive
                ? 'bg-[#B33F26] hover:bg-[#96321C]'
                : 'bg-atelier-accent hover:bg-atelier-accent-hover'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
