-- =============================================================================
-- ResumeLens Initial PostgreSQL Schema Migration (Supabase)
-- Includes: Tables, constraints, indexes, triggers, RLS policies,
--           private Storage bucket, and atomic server-side usage helper.
-- =============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- Helper: updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- =============================================================================
-- 1. PROFILES
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  avatar_url text,
  target_role text,
  experience_level text check (
    experience_level is null or experience_level in (
      'student', 'entry', 'mid', 'senior', 'lead', 'executive', 'career_changer', 'freelancer'
    )
  ),
  industry text,
  onboarding_completed boolean not null default false,
  preferences jsonb not null default '{
    "theme": "system",
    "email_analysis_complete": true,
    "email_product_updates": false,
    "email_subscription_reminders": true,
    "retention_days": 365
  }'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 2. RESUMES
-- =============================================================================
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  file_path text,
  file_type text not null default 'text' check (file_type in ('pdf', 'docx', 'text')),
  file_size integer not null default 0 check (file_size >= 0 and file_size <= 5242880),
  extracted_text text not null default '',
  structured_content jsonb,
  template text not null default 'professional' check (
    template in ('professional', 'minimal', 'modern', 'executive')
  ),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_resumes_user_id on public.resumes(user_id);
create index if not exists idx_resumes_updated_at on public.resumes(user_id, updated_at desc);

create trigger resumes_set_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 3. RESUME VERSIONS
-- =============================================================================
create table if not exists public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  content jsonb not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (resume_id, version_number)
);

create index if not exists idx_resume_versions_resume_id on public.resume_versions(resume_id, version_number desc);
create index if not exists idx_resume_versions_user_id on public.resume_versions(user_id);

-- =============================================================================
-- 4. ANALYSES
-- =============================================================================
create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  resume_version_id uuid references public.resume_versions(id) on delete set null,
  target_role text,
  company_name text,
  job_description text,
  overall_score integer check (overall_score is null or (overall_score >= 0 and overall_score <= 100)),
  ats_score integer check (ats_score is null or (ats_score >= 0 and ats_score <= 100)),
  content_score integer check (content_score is null or (content_score >= 0 and content_score <= 100)),
  formatting_score integer check (formatting_score is null or (formatting_score >= 0 and formatting_score <= 100)),
  grammar_score integer check (grammar_score is null or (grammar_score >= 0 and grammar_score <= 100)),
  impact_score integer check (impact_score is null or (impact_score >= 0 and impact_score <= 100)),
  keyword_score integer check (keyword_score is null or (keyword_score >= 0 and keyword_score <= 100)),
  job_match_score integer check (job_match_score is null or (job_match_score >= 0 and job_match_score <= 100)),
  analysis_result jsonb not null default '{}'::jsonb,
  status text not null default 'completed' check (status in ('pending', 'processing', 'completed', 'failed')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_analyses_user_created on public.analyses(user_id, created_at desc);
create index if not exists idx_analyses_resume_id on public.analyses(resume_id);
create index if not exists idx_analyses_overall_score on public.analyses(user_id, overall_score);

-- =============================================================================
-- 5. JOB MATCHES
-- =============================================================================
create table if not exists public.job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  job_title text not null check (char_length(job_title) between 1 and 200),
  company_name text,
  job_description text not null,
  match_score integer check (match_score is null or (match_score >= 0 and match_score <= 100)),
  matching_skills jsonb not null default '[]'::jsonb,
  missing_skills jsonb not null default '[]'::jsonb,
  recommendations jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_job_matches_user_created on public.job_matches(user_id, created_at desc);
create index if not exists idx_job_matches_resume_id on public.job_matches(resume_id);

-- =============================================================================
-- 6. COVER LETTERS
-- =============================================================================
create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  company_name text not null,
  job_title text not null,
  tone text not null default 'professional' check (
    tone in ('professional', 'friendly', 'confident', 'enthusiastic', 'formal')
  ),
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_cover_letters_user_created on public.cover_letters(user_id, created_at desc);

create trigger cover_letters_set_updated_at
  before update on public.cover_letters
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 7. INTERVIEW SESSIONS
-- =============================================================================
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  job_title text not null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  feedback jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_interview_sessions_user_created on public.interview_sessions(user_id, created_at desc);

-- =============================================================================
-- 8. SUBSCRIPTIONS (Server-managed — clients can only SELECT)
-- =============================================================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan text not null default 'free' check (plan in ('free', 'pro', 'premium')),
  status text not null default 'active' check (
    status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete', 'unpaid')
  ),
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_subscriptions_stripe_customer on public.subscriptions(stripe_customer_id);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 9. USAGE RECORDS (Server-managed — clients can only SELECT)
-- =============================================================================
create table if not exists public.usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (
    feature in ('analysis', 'job_match', 'rewrite', 'cover_letter', 'interview', 'recruiter_review')
  ),
  usage_count integer not null default 0 check (usage_count >= 0),
  period_start timestamptz not null,
  period_end timestamptz not null,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, feature, period_start)
);

create index if not exists idx_usage_records_lookup on public.usage_records(user_id, feature, period_start);

