"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Habit } from "@/lib/habits";
import { AlertTriangleIcon, TrashIcon, XIcon } from "./icons";

type DeleteHabitModalProps = {
  habit: Habit;
  onClose: () => void;
  onConfirm: (habitId: string) => Promise<void> | void;
};

export function DeleteHabitModal({
  habit,
  onClose,
  onConfirm,
}: DeleteHabitModalProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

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

  async function handleConfirm() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onConfirm(habit.id);
    } catch (submitFailure) {
      setSubmitError(
        submitFailure instanceof Error
          ? submitFailure.message
          : "Couldn't delete the habit from Supabase. Please try again.",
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
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="rise-in w-full max-w-md rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_32px_80px_-24px_rgba(15,23,42,0.45)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangleIcon className="h-5 w-5" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-[19px] font-semibold tracking-[-0.02em] text-slate-900"
              >
                Delete habit?
              </h2>
              <p
                id={descriptionId}
                className="mt-1 text-[13px] leading-5 text-slate-500"
              >
                <span className="font-semibold text-slate-700">
                  {habit.name}
                </span>{" "}
                and all of its check-ins will be permanently removed from Daily
                and Monthly. This can&apos;t be undone.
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

        {submitError ? (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-100 bg-red-50/70 px-4 py-3 text-[12.5px] leading-5 text-red-700"
          >
            {submitError}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-11 rounded-xl px-5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(220,38,38,0.85)] transition-all hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
          >
            {isSubmitting ? null : (
              <TrashIcon className="h-4 w-4" strokeWidth={2} />
            )}
            {isSubmitting ? "Deleting…" : "Delete habit"}
          </button>
        </div>
      </div>
    </div>
  );
}
