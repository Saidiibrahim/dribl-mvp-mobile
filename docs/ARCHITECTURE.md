# Architecture

## Architectural thesis

This repository uses a **mobile client + Supabase backend** architecture that keeps:

- standard reads/writes in the client, protected by RLS
- privileged integration and dispatch logic in edge functions
- role and organization logic in relational tables rather than UI conditionals
- official match history in an append-only event model

## System overview

```mermaid
flowchart LR
  A[Expo React Native App] -->|anon key + RLS| B[(Supabase Postgres)]
  A --> C[Supabase Auth]
  A --> D[Supabase Storage]
  E[RefWatch] -->|signed ingestion payload| F[Edge Function: ingest-refwatch-match]
  F --> B
  B --> G[Notification Queue]
  H[Edge Function: dispatch-notification] --> G
  I[Future Next.js Admin] -->|reuse schema, views, RLS, functions| B
```

## Why the model is split this way

### 1) Identity is separate from people and permissions
Supabase Auth provides the identity primitive (`auth.users`). Business access is derived from:

- `persons`
- `person_accounts`
- `organization_memberships`
- `role_assignments`
- `team_memberships`
- `fixture_role_assignments`

This is necessary because one account may:
- act for itself
- be linked to a minor participant as guardian
- hold multiple operational roles across different orgs
- switch contexts between referee, manager, supporter, and player responsibilities

### 2) Organizations are tenant and authority scopes
The schema keeps organizations generic enough to represent:
- associations
- clubs
- referee branches
- departments / football operations units
- competition bodies

Competitions remain a dedicated sporting resource because they have seasonality, ladder logic, stages, rounds, and entries that differ from tenant administration.

### 3) Teams are sporting units, not just permission groups
Teams have rosters, match sheets, lineups, and competition entries. They are distinct from organizations even when closely tied to a club.

### 4) Official match data is split into event log + derived summary
- `match_event_log` is append-only and stores source system lineage
- `fixture_result_summaries` stores the currently accepted official summary
- `external_match_submissions` records every external import envelope
- `fixture_review_flags` captures conflicts and manual review needs

This makes replay, amendment, dispute resolution, and future analytics far easier than storing only a final score snapshot.

## Client architecture

## App shell
- Expo Router for file-based routing
- `SessionProvider` for auth + linked person bootstrap
- `QueryClientProvider` for TanStack Query
- NativeWind for lightweight styling consistency

## Data access pattern
- `src/lib/supabase.ts` owns the client
- `src/hooks/*` wraps view queries and mutations
- views such as `v_public_fixtures`, `v_fixture_match_centre`, and `v_my_referee_assignments` keep screen code simple

## Role-aware UX model
The app stores the current role/person context in `account_preferences`, but RLS does **not** trust the active context alone. Access checks are always based on linked people, team memberships, appointments, and role assignments.

## Why direct Supabase access is used
For standard product operations such as:
- reading fixtures
- reading standings
- submitting player availability
- editing a match sheet
- toggling follows
- updating notification preferences

the app uses Supabase directly with RLS.

## Why edge functions are used
Edge functions are reserved for:
- signed RefWatch ingestion
- server-trusted cross-tenant logic
- notification dispatch
- future signed upload workflows
- future moderation/review jobs

## Security design

### Default-deny
Every business table has RLS enabled. Policies only open the minimum justified surface.

### Public vs private
Public football discovery is exposed through public rows and views. Sensitive data such as:
- private roster detail
- linked minors
- review flags
- raw external submissions
- most reports

remain restricted to the relevant actors.

### Operational authority is explicit
The schema avoids “is admin” booleans. Authority is granted by scoped assignments:
- org-scoped in `role_assignments`
- team-scoped in `team_memberships` / `role_assignments`
- fixture-scoped in `fixture_role_assignments`
- referee-scoped in `fixture_official_appointments`

## Future web/admin compatibility

A future Next.js client can reuse:
- the same auth project
- the same tables and views
- the same RLS helper functions
- the same edge functions
- the same event/result lineage model

What the web layer would add:
- richer admin workflows
- bulk operations
- competition setup and rostering surfaces
- registration management
- deeper reporting

## Tradeoffs chosen intentionally

### Chosen
- explicit relational model
- helper SQL predicates
- append-only event ingestion
- separate result summary
- generic org hierarchy
- direct mobile reads with RLS

### Deferred
- elaborate state machine engine
- event projection workers
- advanced background sync in the client
- full policy-templating system for competition rules

These can all be layered in later without breaking the core domain model in this repo.
