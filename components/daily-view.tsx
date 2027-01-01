"use client";

import { cn } from "@/lib/cn";
import {
  addDays,
  formatHabitTime,
  formatLongDate,
  formatPercentNumber,
  formatShortDate,
  getDayStats,
  getGreeting,
  getMonthInfoFromKey,
  getMonthStats,
  type Completions,
  type Habit,
  type Rule,
  type RuleDraft,
  type Todo,
} from "@/lib/habits";
import {
  ArrowUpRightIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloudIcon,
  InfoIcon,
  PencilIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
} from "./icons";
import { ProgressRing } from "./progress-ring";
import { RulesSection } from "./rules-section";
import { TodoSection } from "./todo-section";

type DailyViewProps = {
  habits: Habit[];
  completions: Completions;
  rules: Rule[];
  todos: Todo[];
  dateKey: string;
  todayKey: string;
  minDateKey: string;
  onDateChange: (dateKey: string) => void;
  onToggle: (habitId: string, dateKey: string) => void;
  onOpenMonthly: () => void;
  onAddHabit: () => void;
  onEditHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onAddRule: (draft: RuleDraft) => Promise<void> | void;
  onUpdateRule: (ruleId: string, draft: RuleDraft) => Promise<void> | void;
  onReorderRules: (orderedIds: string[]) => Promise<void> | void;
  onDeleteRule: (ruleId: string) => Promise<void> | void;
  onAddTodo: (dateKey: string, text: string) => Promise<void> | void;
  onUpdateTodo: (todoId: string, text: string) => Promise<void> | void;
  onToggleTodo: (todoId: string) => Promise<void> | void;
  onDeleteTodo: (todoId: string) => Promise<void> | void;
};

function progressMessage(done: number, total: number) {
  if (total === 0) return "No habits to track on this day yet.";
  if (done === total) {
    return "Everything is checked off. That's a perfect day — enjoy it.";
  }
  if (done === 0) {
    return "A fresh page. Pick one small habit and start there.";
  }
  const remaining = total - done;
  return `${remaining} habit${remaining === 1 ? "" : "s"} to go. Keep the rhythm gentle.`;
}

