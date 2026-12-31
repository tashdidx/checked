"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getEarliestHabitDate,
  getMonthInfoFromKey,
  type HabitDraft,
  type TrackerState,
} from "@/lib/habits";
import {
  addHabit,
  completeOnboarding,
  retryTrackerConnection,
  toggleHabitCompletion,
  useTrackerSnapshot,
} from "@/lib/tracker-store";
import { useToday } from "@/lib/use-today";
import { AddHabitModal } from "./add-habit-modal";
import { AppHeader, type SyncStatus, type TrackerView } from "./app-header";
import { Brand } from "./brand";
import { ConnectionGate } from "./connection-gate";
import { DailyView } from "./daily-view";
import { AlertTriangleIcon, CheckIcon } from "./icons";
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
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openAddModal = useCallback(() => setIsAddOpen(true), []);
  const closeAddModal = useCallback(() => setIsAddOpen(false), []);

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
    async (name: string, time?: string) => {
      await addHabit({ name, ...(time ? { time } : {}) }, today);
      setIsAddOpen(false);
      setDailyDate(today);
      setMonthKey(today.slice(0, 7));
      setToast(`${name.trim()} added · starts today`);
    },
    [today],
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

  const handleViewChange = useCallback(
    (nextView: TrackerView) => {
      if (nextView === view) return;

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

  if (!state.onboarded || state.habits.length === 0) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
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
          dateKey={dailyDate}
          todayKey={today}
          minDateKey={earliestDate}
          onDateChange={setDailyDate}
          onToggle={handleToggle}
          onOpenMonthly={handleOpenMonthly}
          onAddHabit={openAddModal}
        />
      ) : (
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
        />
      )}

      {isAddOpen ? (
        <AddHabitModal onClose={closeAddModal} onSubmit={handleAddHabit} />
      ) : null}

      {toast ? (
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
      ) : null}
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
