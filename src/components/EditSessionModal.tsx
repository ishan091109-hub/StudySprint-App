import { useEffect } from 'react';
import { X } from 'lucide-react';
import { StudySession } from '../types/study';
import { ValidatedSessionPayload } from '../utils/validation';
import { SessionForm } from './SessionForm';

interface EditSessionModalProps {
  session: StudySession | null;
  onSave: (id: string, payload: ValidatedSessionPayload) => void;
  onClose: () => void;
}

export function EditSessionModal({ session, onSave, onClose }: EditSessionModalProps) {
  useEffect(() => {
    if (!session) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [session, onClose]);

  if (!session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-session-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto border border-atelier-border bg-atelier-surface p-6 text-atelier-ink shadow-sm">
        <div className="mb-6 flex items-start justify-between gap-4 border-b border-atelier-border pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
              Edit Record {session.isDemo ? '· DEMO DATA' : ''}
            </p>
            <h2 id="edit-session-title" className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
              Update Study Session
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-transparent text-atelier-muted transition-colors hover:border-atelier-border hover:text-atelier-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <SessionForm
          mode="edit"
          initialSession={session}
          onSubmit={(payload) => onSave(session.id, payload)}
          onCancel={onClose}
          submitLabel="Save Changes"
        />
      </div>
    </div>
  );
}
