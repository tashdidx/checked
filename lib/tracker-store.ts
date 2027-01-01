"use client";

import { useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  EMPTY_STATE,
  createId,
  makeHabit,
  sanitizeTrackerState,
  validateHabitDraft,
  validateRuleDraft,
  validateTodoDraft,
  isValidDateKey,
  type Completions,
  type Habit,
  type HabitDraft,
  type JournalEntries,
  type JournalEntry,
  type Rule,
  type RuleDraft,
  type Todo,
  type TrackerState,
} from "./habits";
import { getSupabaseClient } from "./supabase";

/**
 * Legacy localStorage key. Read once and imported into Supabase when the
 * shared tracker is still empty.
 */
export const TRACKER_STORAGE_KEY = "checked-tracker-v1";

export type TrackerStatus = "loading" | "unconfigured" | "error" | "ready";

export type TrackerSnapshot = {
  status: TrackerStatus;
  state: TrackerState | null;
  /** Fatal connection/load error shown on the gate screen. */
  error: string | null;
  /** Non-fatal write/refresh error shown as a banner above the tracker. */
  syncError: string | null;
  saving: boolean;
};

type HabitRow = {
  id: string;
  name: string;
  time: string | null;
  end_time?: string | null;
  created_on: string;
  position: number;
};

type CompletionRow = {
  habit_id: string;
  completed_on: string;
};

type JournalRow = {
  entry_date: string;
  progress: string | null;
  thoughts: string | null;
};

type RuleRow = {
  id: string;
  text: string;
  habit_id: string | null;
  position?: number | null;
};

type TodoRow = {
  id: string;
  text: string;
  todo_date: string;
  done: boolean;
  position?: number | null;
};

const JOURNAL_MAX_LENGTH = 20_000;

function isMissingTableError(error: unknown) {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (code === "42P01" || code === "PGRST205") return true;
  }
  const message = rawMessage(error);
  return /Could not find the table|relation .* does not exist|schema cache/i.test(
    message,
  );
}

const INITIAL_SNAPSHOT: TrackerSnapshot = {
  status: "loading",
  state: null,
  error: null,
  syncError: null,
  saving: false,
};

let snapshot: TrackerSnapshot = INITIAL_SNAPSHOT;
let started = false;
let activeChannel: ReturnType<SupabaseClient["channel"]> | null = null;
let refreshTimer: number | null = null;
let refreshSeq = 0;
let pendingWrites = 0;
let refreshAfterWrites = false;
let writeChain: Promise<unknown> = Promise.resolve();
let windowListenersAttached = false;
let journalTableAvailable = false;
let rulesTableAvailable = false;
let todosTableAvailable = false;

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function setSnapshot(next: TrackerSnapshot) {
  snapshot = next;
  emit();
}

function rawMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  return "Something went wrong.";
}

export function describeTrackerError(error: unknown) {
  const message = rawMessage(error);

  if (/journal_entries/i.test(message) && isMissingTableError(error)) {
    return "Journal needs one quick Supabase update. Run supabase/schema.sql in the Supabase SQL editor, then try again.";
  }
  if (/tracker_rules/i.test(message) && isMissingTableError(error)) {
    return "Rules need one quick Supabase update. Run supabase/schema.sql in the Supabase SQL editor, then try again.";
  }
  if (/daily_todos/i.test(message) && isMissingTableError(error)) {
    return "To-dos need one quick Supabase update. Run supabase/schema.sql in the Supabase SQL editor, then try again.";
  }
  if (
    /Could not find the table|relation .* does not exist|schema cache/i.test(
      message,
    )
  ) {
    if (/end_time/i.test(message)) {
      return "Time frames need one quick Supabase update. Run supabase/schema.sql in the Supabase SQL editor, then try again.";
    }
    return "Supabase is connected, but the tracker tables are missing. Run supabase/schema.sql in the Supabase SQL editor, then try again.";
  }
  if (/Invalid API key|invalid api key|Invalid JWT|JWT expired/i.test(message)) {
    return "Supabase rejected the API key. Check NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and restart the app.";
  }
  if (
    /Failed to fetch|NetworkError|fetch failed|Load failed|ENOTFOUND|ECONNREFUSED/i.test(
      message,
    )
  ) {
    return "Couldn't reach Supabase. Check your internet connection and try again.";
  }
  if (/Invalid URL|supabaseUrl is required|supabaseKey is required/i.test(message)) {
    return "Check NEXT_PUBLIC_SUPABASE_URL and the publishable key in .env.local, then restart the app.";
  }

  return message;
}

