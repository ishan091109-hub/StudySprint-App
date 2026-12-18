import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import {
  ConfidenceRating,
  CORE_SUBJECTS,
  StudySession,
  ValidationErrors,
} from '../types/study';
import { getTodayLocalISO } from '../utils/dateUtils';
import { ValidatedSessionPayload, validateSessionInput } from '../utils/validation';

const CONFIDENCE_DESCRIPTIONS: Record<ConfidenceRating, string> = {
  1: 'Struggling',
  2: 'Tentative',
  3: 'Steady',
  4: 'Confident',
  5: 'Mastered',
};

const DURATION_PRESETS = [25, 45, 60, 90, 120];

interface SessionFormProps {
  mode: 'create' | 'edit';
  initialSession?: StudySession;
  onSubmit: (payload: ValidatedSessionPayload) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

function getInitialSubjectState(session?: StudySession): {
  subject: string;
  customSubject: string;
} {
  if (!session) {
    return { subject: 'Physics', customSubject: '' };
  }
  const coreList = CORE_SUBJECTS as readonly string[];
  if (coreList.includes(session.subject)) {
    return { subject: session.subject, customSubject: '' };
  }
  return { subject: 'Other', customSubject: session.subject };
}

export function SessionForm({
  mode,
  initialSession,
  onSubmit,
  onCancel,
  submitLabel,
}: SessionFormProps) {
  const todayISO = getTodayLocalISO();
  const initSubj = getInitialSubjectState(initialSession);

  const [date, setDate] = useState(initialSession?.date ?? todayISO);
  const [subject, setSubject] = useState(initSubj.subject);
  const [customSubject, setCustomSubject] = useState(initSubj.customSubject);
  const [minutes, setMinutes] = useState(initialSession ? String(initialSession.minutes) : '45');
  const [confidence, setConfidence] = useState<number>(initialSession?.confidence ?? 3);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitLockRef = useRef(false);

  useEffect(() => {
    if (initialSession) {
      const nextSubj = getInitialSubjectState(initialSession);
      setDate(initialSession.date);
      setSubject(nextSubj.subject);
      setCustomSubject(nextSubj.customSubject);
      setMinutes(String(initialSession.minutes));
      setConfidence(initialSession.confidence);
      setErrors({});
      setSuccessMessage(null);
    }
  }, [initialSession]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (submitLockRef.current) return;

    setSuccessMessage(null);

    const validation = validateSessionInput(
      {
        date,
        subject,
        customSubject,
        minutes,
        confidence,
      },
      getTodayLocalISO()
    );

    if (!validation.valid || !validation.data) {
      setErrors(validation.errors);
      return;
    }

    // Brief lock prevents accidental double-click duplicate submissions
    submitLockRef.current = true;
    setIsSubmitting(true);
    setErrors({});

    onSubmit(validation.data);

    if (mode === 'create') {
      setSuccessMessage(
        `Saved ${validation.data.minutes}m of ${validation.data.subject} on ${validation.data.date}.`
      );
      setMinutes('45');
      setCustomSubject('');
      setConfidence(3);
    }

    window.setTimeout(() => {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }, 350);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 border border-atelier-sage bg-atelier-bg px-4 py-3 text-sm text-atelier-ink"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-atelier-sage" />
          <div>
            <p className="font-medium">Session recorded in your study ledger.</p>
            <p className="mt-0.5 font-mono text-xs text-atelier-muted">{successMessage}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Date field */}
        <div>
          <label
            htmlFor={`session-date-${mode}`}
            className="block font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted"
          >
            Study Date <span className="text-atelier-accent">*</span>
          </label>
          <input
            id={`session-date-${mode}`}
            type="date"
            max={todayISO}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
            }}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? `date-error-${mode}` : undefined}
            className={`mt-2 min-h-[44px] w-full border bg-atelier-bg px-3.5 py-2.5 font-mono text-sm tabular-nums text-atelier-ink transition-colors focus:border-atelier-accent focus:outline-none ${
              errors.date ? 'border-[#B33F26]' : 'border-atelier-border'
            }`}
          />
          {errors.date ? (
            <p id={`date-error-${mode}`} role="alert" className="mt-1.5 text-xs font-medium text-[#B33F26]">
              {errors.date}
            </p>
          ) : (
            <p className="mt-1.5 font-mono text-[11px] text-atelier-muted">
              Local calendar date · Future dates rejected
            </p>
          )}
        </div>

        {/* Subject field */}
        <div>
          <label
            htmlFor={`session-subject-${mode}`}
            className="block font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted"
          >
            Subject <span className="text-atelier-accent">*</span>
          </label>
          <select
            id={`session-subject-${mode}`}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
            }}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? `subject-error-${mode}` : undefined}
            className={`mt-2 min-h-[44px] w-full border bg-atelier-bg px-3.5 py-2.5 text-sm text-atelier-ink transition-colors focus:border-atelier-accent focus:outline-none ${
              errors.subject ? 'border-[#B33F26]' : 'border-atelier-border'
            }`}
          >
            <option value="">Select a subject…</option>
            {CORE_SUBJECTS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
          {errors.subject && (
            <p id={`subject-error-${mode}`} role="alert" className="mt-1.5 text-xs font-medium text-[#B33F26]">
              {errors.subject}
            </p>
          )}
        </div>
      </div>

      {/* Custom subject field when "Other" is selected */}
      {subject === 'Other' && (
        <div>
          <label
            htmlFor={`session-custom-subject-${mode}`}
            className="block font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted"
          >
            Custom Subject Name (Optional — defaults to “Other”)
          </label>
          <input
            id={`session-custom-subject-${mode}`}
            type="text"
            maxLength={48}
            placeholder="e.g., Economics, Computer Science, History"
            value={customSubject}
            onChange={(e) => {
              setCustomSubject(e.target.value);
              if (errors.customSubject) {
                setErrors((prev) => ({ ...prev, customSubject: undefined }));
              }
            }}
            aria-invalid={Boolean(errors.customSubject)}
            aria-describedby={errors.customSubject ? `custom-subject-error-${mode}` : undefined}
            className={`mt-2 min-h-[44px] w-full border bg-atelier-bg px-3.5 py-2.5 text-sm text-atelier-ink placeholder:text-atelier-muted/70 transition-colors focus:border-atelier-accent focus:outline-none ${
              errors.customSubject ? 'border-[#B33F26]' : 'border-atelier-border'
            }`}
          />
          {errors.customSubject && (
            <p
              id={`custom-subject-error-${mode}`}
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#B33F26]"
            >
              {errors.customSubject}
            </p>
          )}
        </div>
      )}

      {/* Minutes studied */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`session-minutes-${mode}`}
            className="block font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted"
          >
            Duration (Minutes) <span className="text-atelier-accent">*</span>
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setMinutes(String(preset));
                  if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
                }}
                className={`min-h-[30px] border px-2.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                  minutes === String(preset)
                    ? 'border-atelier-dark bg-atelier-dark text-[#F4F1E9]'
                    : 'border-atelier-border bg-transparent text-atelier-muted hover:border-atelier-ink hover:text-atelier-ink'
                }`}
              >
                {preset}m
              </button>
            ))}
          </div>
        </div>
        <input
          id={`session-minutes-${mode}`}
          type="number"
          inputMode="numeric"
          min={1}
          max={960}
          step={1}
          placeholder="e.g., 45"
          value={minutes}
          onChange={(e) => {
            setMinutes(e.target.value);
            if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
          }}
          aria-invalid={Boolean(errors.minutes)}
          aria-describedby={errors.minutes ? `minutes-error-${mode}` : undefined}
          className={`mt-2 min-h-[44px] w-full border bg-atelier-bg px-3.5 py-2.5 font-mono text-sm tabular-nums text-atelier-ink transition-colors focus:border-atelier-accent focus:outline-none ${
            errors.minutes ? 'border-[#B33F26]' : 'border-atelier-border'
          }`}
        />
        {errors.minutes ? (
          <p id={`minutes-error-${mode}`} role="alert" className="mt-1.5 text-xs font-medium text-[#B33F26]">
            {errors.minutes}
          </p>
        ) : (
          <p className="mt-1.5 font-mono text-[11px] text-atelier-muted">
            Whole positive minutes (1 – 960 min)
          </p>
        )}
      </div>

      {/* Confidence Rating 1-5 */}
      <fieldset>
        <legend className="font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted">
          Confidence Rating (1 – 5) <span className="text-atelier-accent">*</span>
        </legend>
        <div className="mt-2.5 grid grid-cols-5 gap-2">
          {([1, 2, 3, 4, 5] as ConfidenceRating[]).map((rating) => {
            const active = confidence === rating;
            return (
              <button
                key={rating}
                type="button"
                onClick={() => {
                  setConfidence(rating);
                  if (errors.confidence) setErrors((prev) => ({ ...prev, confidence: undefined }));
                }}
                aria-pressed={active}
                className={`flex min-h-[56px] flex-col items-center justify-center border px-1 py-2 text-center transition-colors ${
                  active
                    ? 'border-atelier-accent bg-atelier-accent text-[#F4F1E9]'
                    : 'border-atelier-border bg-atelier-bg text-atelier-ink hover:border-atelier-ink'
                }`}
              >
                <span className="font-mono text-base font-semibold tabular-nums">{rating}</span>
                <span
                  className={`mt-0.5 text-[10px] leading-tight ${
                    active ? 'text-[#F4F1E9]/90' : 'text-atelier-muted'
                  }`}
                >
                  {CONFIDENCE_DESCRIPTIONS[rating]}
                </span>
              </button>
            );
          })}
        </div>
        {errors.confidence && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-[#B33F26]">
            {errors.confidence}
          </p>
        )}
      </fieldset>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-atelier-border pt-5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] border border-atelier-border bg-transparent px-5 py-2.5 text-sm font-medium text-atelier-ink transition-colors hover:bg-atelier-bg whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[44px] bg-atelier-accent px-6 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {isSubmitting
            ? 'Saving…'
            : submitLabel ?? (mode === 'edit' ? 'Update Session' : 'Record Study Session')}
        </button>
      </div>
    </form>
  );
}
