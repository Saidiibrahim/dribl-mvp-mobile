# Database Schema

## Design summary

The schema is organised into six layers:

1. **identity and people**
2. **organizations and permissions**
3. **competitions and teams**
4. **fixtures and match-day operations**
5. **notifications and follower graph**
6. **integrations, review, and auditability**

## 1) Identity and people

### `persons`
Business people/participants. This is intentionally separate from `auth.users`.

Key fields:
- `display_name`
- `preferred_role`
- `onboarded_at`

### `person_accounts`
Links auth identities to one or more people.

Why:
- self account
- guardian relationship to a minor
- future managed profiles

### `account_preferences`
Stores UI context, not authority:
- active person
- active role assignment
- active team
- onboarding completion

## 2) Organizations and permissions

### `organizations`
Represents associations, clubs, referee branches, and departments.

### `organization_relationships`
Hierarchy / governance edges.

Example:
- association governs club
- association governs referee branch
- club contains department

### `organization_memberships`
Basic relationship of person to organization.

### `role_assignments`
Permission-bearing role grants.

Important:
- supports multiple roles per person
- supports org-scoped and team-scoped assignments
- time-bounded role validity supported

## 3) Competitions and teams

### `seasons`
Season dimension.

### `competitions`
Sporting competition resource managed by an organization.

### `competition_divisions`
Optional stage/division grouping.

### `venues`
Physical venue reference.

### `teams`
Sporting unit belonging to a club, optionally entered into a competition/division.

### `competition_entries`
Team entry into a competition.

### `team_memberships`
Sporting roster/staff relationship, separate from high-level permissions.

Why this is separate from `role_assignments`:
- roster identity
- squad numbers
- eligibility/registration status
- participation-specific metadata

## 4) Fixtures and match-day operations

### `fixtures`
Core match/fixture table with explicit lifecycle state.

Important statuses:
- `team_sheet_open`
- `lineups_submitted`
- `live`
- `under_review`
- `official`
- `locked`
- `abandoned`
- `forfeit`

### `fixture_role_assignments`
Match-specific delegations and overrides.

Use cases:
- match-day delegate
- competition override user
- emergency operational access

### `player_availability`
RSVP state per fixture/team/person.

### `match_sheets`
One per fixture/team with explicit submission and confirmation timestamps.

### `match_sheet_entries`
Selected participants and officials.

Entry types:
- regular player
- borrowed player
- guest player
- coach / manager / staff
- non-accredited referee

### `fixture_official_appointments`
Referee and match-official allocations with status and payment placeholders.

### `match_event_log`
Append-only event stream with:
- source system
- source event id
- idempotency key
- match period / minute
- payload JSON
- review state

### `fixture_result_summaries`
Current accepted result projection.

Why keep this separate:
- standings and public reads should be simple
- official status needs explicit review/locking
- amendments should not destroy the event lineage

### `match_reports`
Structured post-game reports and disputes.

### `attachments`
Storage metadata for report/file attachment paths.

## 5) Discovery, follows, and notifications

### `follows`
Person follows:
- organization
- competition
- team
- fixture

### `notification_preferences`
Auth-user level opt-in/out and channel preferences.

### `device_tokens`
Push token registry.

### `notification_queue`
Queue table for in-app/push/email dispatch.

## 6) Integrations, review, and audit

### `integration_sources`
Registered external sources such as RefWatch.

### `external_identity_mappings`
External-to-internal ID mapping layer.

### `external_match_submissions`
Immutable submission envelopes with hash, idempotency key, status, and latest marker.

### `ingestion_logs`
Structured log lines per submission.

### `fixture_review_flags`
Manual review and conflict records.

### `audit_log`
Generic audit ledger for critical writes.

## Derived views

### `v_my_role_contexts`
Role/person contexts for the signed-in user.

### `v_followable_catalog`
Public items that can be followed.

### `v_public_fixtures`
Public fixture list with competition/team/result labels.

### `v_fixture_match_centre`
Aggregated match centre record with lineups, appointments, and events.

### `v_competition_standings`
Standings derived from official/amended results.

### `v_my_referee_assignments`
Referee dashboard view.

### `v_review_queue`
Admin-facing review queue view.

## Why competitions are not collapsed into organizations

The org model is generic, but competitions remain a dedicated resource because:
- the same organization can run many competitions
- competitions are season-bound
- standings, stages, and entries are competition concepts
- permissions still derive from the managing organization

This keeps the system understandable while still supporting future expansion.
