"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { PlusIcon, XIcon } from "./icons";

type AddHabitModalProps = {
  onClose: () => void;
  onSubmit: (name: string, time?: string) => Promise<void> | void;
};

export function AddHabitModal({ onClose, onSubmit }: AddHabitModalProps) {
  const [name, setName] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const nameId = useId();
  const timeId = useId();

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

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(trimmed, time || undefined);
    } catch (submitFailure) {
      setSubmitError(
        submitFailure instanceof Error
          ? submitFailure.message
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
              <PlusIcon className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id={titleId}
                className="text-[19px] font-semibold tracking-[-0.02em] text-slate-900"
              >
                Add a habit
              </h2>
              <p
                id={descriptionId}
                className="mt-1 text-[13px] leading-5 text-slate-500"
              >
                It starts today. Earlier days stay empty and aren&apos;t counted
                in progress.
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
              maxLength={60}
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
            <label
              htmlFor={timeId}
              className="mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500"
            >
              Time <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
            </label>
            <input
              id={timeId}
              name="habit-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 font-mono text-[14px] text-slate-900 outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
            />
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
              {isSubmitting ? null : (
                <PlusIcon className="h-4 w-4" strokeWidth={2.4} />
              )}
              {isSubmitting ? "Adding…" : "Add habit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
