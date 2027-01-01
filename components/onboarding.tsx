"use client";

import { useId, useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import {
  SUGGESTED_HABITS,
  createId,
  formatHabitTime,
  type HabitDraft,
} from "@/lib/habits";
import { Brand } from "./brand";
import {
  ArrowRightIcon,
  CalendarCheckIcon,
  CheckIcon,
  CloudIcon,
  GridIcon,
  ListChecksIcon,
  PlusIcon,
  XIcon,
} from "./icons";
import { TimeInput } from "./time-input";

type CustomHabit = {
  id: string;
  name: string;
  time?: string;
  endTime?: string;
  selected: boolean;
};

const FEATURES = [
  {
    icon: ListChecksIcon,
    title: "One-tap daily check-ins",
    description: "Your whole list, ready to tick off each day.",
  },
  {
    icon: GridIcon,
    title: "A month at a glance",
    description: "Every daily check-in fills the monthly grid for you.",
  },
  {
    icon: CalendarCheckIcon,
    title: "Fair from day one",
    description: "Habits added later never count days before they existed.",
  },
];

export function Onboarding({
  onComplete,
}: {
  onComplete: (drafts: HabitDraft[]) => Promise<void> | void;
}) {
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
    () => new Set(SUGGESTED_HABITS.map((habit) => habit.key)),
  );
  const [customHabits, setCustomHabits] = useState<CustomHabit[]>([]);
  const [customName, setCustomName] = useState("");
  const [customTime, setCustomTime] = useState("");
  const [customEndTime, setCustomEndTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const nameId = useId();
  const timeId = useId();
  const endTimeId = useId();
  const errorId = useId();

  const allSelected = SUGGESTED_HABITS.every((habit) =>
    selectedKeys.has(habit.key),
  );
  const selectedCustomCount = customHabits.filter(
    (habit) => habit.selected,
  ).length;
  const totalSelected = selectedKeys.size + selectedCustomCount;

  function toggleSuggestion(key: string) {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedKeys(
      allSelected
        ? new Set()
        : new Set(SUGGESTED_HABITS.map((habit) => habit.key)),
    );
  }

  function toggleCustom(id: string) {
    setCustomHabits((current) =>
      current.map((habit) =>
        habit.id === id ? { ...habit, selected: !habit.selected } : habit,
      ),
    );
  }

  function removeCustom(id: string) {
    setCustomHabits((current) =>
      current.filter((habit) => habit.id !== id),
    );
  }

  function handleAddCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) {
      setError("Give your habit a name first.");
      return;
    }
    const duplicate =
      SUGGESTED_HABITS.some(
        (habit) => habit.name.toLowerCase() === trimmed.toLowerCase(),
      ) ||
      customHabits.some(
        (habit) => habit.name.toLowerCase() === trimmed.toLowerCase(),
      );
    if (duplicate) {
      setError("That habit is already on your list.");
      return;
    }
    if (customEndTime && !customTime) {
      setError("Add a start time before the end time.");
      return;
    }
    if (customTime && customEndTime && customTime === customEndTime) {
      setError("End time must be different from the start time.");
      return;
    }

    setCustomHabits((current) => [
      ...current,
      {
        id: createId(),
        name: trimmed,
        ...(customTime ? { time: customTime } : {}),
        ...(customTime && customEndTime ? { endTime: customEndTime } : {}),
        selected: true,
      },
    ]);
    setCustomName("");
    setCustomTime("");
    setCustomEndTime("");
    setError(null);
  }

  async function handleStart() {
    if (isSubmitting) return;
    const drafts: HabitDraft[] = [];
    for (const habit of SUGGESTED_HABITS) {
      if (selectedKeys.has(habit.key)) {
        drafts.push({
          name: habit.name,
          ...(habit.time ? { time: habit.time } : {}),
          ...(habit.time && habit.endTime ? { endTime: habit.endTime } : {}),
        });
      }
    }
    for (const habit of customHabits) {
      if (habit.selected) {
        drafts.push({
          name: habit.name,
          ...(habit.time ? { time: habit.time } : {}),
          ...(habit.time && habit.endTime ? { endTime: habit.endTime } : {}),
        });
      }
    }
    if (drafts.length === 0) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onComplete(drafts);
    } catch (submitFailure) {
      setSubmitError(
        submitFailure instanceof Error
          ? submitFailure.message
          : "Couldn't save your habits to Supabase. Please try again.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-6 md:px-8 md:py-8">
        <Brand />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/70 px-3 py-1.5 text-[11.5px] font-medium text-slate-500 shadow-sm backdrop-blur">
          <CloudIcon className="h-3.5 w-3.5 text-emerald-600" />
          Synced with Supabase
        </span>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-9 px-4 pb-16 md:px-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12 lg:pt-5">
        <section className="rise-in lg:sticky lg:top-10 lg:self-start">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">
            Set up · takes a minute
          </p>
          <h1 className="mt-4 text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.05em] text-slate-900 sm:text-5xl">
            Pick the habits worth keeping.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-slate-500">
            Choose everything you already do. This is your starting line — you
            can add more later, and each new habit starts from the day you add
            it.
          </p>

          <ul className="mt-9 space-y-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex items-start gap-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] border border-slate-200/80 bg-white text-brand shadow-[0_6px_16px_-10px_rgba(15,23,42,0.35)]">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-slate-800">
                      {feature.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-5 text-slate-500">
                      {feature.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rise-in-delayed rounded-[30px] border border-black/[0.06] bg-white/95 p-5 shadow-[0_30px_70px_-32px_rgba(15,23,42,0.3)] backdrop-blur sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-slate-900">
                Your current habits
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-slate-500">
                Start with the ones you already do. Untick anything that
                isn&apos;t part of your routine yet.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-[11.5px] font-semibold tabular-nums text-brand">
              {totalSelected} selected
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Suggested
            </p>
            <button
              type="button"
              onClick={toggleSelectAll}
              className="rounded-md text-[12px] font-semibold text-brand underline-offset-4 transition-colors hover:text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              {allSelected ? "Clear all" : "Select all"}
            </button>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {SUGGESTED_HABITS.map((habit) => {
              const selected = selectedKeys.has(habit.key);
              return (
                <button
                  key={habit.key}
                  type="button"
                  role="checkbox"
                  aria-checked={selected}
                  onClick={() => toggleSuggestion(habit.key)}
                  className={cn(
                    "group flex min-h-[56px] w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.99]",
                    selected
                      ? "border-brand/30 bg-brand-soft/80 shadow-[0_8px_20px_-16px_rgba(29,78,216,0.7)]"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] border-[1.5px] transition-all duration-150",
                      selected
                        ? "border-brand bg-brand text-white shadow-[0_4px_10px_-5px_rgba(29,78,216,0.9)]"
                        : "border-slate-300 bg-white text-transparent group-hover:border-slate-400",
                    )}
                  >
                    <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {habit.time ? (
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-medium tracking-tight ring-1",
                            selected
                              ? "bg-white text-brand ring-brand/10"
                              : "bg-slate-100 text-slate-500 ring-slate-200/70",
                          )}
                        >
                          {formatHabitTime(habit)}
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "text-[13.5px] font-medium leading-5",
                          selected ? "text-slate-900" : "text-slate-600",
                        )}
                      >
                        {habit.name}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {customHabits.length > 0 ? (
            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Added by you
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {customHabits.map((habit) => (
                  <div
                    key={habit.id}
                    className={cn(
                      "flex items-stretch overflow-hidden rounded-2xl border transition-all duration-150",
                      habit.selected
                        ? "border-brand/30 bg-brand-soft/80"
                        : "border-slate-200 bg-white",
                    )}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={habit.selected}
                      onClick={() => toggleCustom(habit.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-inset"
                    >
                      <span
                        className={cn(
                          "grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] border-[1.5px] transition-all duration-150",
                          habit.selected
                            ? "border-brand bg-brand text-white"
                            : "border-slate-300 bg-white text-transparent",
                        )}
                      >
                        <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        {habit.time ? (
                          <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-brand ring-1 ring-brand/10">
                            {formatHabitTime(habit)}
                          </span>
                        ) : null}
                        <span className="break-words text-[13.5px] font-medium leading-5 text-slate-900">
                          {habit.name}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCustom(habit.id)}
                      aria-label={`Remove ${habit.name}`}
                      className="grid w-9 shrink-0 place-items-center text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-300"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4">
            <p className="text-[13px] font-semibold text-slate-700">
              Add your own
            </p>
            <form
              onSubmit={handleAddCustom}
              noValidate
              className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_104px_auto_104px_auto]"
            >
              <label htmlFor={nameId} className="sr-only">
                Custom habit name
              </label>
              <input
                id={nameId}
                type="text"
                value={customName}
                onChange={(event) => {
                  setCustomName(event.target.value);
                  if (error) setError(null);
                }}
                maxLength={80}
                autoComplete="off"
                placeholder="e.g. Drink 2L water"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className="h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
              />
              <label htmlFor={timeId} className="sr-only">
                Custom habit start time (optional)
              </label>
              <TimeInput
                id={timeId}
                value={customTime}
                onChange={(nextTime) => {
                  setCustomTime(nextTime);
                  if (!nextTime) setCustomEndTime("");
                  if (error) setError(null);
                }}
                aria-label="Optional start time"
                className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] text-slate-700 outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
              />
              <span
                aria-hidden="true"
                className="hidden items-center justify-center text-slate-300 sm:flex"
              >
                –
              </span>
              <label htmlFor={endTimeId} className="sr-only">
                Custom habit end time (optional)
              </label>
              <TimeInput
                id={endTimeId}
                value={customEndTime}
                onChange={(nextEndTime) => {
                  setCustomEndTime(nextEndTime);
                  if (error) setError(null);
                }}
                aria-label="Optional end time"
                className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] text-slate-700 outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 active:scale-[0.98]"
              >
                <PlusIcon className="h-4 w-4" strokeWidth={2.2} />
                Add
              </button>
            </form>
            {error ? (
              <p
                id={errorId}
                role="alert"
                className="mt-2 text-[12.5px] font-medium text-red-600"
              >
                {error}
              </p>
            ) : (
              <p className="mt-2 text-[11.5px] text-slate-400">
                Time or a from–to time frame is optional. New habits begin
                today.
              </p>
            )}
          </div>

          {submitError ? (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-100 bg-red-50/70 px-4 py-3 text-[12.5px] leading-5 text-red-700"
            >
              {submitError}
            </p>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] leading-5 text-slate-400">
              {totalSelected === 0
                ? "Select at least one habit to begin."
                : `${totalSelected} habit${totalSelected === 1 ? "" : "s"} ready · you can add more anytime`}
            </p>
            <button
              type="button"
              onClick={handleStart}
              disabled={totalSelected === 0 || isSubmitting}
              aria-busy={isSubmitting}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(29,78,216,0.9)] transition-all hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
            >
              {isSubmitting ? "Saving to Supabase…" : "Start tracking"}
              {isSubmitting ? null : (
                <ArrowRightIcon className="h-4 w-4" strokeWidth={2.2} />
              )}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
