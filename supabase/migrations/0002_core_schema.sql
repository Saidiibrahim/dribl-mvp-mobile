create or replace function app.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.persons (
  id uuid primary key default gen_random_uuid(),
  given_name text,
  family_name text,
  display_name text not null,
  date_of_birth date,
  gender text,
  avatar_url text,
  preferred_role text not null default 'supporter' check (preferred_role in (
    'supporter', 'guardian', 'player', 'coach', 'manager', 'team_reporter', 'team_recorder',
    'club_admin', 'competition_admin', 'association_admin', 'referee_admin', 'referee',
    'volunteer', 'official', 'game_leader', 'assessor'
  )),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.person_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.persons(id) on delete cascade,
  relationship_type text not null default 'self' check (relationship_type in ('self', 'guardian', 'managed')),
  link_status text not null default 'active' check (link_status in ('invited', 'active', 'inactive', 'suspended')),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (auth_user_id, person_id, relationship_type)
);

create unique index if not exists person_accounts_one_primary_per_user
  on public.person_accounts(auth_user_id)
  where is_primary;

create table if not exists public.account_preferences (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  active_person_id uuid references public.persons(id) on delete set null,
  active_role_assignment_id uuid,
  active_team_id uuid,
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_preferences (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  push_enabled boolean not null default true,
  email_enabled boolean not null default false,
  in_app_enabled boolean not null default true,
  marketing_enabled boolean not null default false,
  quiet_hours jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  org_type text not null check (org_type in ('association', 'club', 'referee_branch', 'department', 'federation', 'league')),
  name text not null,
  slug text not null unique,
  short_name text,
  visibility text not null default 'public' check (visibility in ('public', 'restricted', 'private')),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_relationships (
  id uuid primary key default gen_random_uuid(),
  parent_org_id uuid not null references public.organizations(id) on delete cascade,
  child_org_id uuid not null references public.organizations(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('governs', 'contains', 'manages', 'affiliates')),
  created_at timestamptz not null default now(),
  unique (parent_org_id, child_org_id, relationship_type)
);

create table if not exists public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  person_id uuid not null references public.persons(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'inactive', 'pending', 'suspended')),
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, person_id)
);

