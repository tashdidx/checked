export type Habit = {
  id: string;
  name: string;
  time?: string;
  /** Optional end time for a time frame such as 10:00–11:30. */
  endTime?: string;
  /** Local calendar date (YYYY-MM-DD) the habit was added. */
  createdAt: string;
};

export type Completions = Record<string, Record<string, boolean>>;

export type JournalEntry = {
  progress: string;
  thoughts: string;
};

export type JournalEntries = Record<string, JournalEntry>;

export type Rule = {
  id: string;
  text: string;
  /** Optional habit this rule belongs to. Missing means a general rule. */
  habitId?: string;
};

export type RuleDraft = {
  text: string;
  habitId?: string;
};

/** A quick task on the daily to-do list. Each task belongs to one date. */
export type Todo = {
  id: string;
  text: string;
  /** Local calendar date (YYYY-MM-DD) this task belongs to. */
  dateKey: string;
  done: boolean;
};

export type TodoDraft = {
  text: string;
};

export type TrackerState = {
  onboarded: boolean;
  habits: Habit[];
  completions: Completions;
  journal: JournalEntries;
  rules: Rule[];
  todos: Todo[];
};

export type HabitDraft = {
  name: string;
  time?: string;
  endTime?: string;
};

export type SuggestedHabit = HabitDraft & {
  key: string;
};

export const EMPTY_STATE: TrackerState = {
  onboarded: false,
  habits: [],
  completions: {},
  journal: {},
  rules: [],
  todos: [],
};

export const SUGGESTED_HABITS: SuggestedHabit[] = [
  { key: "wake", name: "Wake up", time: "10:00" },
  { key: "study", name: "Study 1 hour", time: "10:15" },
  { key: "dopamine", name: "Dopamine Detox", time: "12:00" },
  { key: "esha", name: "Pray Esha", time: "08:00" },
  { key: "screen", name: "Screen-free before bed", time: "12:00" },
  { key: "log", name: "Log today's progress", time: "12:15" },
  { key: "pullups", name: "2 sets of pull ups" },
  { key: "youtube", name: "Maximum two hours of youtube" },
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return { year, monthIndex: month - 1, day };
}

export function dateKeyFromParts(year: number, monthIndex: number, day: number) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_KEY_RE.test(value)) return false;
  const { year, monthIndex, day } = parseDateKey(value);
  const date = new Date(Date.UTC(year, monthIndex, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === monthIndex &&
    date.getUTCDate() === day
  );
}

export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && TIME_RE.test(value);
}

