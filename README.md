# Checked. — habit tracker

A calm daily + monthly habit tracker built with Next.js 16, React 19, Tailwind CSS v4, and Supabase.

- **Daily view**: today's checklist, tap to check in, daily progress, month-at-a-glance sidebar. Habits are sorted by time starting from 6 AM, with optional from–to time frames and untimed habits aligned at the end.
- **Monthly view**: spreadsheet-style habit × day grid with per-habit progress, per-day totals, and fair scoring for habits added later.
- **Journal view**: pick any date (today by default), write that day's progress and thoughts; entries sync to Supabase.
- **Shared Supabase tracker**: one tracker shared by everyone who opens the app — no login, live-synced across tabs/devices with Supabase Realtime.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project at [supabase.com/dashboard](https://supabase.com/dashboard).

3. Create `.env.local` (copy `.env.example`) and add your project URL and publishable key from **Project Settings → API**:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxx
   ```

   Legacy projects can use `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead.

4. In the Supabase dashboard, open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql), and run it. The script is safe to re-run and sets up:

   - `public.habits` and `public.habit_completions` tables
   - Optional time frames (`time` + `end_time`) for each habit
   - A `journal_entries` table for daily progress and thoughts
   - A `tracker_rules` table for general and habit-specific rules
   - Row Level Security policies for the single shared tracker
   - Realtime publication so open tabs/devices refresh automatically

   If you already set up the project earlier, re-run this same file after
   updating — it safely adds the `end_time` column needed for time frames, the
   `journal_entries` table needed for the Journal page, and the `tracker_rules`
   table needed for Rules.

5. Start the app:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Notes

- **Access model**: this is a single shared tracker with no auth. Anyone with the app URL and the public Supabase key can read and edit it. Don't put private data in it or share the URL publicly. See the comments in `supabase/schema.sql` if you later want per-user data with Supabase Auth.
- **Local data import**: on first load, if the Supabase tracker is empty and this browser has data from the older localStorage version (`checked-tracker-v1`), it is imported into Supabase once and the local copy is removed.
- **Offline behavior**: check-ins update optimistically and roll back with an error banner if Supabase can't be reached. There is no offline queue.

## Scripts

```bash
npm run dev     # start dev server
npm run build   # production build
npm run start   # serve production build
npm run lint    # run ESLint
```
"# checked" 