async function fetchRemoteState(client: SupabaseClient): Promise<TrackerState> {
  const [habitsResult, completionsResult, journalResult, rulesResult, todosResult] =
    await Promise.all([
      client
        .from("habits")
        .select("*")
        .order("position", { ascending: true })
        .order("inserted_at", { ascending: true }),
      client.from("habit_completions").select("habit_id, completed_on"),
      client
        .from("journal_entries")
        .select("entry_date, progress, thoughts")
        .order("entry_date", { ascending: true }),
      client
        .from("tracker_rules")
        .select("*")
        .order("inserted_at", { ascending: true }),
      client
        .from("daily_todos")
        .select("*")
        .order("inserted_at", { ascending: true }),
    ]);

  if (habitsResult.error) throw habitsResult.error;
  if (completionsResult.error) throw completionsResult.error;

  let journalRows: JournalRow[] = [];
  if (journalResult.error) {
    // The journal table is added by re-running schema.sql. Until then the
    // rest of the tracker should keep working normally.
    if (!isMissingTableError(journalResult.error)) throw journalResult.error;
    journalTableAvailable = false;
  } else {
    journalTableAvailable = true;
    journalRows = (journalResult.data ?? []) as JournalRow[];
  }

  let ruleRows: RuleRow[] = [];
  if (rulesResult.error) {
    if (!isMissingTableError(rulesResult.error)) throw rulesResult.error;
    rulesTableAvailable = false;
  } else {
    rulesTableAvailable = true;
    ruleRows = (rulesResult.data ?? []) as RuleRow[];
  }

  let todoRows: TodoRow[] = [];
  if (todosResult.error) {
    if (!isMissingTableError(todosResult.error)) throw todosResult.error;
    todosTableAvailable = false;
  } else {
    todosTableAvailable = true;
    todoRows = (todosResult.data ?? []) as TodoRow[];
  }

  const habitRows = (habitsResult.data ?? []) as HabitRow[];
  const completionRows = (completionsResult.data ?? []) as CompletionRow[];

  const habits: Habit[] = habitRows.map((row) => ({
    id: row.id,
    name: row.name,
    ...(row.time ? { time: row.time } : {}),
    ...(row.time && row.end_time && row.end_time !== row.time
      ? { endTime: row.end_time }
      : {}),
    createdAt: row.created_on,
  }));

  const completions: Completions = {};
  for (const row of completionRows) {
    const dates = completions[row.habit_id] ?? {};
    dates[row.completed_on] = true;
    completions[row.habit_id] = dates;
  }

  const journal: JournalEntries = {};
  for (const row of journalRows) {
    if (!isValidDateKey(row.entry_date)) continue;
    const progress = row.progress ?? "";
    const thoughts = row.thoughts ?? "";
    if (!progress && !thoughts) continue;
    journal[row.entry_date] = { progress, thoughts };
  }

  // Sort by position when the column exists; rows without one keep insertion
  // order at the end so the app works before the schema is re-run.
  const orderedRuleRows = [...ruleRows].sort((a, b) => {
    const aPos =
      typeof a.position === "number" ? a.position : Number.MAX_SAFE_INTEGER;
    const bPos =
      typeof b.position === "number" ? b.position : Number.MAX_SAFE_INTEGER;
    return aPos - bPos;
  });
  const rules: Rule[] = [];
  for (const row of orderedRuleRows) {
    if (typeof row.id !== "string" || !row.id) continue;
    const text = typeof row.text === "string" ? row.text : "";
    if (!text) continue;
    rules.push({
      id: row.id,
      text,
      ...(row.habit_id ? { habitId: row.habit_id } : {}),
    });
  }

  const todos: Todo[] = [];
  for (const row of todoRows) {
    if (typeof row.id !== "string" || !row.id) continue;
    const text = typeof row.text === "string" ? row.text.trim() : "";
    if (!text || !isValidDateKey(row.todo_date)) continue;
    todos.push({
      id: row.id,
      text,
      dateKey: row.todo_date,
      done: Boolean(row.done),
    });
  }

  return {
    onboarded: habits.length > 0,
    habits,
    completions,
    journal,
    rules,
    todos,
  };
}