export function DailyView({
  habits,
  completions,
  rules,
  todos,
  dateKey,
  todayKey,
  minDateKey,
  onDateChange,
  onToggle,
  onOpenMonthly,
  onAddHabit,
  onEditHabit,
  onDeleteHabit,
  onAddRule,
  onUpdateRule,
  onReorderRules,
  onDeleteRule,
  onAddTodo,
  onUpdateTodo,
  onToggleTodo,
  onDeleteTodo,
}: DailyViewProps) {
  const isToday = dateKey === todayKey;
  const dayStats = getDayStats(habits, completions, dateKey);
  const { activeHabits, doneCount, total, percent } = dayStats;
  const allDone = total > 0 && doneCount === total;

  const monthInfo = getMonthInfoFromKey(dateKey.slice(0, 7));
  const monthly = getMonthStats(
    habits,
    completions,
    monthInfo.year,
    monthInfo.monthIndex,
    todayKey,
  );

  const heading = isToday
    ? `${getGreeting(new Date().getHours())}.`
    : "A day in review.";
  const subheading = isToday
    ? "A little progress, checked off."
    : "Tap to update this day — it stays in sync with your month.";

  return (
    <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-16 pt-6 md:px-8 md:pt-9">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_332px] lg:gap-7">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="rise-in order-1 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="hidden md:block">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
                {isToday ? "Today · " : ""}
                {formatLongDate(dateKey)}
              </p>
              <h1 className="mt-2.5 text-[30px] font-semibold leading-tight tracking-[-0.04em] text-slate-900 sm:text-[38px]">
                {heading}
              </h1>
              <p className="mt-2 text-[14px] leading-6 text-slate-500">
                {subheading}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {!isToday ? (
                <button
                  type="button"
                  onClick={() => onDateChange(todayKey)}
                  className="h-10 rounded-full border border-slate-200/80 bg-white px-4 text-[12.5px] font-semibold text-slate-600 shadow-sm transition-all hover:border-brand/30 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 active:scale-[0.98]"
                >
                  Today
                </button>
              ) : null}
              <div className="inline-flex h-11 items-center rounded-full border border-slate-200/80 bg-white p-1 shadow-[0_10px_24px_-16px_rgba(15,23,42,0.35)]">
                <button
                  type="button"
                  aria-label="Previous day"
                  disabled={dateKey <= minDateKey}
                  onClick={() => onDateChange(addDays(dateKey, -1))}
                  className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ChevronLeftIcon className="h-4 w-4" strokeWidth={2.2} />
                </button>
                <span className="min-w-[68px] px-1 text-center text-[12.5px] font-semibold tabular-nums text-slate-700">
                  {formatShortDate(dateKey)}
                </span>
                <button
                  type="button"
                  aria-label="Next day"
                  disabled={dateKey >= todayKey}
                  onClick={() => onDateChange(addDays(dateKey, 1))}
                  className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ChevronRightIcon className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            </div>
          </section>

          <section className="rise-in relative order-3 overflow-hidden rounded-[28px] bg-[#102356] p-6 text-white shadow-[0_28px_64px_-30px_rgba(15,34,87,0.7)] sm:p-8 md:order-2">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 left-1/3 h-56 w-56 rounded-full bg-sky-400/10 blur-3xl"
            />
            <div className="relative flex items-center justify-between gap-6">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-200/80">
                  Daily progress
                </p>
                <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-[44px] font-semibold leading-none tracking-[-0.045em] tabular-nums sm:text-[52px]">
                    {formatPercentNumber(percent)}%
                  </span>
                  <span className="text-[13px] font-medium text-blue-100/75">
                    {doneCount} of {total} habit{total === 1 ? "" : "s"} checked
                  </span>
                </div>
                <div className="mt-5 h-2 w-full max-w-sm overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-200 transition-[width] duration-500 ease-out"
                    style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                  />
                </div>
                <p className="mt-3.5 max-w-sm text-[12.5px] leading-5 text-blue-100/65">
                  {progressMessage(doneCount, total)}
                </p>
              </div>

              <div className="hidden shrink-0 sm:block">
                <ProgressRing
                  percent={percent}
                  size={118}
                  strokeWidth={9}
                  trackColor="rgba(255,255,255,0.12)"
                  progressColor="#7dd3fc"
                >
                  <div className="text-center">
                    <div className="text-[25px] font-semibold leading-none tracking-tight tabular-nums text-white">
                      {doneCount}
                      <span className="text-[15px] text-blue-200/70">
                        /{total}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-blue-200/60">
                      done
                    </div>
                  </div>
                </ProgressRing>
              </div>
            </div>
          </section>

          <section className="rise-in order-2 overflow-hidden rounded-[26px] border border-black/[0.06] bg-white shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)] md:order-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-slate-900">
                  {isToday ? "Today's checklist" : "Checklist for this day"}
                </h2>
                <p className="mt-0.5 hidden md:block text-[12.5px] leading-5 text-slate-500">
                  {isToday
                    ? "Tap a habit to mark it done. It updates Monthly automatically."
                    : "Tap a habit to update this day. Changes sync with Monthly."}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold tabular-nums text-slate-600">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    allDone ? "bg-emerald-500" : "bg-brand",
                  )}
                />
                {doneCount} / {total} done
              </span>
            </div>

            {activeHabits.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
                  <PlusIcon className="h-5 w-5" />
                </span>
                <p className="mt-4 text-[15px] font-semibold text-slate-800">
                  Nothing to check off on this day
                </p>
                <p className="mt-1 max-w-xs text-[13px] leading-6 text-slate-500">
                  Habits only appear from the day they were added.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {activeHabits.map((habit) => {
                  const done = Boolean(completions[habit.id]?.[dateKey]);
                  return (
                    <li
                      key={habit.id}
                      className={cn(
                        "flex items-stretch transition-colors",
                        done ? "bg-slate-50/60" : "hover:bg-slate-50/80",
                      )}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={done}
                        onClick={() => onToggle(habit.id, dateKey)}
                        className="group flex min-w-0 flex-1 items-center gap-3.5 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/35 sm:gap-4 md:pl-7 md:pr-3"
                      >
                        <span
                          className={cn(
                            "grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[8px] border-[1.5px] transition-all duration-200 group-active:scale-95",
                            done
                              ? "border-brand bg-brand text-white shadow-[0_6px_14px_-7px_rgba(29,78,216,0.9)]"
                              : "border-slate-300 bg-white text-transparent group-hover:border-brand/60 group-hover:bg-brand-soft/60",
                          )}
                        >
                          <CheckIcon className="h-4 w-4" strokeWidth={3} />
                        </span>

                        <span className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="flex w-[96px] shrink-0 items-center">
                            {habit.time ? (
                              <span
                                className={cn(
                                  "whitespace-nowrap rounded-lg px-2 py-1 font-mono text-[11px] font-medium tracking-tight ring-1",
                                  done
                                    ? "bg-white text-slate-400 ring-slate-200/80"
                                    : "bg-brand-soft text-brand ring-brand/10",
                                )}
                              >
                                {formatHabitTime(habit)}
                              </span>
                            ) : null}
                          </span>
                          <span
                            className={cn(
                              "min-w-0 text-[15px] font-medium leading-6 transition-colors",
                              done
                                ? "text-slate-400 line-through decoration-slate-300 decoration-[1.5px]"
                                : "text-slate-800",
                            )}
                          >
                            {habit.name}
                          </span>
                        </span>

                        <span
                          className={cn(
                            "hidden shrink-0 text-[11.5px] font-semibold transition-colors sm:inline-flex",
                            done
                              ? "text-emerald-600"
                              : "text-transparent group-hover:text-slate-400",
                          )}
                        >
                          {done ? "Done" : "Mark done"}
                        </span>
                      </button>

                      <div className="hidden shrink-0 items-center gap-1 py-2 pr-6 md:flex">
                        <button
                          type="button"
                          onClick={() => onEditHabit(habit.id)}
                          aria-label={`Edit ${habit.name}`}
                          title="Edit habit"
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white hover:text-brand hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
                        >
                          <PencilIcon className="h-[15px] w-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(habit.id)}
                          aria-label={`Delete ${habit.name}`}
                          title="Delete habit"
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                        >
                          <TrashIcon className="h-[15px] w-[15px]" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {allDone ? (
              <div className="flex items-center gap-3 border-t border-emerald-100 bg-emerald-50/60 px-5 py-4 sm:px-7">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                  <SparklesIcon className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-emerald-900">
                    All done for {isToday ? "today" : "this day"}.
                  </p>
                  <p className="text-[12px] leading-5 text-emerald-700/80">
                    Every habit on the list is checked off.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5 sm:px-7">
              <p className="text-[12px] leading-5 text-slate-400">
                Missing a habit? Add it and it starts today.
              </p>
              <button
                type="button"
                onClick={onAddHabit}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[12px] font-semibold text-slate-600 shadow-sm transition-all hover:border-brand/30 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 active:scale-[0.98]"
              >
                <PlusIcon className="h-3.5 w-3.5" strokeWidth={2.4} />
                Add habit
              </button>
            </div>
          </section>

          <div className="order-4">
            <TodoSection
              key={dateKey}
              todos={todos}
              dateKey={dateKey}
              isToday={isToday}
              onAddTodo={onAddTodo}
              onUpdateTodo={onUpdateTodo}
              onToggleTodo={onToggleTodo}
              onDeleteTodo={onDeleteTodo}
            />
          </div>

          <div className="order-5">
            <RulesSection
              habits={habits}
              rules={rules}
              onAddRule={onAddRule}
              onUpdateRule={onUpdateRule}
              onReorderRules={onReorderRules}
              onDeleteRule={onDeleteRule}
            />
          </div>
        </div>

        <aside className="rise-in min-w-0 space-y-5">
          <section className="rounded-[26px] border border-black/[0.06] bg-white p-6 shadow-[0_24px_60px_-38px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Monthly progress
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <CalendarIcon className="h-[17px] w-[17px]" />
              </span>
            </div>
            <p className="mt-4 text-[13px] font-medium text-slate-500">
              {monthInfo.label}
            </p>
            <div className="mt-1.5 flex items-end justify-between gap-3">
              <p className="text-[40px] font-semibold leading-none tracking-[-0.045em] tabular-nums text-slate-900">
                {formatPercentNumber(monthly.percent)}
                <span className="text-[22px] text-slate-400">%</span>
              </p>
              <p className="pb-1 text-right text-[11.5px] leading-5 text-slate-400">
                {monthly.totalDone} of {monthly.totalExpected}
                <br />
                check-ins
              </p>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand to-sky-400 transition-[width] duration-500 ease-out"
                style={{
                  width: `${Math.min(100, Math.max(0, monthly.percent))}%`,
                }}
              />
            </div>
            <button
              type="button"
              onClick={onOpenMonthly}
              className="mt-5 inline-flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-[12.5px] font-semibold text-slate-700 transition-all hover:border-brand/30 hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 active:scale-[0.99]"
            >
              Open monthly grid
              <ArrowUpRightIcon className="h-4 w-4" strokeWidth={2} />
            </button>
          </section>

          <section className="rounded-[26px] border border-amber-200/50 bg-[#fffdf8] p-6 shadow-[0_24px_60px_-40px_rgba(120,83,20,0.35)]">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700/90">
              <InfoIcon className="h-4 w-4" />
              How new habits count
            </div>
            <p className="mt-3 text-[13px] leading-6 text-slate-600">
              Habits added later start on the day you add them. Earlier days
              stay empty — and they&apos;re left out of your progress, so your
              monthly score stays fair.
            </p>
          </section>

          <p className="flex items-center gap-2 px-2 text-[11.5px] text-slate-400">
            <CloudIcon className="h-3.5 w-3.5 text-emerald-600" />
            Shared tracker · synced with Supabase.
          </p>
        </aside>
      </div>
    </main>
  );
}
