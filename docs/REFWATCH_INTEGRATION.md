# RefWatch Integration

## Purpose

RefWatch is treated here as the referee-centric, often offline-first match-capture companion. This repository does **not** duplicate RefWatch’s live watch/phone experience. Instead, it defines the receiving platform contract for:

- official event/result ingestion
- report ingestion
- lineage and idempotency
- review and locking behaviour

## RefWatch observations that shaped this contract

Public RefWatch repository material shows:

- an offline-first design with later Supabase sync
- `matches`, `match_events`, `match_periods`, and schedule-owned match sheet snapshots
- wall-clock `occurred_at` as the authoritative time axis
- idempotency-aware delta/snapshot concepts for watch↔phone sync
- completed match envelopes that bridge back to scheduled match ids

This maps well to a receiving platform that accepts:
- immutable submission envelopes
- append-only match events
- frozen lineup snapshots
- replay-safe imports

## Contract summary

RefWatch should call:

- `POST /functions/v1/ingest-refwatch-match`

with a signed payload containing:

- source submission metadata
- match identity
- officiating metadata
- official result summary
- event array
- optional report array

## Expected payload

```json
{
  "submissionId": "4d9f6a31-2780-4435-8ed3-885bba07f3f1",
  "idempotencyKey": "refwatch:fixture:6d1ce6b0-7f14-41eb-bdc1-4c96be9c9f11:2026-03-28T06:13:01Z",
  "submittedAt": "2026-03-28T06:13:01Z",
  "sourceSystem": "refwatch",
  "fixture": {
    "internalFixtureId": "6d1ce6b0-7f14-41eb-bdc1-4c96be9c9f11",
    "externalMatchId": "rw-match-24401",
    "kickoffAt": "2026-03-28T05:00:00Z",
    "homeTeamExternalId": "rw-team-home-001",
    "awayTeamExternalId": "rw-team-away-001"
  },
  "officiating": {
    "refereeExternalId": "rw-ref-99",
    "refereeEmail": "referee@harbourrefs.demo",
    "sourceDeviceId": "watch-ultra-demo"
  },
  "result": {
    "homeScore": 2,
    "awayScore": 1,
    "status": "completed",
    "penalties": null
  },
  "events": [
    {
      "externalEventId": "evt-1",
      "occurredAt": "2026-03-28T05:01:00Z",
      "matchMinute": 1,
      "period": "first_half",
      "type": "kickoff",
      "teamSide": "home",
      "payload": {}
    },
    {
      "externalEventId": "evt-2",
      "occurredAt": "2026-03-28T05:26:20Z",
      "matchMinute": 26,
      "period": "first_half",
      "type": "goal",
      "teamSide": "home",
      "payload": {
        "scorerLabel": "Luca Nguyen",
        "jerseyNumber": 9
      }
    }
  ],
  "reports": [
    {
      "type": "match",
      "title": "General match report",
      "body": "Completed without major incident.",
      "payload": {}
    }
  ]
}
```

## Security model

The edge function requires a trusted shared secret or bearer credential configured per integration source. The mobile anon client should **never** write directly to:

- `external_match_submissions`
- `ingestion_logs`
- `external_identity_mappings`
- review-conflict internals

## Idempotency model

The function stores every inbound submission in `external_match_submissions` with:

- `idempotency_key`
- `submission_hash`
- `external_match_id`
- `is_latest`
- `status`
- `review_state`

Rules:
1. same idempotency key → deduplicate
2. same match id but new hash → new submission revision
3. only one submission is marked `is_latest = true`
4. if the fixture is already locked or has conflicting official data, the submission is accepted into the ledger but marked for review

## Conflict strategy

Conflict conditions include:
- fixture locked after an earlier official review
- different final score than current official result
- events arriving after manual amendment
- mapped team/referee mismatch

Conflict handling:
- store the inbound payload
- log warnings/errors
- raise a `fixture_review_flags` record
- avoid destructive overwrite of accepted official data without admin review

## Why this is replay-safe

- source event ids are unique per submission/source
- submission envelopes are preserved
- event rows carry `source_system`, `source_event_id`, and `ingestion_submission_id`
- result summary is a projection, not the only source of truth

## Suggested RefWatch changes for tighter alignment

RefWatch already has most of what this platform needs. The main additions worth considering are:

1. include stable external IDs for fixture/team/referee mappings in export payloads
2. include an explicit `submissionId`
3. include an `idempotencyKey`
4. include frozen schedule-owned match sheet snapshots where available
5. include a submission revision number when a match is resubmitted after amendment

None of those changes require RefWatch to surrender its offline-first design.
