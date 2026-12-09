import { query } from "@/lib/db/client";
import { acceptOutboundEvent, crmDeliveryAllowed, crmEventDeliverable, postBodyForEvent } from "@/lib/meta/crm";
import {
  META_GRAPH_VERSION,
  metaSendDecision,
  retryDelayMs,
  withinEventWindow,
} from "@/lib/meta/match";
import { metaPixelId } from "@/lib/meta/public";

type DueEvent = {
  event_id: string;
  event_time: string;
  attempts: number;
  event_kind: string;
  payload: unknown;
};

function token(): string | null {
  const value = process.env.META_CAPI_ACCESS_TOKEN?.trim() ?? "";
  return value.length >= 20 ? value : null;
}

function testEventCode(): string | null {
  const value = process.env.META_CAPI_TEST_EVENT_CODE?.trim() ?? "";
  return /^[A-Za-z0-9_-]{4,64}$/.test(value) ? value : null;
}

function parsePayload(value: unknown): Record<string, unknown> | null {
  let payload = value;
  if (typeof value === "string") {
    try {
      payload = JSON.parse(value) as unknown;
    } catch {
      return null;
    }
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  return payload as Record<string, unknown>;
}

async function crmFeedbackEnabled(): Promise<boolean> {
  const rows = await query<{ feedback_enabled: boolean }>(`select feedback_enabled from crm_integration where id = 1`);
  return rows[0]?.feedback_enabled !== false;
}

export async function deliverMetaLead(eventId: string): Promise<void> {
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const outcome = await sendClaimed(eventId);
      if (outcome !== "retry") return;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      await query(
        `update meta_lead_events
         set next_attempt_at = now()
         where event_id = $1::uuid and status = 'failed'`,
        [eventId],
      );
    }
  } catch {
    // The completed lead is already stored. The daily dispatch retries this event id.
  }
}

async function sendClaimed(eventId: string): Promise<"sent" | "retry" | "stop"> {
  const claimed = await query<DueEvent>(
    `update meta_lead_events
     set status = 'sending', attempts = attempts + 1, claimed_at = now()
     where event_id = $1::uuid
       and status in ('pending', 'failed')
       and next_attempt_at <= now()
       and event_time > now() - interval '7 days'
     returning event_id::text, event_time::text, attempts, event_kind, payload`,
    [eventId],
  );
  const row = claimed[0];
  if (!row) return "stop";
  const kind = row.event_kind || "website_lead";
  // Purchase events are disabled. Refuse before reading the payload, so no network call can follow.
  if (!crmEventDeliverable(kind)) {
    await mark(eventId, "rejected", "purchase_disabled", null);
    return "stop";
  }
  const payload = parsePayload(row.payload);
  if (!payload || !acceptOutboundEvent(kind, payload)) {
    await mark(eventId, "rejected", "payload_unreadable", null);
    return "stop";
  }

  const eventTime = new Date(row.event_time);
  if (!withinEventWindow(eventTime, new Date())) {
    await mark(eventId, "expired", "Outside Meta event window.", null);
    return "stop";
  }

  if (kind !== "website_lead" && !crmDeliveryAllowed()) {
    await mark(eventId, "rejected", "preview_blocked", null);
    return "stop";
  }
  if (kind !== "website_lead" && !(await crmFeedbackEnabled())) {
    await query(
      `update meta_lead_events
       set status = 'pending',
           attempts = greatest(attempts - 1, 0),
           next_attempt_at = now() + interval '1 day',
           last_error = 'feedback_paused'
       where event_id = $1::uuid and status = 'sending'`,
      [eventId],
    );
    return "stop";
  }

  const pixelId = metaPixelId();
  const accessToken = token();
  if (!pixelId || !accessToken) {
    await mark(eventId, "failed", "meta_not_configured", new Date(Date.now() + 60 * 60 * 1000));
    return "stop";
  }

  const testCode = testEventCode();
  let response: Response;
  try {
    response = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pixelId}/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        data: [postBodyForEvent(payload, row.event_id, eventTime)],
        access_token: accessToken,
        ...(testCode ? { test_event_code: testCode } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    await mark(eventId, "failed", "meta_network", new Date(Date.now() + retryDelayMs(Number(row.attempts))));
    return "retry";
  }

  const body = await response.text();
  const decision = metaSendDecision(response.status, body);
  if (decision.outcome === "sent") {
    await mark(eventId, "sent", decision.detail, null);
    return "sent";
  }
  if (decision.outcome === "retry") {
    await mark(eventId, "failed", decision.detail, new Date(Date.now() + retryDelayMs(Number(row.attempts))));
    return "retry";
  }
  await mark(eventId, "rejected", decision.detail, null);
  return "stop";
}

async function mark(eventId: string, status: "sent" | "failed" | "rejected" | "expired", error: string | null, nextAttempt: Date | null): Promise<void> {
  const activity = status === "sent" ? "meta_event_accepted" : status === "expired" ? "meta_event_expired" : status === "rejected" ? "meta_event_rejected" : null;
  await query(
    `with marked as (
       update meta_lead_events
       set status = $2,
           last_error = $3,
           sent_at = case when $2 = 'sent' then now() else sent_at end,
           next_attempt_at = coalesce($4::timestamptz, next_attempt_at)
       where event_id = $1::uuid and status = 'sending'
       returning lead_id, event_id, event_kind, status
     )
     insert into lead_activities (lead_id, actor_user_id, activity_type, new_value, note)
     select lead_id, null, $5::activity_type, event_id::text, $3
     from marked
     where $5::text is not null
       and event_kind in ('crm_qualified', 'crm_purchase')
       and not exists (
         select 1 from lead_activities existing
         where existing.lead_id = marked.lead_id
           and existing.activity_type = $5::activity_type
           and existing.new_value = marked.event_id::text
       )`,
    [eventId, status, error, nextAttempt ? nextAttempt.toISOString() : null, activity],
  );
}

export async function dispatchDueMetaLeads(): Promise<{ claimed: number; expired: number }> {
  const expired = await query<{ id: string }>(
    `with expired as (
       update meta_lead_events
       set status = 'expired', last_error = 'Outside Meta event window.'
       where status in ('pending', 'failed', 'sending')
         and event_time <= now() - interval '7 days'
       returning id, lead_id, event_id, event_kind
     ),
     logged as (
       insert into lead_activities (lead_id, actor_user_id, activity_type, new_value, note)
       select lead_id, null, 'meta_event_expired', event_id::text, 'Outside Meta event window.'
       from expired
       where event_kind in ('crm_qualified', 'crm_purchase')
         and not exists (
           select 1 from lead_activities existing
           where existing.lead_id = expired.lead_id
             and existing.activity_type = 'meta_event_expired'
             and existing.new_value = expired.event_id::text
         )
       returning id
     )
     select id::text from expired`,
  );
  await query(
    `update meta_lead_events
     set status = 'failed', next_attempt_at = now(), last_error = 'Delivery was interrupted.'
     where status = 'sending' and claimed_at < now() - interval '2 minutes'`,
  );
  const due = await query<{ event_id: string }>(
    `select event_id::text
     from meta_lead_events
     where status in ('pending', 'failed')
       and next_attempt_at <= now()
       and event_time > now() - interval '7 days'
     order by next_attempt_at
     limit 20`,
  );
  for (const row of due) await deliverMetaLead(row.event_id);
  return { claimed: due.length, expired: expired.length };
}
