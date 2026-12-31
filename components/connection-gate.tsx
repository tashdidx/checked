"use client";

import { Brand } from "./brand";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CloudIcon,
  InfoIcon,
} from "./icons";

const SETUP_STEPS = [
  {
    title: "Add your Supabase keys",
    body: (
      <>
        Copy <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] text-slate-700">.env.example</code>{" "}
        to <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] text-slate-700">.env.local</code>{" "}
        and fill in your project URL and publishable key.
      </>
    ),
  },
  {
    title: "Create the tracker tables",
    body: (
      <>
        Run{" "}
        <code className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] text-slate-700">
          supabase/schema.sql
        </code>{" "}
        in the Supabase dashboard → SQL Editor. It creates the tables, access
        policies, and realtime sync in one paste.
      </>
    ),
  },
  {
    title: "Restart and reload",
    body: (
      <>Restart the dev server so Next.js picks up the new env vars, then reload this page.</>
    ),
  },
];

export function ConnectionGate({
  kind,
  error,
  onRetry,
}: {
  kind: "unconfigured" | "error";
  error?: string | null;
  onRetry?: () => void;
}) {
  if (kind === "unconfigured") {
    return (
      <main className="flex flex-1 flex-col">
        <header className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-4 py-6 md:px-8 md:py-8">
          <Brand />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/80 px-3 py-1.5 text-[11.5px] font-medium text-amber-700 shadow-sm">
            <CloudIcon className="h-3.5 w-3.5" />
            Supabase not configured
          </span>
        </header>

        <div className="mx-auto grid w-full max-w-4xl flex-1 gap-8 px-4 pb-16 pt-4 md:grid-cols-[0.9fr_1.1fr] md:px-8">
          <section className="rise-in">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">
              Supabase setup
            </p>
            <h1 className="mt-4 text-[2.25rem] font-semibold leading-[1.06] tracking-[-0.045em] text-slate-900 sm:text-[2.6rem]">
              Connect your tracker to Supabase.
            </h1>
            <p className="mt-5 max-w-md text-[14.5px] leading-7 text-slate-500">
              Your habits and check-ins will live in one shared Supabase
              tracker, synced across every open tab and device.
            </p>
            <div className="mt-7 flex items-start gap-3 rounded-2xl border border-amber-200/60 bg-[#fffdf8] p-4 text-[12.5px] leading-6 text-amber-900/80">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                This is a single shared tracker with no login. Anyone with the
                app link can view and edit it — keep that in mind before sharing
                the link publicly.
              </p>
            </div>
          </section>

          <section className="rise-in-delayed rounded-[28px] border border-black/[0.06] bg-white/95 p-6 shadow-[0_30px_70px_-32px_rgba(15,23,42,0.3)] sm:p-7">
            <h2 className="text-[19px] font-semibold tracking-[-0.025em] text-slate-900">
              Three quick steps
            </h2>
            <ol className="mt-5 space-y-4">
              {SETUP_STEPS.map((step, index) => (
                <li key={step.title} className="flex items-start gap-3.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-slate-800">
                      {step.title}
                    </p>
                    <p className="mt-1 text-[13px] leading-6 text-slate-500">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-6 rounded-2xl bg-slate-50 p-4 font-mono text-[11.5px] leading-6 text-slate-600">
              <p>NEXT_PUBLIC_SUPABASE_URL=https://…supabase.co</p>
              <p>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…</p>
            </div>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(29,78,216,0.9)] transition-all hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 active:scale-[0.98]"
            >
              I&apos;ve added the keys — reload
              <ArrowRightIcon className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="grid flex-1 place-items-center px-4 py-16">
      <section className="rise-in w-full max-w-xl rounded-[30px] border border-black/[0.06] bg-white/95 p-7 text-center shadow-[0_30px_70px_-32px_rgba(15,23,42,0.3)] sm:p-9">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangleIcon className="h-5 w-5" />
        </span>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">
          Supabase connection
        </p>
        <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.04em] text-slate-900">
          Couldn&apos;t load your tracker.
        </h1>
        <p
          role="alert"
          className="mx-auto mt-4 max-w-md rounded-2xl border border-red-100 bg-red-50/70 px-4 py-3 text-left text-[13px] leading-6 text-red-700"
        >
          {error ?? "Something went wrong while connecting to Supabase."}
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(29,78,216,0.9)] transition-all hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 active:scale-[0.98] sm:w-auto"
          >
            Try again
          </button>
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 w-full items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 sm:w-auto"
          >
            Open Supabase
          </a>
        </div>
        <p className="mt-5 text-[12px] leading-5 text-slate-400">
          New project? Run{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-600">
            supabase/schema.sql
          </code>{" "}
          in the SQL editor, then try again.
        </p>
      </section>
    </main>
  );
}
