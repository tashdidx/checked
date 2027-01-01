import { cn } from "@/lib/cn";
import { Brand } from "./brand";
import {
  CalendarIcon,
  CloudIcon,
  JournalIcon,
  PlusIcon,
  SunIcon,
} from "./icons";

export type TrackerView = "daily" | "monthly" | "journal";
export type SyncStatus = "synced" | "saving" | "error";

type AppHeaderProps = {
  view: TrackerView;
  onViewChange: (view: TrackerView) => void;
  onAddHabit: () => void;
  syncStatus: SyncStatus;
  onRetrySync: () => void;
};

const TABS: Array<{
  value: TrackerView;
  label: string;
  icon: typeof SunIcon;
}> = [
  { value: "daily", label: "Daily", icon: SunIcon },
  { value: "monthly", label: "Monthly", icon: CalendarIcon },
  { value: "journal", label: "Journal", icon: JournalIcon },
];

export function AppHeader({
  view,
  onViewChange,
  onAddHabit,
  syncStatus,
  onRetrySync,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-900/[0.06] bg-[#f5f4ef]/85 backdrop-blur-xl">
      <div className="relative mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 md:h-[68px] md:flex-nowrap md:px-8 md:py-0">
        <Brand />

        <nav
          aria-label="Tracker view"
          className="order-3 w-full md:absolute md:left-1/2 md:order-none md:w-auto md:-translate-x-1/2"
        >
          <div className="grid grid-cols-3 rounded-full border border-slate-200/80 bg-white/85 p-1 shadow-[0_10px_24px_-16px_rgba(15,23,42,0.4)]">
            {TABS.map((tab) => {
              const active = view === tab.value;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onViewChange(tab.value)}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-1 sm:gap-2 sm:px-5 sm:text-[13px]",
                    active
                      ? "bg-brand-dark text-white shadow-[0_8px_16px_-8px_rgba(18,36,92,0.75)]"
                      : "text-slate-500 hover:text-slate-900",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 transition-colors",
                      active ? "text-sky-200" : "text-slate-400",
                    )}
                  />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {syncStatus === "error" ? (
            <button
              type="button"
              onClick={onRetrySync}
              aria-label="Sync failed — retry"
              title="Sync failed — click to retry"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 text-[11.5px] font-semibold text-red-600 transition-colors hover:border-red-300 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
            >
              <CloudIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Retry sync</span>
            </button>
          ) : (
            <span
              aria-label={
                syncStatus === "saving"
                  ? "Saving to Supabase"
                  : "Synced with Supabase"
              }
              title={
                syncStatus === "saving"
                  ? "Saving to Supabase…"
                  : "Synced with Supabase"
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/75 px-3 text-[11.5px] font-medium text-slate-500 shadow-sm"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  syncStatus === "saving"
                    ? "animate-pulse bg-amber-400"
                    : "bg-emerald-500",
                )}
              />
              <span className="hidden sm:inline">
                {syncStatus === "saving" ? "Saving…" : "Synced"}
              </span>
            </span>
          )}

          <button
            type="button"
            onClick={onAddHabit}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white shadow-[0_10px_22px_-10px_rgba(29,78,216,0.9)] transition-all hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            <PlusIcon className="h-4 w-4" strokeWidth={2.4} />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add habit</span>
          </button>
        </div>
      </div>
    </header>
  );
}