create trigger usage_records_set_updated_at
  before update on public.usage_records
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 10. NOTIFICATIONS
-- =============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_created on public.notifications(user_id, created_at desc);

-- =============================================================================
-- 11. STRIPE EVENTS (Idempotency table — service role only)
-- =============================================================================
create table if not exists public.stripe_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- AUTO-CREATE PROFILE & FREE SUBSCRIPTION ON SIGNUP
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'active')
  on conflict (user_id) do nothing;

  insert into public.notifications (user_id, title, message)
  values (
    new.id,
    'Welcome to ResumeLens',
    'Upload your first resume to receive a detailed ATS check, keyword breakdown, and tailored improvement suggestions.'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- ATOMIC USAGE INCREMENT (Only executable by service_role)
-- =============================================================================
create or replace function public.increment_usage(
  p_user_id uuid,
  p_feature text,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_limit integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.usage_records (user_id, feature, usage_count, period_start, period_end)
  values (p_user_id, p_feature, 0, p_period_start, p_period_end)
  on conflict (user_id, feature, period_start) do nothing;

  update public.usage_records
  set usage_count = usage_count + 1,
      updated_at = timezone('utc', now())
  where user_id = p_user_id
    and feature = p_feature
    and period_start = p_period_start
    and usage_count < p_limit
  returning usage_count into v_count;

  return found;
end;
$$;

revoke all on function public.increment_usage(uuid, text, timestamptz, timestamptz, integer) from public;
revoke all on function public.increment_usage(uuid, text, timestamptz, timestamptz, integer) from anon, authenticated;
grant execute on function public.increment_usage(uuid, text, timestamptz, timestamptz, integer) to service_role;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_versions enable row level security;
alter table public.analyses enable row level security;
alter table public.job_matches enable row level security;
alter table public.cover_letters enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_records enable row level security;
alter table public.notifications enable row level security;
alter table public.stripe_events enable row level security;

-- PROFILES: users can read/update/insert their own profile
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

-- RESUMES: full CRUD on own rows
create policy "resumes_select_own" on public.resumes
  for select using (auth.uid() = user_id);
create policy "resumes_insert_own" on public.resumes
  for insert with check (auth.uid() = user_id);
create policy "resumes_update_own" on public.resumes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "resumes_delete_own" on public.resumes
  for delete using (auth.uid() = user_id);

-- RESUME VERSIONS
create policy "resume_versions_select_own" on public.resume_versions
  for select using (auth.uid() = user_id);
create policy "resume_versions_insert_own" on public.resume_versions
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.resumes r where r.id = resume_id and r.user_id = auth.uid())
  );
create policy "resume_versions_delete_own" on public.resume_versions
  for delete using (auth.uid() = user_id);

-- ANALYSES
create policy "analyses_select_own" on public.analyses
  for select using (auth.uid() = user_id);
create policy "analyses_insert_own" on public.analyses
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.resumes r where r.id = resume_id and r.user_id = auth.uid())
  );
create policy "analyses_update_own" on public.analyses
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "analyses_delete_own" on public.analyses
  for delete using (auth.uid() = user_id);

-- JOB MATCHES
create policy "job_matches_select_own" on public.job_matches
  for select using (auth.uid() = user_id);
create policy "job_matches_insert_own" on public.job_matches
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.resumes r where r.id = resume_id and r.user_id = auth.uid())
  );
create policy "job_matches_delete_own" on public.job_matches
  for delete using (auth.uid() = user_id);

-- COVER LETTERS
create policy "cover_letters_select_own" on public.cover_letters
  for select using (auth.uid() = user_id);
create policy "cover_letters_insert_own" on public.cover_letters
  for insert with check (auth.uid() = user_id);
create policy "cover_letters_update_own" on public.cover_letters
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "cover_letters_delete_own" on public.cover_letters
  for delete using (auth.uid() = user_id);

-- INTERVIEW SESSIONS
create policy "interview_sessions_select_own" on public.interview_sessions
  for select using (auth.uid() = user_id);
create policy "interview_sessions_insert_own" on public.interview_sessions
  for insert with check (auth.uid() = user_id);
create policy "interview_sessions_update_own" on public.interview_sessions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "interview_sessions_delete_own" on public.interview_sessions
  for delete using (auth.uid() = user_id);

-- SUBSCRIPTIONS: read-only for clients (writes via service role / Stripe webhook)
create policy "subscriptions_select_own" on public.subscriptions
  for select using (auth.uid() = user_id);

-- USAGE RECORDS: read-only for clients (writes via service role RPC)
create policy "usage_records_select_own" on public.usage_records
  for select using (auth.uid() = user_id);

-- NOTIFICATIONS
create policy "notifications_select_own" on public.notifications
  for select using (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notifications_delete_own" on public.notifications
  for delete using (auth.uid() = user_id);

-- STRIPE EVENTS: no client access at all (service role bypasses RLS)

-- =============================================================================
-- PRIVATE STORAGE BUCKET FOR RESUMES
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

-- Storage policies: path format is {user_id}/{unique_filename}
create policy "resumes_storage_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "resumes_storage_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "resumes_storage_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);
