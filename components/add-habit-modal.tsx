"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Habit, HabitDraft } from "@/lib/habits";
import { PencilIcon, PlusIcon, XIcon } from "./icons";
import { TimeInput } from "./time-input";

type AddHabitModalProps = {
  onClose: () => void;
  onSubmit: (draft: HabitDraft) => Promise<void> | void;
  /** When provided, the dialog edits this habit instead of creating a new one. */
  habit?: Habit;
};

export function AddHabitModal({
  onClose,
  onSubmit,
  habit,
}: AddHabitModalProps) {
  const isEditing = Boolean(habit);
  const [name, setName] = useState(habit?.name ?? "");
  const [time, setTime] = useState(habit?.time ?? "");
  const [endTime, setEndTime] = useState(habit?.endTime ?? "");
  const [error, setError] = useState<string | null>(null);
  const [timeError, setTimeError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const nameId = useId();
  const timeId = useId();
  const endTimeId = useId();
  const timeHintId = useId();

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    nameInputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submittingRef.current) onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give your habit a name first.");
      nameInputRef.current?.focus();
      return;
    }

    const cleanTime = time.trim();
    const cleanEndTime = endTime.trim();
    if (cleanEndTime && !cleanTime) {
      setTimeError("Add a start time before the end time.");
      return;
    }
    if (cleanTime && cleanEndTime && cleanTime === cleanEndTime) {
      setTimeError("End time must be different from the start time.");
      return;
    }

    setTimeError(null);
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit({
        name: trimmed,
        ...(cleanTime ? { time: cleanTime } : {}),
        ...(cleanTime && cleanEndTime ? { endTime: cleanEndTime } : {}),
      });
    } catch (submitFailure) {
      setSubmitError(
        submitFailure instanceof Error
          ? submitFailure.message
          : isEditing
            ? "Couldn't save the habit to Supabase. Please try again."
            : "Couldn't add the habit to Supabase. Please try again.",
      );
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-4 backdrop-blur-[2px] sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submittingRef.current) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="rise-in w-full max-w-md rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_32px_80px_-24px_rgba(15,23,42,0.45)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
              {isEditing ? (
                <PencilIcon className="h-5 w-5" strokeWidth={2.1} />
              ) : (
                <PlusIcon className="h-5 w-5" strokeWidth={2.2} />
              )}
            </span>
            <div>
              <h2
                id={titleId}
                className="text-[19px] font-semibold tracking-[-0.02em] text-slate-900"
              >
                {isEditing ? "Edit habit" : "Add a habit"}
              </h2>
              <p
                id={descriptionId}
                className="mt-1 text-[13px] leading-5 text-slate-500"
              >
                {isEditing
                  ? "Changes apply to Daily and Monthly. Your check-in history stays intact."
                  : "It starts today. Earlier days stay empty and aren't counted in progress."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <XIcon className="h-[18px] w-[18px]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor={nameId}
              className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500"
            >
              Habit name
            </label>
            <input
              ref={nameInputRef}
              id={nameId}
              name="habit-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
                if (submitError) setSubmitError(null);
              }}
              maxLength={80}
              placeholder="e.g. Read 10 pages"
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${nameId}-error` : undefined}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-[15px] text-slate-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] outline-none transition placeholder:text-slate-400 focus:border-brand/60 focus:ring-4 focus:ring-brand/10 aria-[invalid=true]:border-red-300 aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-red-500/10"
            />
            {error ? (
              <p
                id={`${nameId}-error`}
                role="alert"
                className="mt-1.5 text-[12.5px] font-medium text-red-600"
              >
                {error}
              </p>
            ) : null}
          </div>

          <div>
            <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Time frame{" "}
              <span className="font-medium normal-case tracking-normal text-slate-400">
                (optional)
              </span>
            </p>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
              <div>
                <label
                  htmlFor={timeId}
                  className="mb-1 block text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400"
                >
                  From
                </label>
                <TimeInput
                  id={timeId}
                  name="habit-time"
                  value={time}
                  onChange={(nextTime) => {
                    setTime(nextTime);
                    if (!nextTime) setEndTime("");
                    if (timeError) setTimeError(null);
                    if (submitError) setSubmitError(null);
                  }}
                  aria-invalid={timeError ? true : undefined}
                  aria-describedby={timeError ? `${timeId}-error` : timeHintId}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-[14px] text-slate-900 outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10 aria-[invalid=true]:border-red-300 aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-red-500/10 sm:px-4"
                />
              </div>
              <span
                aria-hidden="true"
                className="pb-3.5 text-slate-300"
              >
                –
              </span>
              <div>
                <label
                  htmlFor={endTimeId}
                  className="mb-1 block text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400"
                >
                  To
                </label>
                <TimeInput
                  id={endTimeId}
                  name="habit-end-time"
                  value={endTime}
                  onChange={(nextEndTime) => {
                    setEndTime(nextEndTime);
                    if (timeError) setTimeError(null);
                    if (submitError) setSubmitError(null);
                  }}
                  aria-invalid={timeError ? true : undefined}
                  aria-describedby={timeError ? `${timeId}-error` : timeHintId}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-[14px] text-slate-900 outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10 aria-[invalid=true]:border-red-300 aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-red-500/10 sm:px-4"
                />
              </div>
            </div>
            {timeError ? (
              <p
                id={`${timeId}-error`}
                role="alert"
                className="mt-1.5 text-[12.5px] font-medium text-red-600"
              >
                {timeError}
              </p>
            ) : (
              <p
                id={timeHintId}
                className="mt-1.5 text-[11.5px] leading-4 text-slate-400"
              >
                Set only From for a single time, or both for a from–to frame.
              </p>
            )}
          </div>

          {submitError ? (
            <p
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50/70 px-4 py-3 text-[12.5px] leading-5 text-red-700"
            >
              {submitError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-11 rounded-xl px-5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || isSubmitting}
              aria-busy={isSubmitting}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(29,78,216,0.85)] transition-all hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
            >
              {isSubmitting ? null : isEditing ? (
                <PencilIcon className="h-4 w-4" strokeWidth={2.1} />
              ) : (
                <PlusIcon className="h-4 w-4" strokeWidth={2.4} />
              )}
              {isSubmitting
                ? isEditing
                  ? "Saving…"
                  : "Adding…"
                : isEditing
                  ? "Save changes"
                  : "Add habit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
