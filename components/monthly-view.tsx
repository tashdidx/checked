"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import {
  addMonths,
  formatHabitTime,
  formatLongDate,
  formatPercentNumber,
  formatPercentValue,
  formatShortDate,
  formatShortWeekdayDate,
  getDayStats,
  getDayTotals,
  getMonthInfoFromKey,
  getMonthStats,
  getWeekdayShort,
  isWeekend,
  parseDateKey,
  type Completions,
  type Habit,
} from "@/lib/habits";
import {
  ArrowRightIcon,
  CalendarCheckIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  SparklesIcon,
  SunIcon,
  TrashIcon,
} from "./icons";
import { ProgressRing } from "./progress-ring";

type MonthlyViewProps = {
  habits: Habit[];
  completions: Completions;
  monthKey: string;
  todayKey: string;
  minMonthKey: string;
  maxMonthKey: string;
  onMonthChange: (monthKey: string) => void;
  onToggle: (habitId: string, dateKey: string) => void;
  onOpenToday: () => void;
  onEditHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
};

const HABIT_HEADER =
  "sticky left-0 z-40 h-[62px] border-b border-r border-white/10 bg-[#0f2257] px-3 text-left align-middle text-[10px] font-semibold uppercase tracking-[0.12em] text-white md:px-5 md:text-[11px] md:tracking-[0.14em]";
const METRIC_HEADER =
  "hidden h-[62px] border-b border-r border-white/10 bg-[#13286a] px-1 text-center align-middle text-[10px] font-semibold uppercase tracking-[0.08em] text-blue-100/80 md:table-cell md:sticky md:z-30";
const HABIT_CELL =
  "sticky left-0 z-20 h-[54px] border-b border-r border-slate-100 bg-white px-3 py-2.5 text-left align-middle md:px-5";
const METRIC_CELL =
  "hidden h-[54px] border-b border-r border-slate-100 bg-white px-2 text-center align-middle text-[13px] font-semibold tabular-nums md:table-cell md:sticky md:z-20";
const FOOTER_HABIT =
  "sticky left-0 z-30 border-r border-slate-200/80 bg-[#eef2f9] px-3 py-3 text-left align-middle md:px-5";
const FOOTER_METRIC =
  "hidden border-r border-slate-200/80 bg-[#f4f6fb] px-2 text-center align-middle text-[12px] font-semibold tabular-nums md:table-cell md:sticky md:z-20";

