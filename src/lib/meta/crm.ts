import { matchClickId, matchFbc, matchFbp, metaPhone, sha256, splitName, withinEventWindow } from "@/lib/meta/match";

export const QUALIFIED_EVENT_NAME = "QualifiedLead";
export const PURCHASE_EVENT_NAME = "Purchase";
// The CRM stores that a salesperson opened Call or WhatsApp. It does not store
// which channel the qualification or the payment itself happened on.
export const CRM_ACTION_SOURCE = "other" as const;

const SOLD_SERVICES = ["website", "google-ads", "meta-ads"] as const;
const SOLD_LABELS: Record<(typeof SOLD_SERVICES)[number], string> = {
  website: "Website",
  "google-ads": "Google Ads",
  "meta-ads": "Meta Ads",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type CrmUserData = Record<string, string | string[]>;

export type CrmEventBody = {
  event_name: typeof QUALIFIED_EVENT_NAME | typeof PURCHASE_EVENT_NAME;
  action_source: typeof CRM_ACTION_SOURCE;
  user_data: CrmUserData;
  custom_data?: Record<string, string | number>;
};

export function crmDeliveryAllowed(vercelEnv = process.env.VERCEL_ENV): boolean {
  return vercelEnv === "production";
}

/** Whether the Meta dataset and access token are set. Read-only: it changes nothing about how events are sent. */
export function metaConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return /^\d{8,20}$/.test(env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "") && (env.META_CAPI_ACCESS_TOKEN?.trim().length ?? 0) >= 20;
}

export function externalIdHash(submissionId: string): string | null {
  const id = submissionId.trim().toLowerCase();
  return UUID.test(id) ? sha256(id) : null;
}

export function customerFbc(storedFbc: string | null, fbclid: string | null, observedAtMs: number | null): string | null {
  const existing = matchFbc(storedFbc);
  if (existing) return existing;
  const click = fbclid ? matchClickId(fbclid) : null;
  if (!click || observedAtMs === null || !Number.isFinite(observedAtMs)) return null;
  return `fb.1.${Math.floor(observedAtMs)}.${click}`;
}

export function buildCrmUserData(input: {
  submissionId: string;
  fullName: string;
  whatsapp: string;
  fbp: string | null;
  fbc: string | null;
  fbclid: string | null;
  observedAtMs: number | null;
}): CrmUserData | null {
  const userData: CrmUserData = {};
  const externalId = externalIdHash(input.submissionId);
  if (externalId) userData.external_id = [externalId];
  const phone = metaPhone(input.whatsapp);
  if (phone) userData.ph = [sha256(phone)];
  const name = splitName(input.fullName);
  if (name.fn) userData.fn = [sha256(name.fn)];
  if (name.ln) userData.ln = [sha256(name.ln)];
  const fbp = matchFbp(input.fbp);
  if (fbp) userData.fbp = fbp;
  const fbc = customerFbc(input.fbc, input.fbclid, input.observedAtMs);
  if (fbc) userData.fbc = fbc;
  return Object.keys(userData).length > 0 ? userData : null;
}

export function soldServices(values: readonly string[]): string[] | null {
  const chosen = SOLD_SERVICES.filter((service) => values.includes(service));
  return chosen.length > 0 ? [...chosen] : null;
}

export function soldServiceLabel(services: readonly string[]): string {
  return services.map((service) => SOLD_LABELS[service as (typeof SOLD_SERVICES)[number]] ?? service).join(", ");
}

export function parseInrAmount(raw: string): number | null {
  const text = raw.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0 || value > 9_999_999_999.99) return null;
  return Math.round(value * 100) / 100;
}

export function paymentReference(raw: string): string | null {
  const text = raw.trim().replace(/\s+/g, "");
  return /^[A-Za-z0-9][A-Za-z0-9_.:/-]{1,79}$/.test(text) ? text : null;
}

export function buildQualifiedEvent(userData: CrmUserData): CrmEventBody {
  return {
    event_name: QUALIFIED_EVENT_NAME,
    action_source: CRM_ACTION_SOURCE,
    user_data: userData,
  };
}

export function buildPurchaseEvent(userData: CrmUserData, value: number, services: readonly string[]): CrmEventBody {
  return {
    event_name: PURCHASE_EVENT_NAME,
    action_source: CRM_ACTION_SOURCE,
    user_data: userData,
    custom_data: {
      currency: "INR",
      value,
      content_name: soldServiceLabel(services),
      content_category: "service",
    },
  };
}

export type QualifyDecision =
  | { type: "reject"; error: "incomplete" }
  | { type: "noop" }
  | { type: "restore" }
  | { type: "save"; reason: "unmatched" | "preview" | "disabled" }
  | { type: "enqueue" };

