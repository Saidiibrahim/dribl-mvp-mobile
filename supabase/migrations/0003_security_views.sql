create or replace function app.current_person_ids()
returns uuid[]
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(array_agg(pa.person_id), '{}'::uuid[])
  from public.person_accounts pa
  where pa.auth_user_id = auth.uid()
    and pa.link_status = 'active';
$$;

create or replace function app.has_any_admin_role()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.role_assignments ra
    where ra.person_id = any(app.current_person_ids())
      and ra.status = 'active'
      and ra.role in ('club_admin', 'competition_admin', 'association_admin', 'referee_admin')
  );
$$;

create or replace function app.is_linked_person(target_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select target_person_id = any(app.current_person_ids());
$$;

create or replace function app.can_manage_team(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  with team_ctx as (
    select t.id, t.club_org_id, t.competition_id, c.managing_org_id
    from public.teams t
    left join public.competitions c on c.id = t.competition_id
    where t.id = target_team_id
  )
  select exists (
    select 1
    from team_ctx tc
    left join public.role_assignments ra
      on ra.person_id = any(app.current_person_ids())
     and ra.status = 'active'
     and (ra.team_id = tc.id or ra.team_id is null)
     and ra.role in ('coach', 'manager', 'team_reporter', 'team_recorder', 'club_admin', 'competition_admin', 'association_admin')
    left join public.team_memberships tm
      on tm.team_id = tc.id
     and tm.person_id = any(app.current_person_ids())
     and tm.status = 'active'
     and tm.team_role in ('coach', 'manager', 'official')
    where (
      ra.id is not null and (
        ra.team_id = tc.id
        or (ra.organization_id = tc.club_org_id and ra.role in ('coach', 'manager', 'team_reporter', 'team_recorder', 'club_admin'))
        or (ra.organization_id = tc.managing_org_id and ra.role in ('competition_admin', 'association_admin'))
      )
    )
    or tm.id is not null
  );
$$;

create or replace function app.can_view_person(target_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    app.is_linked_person(target_person_id)
    or exists (
      select 1
      from public.team_memberships tm
      where tm.person_id = target_person_id
        and app.can_manage_team(tm.team_id)
    )
    or app.has_any_admin_role();
$$;

create or replace function app.is_assigned_referee(target_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.fixture_official_appointments foa
    where foa.fixture_id = target_fixture_id
      and foa.official_person_id = any(app.current_person_ids())
      and foa.status in ('offered', 'accepted', 'checked_in', 'completed')
  );
$$;

create or replace function app.can_review_fixture(target_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.fixtures f
    join public.competitions c on c.id = f.competition_id
    left join public.organization_relationships orr on orr.child_org_id = c.managing_org_id
    where f.id = target_fixture_id
      and exists (
        select 1
        from public.role_assignments ra
        where ra.person_id = any(app.current_person_ids())
          and ra.status = 'active'
          and ra.role in ('competition_admin', 'association_admin', 'referee_admin')
          and ra.organization_id in (c.managing_org_id, orr.parent_org_id)
      )
  );
$$;

create or replace function app.can_view_fixture(target_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.fixtures f
    join public.competitions c on c.id = f.competition_id
    where f.id = target_fixture_id
      and (
        f.public_visibility = 'public'
        or c.visibility = 'public'
        or f.home_team_id in (
          select tm.team_id from public.team_memberships tm where tm.person_id = any(app.current_person_ids()) and tm.status = 'active'
        )
        or f.away_team_id in (
          select tm.team_id from public.team_memberships tm where tm.person_id = any(app.current_person_ids()) and tm.status = 'active'
        )
        or app.can_manage_team(f.home_team_id)
        or app.can_manage_team(f.away_team_id)
        or app.is_assigned_referee(f.id)
        or app.can_review_fixture(f.id)
        or exists (
          select 1 from public.follows fo
          where fo.person_id = any(app.current_person_ids())
            and (
              (fo.target_type = 'fixture' and fo.target_id = f.id)
              or (fo.target_type = 'competition' and fo.target_id = f.competition_id)
              or (fo.target_type = 'team' and fo.target_id in (f.home_team_id, f.away_team_id))
            )
        )
      )
  );
$$;

create or replace function app.can_manage_match_sheet(target_fixture_id uuid, target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.fixtures f
    where f.id = target_fixture_id
      and target_team_id in (f.home_team_id, f.away_team_id)
      and (
        app.can_manage_team(target_team_id)
        or app.can_review_fixture(target_fixture_id)
      )
  );
$$;

create or replace function app.can_submit_fixture_result(target_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  with fixture_ctx as (
    select f.id, f.home_team_id
    from public.fixtures f
    where f.id = target_fixture_id
  ), accredited_ref as (
    select exists (
      select 1
      from public.fixture_official_appointments foa
      join fixture_ctx fc on fc.id = foa.fixture_id
      where foa.official_role in ('referee', 'assistant_referee', 'fourth_official')
        and foa.status in ('offered', 'accepted', 'checked_in', 'completed')
    ) as has_ref
  )
  select exists (
    select 1
    from fixture_ctx fc
    cross join accredited_ref ar
    where app.is_assigned_referee(fc.id)
       or app.can_review_fixture(fc.id)
       or (not ar.has_ref and app.can_manage_team(fc.home_team_id))
  );
$$;

grant usage on schema public, app to anon, authenticated;
grant execute on all functions in schema app to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;

do $$
declare
  t text;
begin
  foreach t in array array[
    'persons', 'person_accounts', 'account_preferences', 'notification_preferences',
    'organizations', 'organization_relationships', 'organization_memberships', 'seasons', 'competitions',
    'competition_divisions', 'venues', 'teams', 'role_assignments', 'competition_entries', 'team_memberships',
    'fixtures', 'fixture_role_assignments', 'player_availability', 'match_sheets', 'match_sheet_entries',
    'fixture_official_appointments', 'integration_sources', 'external_identity_mappings',
    'external_match_submissions', 'ingestion_logs', 'fixture_result_summaries', 'match_event_log',
    'match_reports', 'attachments', 'fixture_review_flags', 'follows', 'device_tokens', 'notification_queue',
    'audit_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy persons_select_self_or_managers
  on public.persons for select
  using (app.can_view_person(id));

create policy persons_update_self
  on public.persons for update to authenticated
  using (app.is_linked_person(id))
  with check (app.is_linked_person(id));

create policy person_accounts_select_own
  on public.person_accounts for select
  using (auth.uid() = auth_user_id);

create policy account_preferences_own
  on public.account_preferences for select
  using (auth.uid() = auth_user_id);
create policy account_preferences_upsert_own_insert
  on public.account_preferences for insert to authenticated
  with check (auth.uid() = auth_user_id);
create policy account_preferences_upsert_own_update
  on public.account_preferences for update to authenticated
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

create policy notification_preferences_own_select
  on public.notification_preferences for select
  using (auth.uid() = auth_user_id);
create policy notification_preferences_own_insert
  on public.notification_preferences for insert to authenticated
  with check (auth.uid() = auth_user_id);
create policy notification_preferences_own_update
  on public.notification_preferences for update to authenticated
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

create policy organizations_public_or_member
  on public.organizations for select
  using (
    visibility = 'public'
    or exists (
      select 1 from public.organization_memberships om
      where om.organization_id = organizations.id
        and om.person_id = any(app.current_person_ids())
        and om.status = 'active'
    )
    or exists (
      select 1 from public.role_assignments ra
      where ra.organization_id = organizations.id
        and ra.person_id = any(app.current_person_ids())
        and ra.status = 'active'
    )
  );

create policy organization_relationships_visible
  on public.organization_relationships for select
  using (
    (exists (select 1 from public.organizations o where o.id = parent_org_id and o.visibility = 'public')
    and exists (select 1 from public.organizations o where o.id = child_org_id and o.visibility = 'public'))
    or app.has_any_admin_role()
  );

create policy organization_memberships_self_or_admin
  on public.organization_memberships for select
  using (
    person_id = any(app.current_person_ids())
    or exists (
      select 1 from public.role_assignments ra
      where ra.person_id = any(app.current_person_ids())
        and ra.organization_id = organization_memberships.organization_id
        and ra.status = 'active'
        and ra.role in ('club_admin', 'competition_admin', 'association_admin', 'referee_admin')
    )
  );

create policy seasons_visible
  on public.seasons for select using (true);
create policy competitions_visible
  on public.competitions for select
  using (
    visibility = 'public'
    or exists (
      select 1 from public.role_assignments ra
      where ra.person_id = any(app.current_person_ids())
        and ra.organization_id = competitions.managing_org_id
        and ra.status = 'active'
    )
  );
create policy competition_divisions_visible
  on public.competition_divisions for select using (true);
create policy venues_visible
  on public.venues for select using (true);
create policy teams_visible
  on public.teams for select
  using (
    visibility = 'public'
    or app.can_manage_team(id)
    or exists (
      select 1 from public.team_memberships tm
      where tm.team_id = teams.id
        and tm.person_id = any(app.current_person_ids())
        and tm.status = 'active'
    )
    or exists (
      select 1 from public.fixtures f
      where (f.home_team_id = teams.id or f.away_team_id = teams.id)
        and app.can_view_fixture(f.id)
    )
  );
create policy role_assignments_self_or_admin
  on public.role_assignments for select
  using (
    person_id = any(app.current_person_ids())
    or exists (
      select 1 from public.role_assignments ra
      where ra.person_id = any(app.current_person_ids())
        and ra.organization_id = role_assignments.organization_id
        and ra.status = 'active'
        and ra.role in ('club_admin', 'competition_admin', 'association_admin', 'referee_admin')
    )
  );
create policy competition_entries_visible
  on public.competition_entries for select
  using (
    exists (select 1 from public.competitions c where c.id = competition_entries.competition_id and c.visibility = 'public')
    or app.can_manage_team(team_id)
    or app.has_any_admin_role()
  );
create policy team_memberships_self_or_manager
  on public.team_memberships for select
  using (
    person_id = any(app.current_person_ids())
    or app.can_manage_team(team_id)
    or app.has_any_admin_role()
  );

create policy fixtures_visible
  on public.fixtures for select
  using (app.can_view_fixture(id));

create policy fixture_role_assignments_admin_only
  on public.fixture_role_assignments for select
  using (app.can_review_fixture(fixture_id));

create policy player_availability_select
  on public.player_availability for select
  using (
    person_id = any(app.current_person_ids())
    or app.can_manage_team(team_id)
    or app.is_assigned_referee(fixture_id)
    or app.can_review_fixture(fixture_id)
  );
create policy player_availability_insert
  on public.player_availability for insert to authenticated
  with check (
    person_id = any(app.current_person_ids())
    or app.can_manage_team(team_id)
  );
create policy player_availability_update
  on public.player_availability for update to authenticated
  using (
    person_id = any(app.current_person_ids())
    or app.can_manage_team(team_id)
  )
  with check (
    person_id = any(app.current_person_ids())
    or app.can_manage_team(team_id)
  );
create policy player_availability_delete
  on public.player_availability for delete to authenticated
  using (
    person_id = any(app.current_person_ids())
    or app.can_manage_team(team_id)
  );

create policy match_sheets_select
  on public.match_sheets for select
  using (
    app.can_manage_match_sheet(fixture_id, team_id)
    or app.is_assigned_referee(fixture_id)
    or app.can_review_fixture(fixture_id)
    or (
      exists (select 1 from public.fixtures f where f.id = match_sheets.fixture_id and f.public_visibility = 'public')
      and status in ('submitted', 'confirmed', 'locked')
    )
  );
create policy match_sheets_insert
  on public.match_sheets for insert to authenticated
  with check (app.can_manage_match_sheet(fixture_id, team_id) or app.can_review_fixture(fixture_id));
create policy match_sheets_update
  on public.match_sheets for update to authenticated
  using (app.can_manage_match_sheet(fixture_id, team_id) or app.can_review_fixture(fixture_id))
  with check (app.can_manage_match_sheet(fixture_id, team_id) or app.can_review_fixture(fixture_id));

create policy match_sheet_entries_select
  on public.match_sheet_entries for select
  using (
    app.can_manage_team(team_id)
    or app.has_any_admin_role()
    or exists (
      select 1
      from public.match_sheets ms
      join public.fixtures f on f.id = ms.fixture_id
      where ms.id = match_sheet_entries.match_sheet_id
        and (
          app.is_assigned_referee(ms.fixture_id)
          or app.can_review_fixture(ms.fixture_id)
          or (f.public_visibility = 'public' and ms.status in ('submitted', 'confirmed', 'locked'))
        )
    )
  );
create policy match_sheet_entries_write
  on public.match_sheet_entries for insert to authenticated
  with check (
    exists (
      select 1 from public.match_sheets ms
      where ms.id = match_sheet_entries.match_sheet_id
        and (app.can_manage_match_sheet(ms.fixture_id, ms.team_id) or app.can_review_fixture(ms.fixture_id))
    )
  );
create policy match_sheet_entries_update
  on public.match_sheet_entries for update to authenticated
  using (
    exists (
      select 1 from public.match_sheets ms
      where ms.id = match_sheet_entries.match_sheet_id
        and (app.can_manage_match_sheet(ms.fixture_id, ms.team_id) or app.can_review_fixture(ms.fixture_id))
    )
  )
  with check (
    exists (
      select 1 from public.match_sheets ms
      where ms.id = match_sheet_entries.match_sheet_id
        and (app.can_manage_match_sheet(ms.fixture_id, ms.team_id) or app.can_review_fixture(ms.fixture_id))
    )
  );
create policy match_sheet_entries_delete
  on public.match_sheet_entries for delete to authenticated
  using (
    exists (
      select 1 from public.match_sheets ms
      where ms.id = match_sheet_entries.match_sheet_id
        and (app.can_manage_match_sheet(ms.fixture_id, ms.team_id) or app.can_review_fixture(ms.fixture_id))
    )
  );

create policy appointments_select
  on public.fixture_official_appointments for select
  using (
    official_person_id = any(app.current_person_ids())
    or app.can_view_fixture(fixture_id)
  );
create policy appointments_update_self_or_admin
  on public.fixture_official_appointments for update to authenticated
  using (
    official_person_id = any(app.current_person_ids())
    or app.can_review_fixture(fixture_id)
  )
  with check (
    official_person_id = any(app.current_person_ids())
    or app.can_review_fixture(fixture_id)
  );

create policy integration_sources_admin
  on public.integration_sources for select
  using (app.has_any_admin_role());
create policy external_identity_mappings_admin
  on public.external_identity_mappings for select
  using (app.has_any_admin_role());
create policy external_match_submissions_admin
  on public.external_match_submissions for select
  using (app.can_review_fixture(fixture_id));
create policy ingestion_logs_admin
  on public.ingestion_logs for select
  using (
    exists (
      select 1
      from public.external_match_submissions ems
      where ems.id = ingestion_logs.submission_id
        and app.can_review_fixture(ems.fixture_id)
    )
  );

create policy fixture_result_summaries_select
  on public.fixture_result_summaries for select
  using (app.can_view_fixture(fixture_id));
create policy fixture_result_summaries_write
  on public.fixture_result_summaries for insert to authenticated
  with check (app.can_submit_fixture_result(fixture_id));
create policy fixture_result_summaries_update
  on public.fixture_result_summaries for update to authenticated
  using (app.can_submit_fixture_result(fixture_id) or app.can_review_fixture(fixture_id))
  with check (app.can_submit_fixture_result(fixture_id) or app.can_review_fixture(fixture_id));

create policy match_event_log_select
  on public.match_event_log for select
  using (app.can_view_fixture(fixture_id));
create policy match_event_log_insert
  on public.match_event_log for insert to authenticated
  with check (app.can_submit_fixture_result(fixture_id) or app.can_review_fixture(fixture_id));

create policy match_reports_select
  on public.match_reports for select
  using (
    submitted_by_person_id = any(app.current_person_ids())
    or app.is_assigned_referee(fixture_id)
    or app.can_review_fixture(fixture_id)
    or app.can_manage_match_sheet(fixture_id, (select f.home_team_id from public.fixtures f where f.id = match_reports.fixture_id))
    or app.can_manage_match_sheet(fixture_id, (select f.away_team_id from public.fixtures f where f.id = match_reports.fixture_id))
  );
create policy match_reports_insert
  on public.match_reports for insert to authenticated
  with check (
    (submitted_by_person_id is null or submitted_by_person_id = any(app.current_person_ids()))
    and (
      app.is_assigned_referee(fixture_id)
      or app.can_submit_fixture_result(fixture_id)
      or app.can_manage_match_sheet(fixture_id, (select f.home_team_id from public.fixtures f where f.id = match_reports.fixture_id))
      or app.can_manage_match_sheet(fixture_id, (select f.away_team_id from public.fixtures f where f.id = match_reports.fixture_id))
    )
  );
create policy match_reports_update
  on public.match_reports for update to authenticated
  using (
    (submitted_by_person_id = any(app.current_person_ids()) and status = 'draft')
    or app.can_review_fixture(fixture_id)
  )
  with check (
    (submitted_by_person_id = any(app.current_person_ids()) and status in ('draft', 'submitted'))
    or app.can_review_fixture(fixture_id)
  );

create policy attachments_admin
  on public.attachments for select
  using (app.has_any_admin_role());

create policy fixture_review_flags_admin
  on public.fixture_review_flags for select
  using (app.can_review_fixture(fixture_id));
create policy fixture_review_flags_update_admin
  on public.fixture_review_flags for update to authenticated
  using (app.can_review_fixture(fixture_id))
  with check (app.can_review_fixture(fixture_id));

create policy follows_own_select
  on public.follows for select
  using (person_id = any(app.current_person_ids()));
create policy follows_own_insert
  on public.follows for insert to authenticated
  with check (person_id = any(app.current_person_ids()));
create policy follows_own_delete
  on public.follows for delete to authenticated
  using (person_id = any(app.current_person_ids()));

create policy device_tokens_own_select
  on public.device_tokens for select
  using (auth.uid() = auth_user_id);
create policy device_tokens_own_insert
  on public.device_tokens for insert to authenticated
  with check (auth.uid() = auth_user_id);
create policy device_tokens_own_update
  on public.device_tokens for update to authenticated
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);
create policy device_tokens_own_delete
  on public.device_tokens for delete to authenticated
  using (auth.uid() = auth_user_id);

create policy notification_queue_own_select
  on public.notification_queue for select
  using (auth.uid() = recipient_auth_user_id);

create policy audit_log_admin
  on public.audit_log for select
  using (app.has_any_admin_role() or auth.uid() = actor_auth_user_id);

create or replace view public.v_my_role_contexts
with (security_invoker = on)
as
select
  ra.id as role_assignment_id,
  ra.person_id,
  p.display_name as person_name,
  ra.role,
  ra.organization_id,
  o.name as organization_name,
  ra.team_id,
  t.name as team_name,
  (ra.id = ap.active_role_assignment_id) as is_active
from public.role_assignments ra
join public.persons p on p.id = ra.person_id
join public.organizations o on o.id = ra.organization_id
left join public.teams t on t.id = ra.team_id
left join public.account_preferences ap on ap.auth_user_id = auth.uid()
where ra.person_id = any(app.current_person_ids())
  and ra.status = 'active';

create or replace view public.v_followable_catalog
with (security_invoker = on)
as
select
  'organization'::text as target_type,
  o.id as target_id,
  o.name as label,
  o.org_type as subtitle,
  o.slug,
  jsonb_build_object('type', o.org_type, 'visibility', o.visibility) as metadata
from public.organizations o
where o.visibility = 'public'
union all
select
  'competition'::text,
  c.id,
  c.name,
  s.name,
  c.slug,
  jsonb_build_object('competition_type', c.competition_type, 'season_id', c.season_id)
from public.competitions c
join public.seasons s on s.id = c.season_id
where c.visibility = 'public'
union all
select
  'team'::text,
  t.id,
  t.name,
  o.name,
  t.slug,
  jsonb_build_object('club_org_id', t.club_org_id, 'age_group', t.age_group, 'gender', t.gender)
from public.teams t
join public.organizations o on o.id = t.club_org_id
where t.visibility = 'public'
union all
select
  'fixture'::text,
  f.id,
  ht.name || ' vs ' || at.name,
  f.round_label,
  f.id::text,
  jsonb_build_object('kickoff_at', f.kickoff_at, 'competition_id', f.competition_id)
from public.fixtures f
join public.teams ht on ht.id = f.home_team_id
join public.teams at on at.id = f.away_team_id
where f.public_visibility = 'public';

create or replace view public.v_public_fixtures
with (security_invoker = on)
as
select
  f.id,
  f.competition_id,
  c.name as competition_name,
  c.slug as competition_slug,
  f.round_number,
  f.round_label,
  f.kickoff_at,
  f.lifecycle_status,
  f.public_visibility,
  v.name as venue_name,
  f.home_team_id,
  ht.name as home_team_name,
  f.away_team_id,
  at.name as away_team_name,
  fr.home_score,
  fr.away_score,
  fr.status as result_status,
  exists (
    select 1
    from public.follows fo
    where fo.person_id = any(app.current_person_ids())
      and (
        (fo.target_type = 'competition' and fo.target_id = f.competition_id)
        or (fo.target_type = 'team' and fo.target_id in (f.home_team_id, f.away_team_id))
        or (fo.target_type = 'fixture' and fo.target_id = f.id)
      )
  ) as is_followed_by_me
from public.fixtures f
join public.competitions c on c.id = f.competition_id
join public.teams ht on ht.id = f.home_team_id
join public.teams at on at.id = f.away_team_id
left join public.venues v on v.id = f.venue_id
left join public.fixture_result_summaries fr on fr.fixture_id = f.id
where app.can_view_fixture(f.id);

create or replace view public.v_fixture_match_centre
with (security_invoker = on)
as
select
  f.id as fixture_id,
  c.name as competition_name,
  c.slug as competition_slug,
  f.round_label,
  f.kickoff_at,
  f.lifecycle_status,
  v.name as venue_name,
  f.home_team_id,
  ht.name as home_team_name,
  f.away_team_id,
  at.name as away_team_name,
  fr.home_score,
  fr.away_score,
  fr.status as result_status,
  fr.review_state as result_review_state,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', mse.id,
        'display_name', mse.display_name,
        'entry_type', mse.entry_type,
        'role_label', mse.role_label,
        'jersey_number', mse.jersey_number,
        'lineup_status', mse.lineup_status,
        'is_captain', mse.is_captain,
        'is_goalkeeper', mse.is_goalkeeper
      ) order by coalesce(mse.jersey_number, 999), mse.display_name
    )
    from public.match_sheets ms
    join public.match_sheet_entries mse on mse.match_sheet_id = ms.id
    where ms.fixture_id = f.id
      and ms.team_id = f.home_team_id
      and ms.status in ('submitted', 'confirmed', 'locked')
  ), '[]'::jsonb) as home_lineup,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', mse.id,
        'display_name', mse.display_name,
        'entry_type', mse.entry_type,
        'role_label', mse.role_label,
        'jersey_number', mse.jersey_number,
        'lineup_status', mse.lineup_status,
        'is_captain', mse.is_captain,
        'is_goalkeeper', mse.is_goalkeeper
      ) order by coalesce(mse.jersey_number, 999), mse.display_name
    )
    from public.match_sheets ms
    join public.match_sheet_entries mse on mse.match_sheet_id = ms.id
    where ms.fixture_id = f.id
      and ms.team_id = f.away_team_id
      and ms.status in ('submitted', 'confirmed', 'locked')
  ), '[]'::jsonb) as away_lineup,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', foa.id,
        'official_person_id', foa.official_person_id,
        'display_name', p.display_name,
        'official_role', foa.official_role,
        'status', foa.status,
        'payment_status', foa.payment_status,
        'scheduled_payment_cents', foa.scheduled_payment_cents
      ) order by foa.created_at
    )
    from public.fixture_official_appointments foa
    join public.persons p on p.id = foa.official_person_id
    where foa.fixture_id = f.id
  ), '[]'::jsonb) as appointments,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', mel.id,
        'event_type', mel.event_type,
        'period_key', mel.period_key,
        'match_minute', mel.match_minute,
        'occurred_at', mel.occurred_at,
        'team_id', mel.team_id,
        'participant_person_id', mel.participant_person_id,
        'payload', mel.payload
      ) order by mel.occurred_at asc, mel.created_at asc
    )
    from public.match_event_log mel
    where mel.fixture_id = f.id
  ), '[]'::jsonb) as events,
  app.can_manage_match_sheet(f.id, f.home_team_id) as can_manage_home_sheet,
  app.can_manage_match_sheet(f.id, f.away_team_id) as can_manage_away_sheet,
  app.can_submit_fixture_result(f.id) as can_submit_result