create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  start_date date,
  end_date date,
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  managing_org_id uuid not null references public.organizations(id) on delete restrict,
  season_id uuid not null references public.seasons(id) on delete cascade,
  name text not null,
  slug text not null unique,
  competition_type text not null default 'league' check (competition_type in ('league', 'cup', 'tournament', 'friendly')),
  visibility text not null default 'public' check (visibility in ('public', 'restricted', 'private')),
  status text not null default 'active' check (status in ('draft', 'active', 'completed', 'archived')),
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_divisions (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  name text not null,
  address_line text,
  suburb text,
  state text,
  postcode text,
  country text default 'Australia',
  latitude numeric,
  longitude numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  club_org_id uuid not null references public.organizations(id) on delete cascade,
  competition_id uuid references public.competitions(id) on delete set null,
  division_id uuid references public.competition_divisions(id) on delete set null,
  season_id uuid references public.seasons(id) on delete set null,
  name text not null,
  short_name text,
  slug text not null unique,
  age_group text,
  gender text,
  visibility text not null default 'public' check (visibility in ('public', 'restricted', 'private')),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  person_id uuid not null references public.persons(id) on delete cascade,
  team_id uuid references public.teams(id) on delete set null,
  role text not null check (role in (
    'supporter', 'guardian', 'player', 'coach', 'manager', 'team_reporter', 'team_recorder',
    'club_admin', 'competition_admin', 'association_admin', 'referee_admin', 'referee',
    'volunteer', 'official', 'game_leader', 'assessor'
  )),
  status text not null default 'active' check (status in ('active', 'inactive', 'pending', 'expired')),
  start_date date,
  end_date date,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_entries (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  division_id uuid references public.competition_divisions(id) on delete set null,
  team_id uuid not null references public.teams(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'withdrawn', 'pending', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (competition_id, team_id)
);

create table if not exists public.team_memberships (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  person_id uuid not null references public.persons(id) on delete cascade,
  team_role text not null check (team_role in ('player', 'coach', 'manager', 'official', 'trainer', 'analyst')),
  status text not null default 'active' check (status in ('active', 'inactive', 'suspended', 'removed')),
  registration_status text not null default 'registered' check (registration_status in ('registered', 'provisional', 'guest', 'trial', 'unregistered')),
  squad_number integer,
  start_date date,
  end_date date,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (team_id, person_id, team_role)
);

create table if not exists public.fixtures (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  division_id uuid references public.competition_divisions(id) on delete set null,
  season_id uuid references public.seasons(id) on delete set null,
  round_number integer,
  round_label text not null,
  kickoff_at timestamptz not null,
  venue_id uuid references public.venues(id) on delete set null,
  home_team_id uuid not null references public.teams(id) on delete restrict,
  away_team_id uuid not null references public.teams(id) on delete restrict,
  lifecycle_status text not null default 'team_sheet_open' check (lifecycle_status in (
    'draft', 'team_sheet_open', 'lineups_submitted', 'live', 'under_review', 'official', 'locked', 'abandoned', 'forfeit', 'cancelled'
  )),
  public_visibility text not null default 'public' check (public_visibility in ('public', 'restricted', 'private')),
  score_visibility text not null default 'public' check (score_visibility in ('public', 'restricted', 'private')),
  source_system text not null default 'app',
  created_by_person_id uuid references public.persons(id) on delete set null,
  scheduled_by_person_id uuid references public.persons(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (home_team_id <> away_team_id)
);

create table if not exists public.fixture_role_assignments (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  person_id uuid not null references public.persons(id) on delete cascade,
  team_id uuid references public.teams(id) on delete set null,
  role text not null,
  reason text,
  granted_by_person_id uuid references public.persons(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.player_availability (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  person_id uuid not null references public.persons(id) on delete cascade,
  status text not null check (status in ('unknown', 'available', 'unavailable', 'late', 'injured')),
  note text,
  responded_by_person_id uuid references public.persons(id) on delete set null,
  responded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (fixture_id, team_id, person_id)
);

create table if not exists public.match_sheets (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'confirmed', 'locked')),
  submitted_at timestamptz,
  submitted_by_person_id uuid references public.persons(id) on delete set null,
  confirmed_at timestamptz,
  confirmed_by_person_id uuid references public.persons(id) on delete set null,
  confirmed_by_team_id uuid references public.teams(id) on delete set null,
  locked_at timestamptz,
  locked_by_person_id uuid references public.persons(id) on delete set null,
  source_system text not null default 'app',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (fixture_id, team_id)
);

create table if not exists public.match_sheet_entries (
  id uuid primary key default gen_random_uuid(),
  match_sheet_id uuid not null references public.match_sheets(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  entry_type text not null check (entry_type in ('player', 'borrowed_player', 'guest_player', 'coach', 'manager', 'official', 'non_accredited_referee')),
  team_membership_id uuid references public.team_memberships(id) on delete set null,
  person_id uuid references public.persons(id) on delete set null,
  origin_team_id uuid references public.teams(id) on delete set null,
  display_name text not null,
  role_label text,
  jersey_number integer,
  lineup_status text not null default 'available' check (lineup_status in ('available', 'starting', 'bench', 'withdrawn')),
  is_captain boolean not null default false,
  is_goalkeeper boolean not null default false,
  is_id_verified boolean not null default false,
  note text,
  created_by_person_id uuid references public.persons(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists match_sheet_entries_match_sheet_id_idx on public.match_sheet_entries(match_sheet_id);

create table if not exists public.fixture_official_appointments (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  official_person_id uuid not null references public.persons(id) on delete cascade,
  official_role text not null,
  appointing_org_id uuid references public.organizations(id) on delete set null,
  referee_branch_org_id uuid references public.organizations(id) on delete set null,
  status text not null default 'offered' check (status in ('offered', 'accepted', 'declined', 'checked_in', 'completed', 'cancelled')),
  scheduled_payment_cents integer,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'scheduled', 'claimed', 'paid', 'disputed')),
  is_self_allocated boolean not null default false,
  offered_at timestamptz,
  accepted_at timestamptz,
  checked_in_at timestamptz,
  completed_at timestamptz,
  source_system text not null default 'app',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integration_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  signing_mode text not null default 'shared_secret' check (signing_mode in ('shared_secret', 'bearer', 'none')),
  is_active boolean not null default true,
  shared_secret_hint text,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.external_identity_mappings (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.integration_sources(id) on delete cascade,
  external_entity_type text not null,
  external_id text not null,
  internal_table text not null,
  internal_id uuid not null,
  confidence numeric(5,2),
  metadata jsonb not null default '{}'::jsonb,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, external_entity_type, external_id)
);

create table if not exists public.external_match_submissions (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.integration_sources(id) on delete cascade,
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  external_match_id text not null,
  submission_hash text not null,
  idempotency_key text not null,
  submission_sequence integer not null default 1,
  submitted_by_external_ref text,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'received' check (status in ('received', 'applied', 'applied_with_conflicts', 'rejected')),
  review_state text not null default 'not_required' check (review_state in ('not_required', 'required', 'resolved')),
  is_latest boolean not null default true,
  received_at timestamptz not null default now(),
  applied_at timestamptz,
  conflict_summary jsonb not null default '{}'::jsonb,
  supersedes_submission_id uuid references public.external_match_submissions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, idempotency_key)
);

create table if not exists public.ingestion_logs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.external_match_submissions(id) on delete cascade,
  level text not null check (level in ('debug', 'info', 'warning', 'error')),
  message text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.fixture_result_summaries (
  fixture_id uuid primary key references public.fixtures(id) on delete cascade,
  home_score integer not null default 0,
  away_score integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'completed', 'official', 'amended', 'void')),
  review_state text not null default 'not_required' check (review_state in ('not_required', 'required', 'resolved', 'pending')),
  submitted_by_person_id uuid references public.persons(id) on delete set null,
  submitted_by_appointment_id uuid references public.fixture_official_appointments(id) on delete set null,
  latest_submission_id uuid references public.external_match_submissions(id) on delete set null,
  source_system text not null default 'app',
  decided_at timestamptz,
  published_at timestamptz,
  locked_at timestamptz,
  locked_by_person_id uuid references public.persons(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.match_event_log (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  ingestion_submission_id uuid references public.external_match_submissions(id) on delete set null,
  source_system text not null default 'app',
  source_event_id text,
  idempotency_key text,
  review_state text not null default 'not_required' check (review_state in ('not_required', 'required', 'resolved', 'pending')),
  event_type text not null,
  period_key text not null default 'match',
  match_minute integer,
  occurred_at timestamptz not null default now(),
  team_id uuid references public.teams(id) on delete set null,
  participant_person_id uuid references public.persons(id) on delete set null,
  appointment_id uuid references public.fixture_official_appointments(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  created_by_person_id uuid references public.persons(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (fixture_id, source_system, source_event_id)
);

create table if not exists public.match_reports (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  ingestion_submission_id uuid references public.external_match_submissions(id) on delete set null,
  report_type text not null,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'under_review', 'resolved', 'closed')),
  visibility text not null default 'restricted' check (visibility in ('private', 'restricted', 'public')),
  title text not null,
  body text not null,
  minute integer,
  subject_person_id uuid references public.persons(id) on delete set null,
  submitted_by_person_id uuid references public.persons(id) on delete set null,
  submitted_by_appointment_id uuid references public.fixture_official_appointments(id) on delete set null,
  source_system text not null default 'app',
  payload jsonb not null default '{}'::jsonb,
  submitted_at timestamptz,
  resolved_at timestamptz,
  resolved_by_person_id uuid references public.persons(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  owner_table text not null,
  owner_id uuid not null,
  storage_bucket text not null,
  storage_path text not null,
  mime_type text,
  file_name text,
  uploaded_by_person_id uuid references public.persons(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.fixture_review_flags (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  submission_id uuid references public.external_match_submissions(id) on delete set null,
  flag_type text not null,
  review_state text not null default 'pending' check (review_state in ('pending', 'resolved', 'dismissed')),
  title text not null,
  detail text,
  raised_by_person_id uuid references public.persons(id) on delete set null,
  resolved_by_person_id uuid references public.persons(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.persons(id) on delete cascade,
  target_type text not null check (target_type in ('organization', 'competition', 'team', 'fixture')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (person_id, target_type, target_id)
);

create table if not exists public.device_tokens (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('ios', 'android', 'web')),
  push_token text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_queue (
  id uuid primary key default gen_random_uuid(),
  recipient_auth_user_id uuid not null references auth.users(id) on delete cascade,
  recipient_person_id uuid references public.persons(id) on delete set null,
  channel text not null default 'in_app' check (channel in ('push', 'email', 'in_app')),
  topic text not null,
  title text not null,
  body text not null,
  payload jsonb not null default '{}'::jsonb,
  dedupe_key text unique,
  status text not null default 'queued' check (status in ('queued', 'processing', 'sent', 'failed', 'cancelled')),
  queued_at timestamptz not null default now(),
  processed_at timestamptz,
  error_message text
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  record_id uuid,
  action text not null,
  actor_auth_user_id uuid,
  actor_person_id uuid,
  source_system text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

alter table public.account_preferences
  add constraint account_preferences_active_role_assignment_fkey
  foreign key (active_role_assignment_id) references public.role_assignments(id) on delete set null;

alter table public.account_preferences
  add constraint account_preferences_active_team_fkey
  foreign key (active_team_id) references public.teams(id) on delete set null;

create index if not exists org_memberships_person_idx on public.organization_memberships(person_id);
create index if not exists role_assignments_person_idx on public.role_assignments(person_id);
create index if not exists role_assignments_team_idx on public.role_assignments(team_id);
create index if not exists team_memberships_person_idx on public.team_memberships(person_id);
create index if not exists fixtures_competition_kickoff_idx on public.fixtures(competition_id, kickoff_at desc);
create index if not exists fixtures_home_team_idx on public.fixtures(home_team_id);
create index if not exists fixtures_away_team_idx on public.fixtures(away_team_id);
create index if not exists player_availability_fixture_idx on public.player_availability(fixture_id, person_id);
create index if not exists appointments_fixture_idx on public.fixture_official_appointments(fixture_id);
create index if not exists external_match_submissions_fixture_idx on public.external_match_submissions(fixture_id, received_at desc);
create index if not exists review_flags_fixture_idx on public.fixture_review_flags(fixture_id);
create index if not exists follows_person_idx on public.follows(person_id);
create index if not exists notification_queue_recipient_idx on public.notification_queue(recipient_auth_user_id, status);
create index if not exists match_event_log_fixture_idx on public.match_event_log(fixture_id, occurred_at asc);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_person_id uuid;
  v_display_name text;
begin
  v_display_name := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), new.email, 'New User');

  insert into public.persons(display_name, preferred_role)
  values (v_display_name, 'supporter')
  returning id into v_person_id;

  insert into public.person_accounts(auth_user_id, person_id, relationship_type, link_status, is_primary)
  values (new.id, v_person_id, 'self', 'active', true)
  on conflict do nothing;

  insert into public.account_preferences(auth_user_id, active_person_id, onboarding_complete)
  values (new.id, v_person_id, false)
  on conflict (auth_user_id) do nothing;

  insert into public.notification_preferences(auth_user_id)
  values (new.id)
  on conflict (auth_user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function app.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_actor_person_id uuid;
begin
  select pa.person_id
    into v_actor_person_id
  from public.person_accounts pa
  where pa.auth_user_id = auth.uid()
    and pa.is_primary = true
  limit 1;

  insert into public.audit_log (
    table_name,
    record_id,
    action,
    actor_auth_user_id,
    actor_person_id,
    source_system,
    old_data,
    new_data
  )
  values (
    tg_table_name,
    coalesce((to_jsonb(new)->>'id')::uuid, (to_jsonb(old)->>'id')::uuid, (to_jsonb(new)->>'fixture_id')::uuid, (to_jsonb(old)->>'fixture_id')::uuid),
    tg_op,
    auth.uid(),
    v_actor_person_id,
    coalesce(to_jsonb(new)->>'source_system', to_jsonb(old)->>'source_system', 'app'),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end
  );

  return coalesce(new, old);
end;
$$;

create or replace function app.queue_result_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_fixture record;
begin
  if new.status not in ('completed', 'official', 'amended') then
    return new;
  end if;

  select f.id,
         f.competition_id,
         f.home_team_id,
         f.away_team_id,
         ht.name as home_team_name,
         at.name as away_team_name,
         c.name as competition_name
    into v_fixture
  from public.fixtures f
  join public.teams ht on ht.id = f.home_team_id
  join public.teams at on at.id = f.away_team_id
  join public.competitions c on c.id = f.competition_id
  where f.id = new.fixture_id;

  if not found then
    return new;
  end if;

  insert into public.notification_queue (
    recipient_auth_user_id,
    recipient_person_id,
    channel,
    topic,
    title,
    body,
    payload,
    dedupe_key,
    status
  )
  select distinct
    pa.auth_user_id,
    pa.person_id,
    'in_app',
    'fixture.result.official',
    'Official result published',
    v_fixture.home_team_name || ' ' || new.home_score || '–' || new.away_score || ' ' || v_fixture.away_team_name,
    jsonb_build_object(
      'fixture_id', v_fixture.id,
      'competition_id', v_fixture.competition_id,
      'competition_name', v_fixture.competition_name,
      'home_score', new.home_score,
      'away_score', new.away_score,
      'status', new.status
    ),
    'fixture-result:' || v_fixture.id || ':' || pa.auth_user_id,
    'queued'
  from public.follows f
  join public.person_accounts pa
    on pa.person_id = f.person_id
   and pa.link_status = 'active'
  where (f.target_type = 'fixture' and f.target_id = v_fixture.id)
     or (f.target_type = 'competition' and f.target_id = v_fixture.competition_id)
     or (f.target_type = 'team' and f.target_id in (v_fixture.home_team_id, v_fixture.away_team_id))
  on conflict (dedupe_key) do nothing;

  return new;
end;
$$;

drop trigger if exists queue_result_notifications on public.fixture_result_summaries;
create trigger queue_result_notifications
  after insert or update of home_score, away_score, status, published_at
  on public.fixture_result_summaries
  for each row execute procedure app.queue_result_notifications();

create trigger persons_touch_updated_at
  before update on public.persons
  for each row execute procedure app.touch_updated_at();
create trigger account_preferences_touch_updated_at
  before update on public.account_preferences
  for each row execute procedure app.touch_updated_at();
create trigger notification_preferences_touch_updated_at
  before update on public.notification_preferences
  for each row execute procedure app.touch_updated_at();
create trigger organizations_touch_updated_at
  before update on public.organizations
  for each row execute procedure app.touch_updated_at();
create trigger organization_memberships_touch_updated_at
  before update on public.organization_memberships
  for each row execute procedure app.touch_updated_at();
create trigger seasons_touch_updated_at
  before update on public.seasons
  for each row execute procedure app.touch_updated_at();
create trigger competitions_touch_updated_at
  before update on public.competitions
  for each row execute procedure app.touch_updated_at();
create trigger competition_divisions_touch_updated_at
  before update on public.competition_divisions
  for each row execute procedure app.touch_updated_at();
create trigger venues_touch_updated_at
  before update on public.venues
  for each row execute procedure app.touch_updated_at();
create trigger teams_touch_updated_at
  before update on public.teams
  for each row execute procedure app.touch_updated_at();
create trigger role_assignments_touch_updated_at
  before update on public.role_assignments
  for each row execute procedure app.touch_updated_at();
create trigger competition_entries_touch_updated_at
  before update on public.competition_entries
  for each row execute procedure app.touch_updated_at();
create trigger team_memberships_touch_updated_at
  before update on public.team_memberships
  for each row execute procedure app.touch_updated_at();
create trigger fixtures_touch_updated_at
  before update on public.fixtures
  for each row execute procedure app.touch_updated_at();
create trigger player_availability_touch_updated_at
  before update on public.player_availability
  for each row execute procedure app.touch_updated_at();
create trigger match_sheets_touch_updated_at
  before update on public.match_sheets
  for each row execute procedure app.touch_updated_at();
create trigger match_sheet_entries_touch_updated_at
  before update on public.match_sheet_entries
  for each row execute procedure app.touch_updated_at();
create trigger fixture_official_appointments_touch_updated_at
  before update on public.fixture_official_appointments
  for each row execute procedure app.touch_updated_at();
create trigger integration_sources_touch_updated_at
  before update on public.integration_sources
  for each row execute procedure app.touch_updated_at();
create trigger external_identity_mappings_touch_updated_at
  before update on public.external_identity_mappings
  for each row execute procedure app.touch_updated_at();
create trigger external_match_submissions_touch_updated_at
  before update on public.external_match_submissions
  for each row execute procedure app.touch_updated_at();
create trigger fixture_result_summaries_touch_updated_at
  before update on public.fixture_result_summaries
  for each row execute procedure app.touch_updated_at();
create trigger match_reports_touch_updated_at
  before update on public.match_reports
  for each row execute procedure app.touch_updated_at();
create trigger fixture_review_flags_touch_updated_at
  before update on public.fixture_review_flags
  for each row execute procedure app.touch_updated_at();
create trigger device_tokens_touch_updated_at
  before update on public.device_tokens
  for each row execute procedure app.touch_updated_at();

create trigger audit_match_sheets
  after insert or update or delete on public.match_sheets
  for each row execute procedure app.write_audit_log();
create trigger audit_fixture_result_summaries
  after insert or update or delete on public.fixture_result_summaries
  for each row execute procedure app.write_audit_log();
create trigger audit_match_reports
  after insert or update or delete on public.match_reports
  for each row execute procedure app.write_audit_log();
create trigger audit_external_match_submissions
  after insert or update or delete on public.external_match_submissions
  for each row execute procedure app.write_audit_log();