export function decideQualification(input: {
  formStatus: string;
  qualifiedNow: boolean;
  eventQueued: boolean;
  feedbackEnabled: boolean;
  production: boolean;
  hasMatch: boolean;
}): QualifyDecision {
  if (input.formStatus !== "complete") return { type: "reject", error: "incomplete" };
  if (input.qualifiedNow) return { type: "noop" };
  if (input.eventQueued) return { type: "restore" };
  if (!input.hasMatch) return { type: "save", reason: "unmatched" };
  if (!input.production) return { type: "save", reason: "preview" };
  if (!input.feedbackEnabled) return { type: "save", reason: "disabled" };
  return { type: "enqueue" };
}

export type PaymentDecision =
  | { type: "reject"; error: "incomplete" | "recorded" | "amount" | "services" | "reference" | "date" }
  | { type: "save"; reason: "purchase_disabled" };

/**
 * Payments are recorded inside the CRM only. Recording one marks the lead Won, but no Meta Purchase
 * event is ever queued, so the only outcomes are a validation reject or a plain save.
 */
export function decidePayment(input: {
  formStatus: string;
  alreadyRecorded: boolean;
  amount: number | null;
  services: string[] | null;
  reference: string | null;
  paidAt: Date | null;
  now: Date;
  feedbackEnabled: boolean;
  production: boolean;
  hasMatch: boolean;
}): PaymentDecision {
  if (input.formStatus !== "complete") return { type: "reject", error: "incomplete" };
  if (input.alreadyRecorded) return { type: "reject", error: "recorded" };
  if (input.amount === null) return { type: "reject", error: "amount" };
  if (!input.services) return { type: "reject", error: "services" };
  if (!input.reference) return { type: "reject", error: "reference" };
  if (!input.paidAt || Number.isNaN(input.paidAt.getTime()) || input.paidAt.getTime() > input.now.getTime()) {
    return { type: "reject", error: "date" };
  }
  return { type: "save", reason: "purchase_disabled" };
}

/** Meta Purchase events are disabled. Website Lead and QualifiedLead events are unchanged. */
export function crmEventDeliverable(kind: string): boolean {
  return kind !== "crm_purchase";
}

export function occurrenceUnixSeconds(eventTime: Date): number {
  return Math.floor(eventTime.getTime() / 1000);
}

export function retryKeepsOccurrence(eventTime: Date, now: Date): { eventTime: number; expired: boolean } {
  return {
    eventTime: occurrenceUnixSeconds(eventTime),
    expired: !withinEventWindow(eventTime, now),
  };
}

export function qualificationRate(completed: number, qualified: number): string | null {
  if (completed <= 0) return null;
  const rate = Math.round((qualified / completed) * 1000) / 10;
  return `${rate}%`;
}

export function acceptOutboundEvent(kind: string, payload: unknown): boolean {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const event = payload as {
    event_name?: string;
    action_source?: string;
    user_data?: unknown;
    custom_data?: { event_source?: string; lead_event_source?: string; currency?: string; value?: unknown };
  };
  if (!event.user_data || typeof event.user_data !== "object" || Array.isArray(event.user_data)) return false;
  if (kind === "website_lead") return event.event_name === "Lead" && event.action_source === "website";
  const customData = event.custom_data;
  const leadAdsFields = Boolean(customData && ("event_source" in customData || "lead_event_source" in customData));
  if (event.action_source !== CRM_ACTION_SOURCE || leadAdsFields) return false;
  if (kind === "crm_qualified") return event.event_name === QUALIFIED_EVENT_NAME;
  if (kind === "crm_purchase") {
    const value = typeof event.custom_data?.value === "number" || typeof event.custom_data?.value === "string"
      ? Number(event.custom_data.value)
      : Number.NaN;
    return event.event_name === PURCHASE_EVENT_NAME
      && event.custom_data?.currency === "INR"
      && Number.isFinite(value)
      && value > 0;
  }
  return false;
}

export function postBodyForEvent<T extends Record<string, unknown>>(payload: T, eventId: string, eventTime: Date): T & { event_id: string; event_time: number } {
  const userData = { ...(payload.user_data as Record<string, unknown> | undefined) };
  delete userData.client_ip_address;
  delete userData.client_user_agent;
  delete userData.lead_id;
  const keepBrowserFields = payload.action_source === "website";
  const customData = payload.custom_data;
  const normalizedCustom = customData && typeof customData === "object" && !Array.isArray(customData)
    ? {
        ...customData,
        ...("value" in customData && (typeof customData.value === "number" || typeof customData.value === "string")
          ? { value: Number(customData.value) }
          : {}),
      }
    : customData;
  return {
    ...payload,
    event_id: eventId,
    event_time: occurrenceUnixSeconds(eventTime),
    user_data: keepBrowserFields ? payload.user_data : userData,
    ...(normalizedCustom ? { custom_data: normalizedCustom } : {}),
  };
}