from public.fixtures f
join public.competitions c on c.id = f.competition_id
join public.teams ht on ht.id = f.home_team_id
join public.teams at on at.id = f.away_team_id
left join public.venues v on v.id = f.venue_id
left join public.fixture_result_summaries fr on fr.fixture_id = f.id
where app.can_view_fixture(f.id);

create or replace view public.v_competition_standings
with (security_invoker = on)
as
with scored as (
  select
    f.competition_id,
    f.home_team_id as team_id,
    fr.home_score as goals_for,
    fr.away_score as goals_against,
    case when fr.home_score > fr.away_score then 1 else 0 end as wins,
    case when fr.home_score = fr.away_score then 1 else 0 end as draws,
    case when fr.home_score < fr.away_score then 1 else 0 end as losses,
    case when fr.home_score > fr.away_score then 3 when fr.home_score = fr.away_score then 1 else 0 end as points
  from public.fixtures f
  join public.fixture_result_summaries fr on fr.fixture_id = f.id
  where fr.status in ('completed', 'official', 'amended')
    and f.lifecycle_status in ('official', 'locked')
  union all
  select
    f.competition_id,
    f.away_team_id,
    fr.away_score,
    fr.home_score,
    case when fr.away_score > fr.home_score then 1 else 0 end,
    case when fr.away_score = fr.home_score then 1 else 0 end,
    case when fr.away_score < fr.home_score then 1 else 0 end,
    case when fr.away_score > fr.home_score then 3 when fr.away_score = fr.home_score then 1 else 0 end
  from public.fixtures f
  join public.fixture_result_summaries fr on fr.fixture_id = f.id
  where fr.status in ('completed', 'official', 'amended')
    and f.lifecycle_status in ('official', 'locked')
)
select
  s.competition_id,
  s.team_id,
  t.name as team_name,
  count(*)::int as played,
  sum(s.wins)::int as wins,
  sum(s.draws)::int as draws,
  sum(s.losses)::int as losses,
  sum(s.goals_for)::int as goals_for,
  sum(s.goals_against)::int as goals_against,
  sum(s.goals_for - s.goals_against)::int as goal_difference,
  sum(s.points)::int as points,
  dense_rank() over (
    partition by s.competition_id
    order by sum(s.points) desc, sum(s.goals_for - s.goals_against) desc, sum(s.goals_for) desc, t.name asc
  )::int as standing_position
