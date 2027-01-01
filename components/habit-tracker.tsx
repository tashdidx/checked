"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getEarliestHabitDate,
  getMonthInfoFromKey,
  type HabitDraft,
  type JournalEntry,
  type RuleDraft,
  type TrackerState,
} from "@/lib/habits";
import {
  addHabit,
  addRule,
  addTodo,
  completeOnboarding,
  deleteHabit,
  deleteRule,
  deleteTodo,
  reorderRules,
  retryTrackerConnection,
  saveJournalEntry,
  toggleHabitCompletion,
  toggleTodo,
  updateHabit,
  updateRule,
  updateTodo,
  useTrackerSnapshot,
} from "@/lib/tracker-store";
import { useToday } from "@/lib/use-today";
import { AddHabitModal } from "./add-habit-modal";
import { AppHeader, type SyncStatus, type TrackerView } from "./app-header";
import { Brand } from "./brand";
import { ConnectionGate } from "./connection-gate";
import { DailyView } from "./daily-view";
import { DeleteHabitModal } from "./delete-habit-modal";
import { AlertTriangleIcon, CheckIcon } from "./icons";
import { JournalView } from "./journal-view";
import { MonthlyView } from "./monthly-view";
import { Onboarding } from "./onboarding";

function AppLoading() {
  return (
    <main className="grid flex-1 place-items-center px-4 py-24">
      <div className="flex flex-col items-center gap-4">
        <Brand />
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          Loading your habits
        </p>
      </div>
    </main>
  );
}