export function toDateKey(date: Date) {
  return dateKeyFromParts(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The tracker's calendar rolls over at 6:00 AM local time, not midnight. */
export const DAY_ROLLOVER_HOUR = 6;

/** The tracker date for a moment in time. Before 6 AM it's still the previous day. */
export function getTodayKey(now = new Date()) {
  const date = new Date(now);
  if (date.getHours() < DAY_ROLLOVER_HOUR) {
    date.setDate(date.getDate() - 1);
  }
  return toDateKey(date);
}

/** The next moment the tracker's calendar will roll over to the next day. */
export function getNextDayRollover(now = new Date()) {
  const next = new Date(now);
  next.setHours(DAY_ROLLOVER_HOUR, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

/** Local date from a YYYY-MM-DD key (never parsed as UTC by Date). */
export function fromDateKey(key: string) {
  const { year, monthIndex, day } = parseDateKey(key);
  return new Date(year, monthIndex, day);
}

export function addDays(key: string, delta: number) {
  const { year, monthIndex, day } = parseDateKey(key);
  const date = new Date(Date.UTC(year, monthIndex, day + delta));
  return dateKeyFromParts(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}

export function eachDateKey(startKey: string, endKey: string) {
  if (startKey > endKey) return [];
  const keys: string[] = [];
  let cursor = startKey;
  while (cursor <= endKey) {
    keys.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return keys;
}

export function countDaysInclusive(startKey: string, endKey: string) {
  if (startKey > endKey) return 0;
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const startUtc = Date.UTC(start.year, start.monthIndex, start.day);
  const endUtc = Date.UTC(end.year, end.monthIndex, end.day);
  return Math.round((endUtc - startUtc) / 86_400_000) + 1;
}

export function monthKeyFromParts(year: number, monthIndex: number) {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function parseMonthKey(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return { year, monthIndex: month - 1 };
}

export function addMonths(monthKey: string, delta: number) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const date = new Date(Date.UTC(year, monthIndex + delta, 1));
  return monthKeyFromParts(date.getUTCFullYear(), date.getUTCMonth());
}

export function getMonthInfo(year: number, monthIndex: number) {
  const safeMonthIndex = Math.min(Math.max(monthIndex, 0), 11);
  const daysInMonth = new Date(
    Date.UTC(year, safeMonthIndex + 1, 0),
  ).getUTCDate();
  const dayKeys = Array.from({ length: daysInMonth }, (_, index) =>
    dateKeyFromParts(year, safeMonthIndex, index + 1),
  );
  return {
    year,
    monthIndex: safeMonthIndex,
    label: `${MONTHS[safeMonthIndex]} ${year}`,
    monthKey: `${year}-${pad2(safeMonthIndex + 1)}`,
    startKey: dateKeyFromParts(year, safeMonthIndex, 1),
    endKey: dayKeys[dayKeys.length - 1],
    dayKeys,
  };
}

export function getMonthInfoFromKey(monthKey: string) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return getMonthInfo(year, monthIndex);
}

function weekdayIndex(key: string) {
  const { year, monthIndex, day } = parseDateKey(key);
  return new Date(Date.UTC(year, monthIndex, day)).getUTCDay();
}

export function getWeekdayShort(key: string) {
  return WEEKDAYS_SHORT[weekdayIndex(key)];
}

export function getWeekdayLong(key: string) {
  return WEEKDAYS_LONG[weekdayIndex(key)];
}

export function isWeekend(key: string) {
  const index = weekdayIndex(key);
  return index === 0 || index === 6;
}

export function formatLongDate(key: string) {
  const { monthIndex, day, year } = parseDateKey(key);
  return `${getWeekdayLong(key)}, ${day} ${MONTHS[monthIndex]} ${year}`;
}

export function formatShortDate(key: string) {
  const { monthIndex, day } = parseDateKey(key);
  return `${day} ${MONTHS_SHORT[monthIndex]}`;
}

export function formatShortWeekdayDate(key: string) {
  return `${getWeekdayShort(key)}, ${formatShortDate(key)}`;
}

export function getGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `habit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function validateHabitDraft(draft: HabitDraft): HabitDraft {
  const name = draft.name.trim();
  if (!name) throw new Error("Give your habit a name first.");
  if (name.length > 80) {
    throw new Error("Habit names can be at most 80 characters.");
  }

  const time = draft.time?.trim() || undefined;
  if (time && !isValidTime(time)) {
    throw new Error("That time doesn't look valid. Use HH:MM.");
  }

  const endTime = draft.endTime?.trim() || undefined;
  if (endTime && !time) {
    throw new Error("Add a start time before the end time.");
  }
  if (endTime && !isValidTime(endTime)) {
    throw new Error("That end time doesn't look valid. Use HH:MM.");
  }
  if (endTime && endTime === time) {
    throw new Error("End time must be different from the start time.");
  }

  return {
    name,
    ...(time ? { time } : {}),
    ...(endTime ? { endTime } : {}),
  };
}

export function makeHabit(draft: HabitDraft, createdAt: string): Habit {
  return {
    id: createId(),
    ...validateHabitDraft(draft),
    createdAt,
  };
}

export function validateRuleDraft(draft: RuleDraft): RuleDraft {
  const text = draft.text.trim();
  if (!text) throw new Error("Write the rule first.");
  if (text.length > 300) {
    throw new Error("Rules can be at most 300 characters.");
  }
  const habitId = draft.habitId?.trim() || undefined;
  return { text, ...(habitId ? { habitId } : {}) };
}

export const TODO_MAX_LENGTH = 200;

export function validateTodoDraft(draft: TodoDraft): TodoDraft {
  const text = draft.text.trim();
  if (!text) throw new Error("Write the task first.");
  if (text.length > TODO_MAX_LENGTH) {
    throw new Error(`Tasks can be at most ${TODO_MAX_LENGTH} characters.`);
  }
  return { text };
}

/** Todos that belong to a given day, in the order they were added. */
export function getTodosForDate(todos: Todo[], dateKey: string) {
  return todos.filter((todo) => todo.dateKey === dateKey);
}

/** Convert a stored 24-hour HH:MM value to a 12-hour display without AM/PM. */
export function formatTime12Hour(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return time;
  const hour12 = hours % 12 || 12;
  return `${String(hour12).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** Display label for a single time or a from–to time frame (12-hour style). */
export function formatHabitTime(habit: Pick<Habit, "time" | "endTime">) {
  if (!habit.time) return "";
  const start = formatTime12Hour(habit.time);
  return habit.endTime
    ? `${start}–${formatTime12Hour(habit.endTime)}`
    : start;
}

/** Minutes since 06:00; times before 6 AM wrap to the end of the day. */
export const HABIT_DAY_BASELINE_MINUTES = 6 * 60;

export function getTimeSortMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const total = hours * 60 + minutes;
  return (
    (total - HABIT_DAY_BASELINE_MINUTES + 24 * 60) % (24 * 60)
  );
}

/** A time frame sorts by its end time; a single time sorts by itself. */
export function getHabitSortTime(habit: Pick<Habit, "time" | "endTime">) {
  if (!habit.time) return undefined;
  return habit.endTime ?? habit.time;
}

/**
 * Timed habits come first in clock order starting from 6 AM. Time frames sort
 * by their end time. Untimed habits keep their relative order at the end.
 */
export function sortHabitsByTime(habits: Habit[]): Habit[] {
  return [...habits].sort((a, b) => {
    const aKey = getHabitSortTime(a);
    const bKey = getHabitSortTime(b);
    if (aKey && bKey) {
      return getTimeSortMinutes(aKey) - getTimeSortMinutes(bKey);
    }
    if (aKey) return -1;
    if (bKey) return 1;
    return 0;
  });
}

export function isHabitActiveOn(habit: Habit, dateKey: string) {
  return habit.createdAt <= dateKey;
}

export function getCompletion(
  completions: Completions,
  habitId: string,
  dateKey: string,
) {
  return Boolean(completions[habitId]?.[dateKey]);
}

export function countCompletions(
  habitId: string,
  completions: Completions,
  startKey: string,
  endKey: string,
) {
  if (startKey > endKey) return 0;
  const dates = completions[habitId];
  if (!dates) return 0;
  let count = 0;
  for (const key of eachDateKey(startKey, endKey)) {
    if (dates[key]) count += 1;
  }
  return count;
}

export function percentOf(done: number, total: number) {
  if (total <= 0) return 0;
  return (done / total) * 100;
}

export function formatPercentNumber(percent: number) {
  const rounded = Math.round(percent * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatPercentValue(percent: number) {
  return `${formatPercentNumber(percent)}%`;
}

export type DayStats = {
  activeHabits: Habit[];
  doneCount: number;
  total: number;
  percent: number;
};

export function getDayStats(
  habits: Habit[],
  completions: Completions,
  dateKey: string,
): DayStats {
  const activeHabits = sortHabitsByTime(
    habits.filter((habit) => habit.createdAt <= dateKey),
  );
  const doneCount = activeHabits.filter((habit) =>
    getCompletion(completions, habit.id, dateKey),
  ).length;
  const total = activeHabits.length;
  return { activeHabits, doneCount, total, percent: percentOf(doneCount, total) };
}

export type HabitMonthStat = {
  habit: Habit;
  startKey: string;
  expectedDays: number;
  doneCount: number;
  percent: number;
  addedLaterInMonth: boolean;
};

export type MonthStats = {
  month: ReturnType<typeof getMonthInfo>;
  activeEndKey: string | null;
  habits: HabitMonthStat[];
  totalDone: number;
  totalExpected: number;
  percent: number;
  daysElapsed: number;
  perfectDays: number;
};

/**
 * Monthly totals only count days that have actually happened, and each habit
 * only starts counting on the day it was added. Days before that are ignored
 * in both the numerator and the denominator.
 */
export function getMonthStats(
  habits: Habit[],
  completions: Completions,
  year: number,
  monthIndex: number,
  todayKey: string,
): MonthStats {
  const month = getMonthInfo(year, monthIndex);
  let activeEndKey: string | null = null;
  if (todayKey >= month.startKey) {
    activeEndKey = todayKey < month.endKey ? todayKey : month.endKey;
  }

  if (!activeEndKey) {
    return {
      month,
      activeEndKey: null,
      habits: [],
      totalDone: 0,
      totalExpected: 0,
      percent: 0,
      daysElapsed: 0,
      perfectDays: 0,
    };
  }

  const visibleHabits = sortHabitsByTime(
    habits.filter((habit) => habit.createdAt <= activeEndKey),
  );

  const habitStats: HabitMonthStat[] = visibleHabits.map((habit) => {
    const startKey =
      habit.createdAt > month.startKey ? habit.createdAt : month.startKey;
    const expectedDays = countDaysInclusive(startKey, activeEndKey);
    const doneCount = countCompletions(
      habit.id,
      completions,
      startKey,
      activeEndKey,
    );
    return {
      habit,
      startKey,
      expectedDays,
      doneCount,
      percent: percentOf(doneCount, expectedDays),
      addedLaterInMonth: habit.createdAt > month.startKey,
    };
  });

  const totalDone = habitStats.reduce((sum, item) => sum + item.doneCount, 0);
  const totalExpected = habitStats.reduce(
    (sum, item) => sum + item.expectedDays,
    0,
  );

  let perfectDays = 0;
  for (const dayKey of month.dayKeys) {
    if (dayKey > activeEndKey) break;
    const activeStats = habitStats.filter(
      (item) => item.habit.createdAt <= dayKey,
    );
    if (
      activeStats.length > 0 &&
      activeStats.every((item) =>
        getCompletion(completions, item.habit.id, dayKey),
      )
    ) {
      perfectDays += 1;
    }
  }

  return {
    month,
    activeEndKey,
    habits: habitStats,
    totalDone,
    totalExpected,
    percent: percentOf(totalDone, totalExpected),
    daysElapsed: countDaysInclusive(month.startKey, activeEndKey),
    perfectDays,
  };
}

export type DayTotal = { done: number; total: number } | null;

/** Per-day totals for the footer of the monthly grid. */
export function getDayTotals(stats: MonthStats, completions: Completions) {
  const totals: Record<string, DayTotal> = {};
  const { activeEndKey, habits, month } = stats;

  for (const dayKey of month.dayKeys) {
    if (!activeEndKey || dayKey > activeEndKey) {
      totals[dayKey] = null;
      continue;
    }
    const activeStats = habits.filter(
      (item) => item.habit.createdAt <= dayKey,
    );
    if (activeStats.length === 0) {
      totals[dayKey] = null;
      continue;
    }
    const done = activeStats.filter((item) =>
      getCompletion(completions, item.habit.id, dayKey),
    ).length;
    totals[dayKey] = { done, total: activeStats.length };
  }

  return totals;
}

export function getEarliestHabitDate(habits: Habit[], fallback: string) {
  if (habits.length === 0) return fallback;
  return habits.reduce(
    (earliest, habit) =>
      habit.createdAt < earliest ? habit.createdAt : earliest,
    habits[0].createdAt,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Validate and clean state read from localStorage. Returns null when there is
 * no usable saved tracker, which sends the user to onboarding.
 */
export function sanitizeTrackerState(raw: unknown): TrackerState | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.habits)) return null;

  const habits: Habit[] = [];
  const seenIds = new Set<string>();

  for (const item of raw.habits) {
    if (!isRecord(item)) continue;
    const { id, name, time, endTime, createdAt } = item;
    if (typeof id !== "string" || id.length === 0 || seenIds.has(id)) continue;
    if (typeof name !== "string" || name.trim().length === 0) continue;
    if (!isValidDateKey(createdAt)) continue;
    seenIds.add(id);
    const validTime = isValidTime(time) ? time : undefined;
    const validEndTime =
      validTime && isValidTime(endTime) && endTime !== validTime
        ? endTime
        : undefined;
    habits.push({
      id,
      name: name.trim().slice(0, 80),
      ...(validTime ? { time: validTime } : {}),
      ...(validEndTime ? { endTime: validEndTime } : {}),
      createdAt,
    });
  }

  if (habits.length === 0) return null;

  const completions: Completions = {};
  if (isRecord(raw.completions)) {
    for (const [habitId, value] of Object.entries(raw.completions)) {
      if (!seenIds.has(habitId) || !isRecord(value)) continue;
      const dates: Record<string, boolean> = {};
      for (const [dateKey, checked] of Object.entries(value)) {
        if (checked === true && isValidDateKey(dateKey)) {
          dates[dateKey] = true;
        }
      }
      if (Object.keys(dates).length > 0) {
        completions[habitId] = dates;
      }
    }
  }

  return {
    onboarded: true,
    habits,
    completions,
    journal: {},
    rules: [],
    todos: [],
  };
}
