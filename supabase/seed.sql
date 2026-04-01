-- Seed auth users -------------------------------------------------------------

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'admin@harbourfa.demo',
    crypt('Passw0rd!', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Aisha Rahman"}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'manager@rangers.demo',
    crypt('Passw0rd!', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Mia Santos"}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000003',
    'authenticated',
    'authenticated',
    'player@rangers.demo',
    crypt('Passw0rd!', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Luca Nguyen"}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000004',
    'authenticated',
    'authenticated',
    'referee@harbourrefs.demo',
    crypt('Passw0rd!', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Jordan Patel"}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000005',
    'authenticated',
    'authenticated',
    'supporter@demo.local',
    crypt('Passw0rd!', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Sam Taylor"}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
values
  (
    '11000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '{"sub":"10000000-0000-4000-8000-000000000001","email":"admin@harbourfa.demo"}',
    'email',
    'admin@harbourfa.demo',
    now(),
    now(),
    now()
  ),
  (
    '11000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    '{"sub":"10000000-0000-4000-8000-000000000002","email":"manager@rangers.demo"}',
    'email',
    'manager@rangers.demo',
    now(),
    now(),
    now()
  ),
  (
    '11000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000003',
    '{"sub":"10000000-0000-4000-8000-000000000003","email":"player@rangers.demo"}',
    'email',
    'player@rangers.demo',
    now(),
    now(),
    now()
  ),
  (
    '11000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000004',
    '{"sub":"10000000-0000-4000-8000-000000000004","email":"referee@harbourrefs.demo"}',
    'email',
    'referee@harbourrefs.demo',
    now(),
    now(),
    now()
  ),
  (
    '11000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000000000005',
    '{"sub":"10000000-0000-4000-8000-000000000005","email":"supporter@demo.local"}',
    'email',
    'supporter@demo.local',
    now(),
    now(),
    now()
  );

update public.persons p
set
  given_name = 'Aisha',
  family_name = 'Rahman',
  display_name = 'Aisha Rahman',
  preferred_role = 'competition_admin',
  onboarded_at = now()
from public.person_accounts pa
where pa.person_id = p.id
  and pa.auth_user_id = '10000000-0000-4000-8000-000000000001';

update public.persons p
set
  given_name = 'Mia',
  family_name = 'Santos',
  display_name = 'Mia Santos',
  preferred_role = 'manager',
  onboarded_at = now()
from public.person_accounts pa
where pa.person_id = p.id
  and pa.auth_user_id = '10000000-0000-4000-8000-000000000002';

update public.persons p
set
  given_name = 'Luca',
  family_name = 'Nguyen',
  display_name = 'Luca Nguyen',
  preferred_role = 'player',
  onboarded_at = now()
from public.person_accounts pa
where pa.person_id = p.id
  and pa.auth_user_id = '10000000-0000-4000-8000-000000000003';

update public.persons p
set
  given_name = 'Jordan',
  family_name = 'Patel',
  display_name = 'Jordan Patel',
  preferred_role = 'referee',
  onboarded_at = now()
from public.person_accounts pa
where pa.person_id = p.id
  and pa.auth_user_id = '10000000-0000-4000-8000-000000000004';

update public.persons p
set
  given_name = 'Sam',
  family_name = 'Taylor',
  display_name = 'Sam Taylor',
  preferred_role = 'supporter',
  onboarded_at = now()
from public.person_accounts pa
where pa.person_id = p.id
  and pa.auth_user_id = '10000000-0000-4000-8000-000000000005';

update public.account_preferences
set onboarding_complete = true
where auth_user_id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005'
);

-- Additional participant records ---------------------------------------------

insert into public.persons (id, given_name, family_name, display_name, preferred_role, onboarded_at)
values
  ('81000000-0000-4000-8000-000000000001', 'Ava', 'Taylor', 'Ava Taylor', 'player', now()),
  ('81000000-0000-4000-8000-000000000002', 'Ethan', 'Cole', 'Ethan Cole', 'player', now()),
  ('81000000-0000-4000-8000-000000000003', 'Diego', 'Cruz', 'Diego Cruz', 'player', now()),
  ('81000000-0000-4000-8000-000000000004', 'Taylor', 'Brooks', 'Taylor Brooks', 'player', now()),
  ('81000000-0000-4000-8000-000000000005', 'Priya', 'Singh', 'Priya Singh', 'coach', now()),
  ('81000000-0000-4000-8000-000000000006', 'Noah', 'Smith', 'Noah Smith', 'manager', now()),
  ('81000000-0000-4000-8000-000000000007', 'Leo', 'Martin', 'Leo Martin', 'player', now());

insert into public.person_accounts (
  auth_user_id,
  person_id,
  relationship_type,
  link_status,
  is_primary
)
values (
  '10000000-0000-4000-8000-000000000005',
  '81000000-0000-4000-8000-000000000001',
  'guardian',
  'active',
  false
);

-- Organizations, hierarchy, season, competitions -----------------------------

insert into public.organizations (id, org_type, name, slug, short_name, visibility, status)
values
  ('20000000-0000-4000-8000-000000000001', 'association', 'Harbour Football Association', 'harbour-football-association', 'HFA', 'public', 'active'),
  ('20000000-0000-4000-8000-000000000002', 'club', 'Northside Rangers FC', 'northside-rangers-fc', 'Rangers', 'public', 'active'),
  ('20000000-0000-4000-8000-000000000003', 'club', 'South City FC', 'south-city-fc', 'South City', 'public', 'active'),
  ('20000000-0000-4000-8000-000000000004', 'referee_branch', 'Harbour Referees Branch', 'harbour-referees-branch', 'Harbour Refs', 'public', 'active'),
  ('20000000-0000-4000-8000-000000000005', 'club', 'Westport Athletic', 'westport-athletic', 'Westport', 'public', 'active');

insert into public.organization_relationships (id, parent_org_id, child_org_id, relationship_type)
values
  ('21000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'governs'),
  ('21000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'governs'),
  ('21000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'governs'),
  ('21000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', 'governs');

insert into public.seasons (id, organization_id, name, start_date, end_date, status)
values (
  '30000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  'Winter 2026',
  '2026-03-01',
  '2026-09-30',
  'active'
);

insert into public.competitions (id, managing_org_id, season_id, name, slug, competition_type, visibility, status, config)
values
  (
    '40000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'Harbour Premier League',
    'harbour-premier-league',
    'league',
    'public',
    'active',
    '{"match_sheet_enabled": true, "player_availability_enabled": true}'
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'Harbour Youth U16',
    'harbour-youth-u16',
    'league',
    'public',
    'active',
    '{"match_sheet_enabled": true, "player_availability_enabled": true}'
  );

insert into public.competition_divisions (id, competition_id, name, sort_order)
values
  ('41000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'Senior Men', 1),
  ('41000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000002', 'Under 16', 1);

insert into public.venues (id, organization_id, name, address_line, suburb, state)
values
  ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'Harbour Park', '1 Riverside Road', 'North Harbour', 'SA'),
  ('50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', 'South City Fields', '88 Boundary Lane', 'South City', 'SA'),
  ('50000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000005', 'Westport Oval', '12 Jetty Street', 'Westport', 'SA');

insert into public.teams (id, club_org_id, competition_id, division_id, season_id, name, short_name, slug, age_group, gender, visibility, status)
values
  ('60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Northside Rangers First Grade', 'Rangers 1st', 'northside-rangers-first-grade', 'Open', 'Men', 'public', 'active'),
  ('60000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'South City First Grade', 'South City 1st', 'south-city-first-grade', 'Open', 'Men', 'public', 'active'),
  ('60000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000005', '40000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Westport Athletic First Grade', 'Westport 1st', 'westport-athletic-first-grade', 'Open', 'Men', 'public', 'active'),
  ('60000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002', null, null, '30000000-0000-4000-8000-000000000001', 'Northside Rangers Reserves', 'Rangers Res', 'northside-rangers-reserves', 'Open', 'Men', 'restricted', 'active'),
  ('60000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 'Northside Rangers U16', 'Rangers U16', 'northside-rangers-u16', 'U16', 'Mixed', 'public', 'active'),
  ('60000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 'South City U16', 'South City U16', 'south-city-u16', 'U16', 'Mixed', 'public', 'active');

insert into public.competition_entries (id, competition_id, division_id, team_id, status)
values
  ('61000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', 'active'),
  ('61000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000002', 'active'),
  ('61000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000003', 'active'),
  ('61000000-0000-4000-8000-000000000004', '40000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000005', 'active'),
  ('61000000-0000-4000-8000-000000000005', '40000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000006', 'active');

-- Memberships and roles ------------------------------------------------------

insert into public.organization_memberships (id, organization_id, person_id, status)
values
  (
    '22000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    'active'
  ),
  (
    '22000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    'active'
  ),
  (
    '22000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    'active'
  ),
  (
    '22000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000004',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'),
    'active'
  );

insert into public.role_assignments (id, organization_id, person_id, team_id, role, status)
values
  (
    '23000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    null,
    'association_admin',
    'active'
  ),
  (
    '23000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    null,
    'competition_admin',
    'active'
  ),
  (
    '23000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    null,
    'club_admin',
    'active'
  ),
  (
    '23000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    '60000000-0000-4000-8000-000000000001',
    'manager',
    'active'
  ),
  (
    '23000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    '60000000-0000-4000-8000-000000000001',
    'team_reporter',
    'active'
  ),
  (
    '23000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    '60000000-0000-4000-8000-000000000001',
    'player',
    'active'
  ),
  (
    '23000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000004',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'),
    null,
    'referee',
    'active'
  ),
  (
    '23000000-0000-4000-8000-000000000008',
    '20000000-0000-4000-8000-000000000002',
    '81000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000005',
    'player',
    'active'
  );

update public.account_preferences
set
  active_role_assignment_id = '23000000-0000-4000-8000-000000000002',
  active_team_id = null
where auth_user_id = '10000000-0000-4000-8000-000000000001';

update public.account_preferences
set
  active_role_assignment_id = '23000000-0000-4000-8000-000000000005',
  active_team_id = '60000000-0000-4000-8000-000000000001'
where auth_user_id = '10000000-0000-4000-8000-000000000002';

update public.account_preferences
set
  active_role_assignment_id = '23000000-0000-4000-8000-000000000006',
  active_team_id = '60000000-0000-4000-8000-000000000001'
where auth_user_id = '10000000-0000-4000-8000-000000000003';

update public.account_preferences
set
  active_role_assignment_id = '23000000-0000-4000-8000-000000000007',
  active_team_id = null
where auth_user_id = '10000000-0000-4000-8000-000000000004';

-- Team memberships -----------------------------------------------------------

insert into public.team_memberships (id, team_id, person_id, team_role, status, registration_status, squad_number, start_date)
values
  (
    '62000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    'player',
    'active',
    'registered',
    9,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    'manager',
    'active',
    'registered',
    null,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000001',
    '81000000-0000-4000-8000-000000000005',
    'coach',
    'active',
    'registered',
    null,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000004',
    '60000000-0000-4000-8000-000000000004',
    '81000000-0000-4000-8000-000000000002',
    'player',
    'active',
    'registered',
    14,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000005',
    '60000000-0000-4000-8000-000000000002',
    '81000000-0000-4000-8000-000000000003',
    'player',
    'active',
    'registered',
    10,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000006',
    '60000000-0000-4000-8000-000000000002',
    '81000000-0000-4000-8000-000000000006',
    'manager',
    'active',
    'registered',
    null,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000007',
    '60000000-0000-4000-8000-000000000003',
    '81000000-0000-4000-8000-000000000004',
    'player',
    'active',
    'registered',
    7,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000008',
    '60000000-0000-4000-8000-000000000005',
    '81000000-0000-4000-8000-000000000001',
    'player',
    'active',
    'registered',
    11,
    '2026-03-01'
  ),
  (
    '62000000-0000-4000-8000-000000000009',
    '60000000-0000-4000-8000-000000000006',
    '81000000-0000-4000-8000-000000000007',
    'player',
    'active',
    'registered',
    8,
    '2026-03-01'
  );

-- Fixtures -------------------------------------------------------------------

insert into public.fixtures (
  id,
  competition_id,
  division_id,
  season_id,
  round_number,
  round_label,
  kickoff_at,
  venue_id,
  home_team_id,
  away_team_id,
  lifecycle_status,
  public_visibility,
  score_visibility,
  source_system,
  created_by_person_id,
  scheduled_by_person_id
)
values
  (
    '70000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    4,
    'Round 4',
    '2026-04-05T04:30:00Z',
    '50000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000002',
    'team_sheet_open',
    'public',
    'public',
    'app',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self')
  ),
  (
    '70000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    3,
    'Round 3',
    '2026-03-28T04:30:00Z',
    '50000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000002',
    'locked',
    'public',
    'public',
    'refwatch',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self')
  ),
  (
    '70000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    2,
    'Round 2',
    '2026-03-21T04:30:00Z',
    '50000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000001',
    'official',
    'public',
    'public',
    'app',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self')
  ),
  (
    '70000000-0000-4000-8000-000000000004',
    '40000000-0000-4000-8000-000000000002',
    '41000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000001',
    4,
    'Round 4',
    '2026-04-04T01:30:00Z',
    '50000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000005',
    '60000000-0000-4000-8000-000000000006',
    'team_sheet_open',
    'public',
    'public',
    'app',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self')
  );

-- Follows before official result insertion so notifications are generated -----

insert into public.follows (id, person_id, target_type, target_id)
values
  (
    '73000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000005' and relationship_type = 'self'),
    'competition',
    '40000000-0000-4000-8000-000000000001'
  ),
  (
    '73000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000005' and relationship_type = 'self'),
    'team',
    '60000000-0000-4000-8000-000000000001'
  ),
  (
    '73000000-0000-4000-8000-000000000003',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    'team',
    '60000000-0000-4000-8000-000000000001'
  ),
  (
    '73000000-0000-4000-8000-000000000004',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    'competition',
    '40000000-0000-4000-8000-000000000001'
  );

-- Match sheets and entries ---------------------------------------------------

insert into public.match_sheets (
  id,
  fixture_id,
  team_id,
  status,
  source_system
)
values
  ('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', 'draft', 'app'),
  ('71000000-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000002', 'submitted', 'app'),
  ('71000000-0000-4000-8000-000000000003', '70000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001', 'locked', 'refwatch'),
  ('71000000-0000-4000-8000-000000000004', '70000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000002', 'locked', 'refwatch');

update public.match_sheets
set
  submitted_at = '2026-04-05T03:55:00Z',
  submitted_by_person_id = '81000000-0000-4000-8000-000000000006'
where id = '71000000-0000-4000-8000-000000000002';

update public.match_sheets
set
  submitted_at = '2026-03-28T03:50:00Z',
  confirmed_at = '2026-03-28T04:10:00Z',
  locked_at = '2026-03-28T06:25:00Z',
  submitted_by_person_id = (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
  confirmed_by_person_id = '81000000-0000-4000-8000-000000000006',
  confirmed_by_team_id = '60000000-0000-4000-8000-000000000002'
where id = '71000000-0000-4000-8000-000000000003';

update public.match_sheets
set
  submitted_at = '2026-03-28T03:54:00Z',
  confirmed_at = '2026-03-28T04:12:00Z',
  locked_at = '2026-03-28T06:25:00Z',
  submitted_by_person_id = '81000000-0000-4000-8000-000000000006',
  confirmed_by_person_id = (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
  confirmed_by_team_id = '60000000-0000-4000-8000-000000000001'
where id = '71000000-0000-4000-8000-000000000004';

insert into public.match_sheet_entries (
  id,
  match_sheet_id,
  team_id,
  entry_type,
  team_membership_id,
  person_id,
  origin_team_id,
  display_name,
  role_label,
  jersey_number,
  lineup_status,
  is_captain,
  is_goalkeeper,
  created_by_person_id
)
values
  (
    '72000000-0000-4000-8000-000000000001',
    '71000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    'player',
    '62000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    null,
    'Luca Nguyen',
    'Striker',
    9,
    'starting',
    true,
    false,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self')
  ),
  (
    '72000000-0000-4000-8000-000000000002',
    '71000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    'manager',
    '62000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    null,
    'Mia Santos',
    'Manager',
    null,
    'bench',
    false,
    false,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self')
  ),
  (
    '72000000-0000-4000-8000-000000000003',
    '71000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    'coach',
    '62000000-0000-4000-8000-000000000003',
    '81000000-0000-4000-8000-000000000005',
    null,
    'Priya Singh',
    'Coach',
    null,
    'bench',
    false,
    false,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self')
  ),
  (
    '72000000-0000-4000-8000-000000000004',
    '71000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    'borrowed_player',
    '62000000-0000-4000-8000-000000000004',
    '81000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000004',
    'Ethan Cole',
    'Utility',
    14,
    'bench',
    false,
    false,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self')
  ),
  (
    '72000000-0000-4000-8000-000000000005',
    '71000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000002',
    'player',
    '62000000-0000-4000-8000-000000000005',
    '81000000-0000-4000-8000-000000000003',
    null,
    'Diego Cruz',
    'Forward',
    10,
    'starting',
    true,
    false,
    '81000000-0000-4000-8000-000000000006'
  ),
  (
    '72000000-0000-4000-8000-000000000006',
    '71000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000002',
    'manager',
    '62000000-0000-4000-8000-000000000006',
    '81000000-0000-4000-8000-000000000006',
    null,
    'Noah Smith',
    'Manager',
    null,
    'bench',
    false,
    false,
    '81000000-0000-4000-8000-000000000006'
  ),
  (
    '72000000-0000-4000-8000-000000000007',
    '71000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000001',
    'player',
    '62000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    null,
    'Luca Nguyen',
    'Striker',
    9,
    'starting',
    true,
    false,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self')
  ),
  (
    '72000000-0000-4000-8000-000000000008',
    '71000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000001',
    'coach',
    '62000000-0000-4000-8000-000000000003',
    '81000000-0000-4000-8000-000000000005',
    null,
    'Priya Singh',
    'Coach',
    null,
    'bench',
    false,
    false,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self')
  ),
  (
    '72000000-0000-4000-8000-000000000009',
    '71000000-0000-4000-8000-000000000004',
    '60000000-0000-4000-8000-000000000002',
    'player',
    '62000000-0000-4000-8000-000000000005',
    '81000000-0000-4000-8000-000000000003',
    null,
    'Diego Cruz',
    'Forward',
    10,
    'starting',
    true,
    false,
    '81000000-0000-4000-8000-000000000006'
  ),
  (
    '72000000-0000-4000-8000-000000000010',
    '71000000-0000-4000-8000-000000000004',
    '60000000-0000-4000-8000-000000000002',
    'manager',
    '62000000-0000-4000-8000-000000000006',
    '81000000-0000-4000-8000-000000000006',
    null,
    'Noah Smith',
    'Manager',
    null,
    'bench',
    false,
    false,
    '81000000-0000-4000-8000-000000000006'
  );

-- Appointments, availability, integrations -----------------------------------

insert into public.fixture_official_appointments (
  id,
  fixture_id,
  official_person_id,
  official_role,
  appointing_org_id,
  referee_branch_org_id,
  status,
  scheduled_payment_cents,
  payment_status,
  offered_at,
  accepted_at,
  checked_in_at,
  completed_at,
  source_system
)
values
  (
    '74000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'),
    'referee',
    '20000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000004',
    'accepted',
    5500,
    'submitted',
    '2026-04-01T02:00:00Z',
    '2026-04-01T10:00:00Z',
    null,
    null,
    'app'
  ),
  (
    '74000000-0000-4000-8000-000000000002',
    '70000000-0000-4000-8000-000000000002',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'),
    'referee',
    '20000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000004',
    'completed',
    5500,
    'approved',
    '2026-03-20T02:00:00Z',
    '2026-03-20T10:00:00Z',
    '2026-03-28T04:05:00Z',
    '2026-03-28T06:25:00Z',
    'refwatch'
  );

insert into public.player_availability (
  id,
  fixture_id,
  team_id,
  person_id,
  status,
  note,
  responded_by_person_id,
  responded_at
)
values
  (
    '75000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    'available',
    'Ready to start.',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    '2026-03-31T08:30:00Z'
  ),
  (
    '75000000-0000-4000-8000-000000000002',
    '70000000-0000-4000-8000-000000000004',
    '60000000-0000-4000-8000-000000000005',
    '81000000-0000-4000-8000-000000000001',
    'available',
    'Guardian confirmed availability.',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000005' and relationship_type = 'self'),
    '2026-03-31T09:00:00Z'
  );

insert into public.integration_sources (id, slug, name, signing_mode, is_active, shared_secret_hint, config)
values (
  '90000000-0000-4000-8000-000000000001',
  'refwatch',
  'RefWatch',
  'bearer',
  true,
  'configured-in-edge-env',
  '{"expectedSourceSystem":"refwatch","supportsEventReplay":true}'
);

insert into public.external_identity_mappings (
  id,
  source_id,
  external_entity_type,
  external_id,
  internal_table,
  internal_id,
  confidence,
  metadata,
  last_verified_at
)
values
  ('90500000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'fixture', 'rw-match-24401', 'fixtures', '70000000-0000-4000-8000-000000000002', 1.000, '{}'::jsonb, now()),
  ('90500000-0000-4000-8000-000000000002', '90000000-0000-4000-8000-000000000001', 'team', 'rw-team-home-001', 'teams', '60000000-0000-4000-8000-000000000001', 1.000, '{}'::jsonb, now()),
  ('90500000-0000-4000-8000-000000000003', '90000000-0000-4000-8000-000000000001', 'team', 'rw-team-away-001', 'teams', '60000000-0000-4000-8000-000000000002', 1.000, '{}'::jsonb, now()),
  ('90500000-0000-4000-8000-000000000004', '90000000-0000-4000-8000-000000000001', 'person', 'rw-ref-99', 'persons', (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'), 1.000, '{}'::jsonb, now());

insert into public.external_match_submissions (
  id,
  source_id,
  fixture_id,
  external_match_id,
  submission_hash,
  idempotency_key,
  submission_sequence,
  submitted_by_external_ref,
  payload,
  status,
  review_state,
  is_latest,
  received_at,
  applied_at,
  conflict_summary
)
values
  (
    '91000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000002',
    'rw-match-24401',
    'hash-official-2-1',
    'refwatch:fixture:70000000-0000-4000-8000-000000000002:official',
    1,
    'rw-ref-99',
    '{"result":{"homeScore":2,"awayScore":1},"events":6}',
    'applied',
    'not_required',
    false,
    '2026-03-28T06:13:01Z',
    '2026-03-28T06:13:04Z',
    '{}'
  ),
  (
    '91000000-0000-4000-8000-000000000002',
    '90000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000002',
    'rw-match-24401',
    'hash-conflict-2-2',
    'refwatch:fixture:70000000-0000-4000-8000-000000000002:amendment-1',
    2,
    'rw-ref-99',
    '{"result":{"homeScore":2,"awayScore":2},"events":7}',
    'applied_with_conflicts',
    'required',
    true,
    '2026-03-29T02:13:01Z',
    null,
    '{"reason":"locked fixture received a differing final score"}'
  );

update public.external_match_submissions
set supersedes_submission_id = '91000000-0000-4000-8000-000000000001'
where id = '91000000-0000-4000-8000-000000000002';

insert into public.ingestion_logs (id, submission_id, level, message, detail)
values
  ('92000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', 'info', 'Submission accepted and applied.', '{"event_count": 6}'),
  ('92000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000002', 'warning', 'Submission differs from locked official result.', '{"expected":"2-1","received":"2-2"}');

-- Official results (insert after follows so notification queue gets populated) -

insert into public.fixture_result_summaries (
  fixture_id,
  home_score,
  away_score,
  status,
  review_state,
  submitted_by_person_id,
  submitted_by_appointment_id,
  latest_submission_id,
  source_system,
  decided_at,
  published_at,
  locked_at,
  locked_by_person_id,
  notes
)
values
  (
    '70000000-0000-4000-8000-000000000002',
    2,
    1,
    'official',
    'required',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'),
    '74000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000002',
    'refwatch',
    '2026-03-28T06:20:00Z',
    '2026-03-28T06:25:00Z',
    '2026-03-28T06:26:00Z',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    'Official score remains 2-1 pending admin review of later conflicting submission.'
  ),
  (
    '70000000-0000-4000-8000-000000000003',
    1,
    1,
    'official',
    'not_required',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self'),
    null,
    null,
    'app',
    '2026-03-21T06:20:00Z',
    '2026-03-21T06:25:00Z',
    null,
    null,
    'Manual confirmation entered by competition operations.'
  );

-- Event log and reports ------------------------------------------------------

insert into public.match_event_log (
  id,
  fixture_id,
  ingestion_submission_id,
  source_system,
  source_event_id,
  idempotency_key,
  review_state,
  event_type,
  period_key,
  match_minute,
  occurred_at,
  team_id,
  participant_person_id,
  appointment_id,
  payload,
  created_by_person_id
)
values
  (
    '93000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000001',
    'refwatch',
    'evt-1',
    'rw:evt-1',
    'not_required',
    'kickoff',
    'first_half',
    1,
    '2026-03-28T04:31:00Z',
    '60000000-0000-4000-8000-000000000001',
    null,
    '74000000-0000-4000-8000-000000000002',
    '{}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self')
  ),
  (
    '93000000-0000-4000-8000-000000000002',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000001',
    'refwatch',
    'evt-2',
    'rw:evt-2',
    'not_required',
    'goal',
    'first_half',
    26,
    '2026-03-28T04:56:20Z',
    '60000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    '74000000-0000-4000-8000-000000000002',
    '{"scorerLabel":"Luca Nguyen","jerseyNumber":9}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self')
  ),
  (
    '93000000-0000-4000-8000-000000000003',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000001',
    'refwatch',
    'evt-3',
    'rw:evt-3',
    'not_required',
    'goal',
    'second_half',
    58,
    '2026-03-28T05:33:20Z',
    '60000000-0000-4000-8000-000000000002',
    '81000000-0000-4000-8000-000000000003',
    '74000000-0000-4000-8000-000000000002',
    '{"scorerLabel":"Diego Cruz","jerseyNumber":10}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self')
  ),
  (
    '93000000-0000-4000-8000-000000000004',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000001',
    'refwatch',
    'evt-4',
    'rw:evt-4',
    'not_required',
    'goal',
    'second_half',
    76,
    '2026-03-28T05:51:20Z',
    '60000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    '74000000-0000-4000-8000-000000000002',
    '{"scorerLabel":"Luca Nguyen","jerseyNumber":9,"assistLabel":"Ethan Cole"}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self')
  ),
  (
    '93000000-0000-4000-8000-000000000005',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000001',
    'refwatch',
    'evt-5',
    'rw:evt-5',
    'not_required',
    'yellow_card',
    'second_half',
    83,
    '2026-03-28T05:58:00Z',
    '60000000-0000-4000-8000-000000000002',
    '81000000-0000-4000-8000-000000000003',
    '74000000-0000-4000-8000-000000000002',
    '{"playerLabel":"Diego Cruz","reason":"reckless challenge"}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self')
  ),
  (
    '93000000-0000-4000-8000-000000000006',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000001',
    'refwatch',
    'evt-6',
    'rw:evt-6',
    'not_required',
    'period_end',
    'post_match',
    90,
    '2026-03-28T06:20:00Z',
    null,
    null,
    '74000000-0000-4000-8000-000000000002',
    '{"label":"full_time"}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self')
  ),
  (
    '93000000-0000-4000-8000-000000000007',
    '70000000-0000-4000-8000-000000000003',
    null,
    'app',
    'manual-1',
    'manual:7003:1',
    'not_required',
    'goal',
    'first_half',
    12,
    '2026-03-21T04:42:00Z',
    '60000000-0000-4000-8000-000000000003',
    '81000000-0000-4000-8000-000000000004',
    null,
    '{"scorerLabel":"Taylor Brooks"}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self')
  ),
  (
    '93000000-0000-4000-8000-000000000008',
    '70000000-0000-4000-8000-000000000003',
    null,
    'app',
    'manual-2',
    'manual:7003:2',
    'not_required',
    'goal',
    'second_half',
    67,
    '2026-03-21T05:37:00Z',
    '60000000-0000-4000-8000-000000000001',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000003' and relationship_type = 'self'),
    null,
    '{"scorerLabel":"Luca Nguyen"}'::jsonb,
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self')
  );

insert into public.match_reports (
  id,
  fixture_id,
  ingestion_submission_id,
  report_type,
  status,
  visibility,
  title,
  body,
  submitted_by_person_id,
  submitted_by_appointment_id,
  source_system,
  payload,
  submitted_at
)
values
  (
    '94000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000001',
    'match',
    'submitted',
    'restricted',
    'General match report',
    'Completed without major incident. One caution issued to South City in the 83rd minute.',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'),
    '74000000-0000-4000-8000-000000000002',
    'refwatch',
    '{"source":"refwatch"}'::jsonb,
    '2026-03-28T06:24:00Z'
  ),
  (
    '94000000-0000-4000-8000-000000000002',
    '70000000-0000-4000-8000-000000000001',
    null,
    'dispute',
    'draft',
    'restricted',
    'Potential opponent player eligibility query',
    'Prepared but not yet submitted pending final team confirmation.',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000002' and relationship_type = 'self'),
    null,
    'app',
    '{"team":"home"}'::jsonb,
    null
  );

insert into public.fixture_review_flags (
  id,
  fixture_id,
  submission_id,
  flag_type,
  review_state,
  title,
  detail,
  raised_by_person_id
)
values
  (
    '95000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000002',
    'conflict',
    'pending',
    'Conflicting post-lock RefWatch submission',
    'A later RefWatch submission reported the fixture as 2-2 after the official 2-1 result was already locked.',
    (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000001' and relationship_type = 'self')
  );

-- Optional sample device token and extra queue row ----------------------------

insert into public.device_tokens (
  id,
  auth_user_id,
  platform,
  push_token,
  metadata
)
values (
  '96000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000005',
  'ios',
  'ExponentPushToken[demo-supporter-token]',
  '{"deviceName":"iPhone Demo"}'::jsonb
);

insert into public.notification_queue (
  id,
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
values (
  '97000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000004',
  (select person_id from public.person_accounts where auth_user_id = '10000000-0000-4000-8000-000000000004' and relationship_type = 'self'),
  'in_app',
  'referee.assignment',
  'Upcoming appointment',
  'Northside Rangers First Grade vs South City First Grade is awaiting your match-day check-in.',
  '{"fixture_id":"70000000-0000-4000-8000-000000000001"}'::jsonb,
  'referee-assignment:70000000-0000-4000-8000-000000000001',
  'queued'
);