function readLegacyState(): TrackerState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TRACKER_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeTrackerState(JSON.parse(raw));
  } catch {
    return null;
  }
}

function isUniqueViolation(error: unknown) {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: unknown }).code === "23505",
  );
}

async function importLegacyState(
  client: SupabaseClient,
  legacy: TrackerState,
): Promise<void> {
  const habitRows = legacy.habits.map((habit, index) => ({
    id: habit.id,
    name: habit.name,
    time: habit.time ?? null,
    ...(habit.endTime ? { end_time: habit.endTime } : {}),
    created_on: habit.createdAt,
    position: index,
  }));

  const completionRows: CompletionRow[] = [];
  for (const habit of legacy.habits) {
    const dates = legacy.completions[habit.id] ?? {};
    for (const dateKey of Object.keys(dates)) {
      if (dates[dateKey]) {
        completionRows.push({ habit_id: habit.id, completed_on: dateKey });
      }
    }
  }

  const { error } = await client.from("habits").insert(habitRows);
  if (error && !isUniqueViolation(error)) throw error;

  if (completionRows.length > 0) {
    const { error: completionsError } = await client
      .from("habit_completions")
      .insert(completionRows);
    if (completionsError && !isUniqueViolation(completionsError)) {
      throw completionsError;
    }
  }

  try {
    window.localStorage.removeItem(TRACKER_STORAGE_KEY);
  } catch {
    // Ignore storage access errors; the import itself already succeeded.
  }
}

async function refresh(initial = false) {
  let client: SupabaseClient | null;
  try {
    client = getSupabaseClient();
  } catch (error) {
    setSnapshot({
      status: "error",
      state: null,
      error: describeTrackerError(error),
      syncError: null,
      saving: false,
    });
    return;
  }

  if (!client) {
    setSnapshot({
      status: "unconfigured",
      state: null,
      error: null,
      syncError: null,
      saving: false,
    });
    return;
  }

  const seq = ++refreshSeq;

  if (initial) {
    setSnapshot({
      status: "loading",
      state: snapshot.state,
      error: null,
      syncError: null,
      saving: snapshot.saving,
    });
  }

  try {
    let remote = await fetchRemoteState(client);

    if (remote.habits.length === 0) {
      const legacy = readLegacyState();
      if (legacy) {
        await importLegacyState(client, legacy);
        remote = await fetchRemoteState(client);
      }
    }

    if (seq !== refreshSeq) return;

    if (pendingWrites > 0) {
      refreshAfterWrites = true;
      return;
    }

    setSnapshot({
      status: "ready",
      state: remote,
      error: null,
      syncError: null,
      saving: false,
    });
  } catch (error) {
    if (seq !== refreshSeq) return;

    if (initial || !snapshot.state) {
      setSnapshot({
        status: "error",
        state: null,
        error: describeTrackerError(error),
        syncError: null,
        saving: false,
      });
    } else {
      setSnapshot({
        ...snapshot,
        syncError: describeTrackerError(error),
      });
    }
  }
}

function scheduleRefresh(delay = 150) {
  if (typeof window === "undefined") return;
  if (refreshTimer !== null) window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    refreshTimer = null;
    void refresh(false);
  }, delay);
}

function refreshOnFocus() {
  if (snapshot.status === "ready") scheduleRefresh(0);
}

function handleVisibilityChange() {
  if (document.visibilityState === "visible") refreshOnFocus();
}

function attachWindowListeners() {
  if (windowListenersAttached || typeof window === "undefined") return;
  windowListenersAttached = true;
  window.addEventListener("focus", refreshOnFocus);
  document.addEventListener("visibilitychange", handleVisibilityChange);
}

function subscribeRealtime(client: SupabaseClient) {
  if (activeChannel) return;
  activeChannel = client
    .channel("checked-shared-tracker")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "habits" },
      () => scheduleRefresh(),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "habit_completions" },
      () => scheduleRefresh(),
    );
  if (journalTableAvailable) {
    activeChannel = activeChannel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "journal_entries" },
      () => scheduleRefresh(),
    );
  }
  if (rulesTableAvailable) {
    activeChannel = activeChannel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "tracker_rules" },
      () => scheduleRefresh(),
    );
  }
  if (todosTableAvailable) {
    activeChannel = activeChannel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "daily_todos" },
      () => scheduleRefresh(),
    );
  }
  activeChannel = activeChannel.subscribe();
}

