# Product Spec

## Product framing

RefZone is a mobile-first football operations product that sits between:

1. **competition and club administration**
2. **participant and supporter consumption**
3. **official match capture and review**
4. **referee-originated official record ingestion from RefWatch**

It is inspired by Dribl’s observable product surface, but it is **not a clone** of every Dribl module.

## Product goals

- Provide a credible mobile operating surface for clubs, players, referees, competition staff, and supporters
- Preserve clean long-term architecture for multi-org permissions and a future web/admin client
- Treat official match events and submissions as first-class, auditable records
- Create a secure receiving platform for referee-originated data from RefWatch

## Core personas

### 1) Supporter
Needs:
- fixtures, results, ladders, match centre
- follow clubs / teams / competitions
- notifications for followed entities

MVP in scope:
- yes

### 2) Player
Needs:
- personal fixture list
- team context
- availability / RSVP
- visibility into match information relevant to their team

MVP in scope:
- yes

### 3) Team official / manager
Needs:
- pre-game fixture context
- roster preparation
- lineup / official selection
- opposition confirmation
- dispute/report fallback when referee workflow is unavailable

MVP in scope:
- yes

### 4) Referee
Needs:
- appointments
- check-in
- report submission
- trusted path for official result + event data

MVP in scope:
- yes, but **live match control belongs in RefWatch**, not here

### 5) Competition / football department admin
Needs:
- broad visibility across competitions
- official result review
- conflict queue and submission lineage
- locking/publishing authority

MVP in scope:
- yes

### 6) Parent / guardian
Needs:
- linked participant visibility
- child fixtures / follow surface
- scoped access that does not imply operational authority

MVP in scope:
- partially scaffolded in the data model, lightly surfaced in the demo account

## Product modules

## A. Auth and account setup
- email/password sign-up and sign-in
- automatic `person` bootstrap on new auth user creation
- onboarding form to complete profile and set role preference
- linked-person capability through `person_accounts`
- active role context stored in `account_preferences`

## B. Discovery and public football surface
- browse competitions, teams, clubs, fixtures, and official results
- standings derived from official result summaries
- followable catalog for teams / competitions / orgs
- match centre for public fixtures

## C. Team and player operations
- player availability
- team official match sheet preparation
- lineup entries with starter / bench / captain / goalkeeper markers
- borrowed player architecture
- guest player architecture scaffolded for phase 2

## D. Match administration
- explicit fixture lifecycle
- explicit match sheet lifecycle
- append-only match event log
- result summary table with official review state
- report and dispute records
- review flags for conflict handling

## E. Referee workflow
- assignment visibility
- appointment status and check-in
- in-app report submission
- edge ingestion contract for RefWatch payloads
- no duplicated live on-pitch control UI

## F. Notifications foundation
- follow graph
- auth-user level notification preferences
- device token registration
- queue table for push/email/in-app dispatch
- dispatch edge function scaffold
- DB hook path for result publication

## Key MVP journeys

### Journey 1: new supporter
1. Sign up
2. Complete onboarding
3. Follow a competition and team
4. View fixtures, results, standings, and match centre

### Journey 2: player availability
1. Sign in as player
2. Open upcoming fixture
3. Mark available / unavailable
4. Team official sees latest availability when preparing the match sheet

### Journey 3: team official pre-game
1. Open upcoming fixture
2. Prepare own lineup and bench
3. Submit team
4. Review and confirm opposition team when available
5. Match moves toward live state

### Journey 4: referee assignment and report
1. Open assignments screen
2. Check in
3. Open fixture detail
4. Submit a referee report or let RefWatch publish official event/result data
5. Competition admin sees submission lineage and review state

### Journey 5: competition admin review
1. Open review queue
2. Inspect latest submission and conflict reason
3. Resolve review flag
4. Mark the fixture official/locked

## MVP boundaries

## In scope
- mobile app
- multi-role model
- public football surface
- team selection and player availability
- referee appointments and reports
- official result ingestion boundary
- notifications foundation

## Out of scope
- registration payments / commerce
- deep roster compliance automation
- full referee branch rostering UI
- payout reconciliation UI
- chat suite
- web admin UI
- video / AI capture

## Product principles

- **identity is not permission**
- **memberships and role assignments are explicit**
- **fixtures are lifecycle-driven**
- **events are append-only**
- **official results are derived and reviewable**
- **public consumption and private operations are distinct**
- **external ingestion must be auditable and replay-safe**