from scored s
join public.teams t on t.id = s.team_id
group by s.competition_id, s.team_id, t.name;

create or replace view public.v_my_referee_assignments
with (security_invoker = on)
as
select
  foa.id as appointment_id,
  foa.fixture_id,
  foa.official_role,
  foa.status,
  foa.payment_status,
  foa.scheduled_payment_cents,
  f.kickoff_at,
  ht.name as home_team_name,
  at.name as away_team_name,
  c.name as competition_name,
  v.name as venue_name,
  fr.status as result_status
from public.fixture_official_appointments foa
join public.fixtures f on f.id = foa.fixture_id
join public.teams ht on ht.id = f.home_team_id
join public.teams at on at.id = f.away_team_id
join public.competitions c on c.id = f.competition_id
left join public.venues v on v.id = f.venue_id
left join public.fixture_result_summaries fr on fr.fixture_id = f.id
where foa.official_person_id = any(app.current_person_ids())
  and foa.status <> 'cancelled';

create or replace view public.v_review_queue
with (security_invoker = on)
as
select
  frf.id as review_flag_id,
  frf.fixture_id,
  frf.flag_type,
  frf.review_state,
  frf.title,
  frf.detail,
  frf.created_at,
  frf.submission_id,
  ems.status as submission_status,
  ems.review_state as submission_review_state,
  ems.received_at,
  c.name as competition_name,
  ht.name as home_team_name,
  at.name as away_team_name
from public.fixture_review_flags frf
join public.fixtures f on f.id = frf.fixture_id
join public.competitions c on c.id = f.competition_id
join public.teams ht on ht.id = f.home_team_id
join public.teams at on at.id = f.away_team_id
left join public.external_match_submissions ems on ems.id = frf.submission_id
where app.can_review_fixture(f.id);

create or replace view public.v_team_roster
with (security_invoker = on)
as
select
  tm.id as team_membership_id,
  tm.team_id,
  t.name as team_name,
  tm.person_id,
  p.display_name,
  tm.team_role,
  tm.status,
  tm.registration_status,
  tm.squad_number,
  tm.start_date,
  tm.end_date
from public.team_memberships tm
join public.teams t on t.id = tm.team_id
join public.persons p on p.id = tm.person_id
where tm.status = 'active';

grant select on public.v_my_role_contexts,
  public.v_followable_catalog,
  public.v_public_fixtures,
  public.v_fixture_match_centre,
  public.v_competition_standings,
  public.v_my_referee_assignments,
  public.v_review_queue,
  public.v_team_roster
  to anon, authenticated;