async function start() {
  if (started) return;
  started = true;
  attachWindowListeners();

  let client: SupabaseClient | null;
  try {
    client = getSupabaseClient();
  } catch (error) {
    setSnapshot({
      status: "error",
      state: null,
      error: describeTrackerError(error),
      syncError: null,
      saving: false,
    });
    return;
  }

  if (!client) {
    setSnapshot({
      status: "unconfigured",
      state: null,
      error: null,
      syncError: null,
      saving: false,
    });
    return;
  }

  await refresh(true);
  if (snapshot.status === "ready") subscribeRealtime(client);
}

export function retryTrackerConnection() {
  let client: SupabaseClient | null;
  try {
    client = getSupabaseClient();
  } catch (error) {
    setSnapshot({
      status: "error",
      state: null,
      error: describeTrackerError(error),
      syncError: null,
      saving: false,
    });
    return;
  }

  if (!client) {
    setSnapshot({
      status: "unconfigured",
      state: null,
      error: null,
      syncError: null,
      saving: false,
    });
    return;
  }

  if (snapshot.status !== "ready") {
    void refresh(true).then(() => {
      if (snapshot.status === "ready") subscribeRealtime(client);
    });
    return;
  }

  setSnapshot({ ...snapshot, syncError: null });
  scheduleRefresh(0);
}

function beginWrite() {
  pendingWrites += 1;
  if (!snapshot.saving) setSnapshot({ ...snapshot, saving: true });
}

function endWrite() {
  pendingWrites = Math.max(0, pendingWrites - 1);
  if (pendingWrites > 0) return;

  setSnapshot({ ...snapshot, saving: false });

  if (refreshAfterWrites) {
    refreshAfterWrites = false;
    scheduleRefresh(0);
  }
}

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const result = writeChain.then(task, task);
  writeChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

function applyState(nextState: TrackerState) {
  setSnapshot({
    ...snapshot,
    status: "ready",
    state: nextState,
    error: null,
    syncError: null,
    saving: pendingWrites > 0,
  });
}

function withCompletion(
  state: TrackerState,
  habitId: string,
  dateKey: string,
  done: boolean,
): TrackerState {
  const currentDates = state.completions[habitId] ?? {};
  const nextDates = { ...currentDates };
  if (done) nextDates[dateKey] = true;
  else delete nextDates[dateKey];

  const nextCompletions = { ...state.completions };
  if (Object.keys(nextDates).length === 0) delete nextCompletions[habitId];
  else nextCompletions[habitId] = nextDates;

  return { ...state, completions: nextCompletions };
}

