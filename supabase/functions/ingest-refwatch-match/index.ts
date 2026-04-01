import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-refwatch-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

type RefWatchEvent = {
  externalEventId: string;
  occurredAt: string;
  matchMinute?: number | null;
  period: string;
  type: string;
  teamExternalId?: string | null;
  teamSide?: "home" | "away" | null;
  participantExternalId?: string | null;
  payload?: Record<string, unknown>;
};

type RefWatchReport = {
  type: string;
  title: string;
  body: string;
  minute?: number | null;
  subjectPersonExternalId?: string | null;
  payload?: Record<string, unknown>;
};

type IngestPayload = {
  submissionId?: string;
  idempotencyKey: string;
  submittedAt?: string;
  sourceSystem?: string;
  fixture: {
    internalFixtureId?: string;
    externalMatchId: string;
    kickoffAt?: string;
    homeTeamExternalId?: string;
    awayTeamExternalId?: string;
  };
  officiating?: {
    refereeExternalId?: string;
    refereeEmail?: string;
    sourceDeviceId?: string;
  };
  result: {
    homeScore: number;
    awayScore: number;
    status: string;
    penalties?: { home: number; away: number } | null;
  };
  events?: RefWatchEvent[];
  reports?: RefWatchReport[];
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

async function sha256(input: unknown) {
  const data = new TextEncoder().encode(JSON.stringify(input));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function requireEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(405, { error: "method_not_allowed" });
  }

  try {
    const sharedSecret = requireEnv("REFWATCH_SHARED_SECRET");
    const authHeader = req.headers.get("authorization")?.replace("Bearer ", "").trim();

    if (!authHeader || authHeader !== sharedSecret) {
      return json(401, { error: "unauthorized" });
    }

    const payload = (await req.json()) as IngestPayload;

    if (!payload?.idempotencyKey || !payload?.fixture?.externalMatchId || !payload?.result) {
      return json(400, { error: "invalid_payload", message: "Missing idempotencyKey, fixture.externalMatchId, or result." });
    }

    const supabase = createClient(
      requireEnv("SUPABASE_URL"),
      requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { data: source, error: sourceError } = await supabase
      .from("integration_sources")
      .select("id, slug, is_active")
      .eq("slug", "refwatch")
      .single();

    if (sourceError || !source?.is_active) {
      return json(500, { error: "source_not_configured", detail: sourceError?.message ?? null });
    }

    const { data: existingSubmission } = await supabase
      .from("external_match_submissions")
      .select("id, status, review_state, fixture_id")
      .eq("source_id", source.id)
      .eq("idempotency_key", payload.idempotencyKey)
      .maybeSingle();

    if (existingSubmission) {
      return json(200, {
        deduplicated: true,
        submissionId: existingSubmission.id,
        status: existingSubmission.status,
        reviewState: existingSubmission.review_state,
        fixtureId: existingSubmission.fixture_id,
      });
    }

    let fixtureId = payload.fixture.internalFixtureId ?? null;

    if (!fixtureId) {
      const { data: mapping } = await supabase
        .from("external_identity_mappings")
        .select("internal_id")
        .eq("source_id", source.id)
        .eq("external_entity_type", "fixture")
        .eq("external_id", payload.fixture.externalMatchId)
        .maybeSingle();

      fixtureId = mapping?.internal_id ?? null;
    }

    if (!fixtureId) {
      return json(404, { error: "fixture_not_found", externalMatchId: payload.fixture.externalMatchId });
    }

    const [{ data: fixture }, { data: currentSummary }, { data: latestExistingSubmission }] = await Promise.all([
      supabase
        .from("fixtures")
        .select("id, competition_id, lifecycle_status, home_team_id, away_team_id")
        .eq("id", fixtureId)
        .single(),
      supabase
        .from("fixture_result_summaries")
        .select("fixture_id, home_score, away_score, status, locked_at, review_state")
        .eq("fixture_id", fixtureId)
        .maybeSingle(),
      supabase
        .from("external_match_submissions")
        .select("id")
        .eq("source_id", source.id)
        .eq("fixture_id", fixtureId)
        .eq("is_latest", true)
        .maybeSingle(),
    ]);

    if (!fixture) {
      return json(404, { error: "fixture_missing_after_resolution", fixtureId });
    }

    const submissionHash = await sha256(payload);
    const differingScore =
      currentSummary &&
      (currentSummary.home_score !== payload.result.homeScore || currentSummary.away_score !== payload.result.awayScore);

    const lockedConflict = Boolean(currentSummary?.locked_at && differingScore);
    const reviewRequired = Boolean(lockedConflict);
    const submissionStatus = reviewRequired ? "applied_with_conflicts" : "applied";
    const reviewState = reviewRequired ? "required" : "not_required";
    const conflictSummary = reviewRequired
      ? { reason: "locked fixture received a differing final score", expected: `${currentSummary?.home_score}-${currentSummary?.away_score}`, received: `${payload.result.homeScore}-${payload.result.awayScore}` }
      : {};

    if (latestExistingSubmission?.id) {
      await supabase
        .from("external_match_submissions")
        .update({ is_latest: false })
        .eq("id", latestExistingSubmission.id);
    }

    const { data: createdSubmission, error: submissionError } = await supabase
      .from("external_match_submissions")
      .insert({
        source_id: source.id,
        fixture_id: fixtureId,
        external_match_id: payload.fixture.externalMatchId,
        submission_hash: submissionHash,
        idempotency_key: payload.idempotencyKey,
        submission_sequence: (latestExistingSubmission?.id ? 2 : 1),
        submitted_by_external_ref:
          payload.officiating?.refereeExternalId ?? payload.officiating?.refereeEmail ?? null,
        payload,
        status: submissionStatus,
        review_state: reviewState,
        is_latest: true,
        received_at: payload.submittedAt ?? new Date().toISOString(),
        applied_at: reviewRequired ? null : new Date().toISOString(),
        conflict_summary: conflictSummary,
        supersedes_submission_id: latestExistingSubmission?.id ?? null,
      })
      .select("id")
      .single();

    if (submissionError || !createdSubmission) {
      return json(500, { error: "submission_insert_failed", detail: submissionError?.message ?? null });
    }

    const submissionId = createdSubmission.id;

    await supabase.from("ingestion_logs").insert({
      submission_id: submissionId,
      level: reviewRequired ? "warning" : "info",
      message: reviewRequired
        ? "Submission accepted but requires manual review."
        : "Submission accepted and applied.",
      detail: {
        idempotencyKey: payload.idempotencyKey,
        eventCount: payload.events?.length ?? 0,
        reportCount: payload.reports?.length ?? 0,
      },
    });

    let refereePersonId: string | null = null;
    if (payload.officiating?.refereeExternalId) {
      const { data: refereeMapping } = await supabase
        .from("external_identity_mappings")
        .select("internal_id")
        .eq("source_id", source.id)
        .eq("external_entity_type", "person")
        .eq("external_id", payload.officiating.refereeExternalId)
        .maybeSingle();

      refereePersonId = refereeMapping?.internal_id ?? null;
    }

    if (!refereePersonId && payload.officiating?.refereeEmail) {
      const { data: personAccount } = await supabase
        .from("person_accounts")
        .select("person_id, auth_user_id")
        .eq("auth_user_id", (
          await supabase.auth.admin.listUsers()
        ).data.users.find((u) => u.email?.toLowerCase() === payload.officiating?.refereeEmail?.toLowerCase())?.id ?? "")
        .maybeSingle();

      refereePersonId = personAccount?.person_id ?? null;
    }

    const { data: appointment } = await supabase
      .from("fixture_official_appointments")
      .select("id")
      .eq("fixture_id", fixtureId)
      .eq("official_person_id", refereePersonId ?? "00000000-0000-0000-0000-000000000000")
      .maybeSingle();

    if (reviewRequired) {
      await supabase.from("fixture_review_flags").insert({
        fixture_id: fixtureId,
        submission_id: submissionId,
        flag_type: "conflict",
        review_state: "pending",
        title: "Conflicting RefWatch submission",
        detail: "The inbound RefWatch score differs from the currently locked official result.",
        raised_by_person_id: refereePersonId,
      });

      await supabase
        .from("fixture_result_summaries")
        .update({
          latest_submission_id: submissionId,
          review_state: "required",
        })
        .eq("fixture_id", fixtureId);

      return json(202, {
        ingested: true,
        applied: false,
        reviewRequired: true,
        submissionId,
        fixtureId,
      });
    }

    await supabase.from("fixture_result_summaries").upsert({
      fixture_id: fixtureId,
      home_score: payload.result.homeScore,
      away_score: payload.result.awayScore,
      home_penalties: payload.result.penalties?.home ?? null,
      away_penalties: payload.result.penalties?.away ?? null,
      status: payload.result.status === "completed" ? "official" : "submitted",
      review_state: "not_required",
      submitted_by_person_id: refereePersonId,
      submitted_by_appointment_id: appointment?.id ?? null,
      latest_submission_id: submissionId,
      source_system: "refwatch",
      decided_at: payload.submittedAt ?? new Date().toISOString(),
      published_at: payload.submittedAt ?? new Date().toISOString(),
    });

    const existingSourceIds = new Set<string>();
    if ((payload.events?.length ?? 0) > 0) {
      const eventIds = (payload.events ?? []).map((e) => e.externalEventId);
      const { data: existingEvents } = await supabase
        .from("match_event_log")
        .select("source_event_id")
        .eq("fixture_id", fixtureId)
        .eq("source_system", "refwatch")
        .in("source_event_id", eventIds);

      for (const row of existingEvents ?? []) {
        if (row.source_event_id) existingSourceIds.add(row.source_event_id);
      }

      const rows = (payload.events ?? [])
        .filter((event) => !existingSourceIds.has(event.externalEventId))
        .map((event) => ({
          fixture_id: fixtureId,
          ingestion_submission_id: submissionId,
          source_system: "refwatch",
          source_event_id: event.externalEventId,
          idempotency_key: `${payload.idempotencyKey}:${event.externalEventId}`,
          review_state: "not_required",
          event_type: event.type,
          period_key: event.period,
          match_minute: event.matchMinute ?? null,
          occurred_at: event.occurredAt,
          team_id:
            event.teamSide === "home"
              ? fixture.home_team_id
              : event.teamSide === "away"
              ? fixture.away_team_id
              : null,
          participant_person_id: null,
          appointment_id: appointment?.id ?? null,
          payload: event.payload ?? {},
          created_by_person_id: refereePersonId,
        }));

      if (rows.length > 0) {
        const { error: eventInsertError } = await supabase.from("match_event_log").insert(rows);
        if (eventInsertError) {
          await supabase.from("ingestion_logs").insert({
            submission_id: submissionId,
            level: "warning",
            message: "Event insert partially failed.",
            detail: { message: eventInsertError.message },
          });
        }
      }
    }

    if ((payload.reports?.length ?? 0) > 0) {
      const reportRows = (payload.reports ?? []).map((report) => ({
        fixture_id: fixtureId,
        ingestion_submission_id: submissionId,
        report_type: report.type,
        status: "submitted",
        visibility: "restricted",
        title: report.title,
        body: report.body,
        minute: report.minute ?? null,
        submitted_by_person_id: refereePersonId,
        submitted_by_appointment_id: appointment?.id ?? null,
        source_system: "refwatch",
        payload: report.payload ?? {},
        submitted_at: payload.submittedAt ?? new Date().toISOString(),
      }));

      const { error: reportInsertError } = await supabase.from("match_reports").insert(reportRows);

      if (reportInsertError) {
        await supabase.from("ingestion_logs").insert({
          submission_id: submissionId,
          level: "warning",
          message: "Report insert partially failed.",
          detail: { message: reportInsertError.message },
        });
      }
    }

    await supabase
      .from("fixtures")
      .update({
        lifecycle_status: payload.result.status === "completed" ? "official" : "under_review",
        source_system: "refwatch",
      })
      .eq("id", fixtureId);

    return json(200, {
      ingested: true,
      applied: true,
      reviewRequired: false,
      submissionId,
      fixtureId,
      insertedEvents: (payload.events ?? []).length - existingSourceIds.size,
      reportsReceived: payload.reports?.length ?? 0,
    });
  } catch (error) {
    return json(500, {
      error: "unexpected_error",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});
