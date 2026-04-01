# Dribl MVP

This is a **React Native + Supabase mobile MVP** for a Dribl-inspired football operations platform. It is intentionally **mobile-only** in this repository, but the data model, security model, and integration boundaries were designed so a future Next.js web/admin client can reuse the same backend spine.

The project includes:

- Expo Router + TypeScript React Native app
- Supabase schema, migrations, seed data, and edge functions
- Explicit auth, membership, role, team, fixture, match sheet, event log, and integration tables
- Row-level security with a documented matrix
- RefWatch ingestion contract for official referee-originated match data
- Seeded demo data that demonstrates supporter, player, manager, referee, and competition admin flows

## Why this MVP is scoped this way

Public Dribl material shows a broader platform made up of registrations/payments (**Connect**), competition operations (**Manage**), referee branch operations (**Command**), and a mobile game-day/community surface (**Unity**). This MVP intentionally focuses on the **Unity/Manage receiving platform** and not on recreating Connect commerce or RefWatch’s live on-pitch referee control experience. See:

- `docs/ASSUMPTIONS_AND_EVIDENCE.md`
- `docs/PRODUCT_SPEC.md`
- `docs/REFWATCH_INTEGRATION.md`

## Tech stack

- Expo + React Native + TypeScript
- Expo Router
- NativeWind
- TanStack Query
- React Hook Form + Zod
- Supabase Auth / Postgres / Storage-ready schema / Edge Functions / Realtime-ready tables

## Repository structure

```text
app/                         Expo Router routes
src/                         shared components, providers, hooks, Supabase client, types
supabase/
  migrations/               database schema and RLS
  seed.sql                  meaningful local demo dataset
  functions/                edge functions for RefWatch ingestion + notification dispatch
docs/                       product, architecture, schema, RLS, roadmap, evidence
```

## Local setup

### 1) Prerequisites

- Node 20+
- npm or pnpm
- Expo CLI support via `npx expo`
- Supabase CLI
- Docker (for local Supabase)

### 2) Install dependencies

```bash
npm install
```

### 3) Start local Supabase and apply the schema

```bash
npm run supabase:start
npm run supabase:reset
```

The reset command applies every migration and then executes `supabase/seed.sql`.

### 4) Add your environment variables

```bash
cp .env.example .env
```

Fill in the local anon key from `supabase status`, or your hosted project values if you are pointing at a remote project.

### 5) Run the app

```bash
npm run dev
```

### 6) Optional: serve edge functions locally

```bash
npm run functions:serve
```

## Seeded demo accounts

All seeded email/password users use the same password:

```text
Passw0rd!
```

| Persona | Email |
|---|---|
| Competition admin | `admin@harbourfa.demo` |
| Club manager / team official | `manager@rangers.demo` |
| Player | `player@rangers.demo` |
| Referee | `referee@harbourrefs.demo` |
| Supporter / guardian | `supporter@demo.local` |

There is also a linked minor participant (`Ava Taylor`) attached to the seeded supporter account through a guardian link in `person_accounts`.

## Key demo flows

### Supporter
- Browse public competitions, clubs, teams, fixtures, and official results
- Follow competitions and teams
- View a match centre with events once published

### Player
- Sign in and view upcoming team fixtures
- RSVP availability
- Consume match information relevant to their team context

### Team official / manager
- Review upcoming fixture context
- Prepare a digital match sheet
- Submit team selections
- Confirm the opposition lineup once submitted

### Referee
- See assigned fixtures
- Check in
- Submit a referee report in-app
- Upload official data via the RefWatch ingestion contract

### Competition admin
- Review flagged / conflicted submissions
- See latest inbound RefWatch submissions
- Resolve review flags and lock official results

## Documentation map

- `docs/PRODUCT_SPEC.md` — MVP scope, users, workflows, and boundaries
- `docs/ARCHITECTURE.md` — application, data, security, and future web layering rationale
- `docs/DATABASE_SCHEMA.md` — table-by-table and lifecycle design
- `docs/RLS_MATRIX.md` — who can read/write what and when
- `docs/REFWATCH_INTEGRATION.md` — payload contract, idempotency, conflict handling
- `docs/ASSUMPTIONS_AND_EVIDENCE.md` — reverse-engineered Dribl evidence map
- `docs/ROADMAP.md` — phased growth after MVP

## What is intentionally not fully implemented here

- Dribl-style member registration commerce / storefront
- Full referee rostering / payment reconciliation workflows
- Full disciplinary automation engine
- Rich in-app chat or association-wide comms
- Video / AI camera workflows
- A web admin client

Those are accounted for in the schema and architecture docs, but deliberately not overbuilt into this MVP.

## Notes on security

- Auth identity is separated from business people, memberships, and role assignments
- Sensitive writes are protected by RLS and helper predicates
- RefWatch ingestion uses an edge function and idempotency tables rather than direct client writes
- Critical match workflows are auditable via event log + audit log + submission log tables

## Notes on realism

This is not a generic sports template relabelled as football software. The product spine was selected from public Dribl evidence including role documents, supporter/family guidance, digital match sheet walkthroughs, referee availability docs, and competition onboarding materials, then reconciled with the RefWatch repository’s event/sync model.

See `docs/ASSUMPTIONS_AND_EVIDENCE.md` for the evidence ledger.