/** Create the initial habits chosen during onboarding. */
export async function completeOnboarding(
  drafts: HabitDraft[],
  todayKey: string,
): Promise<void> {
  const existing = snapshot.state;
  if (!existing) throw new Error("The tracker is still loading.");

  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const newHabits = drafts.map((draft) => makeHabit(draft, todayKey));
  const rows = newHabits.map((habit, index) => ({
    id: habit.id,
    name: habit.name,
    time: habit.time ?? null,
    ...(habit.endTime ? { end_time: habit.endTime } : {}),
    created_on: habit.createdAt,
    position: existing.habits.length + index,
  }));

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { error } = await client.from("habits").insert(rows);
      if (error) throw error;
    });

    const latest = snapshot.state ?? existing;
    applyState({
      ...latest,
      onboarded: true,
      habits: [...latest.habits, ...newHabits],
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Add a single habit that starts on todayKey. */
export async function addHabit(
  draft: HabitDraft,
  todayKey: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const existing = snapshot.state;
  if (!existing) throw new Error("The tracker is still loading.");

  const habit = makeHabit(draft, todayKey);
  const row = {
    id: habit.id,
    name: habit.name,
    time: habit.time ?? null,
    ...(habit.endTime ? { end_time: habit.endTime } : {}),
    created_on: habit.createdAt,
    position: existing.habits.length,
  };

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { error } = await client.from("habits").insert(row);
      if (error) throw error;
    });

    const latest = snapshot.state ?? EMPTY_STATE;
    if (latest.habits.some((item) => item.id === habit.id)) return;
    applyState({
      ...latest,
      onboarded: true,
      habits: [...latest.habits, habit],
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Rename or reschedule an existing habit. History and check-ins stay intact. */
export async function updateHabit(
  habitId: string,
  draft: HabitDraft,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const existing = snapshot.state;
  if (!existing) throw new Error("The tracker is still loading.");

  const habit = existing.habits.find((item) => item.id === habitId);
  if (!habit) throw new Error("That habit no longer exists.");

  const clean = validateHabitDraft(draft);
  const name = clean.name;
  const time = clean.time ?? null;
  const endTime = clean.endTime ?? null;
  const previousEndTime = habit.endTime ?? null;

  const unchanged =
    habit.name === name &&
    (habit.time ?? null) === time &&
    previousEndTime === endTime;
  if (unchanged) return;

  const update: { name: string; time: string | null; end_time?: string | null } =
    { name, time };
  // Only mention end_time when it adds, changes, or clears a time frame. This
  // keeps edits working even before the optional end_time column is added.
  if (endTime !== null || previousEndTime !== null) {
    update.end_time = endTime;
  }

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { data, error } = await client
        .from("habits")
        .update(update)
        .eq("id", habitId)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("That habit no longer exists.");
      }
    });

    const latest = snapshot.state ?? existing;
    applyState({
      ...latest,
      habits: latest.habits.map((item) => {
        if (item.id !== habitId) return item;
        return {
          id: item.id,
          name,
          ...(time ? { time } : {}),
          ...(time && endTime ? { endTime } : {}),
          createdAt: item.createdAt,
        };
      }),
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Delete a habit and its check-in history. */
export async function deleteHabit(habitId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const existing = snapshot.state;
  if (!existing) throw new Error("The tracker is still loading.");
  if (!existing.habits.some((item) => item.id === habitId)) return;

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { error } = await client
        .from("habits")
        .delete()
        .eq("id", habitId);
      if (error) throw error;
    });

    const latest = snapshot.state ?? existing;
    const habits = latest.habits.filter((item) => item.id !== habitId);
    const completions = { ...latest.completions };
    delete completions[habitId];
    // Linked rules become general rules when their habit is removed.
    const rules = latest.rules.map((rule) =>
      rule.habitId === habitId
        ? { id: rule.id, text: rule.text }
        : rule,
    );

    applyState({
      ...latest,
      onboarded: habits.length > 0,
      habits,
      completions,
      rules,
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

async function setHabitCompletion(
  habitId: string,
  dateKey: string,
  done: boolean,
  todayKey: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const habit = state.habits.find((item) => item.id === habitId);
  if (!habit) return;
  if (dateKey < habit.createdAt || dateKey > todayKey) return;

  const currentlyDone = Boolean(state.completions[habitId]?.[dateKey]);
  if (currentlyDone === done) return;

  beginWrite();
  applyState(withCompletion(state, habitId, dateKey, done));

  try {
    await enqueueWrite(async () => {
      if (done) {
        const { error } = await client
          .from("habit_completions")
          .upsert(
            { habit_id: habitId, completed_on: dateKey },
            { onConflict: "habit_id,completed_on" },
          );
        if (error) throw error;
      } else {
        const { error } = await client
          .from("habit_completions")
          .delete()
          .eq("habit_id", habitId)
          .eq("completed_on", dateKey);
        if (error) throw error;
      }
    });
  } catch (error) {
    const latest = snapshot.state;
    if (latest && Boolean(latest.completions[habitId]?.[dateKey]) === done) {
      applyState(withCompletion(latest, habitId, dateKey, !done));
    }
    const message = describeTrackerError(error);
    setSnapshot({ ...snapshot, syncError: message });
    throw new Error(message);
  } finally {
    endWrite();
  }
}

/** Toggle a habit for a date; updates optimistically, then persists to Supabase. */
export async function toggleHabitCompletion(
  habitId: string,
  dateKey: string,
  todayKey: string,
): Promise<void> {
  const state = snapshot.state;
  if (!state) return;
  const nextDone = !Boolean(state.completions[habitId]?.[dateKey]);
  return setHabitCompletion(habitId, dateKey, nextDone, todayKey);
}

/** Add a general rule or a rule linked to one existing habit. */
export async function addRule(draft: RuleDraft): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const clean = validateRuleDraft(draft);
  const habitId =
    clean.habitId && state.habits.some((habit) => habit.id === clean.habitId)
      ? clean.habitId
      : undefined;
  const rule: Rule = {
    id: createId(),
    text: clean.text,
    ...(habitId ? { habitId } : {}),
  };

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { error } = await client.from("tracker_rules").insert({
        id: rule.id,
        text: rule.text,
        habit_id: habitId ?? null,
        position: state.rules.length,
      });
      if (error) throw error;
    });

    const latest = snapshot.state ?? state;
    if (latest.rules.some((item) => item.id === rule.id)) return;
    applyState({ ...latest, rules: [...latest.rules, rule] });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Edit a rule's text or which habit it belongs to. */
export async function updateRule(
  ruleId: string,
  draft: RuleDraft,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const existing = state.rules.find((rule) => rule.id === ruleId);
  if (!existing) throw new Error("That rule no longer exists.");

  const clean = validateRuleDraft(draft);
  const habitId =
    clean.habitId && state.habits.some((habit) => habit.id === clean.habitId)
      ? clean.habitId
      : undefined;

  if (existing.text === clean.text && existing.habitId === habitId) {
    return;
  }

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { data, error } = await client
        .from("tracker_rules")
        .update({ text: clean.text, habit_id: habitId ?? null })
        .eq("id", ruleId)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("That rule no longer exists.");
      }
    });

    const latest = snapshot.state ?? state;
    applyState({
      ...latest,
      rules: latest.rules.map((rule) =>
        rule.id === ruleId
          ? {
              id: rule.id,
              text: clean.text,
              ...(habitId ? { habitId } : {}),
            }
          : rule,
      ),
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

function sameRuleOrder(a: Rule[], b: Rule[]) {
  return (
    a.length === b.length && a.every((rule, index) => rule.id === b[index]?.id)
  );
}

/** Persist a new drag-and-drop order for the rules. */
export async function reorderRules(orderedIds: string[]): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const previous = state.rules;
  const remaining = new Map(previous.map((rule) => [rule.id, rule]));
  const next: Rule[] = [];
  for (const id of orderedIds) {
    const rule = remaining.get(id);
    if (!rule) continue;
    next.push(rule);
    remaining.delete(id);
  }
  for (const rule of previous) {
    if (remaining.has(rule.id)) next.push(rule);
  }
  if (sameRuleOrder(previous, next)) return;

  beginWrite();
  applyState({ ...state, rules: next });

  try {
    await enqueueWrite(async () => {
      for (const [index, rule] of next.entries()) {
        const { error } = await client
          .from("tracker_rules")
          .update({ position: index })
          .eq("id", rule.id);
        if (error) throw error;
      }
    });
  } catch (error) {
    const latest = snapshot.state;
    if (latest && sameRuleOrder(latest.rules, next)) {
      applyState({ ...latest, rules: previous });
    }
    const message = describeTrackerError(error);
    setSnapshot({ ...snapshot, syncError: message });
    throw new Error(message);
  } finally {
    endWrite();
  }
}

/** Remove a rule. Linked habits are not affected. */
export async function deleteRule(ruleId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");
  if (!state.rules.some((rule) => rule.id === ruleId)) return;

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { error } = await client
        .from("tracker_rules")
        .delete()
        .eq("id", ruleId);
      if (error) throw error;
    });

    const latest = snapshot.state ?? state;
    applyState({
      ...latest,
      rules: latest.rules.filter((rule) => rule.id !== ruleId),
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Add a quick task to a specific day's to-do list. */
export async function addTodo(
  dateKey: string,
  text: string,
): Promise<void> {
  if (!isValidDateKey(dateKey)) throw new Error("That date doesn't look valid.");

  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const clean = validateTodoDraft({ text });
  const todo: Todo = {
    id: createId(),
    text: clean.text,
    dateKey,
    done: false,
  };

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { error } = await client.from("daily_todos").insert({
        id: todo.id,
        text: todo.text,
        todo_date: dateKey,
        done: false,
      });
      if (error) throw error;
    });

    const latest = snapshot.state ?? state;
    if (latest.todos.some((item) => item.id === todo.id)) return;
    applyState({ ...latest, todos: [...latest.todos, todo] });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Rename a to-do task. */
export async function updateTodo(
  todoId: string,
  text: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const existing = state.todos.find((todo) => todo.id === todoId);
  if (!existing) throw new Error("That task no longer exists.");

  const clean = validateTodoDraft({ text });
  if (existing.text === clean.text) return;

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { data, error } = await client
        .from("daily_todos")
        .update({ text: clean.text })
        .eq("id", todoId)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("That task no longer exists.");
      }
    });

    const latest = snapshot.state ?? state;
    applyState({
      ...latest,
      todos: latest.todos.map((todo) =>
        todo.id === todoId ? { ...todo, text: clean.text } : todo,
      ),
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Check or uncheck a to-do task; optimistic like habit check-ins. */
export async function toggleTodo(todoId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const existing = state.todos.find((todo) => todo.id === todoId);
  if (!existing) return;

  const nextDone = !existing.done;

  beginWrite();
  applyState({
    ...state,
    todos: state.todos.map((todo) =>
      todo.id === todoId ? { ...todo, done: nextDone } : todo,
    ),
  });

  try {
    await enqueueWrite(async () => {
      const { data, error } = await client
        .from("daily_todos")
        .update({ done: nextDone })
        .eq("id", todoId)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("That task no longer exists.");
      }
    });
  } catch (error) {
    const latest = snapshot.state;
    const current = latest?.todos.find((todo) => todo.id === todoId);
    if (latest && current && current.done === nextDone) {
      applyState({
        ...latest,
        todos: latest.todos.map((todo) =>
          todo.id === todoId ? { ...todo, done: !nextDone } : todo,
        ),
      });
    }
    const message = describeTrackerError(error);
    setSnapshot({ ...snapshot, syncError: message });
    throw new Error(message);
  } finally {
    endWrite();
  }
}

/** Remove a to-do task from its day. */
export async function deleteTodo(todoId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");
  if (!state.todos.some((todo) => todo.id === todoId)) return;

  beginWrite();
  try {
    await enqueueWrite(async () => {
      const { error } = await client
        .from("daily_todos")
        .delete()
        .eq("id", todoId);
      if (error) throw error;
    });

    const latest = snapshot.state ?? state;
    applyState({
      ...latest,
      todos: latest.todos.filter((todo) => todo.id !== todoId),
    });
  } catch (error) {
    throw new Error(describeTrackerError(error));
  } finally {
    endWrite();
  }
}

/** Save a day's journal entry (progress + thoughts). Empty entries are removed. */
export async function saveJournalEntry(
  dateKey: string,
  entry: JournalEntry,
): Promise<void> {
  if (!isValidDateKey(dateKey)) throw new Error("That date doesn't look valid.");

  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase isn't configured yet.");

  const state = snapshot.state;
  if (!state) throw new Error("The tracker is still loading.");

  const progress = entry.progress.slice(0, JOURNAL_MAX_LENGTH);
  const thoughts = entry.thoughts.slice(0, JOURNAL_MAX_LENGTH);
  const previous = state.journal[dateKey];
  const empty = progress.length === 0 && thoughts.length === 0;

  if (
    (previous?.progress ?? "") === progress &&
    (previous?.thoughts ?? "") === thoughts
  ) {
    return;
  }

  const nextJournal = { ...state.journal };
  if (empty) delete nextJournal[dateKey];
  else nextJournal[dateKey] = { progress, thoughts };

  beginWrite();
  applyState({ ...state, journal: nextJournal });

  try {
    await enqueueWrite(async () => {
      if (empty) {
        const { error } = await client
          .from("journal_entries")
          .delete()
          .eq("entry_date", dateKey);
        if (error) throw error;
      } else {
        const { error } = await client.from("journal_entries").upsert(
          {
            entry_date: dateKey,
            progress,
            thoughts,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "entry_date" },
        );
        if (error) throw error;
      }
    });
  } catch (error) {
    const latest = snapshot.state;
    const current = latest?.journal[dateKey];
    // Only roll back when no newer save has changed this date in the meantime.
    if (
      latest &&
      (current?.progress ?? "") === progress &&
      (current?.thoughts ?? "") === thoughts
    ) {
      const rolledBack = { ...latest.journal };
      if (previous) rolledBack[dateKey] = previous;
      else delete rolledBack[dateKey];
      applyState({ ...latest, journal: rolledBack });
    }
    const message = describeTrackerError(error);
    setSnapshot({ ...snapshot, syncError: message });
    throw new Error(message);
  } finally {
    endWrite();
  }
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return INITIAL_SNAPSHOT;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window !== "undefined" && !started) {
    void start();
  }
  return () => {
    listeners.delete(listener);
  };
}

export function useTrackerSnapshot(): TrackerSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
