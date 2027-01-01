"use client";

import { useSyncExternalStore } from "react";
import { getNextDayRollover, getTodayKey } from "./habits";

/**
 * Today's local date key. Returns null on the server and while hydrating so
 * the prerendered shell stays deterministic, then updates after midnight.
 */
let cachedToday: string | null = null;
const listeners = new Set<() => void>();
let intervalId: number | null = null;
let rolloverTimeoutId: number | null = null;

/** Wake up right after the next 6 AM rollover so every view flips together. */
function scheduleRollover() {
  if (typeof window === "undefined") return;
  if (rolloverTimeoutId !== null) window.clearTimeout(rolloverTimeoutId);
  const delay = Math.max(
    1000,
    getNextDayRollover().getTime() - Date.now() + 250,
  );
  rolloverTimeoutId = window.setTimeout(() => {
    refreshToday();
    scheduleRollover();
  }, delay);
}

function refreshToday() {
  const next = getTodayKey();
  if (cachedToday !== null && next !== cachedToday) {
    cachedToday = next;
    for (const listener of listeners) listener();
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === "visible") refreshToday();
}

function getSnapshot() {
  if (cachedToday === null) cachedToday = getTodayKey();
  return cachedToday;
}

function getServerSnapshot(): null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (typeof window !== "undefined" && listeners.size === 1) {
    refreshToday();
    scheduleRollover();
    intervalId = window.setInterval(refreshToday, 30_000);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", refreshToday);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
      if (rolloverTimeoutId !== null) {
        window.clearTimeout(rolloverTimeoutId);
        rolloverTimeoutId = null;
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", refreshToday);
    }
  };
}

export function useToday(): string | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
