-- In-app reports (Google Play's user-generated and AI-generated content policies): a creator's name
-- or handle on the leaderboard, or a Coach Dumbo reply. Write-only for users; read them in the
-- Supabase dashboard.
create table if not exists public.content_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('creator', 'coach_reply')),
  -- The reported creator; null for a coach reply.
  subject_id uuid references public.profiles (id) on delete cascade,
  -- What was on screen when it was reported.
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.content_reports enable row level security;

drop policy if exists "content_reports: insert own" on public.content_reports;
create policy "content_reports: insert own" on public.content_reports
  for insert to authenticated with check ((select auth.uid()) = reporter_id);
