# Assumptions and Evidence

This file separates what was **verified** from public material, what is a **strong inference**, and what is an **intentional scalable design choice**.

## Method

Sources reviewed included:
- Dribl official site and product pages
- app-store/public app descriptions
- football association and federation knowledge-base articles
- public match-day PDFs and migration guides
- public supporter, guardian, availability, and report help pages
- the public `Saidiibrahim/RefWatch` repository and architecture/product docs

## Evidence map

| Topic | Finding | Classification | Why it matters |
|---|---|---|---|
| Product suite | Dribl publicly segments its platform into Connect, Manage, Command, Unity, and Vision | Verified | Helped scope this MVP around Unity/Manage receiving flows instead of forcing registration commerce or deep referee rostering into v1 |
| Supporter role | Supporter is the default non-member role and can follow favourite teams/leagues | Verified | Justifies a public discovery + follow graph surface |
| Guardian role | Guardian exists, mirrors player-like visibility, and is not itself a competition member role | Verified | Justifies account↔person linking rather than collapsing everything into one profile |
| Multiple roles | Role-based security supports many role types including body admin, club admin, team reporter, recorder, referee admin, referee, coach, manager, player, official, volunteer | Verified | Justifies explicit role assignments instead of a single `user.role` column |
| Team match sheet workflow | Submit team before kickoff, opposition confirmation is required, changes can be blocked after confirmation, and borrowed players/staff are supported | Verified | Justifies explicit match sheet status and entry types |
| Pre-/post-game split | The match lifecycle visibly separates pre-game team tasks from post-game result/report workflows | Verified | Justifies fixture lifecycle states and separate result/report records |
| Referee operations | Referees can accept allocations, manage availability, check in, administer match sheets, and submit reports; referee admins manage rosters/allocations; payments/reconciliation exist in Command | Verified | Justifies referee appointments, status fields, and payment-ready placeholders |
| Non-accredited referee fallback | Public guides show a home-team fallback path when no accredited referee is assigned | Verified | Justifies fallback result-entry logic in `can_submit_fixture_result` |
| Match events visibility | Supporters can view match events/facts after the match sheet is completed/published | Verified | Justifies public event consumption via match-centre view |
| Family/linking | Public help material shows linked family-member style account behaviour | Verified | Supports `person_accounts` as a first-class table |
| Player availability | Availability exists for players/team staff in the app when configured | Verified | Justifies `player_availability` |
| Guest players | Guest player/public trial flows exist in pre-season contexts | Verified, but narrow | Included as an entry type and future-ready path rather than a broad always-on registration model |
| Public roster visibility | It is not consistently clear how much player roster detail is publicly exposed across all competitions | Strong inference that it varies | We keep private roster detail conservative and expose public lineups through published match-centre views only |
| Full disciplinary automation | Public materials show reports/disputes/incidents, but not a complete cross-competition rules engine | Strong inference | We model reports and review flags, but defer a full automation engine |
| Chat/comms | Unity marketing mentions communications/chat capability | Verified at product-marketing level only | We keep notification foundations, but do not claim verified workflow parity for chat |
| Competitions vs organizations | Dribl appears to support many organizational actors plus competition resources | Strong inference | We model generic organizations plus dedicated competition tables |
| Append-only event log | Dribl’s public UX does not itself prove event sourcing, but RefWatch’s model and operational/audit needs strongly suggest it | Assumption / design choice | Chosen to support auditability, replay, analytics, and ingestion safety |
| Result projection | A separate official result summary layer is not publicly documented as Dribl internals | Assumption / design choice | Chosen because ladders/public reads should not require replaying raw event logs |
| Fixture-specific overrides | Dribl public docs do not explicitly describe a fixture override table | Assumption / design choice | Added so real-world delegation and emergency authority do not require schema hacks later |

## RefWatch evidence summary

| RefWatch finding | Classification | Platform implication |
|---|---|---|
| Watch-first, offline-first referee match capture | Verified | Ingestion must tolerate delayed sync |
| Supabase-backed sync and domain tables for matches/events/periods/schedule | Verified | Data contract should align to event arrays and scheduled match IDs |
| Wall-clock `occurred_at` is primary | Verified | Event ingestion preserves wall-clock occurrence time |
| Schedule-owned frozen match sheet payloads exist | Verified | Receiving platform should accept lineup snapshots without requiring mutable live rosters |
| Delta/idempotency concepts exist in sync layer | Verified | External submission ledger should be idempotent and replay-safe |

## Major explicit design choices

### Choice 1: organizations are generic, competitions are dedicated
Classification: Assumption / design choice

Rationale:
keeping competitions as dedicated sporting resources is clearer than making every competition another org node, while still preserving generic organization scopes for auth and tenancy.

### Choice 2: event log + result summary
Classification: Assumption / design choice

Rationale:
supports review, disputes, amendments, analytics, and RefWatch replay safety.

### Choice 3: auth-user level notification preferences
Classification: Assumption / design choice

Rationale:
device tokens belong to the auth account, not to each participant identity.

### Choice 4: conservative public roster exposure
Classification: Strong inference + design choice

Rationale:
public fixtures/results/ladders are clearly supported; broad public participant details are less consistently evidenced across sources.
