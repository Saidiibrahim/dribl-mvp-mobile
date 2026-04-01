# RLS Matrix

This matrix describes the intended human-readable access model. Exact policies live in the SQL migrations.

## Principles

- default deny
- public discovery is explicitly opened
- sensitive operational data is limited to relevant actors
- service-role and edge-function execution is reserved for trusted flows

## Actor definitions

- **Public** — unauthenticated or authenticated user without relevant membership
- **Linked account** — auth user linked to the person row via `person_accounts`
- **Team staff** — coach/manager/staff/team reporter/team recorder for the team
- **Club admin** — org role on the club
- **Competition admin** — org role on the competition’s managing organization
- **Assigned referee** — appointment row on the fixture
- **Service / Edge** — service-role execution in trusted functions

## Matrix

| Resource | Public read | Linked self/guardian | Team staff | Club admin | Competition admin | Assigned referee | Service/Edge write |
|---|---|---:|---:|---:|---:|---:|---:|
| `persons` | No | Own/linked only | No | Limited via roster context | Limited | No | Rare |
| `person_accounts` | No | Own only | No | No | No | No | Yes |
| `organizations` | Public rows only | Yes | Yes | Own org | Yes | Own branch context | Yes |
| `organization_memberships` | No | Own rows | Own org members | Own org | Yes | Own branch | Yes |
| `role_assignments` | No | Own rows | Team scope if relevant | Own org | Yes | Own rows | Yes |
| `teams` | Public rows only | Yes | Yes | Own club | Yes | In assigned fixture context | Yes |
| `team_memberships` | No | Own rows | Own team | Own club | Yes | Assigned fixture context only | Yes |
| `competitions` / `seasons` / `divisions` / `venues` | Public where visible | Yes | Yes | Yes | Yes | Yes | Yes |
| `fixtures` | Public if visible | Involved fixture always | Yes | Yes | Yes | Yes | Yes |
| `player_availability` | No | Own/linked rows | Own team | Own club | Yes | Read-only for assigned fixture | Yes |
| `match_sheets` | No | No | Own team + opponent confirmation path | Own club teams | Yes | Yes | Yes |
| `match_sheet_entries` | Public via match-centre view only after publication | Own team/private context | Own team + opponent confirmation path | Own club teams | Yes | Yes | Yes |
| `fixture_official_appointments` | Limited public exposure via view only | Own rows | Involved teams | Involved clubs | Yes | Own rows | Yes |
| `match_event_log` | Public for published/live official fixtures | Involved fixture | Involved fixture | Involved fixture | Yes | Yes | Yes |
| `fixture_result_summaries` | Public once submitted/official if fixture is public | Yes | Yes | Yes | Yes | Yes | Yes |
| `match_reports` | No | Own submitted reports only | Very limited | Involved club admins | Yes | Yes | Yes |
| `follows` | No | Own rows only | No | No | No | No | Yes |
| `notification_preferences` | No | Own row only | No | No | No | No | Yes |
| `device_tokens` | No | Own row only | No | No | No | No | Yes |
| `notification_queue` | No | Own queued/sent notifications | No | No | No | No | Yes |
| `integration_sources` | No | No | No | No | Yes | No | Yes |
| `external_match_submissions` | No | No | No | No | Yes | No | Yes |
| `ingestion_logs` | No | No | No | No | Yes | No | Yes |
| `fixture_review_flags` | No | No | No | No | Yes | No | Yes |
| `audit_log` | No | No | No | Limited oversight | Yes | No | Yes |

## Notable policy rules

### Fixture privacy
A fixture is readable if:
- it is public; or
- the user is involved via team, club, competition admin role, or referee appointment; or
- it is follower-visible and the user follows the competition/team/fixture

### Match sheet editing
Editing a match sheet is allowed when:
- the user is authorised for the relevant team; or
- the user is a competition admin; or
- a fixture-specific override was granted

Confirming the opposition team is treated as a distinct allowed action for the opposite team context.

### Result submission
Result summary and event writes are allowed when:
- the user is an assigned referee; or
- the user is a competition admin; or
- no accredited referee is present and the authorised home-team pathway is used; or
- a trusted edge function is applying a RefWatch submission

### External ingestion
Raw inbound submissions, idempotency tracking, and conflict marking are **not** available to the mobile client directly. Those writes require service-role execution inside the ingestion edge function.

## Edge-function-only operations

- RefWatch payload ingestion
- cross-tenant conflict resolution automation
- notification dispatch
- future signed upload issue/attachment flows
- future moderation jobs
