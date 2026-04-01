import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-internal-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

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
    const internalToken = requireEnv("INTERNAL_DISPATCH_TOKEN");
    const token =
      req.headers.get("x-internal-token") ??
      req.headers.get("authorization")?.replace("Bearer ", "").trim();

    if (token !== internalToken) {
      return json(401, { error: "unauthorized" });
    }

    const body = await req.json().catch(() => ({}));
    const limit = Number(body?.limit ?? 25);

    const supabase = createClient(
      requireEnv("SUPABASE_URL"),
      requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { data: queued, error } = await supabase
      .from("notification_queue")
      .select("*")
      .eq("status", "queued")
      .order("queued_at", { ascending: true })
      .limit(limit);

    if (error) {
      return json(500, { error: "queue_query_failed", detail: error.message });
    }

    if (!queued || queued.length === 0) {
      return json(200, { processed: 0, sent: 0, skipped: 0 });
    }

    const queuedIds = queued.map((row) => row.id);

    await supabase
      .from("notification_queue")
      .update({ status: "processing" })
      .in("id", queuedIds);

    const inAppIds: string[] = [];
    const skippedIds: string[] = [];

    for (const item of queued) {
      if (item.channel === "in_app") {
        inAppIds.push(item.id);
      } else {
        skippedIds.push(item.id);
      }
    }

    if (inAppIds.length > 0) {
      await supabase
        .from("notification_queue")
        .update({
          status: "sent",
          processed_at: new Date().toISOString(),
        })
        .in("id", inAppIds);
    }

    if (skippedIds.length > 0) {
      await supabase
        .from("notification_queue")
        .update({
          status: "failed",
          processed_at: new Date().toISOString(),
          error_message: "Push/email transport not configured in MVP dispatch function.",
        })
        .in("id", skippedIds);
    }

    return json(200, {
      processed: queued.length,
      sent: inAppIds.length,
      skipped: skippedIds.length,
    });
  } catch (error) {
    return json(500, {
      error: "unexpected_error",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});
