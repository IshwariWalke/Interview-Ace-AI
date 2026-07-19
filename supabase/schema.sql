-- ============================================================================
-- InterviewAce AI — Supabase schema
-- Run this in Supabase SQL Editor (Project -> SQL Editor -> New query).
-- Auth is handled by Supabase's built-in auth.users table; everything below
-- references auth.users(id) and is protected with Row Level Security (RLS)
-- so a user can only ever read/write their own data.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- profiles: one row per user, mirrors auth.users, holds app-specific fields
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  streak_count integer default 0,
  last_active_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- resumes
-- ----------------------------------------------------------------------------
create table if not exists public.resumes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  storage_path text not null,       -- path inside the 'resumes' storage bucket
  mime_type text,
  raw_text text,                    -- extracted text
  status text default 'uploaded' check (status in ('uploaded','parsed','analyzed','failed')),
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- resume_analysis (1:1 with resumes, output of Gemini analysis)
-- ----------------------------------------------------------------------------
create table if not exists public.resume_analysis (
  id uuid primary key default uuid_generate_v4(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  candidate_name text,
  candidate_email text,
  candidate_phone text,
  skills jsonb default '[]',
  technologies jsonb default '[]',
  projects jsonb default '[]',
  experience jsonb default '[]',
  education jsonb default '[]',
  certifications jsonb default '[]',
  achievements jsonb default '[]',
  suitable_job_roles jsonb default '[]',
  resume_summary text,
  strengths jsonb default '[]',
  weaknesses jsonb default '[]',
  missing_skills jsonb default '[]',
  readiness_score integer,
  resume_score integer,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- questions (generated per resume)
-- ----------------------------------------------------------------------------
create table if not exists public.questions (
  id uuid primary key default uuid_generate_v4(),
  resume_id uuid references public.resumes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question text not null,
  category text check (category in ('technical','behavioral','project','system_design','coding','hr')),
  difficulty text check (difficulty in ('easy','medium','hard')),
  frequency text check (frequency in ('most_asked','frequently_asked','advanced')),
  company_tags jsonb default '[]',
  detailed_answer text,
  explanation text,
  key_concepts jsonb default '[]',
  common_mistakes jsonb default '[]',
  interview_tips text,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- resources (trusted learning links, tied to a question)
-- ----------------------------------------------------------------------------
create table if not exists public.resources (
  id uuid primary key default uuid_generate_v4(),
  question_id uuid references public.questions(id) on delete cascade,
  title text not null,
  description text,
  url text not null,
  source text
);

-- ----------------------------------------------------------------------------
-- mock_interviews (a session)
-- ----------------------------------------------------------------------------
create table if not exists public.mock_interviews (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  mode text default 'mixed' check (mode in ('technical','hr','mixed')),
  avatar text default 'female' check (avatar in ('male','female')),
  status text default 'in_progress' check (status in ('in_progress','completed','abandoned')),
  started_at timestamptz default now(),
  ended_at timestamptz
);

-- ----------------------------------------------------------------------------
-- interview_answers (one row per Q&A exchange within a mock interview)
-- ----------------------------------------------------------------------------
create table if not exists public.interview_answers (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references public.mock_interviews(id) on delete cascade,
  question_id uuid references public.questions(id) on delete set null,
  question_text text not null,      -- denormalized snapshot, survives if question is edited/deleted
  transcript text,
  answered_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- evaluations (Gemini's per-answer scoring, 1:1 with interview_answers)
-- ----------------------------------------------------------------------------
create table if not exists public.evaluations (
  id uuid primary key default uuid_generate_v4(),
  answer_id uuid not null references public.interview_answers(id) on delete cascade,
  accuracy_score integer,
  grammar_score integer,
  fluency_score integer,
  confidence_score integer,
  completeness_score integer,
  relevance_score integer,
  overall_score integer,
  grammar_mistakes jsonb default '[]',
  filler_words_detected jsonb default '[]',
  strengths jsonb default '[]',
  weaknesses jsonb default '[]',
  improvement_areas jsonb default '[]',
  better_sample_answer text,
  summary_feedback text,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- reports (final end-to-end report per mock_interview session)
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references public.mock_interviews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  overall_score integer,
  technical_score integer,
  communication_score integer,
  grammar_score integer,
  confidence_score integer,
  project_explanation_score integer,
  strengths jsonb default '[]',
  weaknesses jsonb default '[]',
  improvement_areas jsonb default '[]',
  improvement_plan jsonb default '[]',
  ai_summary text,
  badges_earned jsonb default '[]',
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- user_progress (rollup, updated after each report — powers dashboard charts)
-- ----------------------------------------------------------------------------
create table if not exists public.user_progress (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  report_id uuid references public.reports(id) on delete cascade,
  recorded_at timestamptz default now(),
  overall_score integer,
  grammar_score integer,
  technical_score integer
);

-- ----------------------------------------------------------------------------
-- badges (catalog + earned join table)
-- ----------------------------------------------------------------------------
create table if not exists public.badges (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  earned_at timestamptz default now(),
  unique (user_id, name)
);

-- ----------------------------------------------------------------------------
-- activity_logs (audit trail / streaks)
-- ----------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,   -- e.g. 'resume_uploaded', 'interview_completed'
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_analysis enable row level security;
alter table public.questions enable row level security;
alter table public.resources enable row level security;
alter table public.mock_interviews enable row level security;
alter table public.interview_answers enable row level security;
alter table public.evaluations enable row level security;
alter table public.reports enable row level security;
alter table public.user_progress enable row level security;
alter table public.badges enable row level security;
alter table public.activity_logs enable row level security;

-- profiles
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- resumes
create policy "resumes_all_own" on public.resumes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- resume_analysis
create policy "resume_analysis_all_own" on public.resume_analysis for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- questions
create policy "questions_all_own" on public.questions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- resources (readable if the parent question belongs to the user)
create policy "resources_select_via_question" on public.resources for select
  using (exists (
    select 1 from public.questions q
    where q.id = resources.question_id and q.user_id = auth.uid()
  ));

-- mock_interviews
create policy "mock_interviews_all_own" on public.mock_interviews for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- interview_answers (via session ownership)
create policy "interview_answers_all_via_session" on public.interview_answers for all
  using (exists (
    select 1 from public.mock_interviews m
    where m.id = interview_answers.session_id and m.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.mock_interviews m
    where m.id = interview_answers.session_id and m.user_id = auth.uid()
  ));

-- evaluations (via answer -> session ownership)
create policy "evaluations_all_via_answer" on public.evaluations for all
  using (exists (
    select 1 from public.interview_answers a
    join public.mock_interviews m on m.id = a.session_id
    where a.id = evaluations.answer_id and m.user_id = auth.uid()
  ));

-- reports
create policy "reports_all_own" on public.reports for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- user_progress
create policy "user_progress_all_own" on public.user_progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- badges
create policy "badges_all_own" on public.badges for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- activity_logs
create policy "activity_logs_all_own" on public.activity_logs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- STORAGE
-- Run in Supabase Dashboard -> Storage -> Create bucket "resumes" (private),
-- then apply these policies (Storage -> Policies), or run via SQL:
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

create policy "resumes_bucket_owner_all"
  on storage.objects for all
  using (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1]);

-- Convention: files are stored at  resumes/{user_id}/{uuid}-{filename}
-- so (storage.foldername(name))[1] resolves to the user_id folder.
