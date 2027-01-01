"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import {
  addDays,
  formatLongDate,
  isValidDateKey,
  type JournalEntries,
  type JournalEntry,
} from "@/lib/habits";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  JournalIcon,
} from "./icons";

type SaveStatus = "idle" | "saving" | "saved" | "error";

type JournalViewProps = {
  journal: JournalEntries;
  todayKey: string;
  onSave: (dateKey: string, entry: JournalEntry) => Promise<void>;
};

const AUTOSAVE_DELAY_MS = 700;
const MAX_LENGTH = 20_000;

export function JournalView({ journal, todayKey, onSave }: JournalViewProps) {
  const [dateKey, setDateKey] = useState(todayKey);
  const [progress, setProgress] = useState(
    () => journal[todayKey]?.progress ?? "",
  );
  const [thoughts, setThoughts] = useState(
    () => journal[todayKey]?.thoughts ?? "",
  );
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<SaveStatus>("idle");

  const progressId = useId();
  const thoughtsId = useId();
  const dateId = useId();

  const dirtyRef = useRef(false);
  const draftRef = useRef({ dateKey, progress, thoughts });
  const saveSeq = useRef(0);
  const onSaveRef = useRef(onSave);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    draftRef.current = { dateKey, progress, thoughts };
  }, [dateKey, progress, thoughts]);

  const runSave = useCallback(async (key: string, p: string, t: string) => {
    const seq = ++saveSeq.current;
    const isCurrentDraft = () =>
      draftRef.current.dateKey === key &&
      draftRef.current.progress === p &&
      draftRef.current.thoughts === t;

    if (isCurrentDraft()) setStatus("saving");
    try {
      await onSaveRef.current(key, { progress: p, thoughts: t });
      if (seq !== saveSeq.current) return;
      if (isCurrentDraft()) {
        dirtyRef.current = false;
        setDirty(false);
        setStatus("saved");
      }
    } catch {
      if (seq === saveSeq.current && isCurrentDraft()) {
        dirtyRef.current = true;
        setDirty(true);
        setStatus("error");
      }
    }
  }, []);

  // Debounced autosave while typing.
  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      void runSave(dateKey, progress, thoughts);
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [dirty, dateKey, progress, thoughts, runSave]);

  // Flush any unsaved text if the user leaves the Journal view.
  useEffect(() => {
    return () => {
      const draft = draftRef.current;
      if (!dirtyRef.current) return;
      void onSaveRef.current(draft.dateKey, {
        progress: draft.progress,
        thoughts: draft.thoughts,
      }).catch(() => {
        // The store surfaces the error banner if this background save fails.
      });
    };
  }, []);

  const markDirty = () => {
    dirtyRef.current = true;
    setDirty(true);
    setStatus("idle");
  };

  const handleProgressChange = (value: string) => {
    setProgress(value);
    markDirty();
  };

  const handleThoughtsChange = (value: string) => {
    setThoughts(value);
    markDirty();
  };

  const flushNow = () => {
    if (!dirty && status !== "error") return;
    dirtyRef.current = false;
    void runSave(dateKey, progress, thoughts);
  };

  const changeDate = (nextDate: string) => {
    if (!isValidDateKey(nextDate) || nextDate === dateKey) return;

    const draft = draftRef.current;
    if (dirtyRef.current) {
      dirtyRef.current = false;
      setDirty(false);
      void runSave(draft.dateKey, draft.progress, draft.thoughts);
    }

    const entry = journal[nextDate];
    dirtyRef.current = false;
    setDirty(false);
    setStatus("idle");
    setDateKey(nextDate);
    setProgress(entry?.progress ?? "");
    setThoughts(entry?.thoughts ?? "");
  };

  const isToday = dateKey === todayKey;
  const hasUnsaved = dirty || status === "error";
  const savedDates = Object.keys(journal)
    .filter(
      (key) =>
        isValidDateKey(key) &&
        Boolean(
          journal[key]?.progress.trim() || journal[key]?.thoughts.trim(),
        ),
    )
    .sort((a, b) => b.localeCompare(a));

  return (
    <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pb-16 pt-6 md:px-8 md:pt-9">
      <div className="flex min-w-0 flex-col gap-5">
        <section className="rise-in flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
              Journal
            </p>
            <h1 className="mt-2.5 text-[30px] font-semibold leading-tight tracking-[-0.04em] text-slate-900 sm:text-[38px]">
              Daily journal.
            </h1>
            <p className="mt-2 text-[14px] leading-6 text-slate-500">
              Write down the day&apos;s progress and thoughts.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {!isToday ? (
              <button
                type="button"
                onClick={() => changeDate(todayKey)}
                className="h-10 rounded-full border border-slate-200/80 bg-white px-4 text-[12.5px] font-semibold text-slate-600 shadow-sm transition-all hover:border-brand/30 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 active:scale-[0.98]"
              >
                Today
              </button>
            ) : null}
            <div className="inline-flex h-11 items-center rounded-full border border-slate-200/80 bg-white p-1 shadow-[0_10px_24px_-16px_rgba(15,23,42,0.35)]">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => changeDate(addDays(dateKey, -1))}
                className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                <ChevronLeftIcon className="h-4 w-4" strokeWidth={2.2} />
              </button>
              <label htmlFor={dateId} className="sr-only">
                Journal date
              </label>
              <input
                id={dateId}
                type="date"
                value={dateKey}
                onChange={(event) => changeDate(event.target.value)}
                className="h-9 w-[130px] rounded-full border-0 bg-transparent px-2 text-center font-mono text-[12.5px] font-semibold tabular-nums text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              />
              <button
                type="button"
                aria-label="Next day"
                onClick={() => changeDate(addDays(dateKey, 1))}
                className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                <ChevronRightIcon className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] font-medium text-slate-500">
            {isToday ? "Today · " : ""}
            {formatLongDate(dateKey)}
          </p>
          <div className="flex items-center gap-2.5">
            <span
              role="status"
              aria-live="polite"
              className={cn(
                "inline-flex items-center gap-1.5 text-[12px] font-medium",
                status === "error"
                  ? "text-red-600"
                  : status === "saved"
                    ? "text-emerald-600"
                    : dirty || status === "saving"
                      ? "text-slate-500"
                      : "text-slate-400",
              )}
            >
              {status === "saved" ? (
                <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.4} />
              ) : (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    status === "error"
                      ? "bg-red-500"
                      : status === "saving"
                        ? "animate-pulse bg-amber-400"
                        : dirty
                          ? "bg-slate-300"
                          : "bg-emerald-500",
                  )}
                />
              )}
              {status === "saving"
                ? "Saving…"
                : status === "saved"
                  ? "Saved"
                  : status === "error"
                    ? "Couldn't save"
                    : dirty
                      ? "Unsaved changes"
                      : "Auto-saves as you type"}
            </span>
            {hasUnsaved ? (
              <button
                type="button"
                onClick={flushNow}
                className="h-8 rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-semibold text-slate-700 shadow-sm transition-colors hover:border-brand/30 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                {status === "error" ? "Try again" : "Save now"}
              </button>
            ) : null}
          </div>
        </div>

        <section className="rise-in overflow-hidden rounded-[26px] border border-black/[0.06] bg-white shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]">
          <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
              <JournalIcon className="h-4 w-4" />
            </span>
            <label
              htmlFor={progressId}
              className="text-[16px] font-semibold tracking-[-0.02em] text-slate-900"
            >
              Progress
            </label>
          </div>
          <div className="p-4 sm:p-6">
            <textarea
              id={progressId}
              value={progress}
              onChange={(event) => handleProgressChange(event.target.value)}
              rows={7}
              maxLength={MAX_LENGTH}
              placeholder="What did you get done today? Wins, habit check-ins, notes…"
              className="min-h-[168px] w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3.5 text-[14px] leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand/50 focus:bg-white focus:ring-4 focus:ring-brand/10"
            />
          </div>
        </section>

        <section className="rise-in overflow-hidden rounded-[26px] border border-black/[0.06] bg-white shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]">
          <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <JournalIcon className="h-4 w-4" />
            </span>
            <label
              htmlFor={thoughtsId}
              className="text-[16px] font-semibold tracking-[-0.02em] text-slate-900"
            >
              Thoughts
            </label>
          </div>
          <div className="p-4 sm:p-6">
            <textarea
              id={thoughtsId}
              value={thoughts}
              onChange={(event) => handleThoughtsChange(event.target.value)}
              rows={8}
              maxLength={MAX_LENGTH}
              placeholder="How did the day feel? What's on your mind?"
              className="min-h-[190px] w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3.5 text-[14px] leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand/50 focus:bg-white focus:ring-4 focus:ring-brand/10"
            />
          </div>
        </section>

        <section className="rise-in">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Saved journals
            </h2>
            <span className="text-[11px] text-slate-400">
              {savedDates.length}{" "}
              {savedDates.length === 1 ? "entry" : "entries"}
            </span>
          </div>
          {savedDates.length === 0 ? (
            <p className="mt-2 px-1 text-[11.5px] text-slate-400">
              No saved journals yet.
            </p>
          ) : (
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {savedDates.map((savedDate) => {
                const entry = journal[savedDate];
                const entryProgress = entry?.progress.trim() ?? "";
                const entryThoughts = entry?.thoughts.trim() ?? "";
                return (
                  <button
                    key={savedDate}
                    type="button"
                    onClick={() => changeDate(savedDate)}
                    aria-current={savedDate === dateKey ? "date" : undefined}
                    className={cn(
                      "flex min-w-0 flex-col gap-1.5 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                      savedDate === dateKey
                        ? "border-brand/30 bg-brand-soft/60"
                        : "border-slate-200/80 bg-white hover:border-brand/30 hover:bg-slate-50/70",
                    )}
                  >
                    <span
                      className={cn(
                        "text-[11.5px] font-semibold tabular-nums",
                        savedDate === dateKey ? "text-brand" : "text-slate-600",
                      )}
                    >
                      {formatLongDate(savedDate)}
                    </span>
                    <span className="text-[11px] leading-[18px] text-slate-500">
                      <span className="font-semibold text-slate-600">
                        Progress:{" "}
                      </span>
                      {entryProgress ? (
                        <span className="whitespace-pre-wrap break-words">
                          {entryProgress}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </span>
                    <span className="text-[11px] leading-[18px] text-slate-500">
                      <span className="font-semibold text-slate-600">
                        Thoughts:{" "}
                      </span>
                      {entryThoughts ? (
                        <span className="whitespace-pre-wrap break-words">
                          {entryThoughts}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