export function MonthlyView({
  habits,
  completions,
  monthKey,
  todayKey,
  minMonthKey,
  maxMonthKey,
  onMonthChange,
  onToggle,
  onOpenToday,
  onEditHabit,
  onDeleteHabit,
}: MonthlyViewProps) {
  const month = getMonthInfoFromKey(monthKey);
  const monthStats = getMonthStats(
    habits,
    completions,
    month.year,
    month.monthIndex,
    todayKey,
  );
  const todayStats = getDayStats(habits, completions, todayKey);
  const dayTotals = getDayTotals(monthStats, completions);
  const isCurrentMonth = monthKey === maxMonthKey;
  const canGoPrevious = monthKey > minMonthKey;
  const canGoNext = monthKey < maxMonthKey;
  const dayCount = month.dayKeys.length;
  const totalHabits = monthStats.habits.length;

  const elapsedDayKeys = monthStats.activeEndKey
    ? month.dayKeys.filter((dayKey) => dayKey <= monthStats.activeEndKey!)
    : [];

  const gridStyle = {
    "--grid-width-mobile": `${150 + dayCount * 44}px`,
    "--grid-width-desktop": `${320 + 64 + 84 + dayCount * 44}px`,
  } as unknown as CSSProperties;

  return (
    <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 pb-16 pt-6 md:px-8 md:pt-9">
      <div className="space-y-5">
        <section className="rise-in flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
              Monthly overview
            </p>
            <h1 className="mt-2.5 text-[32px] font-semibold leading-tight tracking-[-0.045em] text-slate-900 sm:text-[40px]">
              {month.label}
            </h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-6 text-slate-500">
              Every habit and every day in one calm grid. Tap any box to update
              it — it syncs with Daily automatically.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!isCurrentMonth ? (
              <button
                type="button"
                onClick={() => onMonthChange(maxMonthKey)}
                className="h-10 rounded-full border border-slate-200/80 bg-white px-4 text-[12.5px] font-semibold text-slate-600 shadow-sm transition-all hover:border-brand/30 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 active:scale-[0.98]"
              >
                This month
              </button>
            ) : null}
            <div className="inline-flex h-11 items-center rounded-full border border-slate-200/80 bg-white p-1 shadow-[0_10px_24px_-16px_rgba(15,23,42,0.35)]">
              <button
                type="button"
                aria-label="Previous month"
                disabled={!canGoPrevious}
                onClick={() => onMonthChange(addMonths(monthKey, -1))}
                className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronLeftIcon className="h-4 w-4" strokeWidth={2.2} />
              </button>
              <span className="grid h-9 w-9 place-items-center text-slate-400">
                <CalendarIcon className="h-4 w-4" />
              </span>
              <button
                type="button"
                aria-label="Next month"
                disabled={!canGoNext}
                onClick={() => onMonthChange(addMonths(monthKey, 1))}
                className="grid h-9 w-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronRightIcon className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </section>

        <section className="rise-in grid gap-4 md:grid-cols-3">
          <div className="relative flex flex-col overflow-hidden rounded-[26px] bg-[#102356] p-6 text-white shadow-[0_26px_60px_-30px_rgba(15,34,87,0.65)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-blue-500/25 blur-3xl"
            />
            <div className="relative flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-200/80">
                  Monthly progress
                </p>
                <p className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.045em] tabular-nums">
                  {formatPercentNumber(monthStats.percent)}
                  <span className="text-[22px] text-blue-200/70">%</span>
                </p>
                <p className="mt-2 text-[12.5px] leading-5 text-blue-100/70">
                  {monthStats.totalDone} of {monthStats.totalExpected} check-ins
                </p>
              </div>
              <div className="shrink-0">
                <ProgressRing
                  percent={monthStats.percent}
                  size={76}
                  strokeWidth={7}
                  trackColor="rgba(255,255,255,0.14)"
                  progressColor="#7dd3fc"
                >
                  <CalendarCheckIcon className="h-6 w-6 text-sky-200" />
                </ProgressRing>
              </div>
            </div>
            <div className="relative mt-auto pt-5">
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-200 transition-[width] duration-500 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(0, monthStats.percent))}%`,
                  }}
                />
              </div>
              <p className="mt-2.5 text-[11.5px] text-blue-100/55">
                {monthStats.daysElapsed} day
                {monthStats.daysElapsed === 1 ? "" : "s"} counted
                {monthStats.activeEndKey
                  ? ` · through ${formatShortDate(monthStats.activeEndKey)}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-col rounded-[26px] border border-black/[0.06] bg-white p-6 shadow-[0_24px_60px_-38px_rgba(15,23,42,0.35)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Today&apos;s progress
                </p>
                <p className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.045em] tabular-nums text-slate-900">
                  {formatPercentNumber(todayStats.percent)}
                  <span className="text-[22px] text-slate-400">%</span>
                </p>
                <p className="mt-2 text-[12.5px] leading-5 text-slate-500">
                  {todayStats.doneCount} of {todayStats.total} habit
                  {todayStats.total === 1 ? "" : "s"} done
                </p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <SunIcon className="h-[18px] w-[18px]" />
              </span>
            </div>
            <div className="mt-auto pt-5">
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-sky-400 transition-[width] duration-500 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(0, todayStats.percent))}%`,
                  }}
                />
              </div>
              <button
                type="button"
                onClick={onOpenToday}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md text-[12px] font-semibold text-brand transition-colors hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                Open today&apos;s list
                <ArrowRightIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            </div>
          </div>

          <div className="flex flex-col rounded-[26px] border border-black/[0.06] bg-white p-6 shadow-[0_24px_60px_-38px_rgba(15,23,42,0.35)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Perfect days
                </p>
                <p className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.045em] tabular-nums text-slate-900">
                  {monthStats.perfectDays}
                  <span className="text-[18px] font-medium tracking-normal text-slate-400">
                    {" "}
                    / {monthStats.daysElapsed}
                  </span>
                </p>
                <p className="mt-2 text-[12.5px] leading-5 text-slate-500">
                  Days with every habit checked
                </p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-500 ring-1 ring-amber-100">
                <SparklesIcon className="h-[18px] w-[18px]" />
              </span>
            </div>
            <div className="mt-auto pt-5">
              <div className="flex flex-wrap gap-1.5" aria-hidden="true">
                {elapsedDayKeys.length > 0 ? (
                  elapsedDayKeys.map((dayKey) => {
                    const total = dayTotals[dayKey];
                    const perfect = Boolean(
                      total && total.total > 0 && total.done === total.total,
                    );
                    const some = Boolean(total && total.done > 0);
                    return (
                      <span
                        key={dayKey}
                        title={`${formatShortWeekdayDate(dayKey)} · ${
                          total
                            ? `${total.done} of ${total.total} done`
                            : "no habits yet"
                        }`}
                        className={cn(
                          "h-[7px] w-[7px] rounded-full",
                          perfect
                            ? "bg-emerald-500"
                            : some
                              ? "bg-sky-300"
                              : "bg-slate-200",
                        )}
                      />
                    );
                  })
                ) : (
                  <span className="text-[11.5px] text-slate-400">
                    No days counted yet
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-[11.5px] text-slate-400">
                Each dot is one day this month
              </p>
            </div>
          </div>
        </section>

        <section className="rise-in overflow-hidden rounded-[26px] border border-black/[0.06] bg-white shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-slate-900">
                Habit grid
              </h2>
              <p className="mt-0.5 text-[12.5px] leading-5 text-slate-500">
                Check-ins made here appear in Daily, and the other way around.
              </p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11.5px] font-semibold text-emerald-700 ring-1 ring-emerald-100 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Synced with Daily
            </span>
          </div>
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11.5px] font-medium text-slate-400 md:hidden">
            Swipe sideways to see every day →
          </div>

          <div className="thin-scrollbar overflow-x-auto">
            <table
              style={gridStyle}
              className="month-grid table-fixed border-separate border-spacing-0 text-left"
            >
              <colgroup>
                <col className="w-[150px] md:w-[320px]" />
                <col className="hidden md:table-column md:w-[64px]" />
                <col className="hidden md:table-column md:w-[84px]" />
                {month.dayKeys.map((dayKey) => (
                  <col key={dayKey} className="w-[44px]" />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" className={HABIT_HEADER}>
                    Habit / Routine
                  </th>
                  <th
                    scope="col"
                    className={cn(METRIC_HEADER, "md:left-[320px]")}
                  >
                    Done
                  </th>
                  <th
                    scope="col"
                    className={cn(METRIC_HEADER, "md:left-[384px]")}
                  >
                    Progress
                  </th>
                  {month.dayKeys.map((dayKey) => {
                    const isToday = dayKey === todayKey;
                    const weekend = isWeekend(dayKey);
                    const { day } = parseDateKey(dayKey);
                    return (
                      <th
                        key={dayKey}
                        scope="col"
                        aria-label={`${formatLongDate(dayKey)}${isToday ? " (today)" : ""}`}
                        title={formatLongDate(dayKey)}
                        className={cn(
                          "h-[62px] w-[44px] border-b border-r border-white/[0.07] px-0 text-center align-middle font-medium last:border-r-0",
                          isToday
                            ? "bg-[#2f6bff]"
                            : weekend
                              ? "bg-[#162b6b]"
                              : "bg-[#13286a]",
                        )}
                      >
                        <span
                          className={cn(
                            "block text-[9.5px] font-semibold uppercase tracking-[0.08em]",
                            isToday
                              ? "text-blue-50/90"
                              : "text-blue-200/55",
                          )}
                        >
                          {getWeekdayShort(dayKey)}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 block text-[13px] font-semibold tabular-nums",
                            isToday
                              ? "text-white"
                              : weekend
                                ? "text-blue-100/80"
                                : "text-white/95",
                          )}
                        >
                          {day}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {monthStats.habits.map((stat) => {
                  const { habit } = stat;
                  const habitComplete =
                    stat.expectedDays > 0 &&
                    stat.doneCount === stat.expectedDays;
                  return (
                    <tr key={habit.id}>
                      <th scope="row" className={HABIT_CELL}>
                        <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="hidden w-[96px] shrink-0 items-center md:flex">
                                {habit.time ? (
                                  <span className="whitespace-nowrap rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-tight text-brand ring-1 ring-brand/10">
                                    {formatHabitTime(habit)}
                                  </span>
                                ) : null}
                              </span>
                              <span
                                className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-slate-800 md:text-[13.5px]"
                                title={habit.name}
                              >
                                {habit.name}
                              </span>
                            </div>
                            {stat.addedLaterInMonth ? (
                              <span
                                className="inline-flex w-fit max-w-full items-center truncate rounded-md bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-amber-700 ring-1 ring-amber-200/70"
                                title={`Added ${formatShortDate(habit.createdAt)}`}
                              >
                                Added {formatShortDate(habit.createdAt)}
                              </span>
                            ) : null}
                          </div>
                          <div className="hidden shrink-0 items-center gap-0.5 md:flex">
                            <button
                              type="button"
                              onClick={() => onEditHabit(habit.id)}
                              aria-label={`Edit ${habit.name}`}
                              title="Edit habit"
                              className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition-colors hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 md:h-7 md:w-7"
                            >
                              <PencilIcon className="h-3.5 w-3.5 md:h-4 md:w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteHabit(habit.id)}
                              aria-label={`Delete ${habit.name}`}
                              title="Delete habit"
                              className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 md:h-7 md:w-7"
                            >
                              <TrashIcon className="h-3.5 w-3.5 md:h-4 md:w-4" />
                            </button>
                          </div>
                        </div>
                      </th>

                      <td
                        className={cn(
                          METRIC_CELL,
                          "md:left-[320px]",
                          habitComplete ? "text-emerald-600" : "text-slate-700",
                        )}
                        title={`Done on ${stat.doneCount} of ${stat.expectedDays} active days`}
                      >
                        {stat.doneCount}
                      </td>
                      <td
                        className={cn(
                          METRIC_CELL,
                          "md:left-[384px]",
                          habitComplete ? "text-emerald-600" : "text-slate-800",
                        )}
                        title={`${stat.doneCount} of ${stat.expectedDays} active days`}
                      >
                        {formatPercentValue(stat.percent)}
                      </td>

                      {month.dayKeys.map((dayKey) => {
                        const notYet = dayKey < habit.createdAt;
                        const upcoming = dayKey > todayKey;
                        const active = !notYet && !upcoming;
                        const checked =
                          active &&
                          Boolean(completions[habit.id]?.[dayKey]);
                        const isToday = dayKey === todayKey;
                        const weekend = isWeekend(dayKey);

                        return (
                          <td
                            key={dayKey}
                            className={cn(
                              "h-[54px] w-[44px] border-b border-r border-slate-100 p-0 text-center align-middle last:border-r-0",
                              isToday && "bg-brand-soft/40",
                              weekend && !isToday && "bg-slate-50/40",
                            )}
                          >
                            {active ? (
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                aria-label={`${habit.name} on ${formatLongDate(dayKey)}${isToday ? " (today)" : ""}`}
                                title={`${formatShortDate(dayKey)} · ${checked ? "Done" : "Not done"}`}
                                onClick={() => onToggle(habit.id, dayKey)}
                                className="group/cell mx-auto grid h-11 w-11 place-items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                              >
                                <span
                                  className={cn(
                                    "grid h-[25px] w-[25px] place-items-center rounded-[7px] border-[1.5px] transition-all duration-150",
                                    checked
                                      ? "border-brand bg-brand text-white shadow-[0_5px_12px_-6px_rgba(29,78,216,0.9)] group-active/cell:scale-90"
                                      : "border-brand/50 bg-white text-transparent group-hover/cell:border-brand group-hover/cell:bg-brand-soft group-active/cell:scale-90",
                                  )}
                                >
                                  <CheckIcon
                                    className="h-3.5 w-3.5"
                                    strokeWidth={3.2}
                                  />
                                </span>
                              </button>
                            ) : notYet ? (
                              <span className="sr-only">Not added yet</span>
                            ) : (
                              <span title="Upcoming day">
                                <span
                                  aria-hidden="true"
                                  className="mx-auto block h-5 w-5 rounded-[6px] border border-slate-200/70 bg-slate-50/80"
                                />
                                <span className="sr-only">Upcoming day</span>
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>

              <tfoot>
                <tr>
                  <th scope="row" className={FOOTER_HABIT}>
                    <span className="block text-[11.5px] font-semibold leading-4 text-slate-700 md:text-[12.5px]">
                      Total completed
                    </span>
                    <span className="mt-0.5 block text-[10px] font-medium leading-4 text-slate-400">
                      out of {totalHabits} habit{totalHabits === 1 ? "" : "s"}
                    </span>
                  </th>
                  <td
                    className={cn(
                      FOOTER_METRIC,
                      "left-[320px] text-slate-800",
                    )}
                  >
                    {monthStats.totalDone}
                  </td>
                  <td
                    className={cn(
                      FOOTER_METRIC,
                      "left-[384px] text-slate-900",
                    )}
                  >
                    {formatPercentValue(monthStats.percent)}
                  </td>
                  {month.dayKeys.map((dayKey) => {
                    const total = dayTotals[dayKey];
                    const isToday = dayKey === todayKey;
                    const perfect = Boolean(
                      total && total.total > 0 && total.done === total.total,
                    );
                    const tooltip = total
                      ? `${total.done} of ${total.total} completed on ${formatLongDate(dayKey)}`
                      : dayKey > todayKey
                        ? "Upcoming day"
                        : "No habits yet";
                    return (
                      <td
                        key={dayKey}
                        title={tooltip}
                        className={cn(
                          "h-[52px] w-[44px] border-r border-slate-100 bg-[#f4f6fb] px-0 text-center align-middle text-[12px] font-semibold tabular-nums last:border-r-0",
                          isToday && "bg-[#e9efff]",
                          perfect
                            ? "text-emerald-600"
                            : total
                              ? "text-slate-600"
                              : "text-slate-300",
                        )}
                      >
                        {total ? total.done : "–"}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-slate-500">
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-[4px] border-[1.5px] border-brand/50 bg-white" />
                Available
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="grid h-3.5 w-3.5 place-items-center rounded-[4px] bg-brand text-white">
                  <CheckIcon className="h-2.5 w-2.5" strokeWidth={3.4} />
                </span>
                Done
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-[4px] border border-slate-200 bg-slate-50" />
                Upcoming
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block w-3.5 text-center text-[13px] leading-none text-slate-300">
                  ·
                </span>
                Blank = habit not added yet
              </span>
            </div>
            <p className="text-[11.5px] leading-5 text-slate-400">
              Progress only counts days from the moment a habit was added
              through today. Upcoming days and earlier blank cells are left out
              of the percentage.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
