-- Checked. habit tracker — single shared tracker schema
--
-- Run this once in the Supabase dashboard: Project → SQL Editor → New query,
-- paste this file and click "Run". It is safe to re-run.
--
-- NOTE: This app is intentionally a single shared tracker with no login, as
-- requested. The policies below allow anyone holding the project's publishable
-- (anon) key to read and write this tracker. Do not store sensitive data here.

create table if not exists public.habits (
  id text primary key,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  time text check (
    time is null or time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  ),
  end_time text check (
    end_time is null or end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  ),
  created_on date not null,
  position integer not null default 0,
  inserted_at timestamptz not null default now()
);

-- Safe upgrade for projects created before time frames were added.
alter table public.habits add column if not exists end_time text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'habits_end_time_check'
      and conrelid = 'public.habits'::regclass
  ) then
    alter table public.habits
      add constraint habits_end_time_check
      check (
        end_time is null
        or end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      );
  end if;
end
$$;

create table if not exists public.habit_completions (
  habit_id text not null references public.habits (id) on delete cascade,
  completed_on date not null,
  inserted_at timestamptz not null default now(),
  primary key (habit_id, completed_on)
);

create table if not exists public.journal_entries (
  entry_date date primary key,
  progress text not null default '',
  thoughts text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.tracker_rules (
  id text primary key,
  text text not null check (char_length(btrim(text)) between 1 and 300),
  habit_id text references public.habits (id) on delete set null,
  position integer not null default 0,
  inserted_at timestamptz not null default now()
);

-- Safe upgrade for projects created before rule reordering was added.
alter table public.tracker_rules add column if not exists position integer not null default 0;

-- Quick daily to-do list. Each task belongs to one date, so every new day
-- starts with a fresh checklist.
create table if not exists public.daily_todos (
  id text primary key,
  text text not null check (char_length(btrim(text)) between 1 and 200),
  todo_date date not null,
  done boolean not null default false,
  position integer not null default 0,
  inserted_at timestamptz not null default now()
);

create index if not exists daily_todos_todo_date_idx
  on public.daily_todos (todo_date);

create index if not exists habits_position_idx
  on public.habits (position, inserted_at);

create index if not exists habit_completions_completed_on_idx
  on public.habit_completions (completed_on);

alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.journal_entries enable row level security;
alter table public.tracker_rules enable row level security;
alter table public.daily_todos enable row level security;

-- The tracker is shared, so both anonymous and signed-in clients get access.
drop policy if exists "Shared tracker access" on public.habits;
create policy "Shared tracker access"
  on public.habits
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Shared tracker access" on public.habit_completions;
create policy "Shared tracker access"
  on public.habit_completions
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Shared tracker access" on public.journal_entries;
create policy "Shared tracker access"
  on public.journal_entries
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Shared tracker access" on public.tracker_rules;
create policy "Shared tracker access"
  on public.tracker_rules
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Shared tracker access" on public.daily_todos;
create policy "Shared tracker access"
  on public.daily_todos
  for all
  to anon, authenticated
  using (true)
  with check (true);

grant select, insert, update, delete on public.habits to anon, authenticated;
grant select, insert, update, delete on public.habit_completions to anon, authenticated;
grant select, insert, update, delete on public.journal_entries to anon, authenticated;
grant select, insert, update, delete on public.tracker_rules to anon, authenticated;
grant select, insert, update, delete on public.daily_todos to anon, authenticated;

-- Realtime: let every open tab/device refresh when habits, check-ins, journal entries, rules, or to-dos change.
alter table public.habits replica identity full;
alter table public.habit_completions replica identity full;
alter table public.journal_entries replica identity full;
alter table public.tracker_rules replica identity full;
alter table public.daily_todos replica identity full;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'habits'
    ) then
      alter publication supabase_realtime add table public.habits;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'habit_completions'
    ) then
      alter publication supabase_realtime add table public.habit_completions;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'journal_entries'
    ) then
      alter publication supabase_realtime add table public.journal_entries;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'tracker_rules'
    ) then
      alter publication supabase_realtime add table public.tracker_rules;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'daily_todos'
    ) then
      alter publication supabase_realtime add table public.daily_todos;
    end if;
  end if;
end
$$;