function TrackerWorkspace({
  state,
  syncError,
  saving,
  today,
}: {
  state: TrackerState;
  syncError: string | null;
  saving: boolean;
  today: string;
}) {
  const [view, setView] = useState<TrackerView>("daily");
  const [dailyDate, setDailyDate] = useState(today);
  const [monthKey, setMonthKey] = useState(() => today.slice(0, 7));
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [deletingHabitId, setDeletingHabitId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const previousTodayRef = useRef(today);

  // At midnight, roll the daily page over to the new day so the to-do list
  // starts fresh automatically.
  useEffect(() => {
    const previous = previousTodayRef.current;
    if (previous === today) return;
    previousTodayRef.current = today;
    setDailyDate((current) => (current === previous ? today : current));
    setMonthKey((current) =>
      current === previous.slice(0, 7) ? today.slice(0, 7) : current,
    );
  }, [today]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openAddModal = useCallback(() => setIsAddOpen(true), []);
  const closeAddModal = useCallback(() => setIsAddOpen(false), []);
  const openEditModal = useCallback((habitId: string) => {
    setEditingHabitId(habitId);
  }, []);
  const closeEditModal = useCallback(() => setEditingHabitId(null), []);
  const openDeleteModal = useCallback((habitId: string) => {
    setDeletingHabitId(habitId);
  }, []);
  const closeDeleteModal = useCallback(() => setDeletingHabitId(null), []);

  const editingHabit = editingHabitId
    ? (state.habits.find((habit) => habit.id === editingHabitId) ?? null)
    : null;
  const deletingHabit = deletingHabitId
    ? (state.habits.find((habit) => habit.id === deletingHabitId) ?? null)
    : null;

  const handleOnboardingComplete = useCallback(
    async (drafts: HabitDraft[]) => {
      await completeOnboarding(drafts, today);
      setView("daily");
      setDailyDate(today);
      setMonthKey(today.slice(0, 7));
    },
    [today],
  );

  const handleAddHabit = useCallback(
    async (draft: HabitDraft) => {
      await addHabit(draft, today);
      setIsAddOpen(false);
      setDailyDate(today);
      setMonthKey(today.slice(0, 7));
      setToast(`${draft.name.trim()} added · starts today`);
    },
    [today],
  );

  const handleEditHabit = useCallback(
    async (draft: HabitDraft) => {
      if (!editingHabitId) return;
      await updateHabit(editingHabitId, draft);
      setEditingHabitId(null);
      setToast(`${draft.name.trim()} updated`);
    },
    [editingHabitId],
  );

  const handleDeleteHabit = useCallback(
    async (habitId: string) => {
      const habit = state.habits.find((item) => item.id === habitId);
      await deleteHabit(habitId);
      setDeletingHabitId(null);
      if (editingHabitId === habitId) setEditingHabitId(null);
      setToast(habit ? `${habit.name} deleted` : "Habit deleted");
    },
    [state.habits, editingHabitId],
  );

  const handleToggle = useCallback(
    (habitId: string, dateKey: string) => {
      const habit = state.habits.find((item) => item.id === habitId);
      if (!habit || dateKey < habit.createdAt || dateKey > today) return;
      void toggleHabitCompletion(habitId, dateKey, today).catch(() => {
        // The store rolls back the optimistic change and surfaces syncError.
      });
    },
    [state.habits, today],
  );

  const handleSaveJournal = useCallback(
    async (dateKey: string, entry: JournalEntry) => {
      await saveJournalEntry(dateKey, entry);
    },
    [],
  );

  const handleAddRule = useCallback(async (draft: RuleDraft) => {
    await addRule(draft);
    setToast("Rule added");
  }, []);

  const handleUpdateRule = useCallback(
    async (ruleId: string, draft: RuleDraft) => {
      await updateRule(ruleId, draft);
      setToast("Rule updated");
    },
    [],
  );

  const handleReorderRules = useCallback(async (orderedIds: string[]) => {
    await reorderRules(orderedIds);
  }, []);

  const handleDeleteRule = useCallback(async (ruleId: string) => {
    await deleteRule(ruleId);
    setToast("Rule deleted");
  }, []);

  const handleAddTodo = useCallback(async (dateKey: string, text: string) => {
    await addTodo(dateKey, text);
  }, []);

  const handleUpdateTodo = useCallback(async (todoId: string, text: string) => {
    await updateTodo(todoId, text);
  }, []);

  const handleToggleTodo = useCallback(async (todoId: string) => {
    await toggleTodo(todoId);
  }, []);

  const handleDeleteTodo = useCallback(async (todoId: string) => {
    await deleteTodo(todoId);
    setToast("Task deleted");
  }, []);

  const handleViewChange = useCallback(
    (nextView: TrackerView) => {
      if (nextView === view) return;

      if (nextView === "journal") {
        setView(nextView);
        return;
      }

      if (nextView === "monthly") {
        setMonthKey(dailyDate.slice(0, 7));
      } else if (monthKey === today.slice(0, 7)) {
        setDailyDate(today);
      } else {
        const earliest = getEarliestHabitDate(state.habits, today);
        const info = getMonthInfoFromKey(monthKey);
        const candidate = info.endKey < today ? info.endKey : today;
        setDailyDate(candidate < earliest ? earliest : candidate);
      }

      setView(nextView);
    },
    [view, dailyDate, monthKey, state.habits, today],
  );

  const handleOpenMonthly = useCallback(() => {
    setMonthKey(dailyDate.slice(0, 7));
    setView("monthly");
  }, [dailyDate]);

  const handleOpenToday = useCallback(() => {
    setDailyDate(today);
    setMonthKey(today.slice(0, 7));
    setView("daily");
  }, [today]);

  const toastNode = toast ? (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        className="toast-in inline-flex items-center gap-2.5 rounded-full bg-slate-900 py-2.5 pl-3 pr-4 text-[12.5px] font-medium text-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.65)]"
      >
        <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500/20 text-emerald-300">
          <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.6} />
        </span>
        {toast}
      </div>
    </div>
  ) : null;

  if (!state.onboarded || state.habits.length === 0) {
    return (
      <>
        <Onboarding onComplete={handleOnboardingComplete} />
        {toastNode}
      </>
    );
  }

  const earliestHabitDate = getEarliestHabitDate(state.habits, today);
  const earliestDate = earliestHabitDate > today ? today : earliestHabitDate;
  const syncStatus: SyncStatus = syncError
    ? "error"
    : saving
      ? "saving"
      : "synced";

  return (
    <>
      <AppHeader
        view={view}
        onViewChange={handleViewChange}
        onAddHabit={openAddModal}
        syncStatus={syncStatus}
        onRetrySync={retryTrackerConnection}
      />

      {syncError ? (
        <div className="mx-auto w-full max-w-[1500px] px-4 pt-4 md:px-8">
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200/80 bg-red-50 px-4 py-3 text-[12.5px] leading-5 text-red-700"
          >
            <span className="flex items-start gap-2">
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              {syncError}
            </span>
            <button
              type="button"
              onClick={retryTrackerConnection}
              className="h-8 shrink-0 rounded-full border border-red-200 bg-white px-3.5 text-[12px] font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
            >
              Try again
            </button>
          </div>
        </div>
      ) : null}

      {view === "daily" ? (
        <DailyView
          habits={state.habits}
          completions={state.completions}
          rules={state.rules}
          todos={state.todos}
          dateKey={dailyDate}
          todayKey={today}
          minDateKey={earliestDate}
          onDateChange={setDailyDate}
          onToggle={handleToggle}
          onOpenMonthly={handleOpenMonthly}
          onAddHabit={openAddModal}
          onEditHabit={openEditModal}
          onDeleteHabit={openDeleteModal}
          onAddRule={handleAddRule}
          onUpdateRule={handleUpdateRule}
          onReorderRules={handleReorderRules}
          onDeleteRule={handleDeleteRule}
          onAddTodo={handleAddTodo}
          onUpdateTodo={handleUpdateTodo}
          onToggleTodo={handleToggleTodo}
          onDeleteTodo={handleDeleteTodo}
        />
      ) : view === "monthly" ? (
        <MonthlyView
          habits={state.habits}
          completions={state.completions}
          monthKey={monthKey}
          todayKey={today}
          minMonthKey={earliestDate.slice(0, 7)}
          maxMonthKey={today.slice(0, 7)}
          onMonthChange={setMonthKey}
          onToggle={handleToggle}
          onOpenToday={handleOpenToday}
          onEditHabit={openEditModal}
          onDeleteHabit={openDeleteModal}
        />
      ) : (
        <JournalView
          journal={state.journal}
          todayKey={today}
          onSave={handleSaveJournal}
        />
      )}

      {isAddOpen ? (
        <AddHabitModal onClose={closeAddModal} onSubmit={handleAddHabit} />
      ) : null}

      {editingHabit ? (
        <AddHabitModal
          key={editingHabit.id}
          habit={editingHabit}
          onClose={closeEditModal}
          onSubmit={handleEditHabit}
        />
      ) : null}

      {deletingHabit ? (
        <DeleteHabitModal
          key={deletingHabit.id}
          habit={deletingHabit}
          onClose={closeDeleteModal}
          onConfirm={handleDeleteHabit}
        />
      ) : null}

      {toastNode}
    </>
  );
}

export function HabitTracker() {
  const tracker = useTrackerSnapshot();
  const today = useToday();

  if (tracker.status === "unconfigured") {
    return <ConnectionGate kind="unconfigured" />;
  }

  if (tracker.status === "error") {
    return (
      <ConnectionGate
        kind="error"
        error={tracker.error}
        onRetry={retryTrackerConnection}
      />
    );
  }

  if (tracker.status === "loading" || !tracker.state || !today) {
    return <AppLoading />;
  }

  return (
    <TrackerWorkspace
      state={tracker.state}
      syncError={tracker.syncError}
      saving={tracker.saving}
      today={today}
    />
  );
}
