import { createHash } from "node:crypto";

export const META_GRAPH_VERSION = "v26.0";
const EVENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export type LeadMatchInput = {
  fullName: string;
  whatsapp: string;
  pagePath: string;
  fbclid: string;
  ip: string | null;
  userAgent: string | null;
  fbp: string | null;
  fbc: string | null;
  proto: string | null;
  host: string | null;
  externalId?: string;
  observedAt?: number;
};

export type LeadEventPayload = {
  event_name: "Lead";
  action_source: "website";
  event_source_url?: string;
  user_data: Record<string, string | string[]>;
};

export function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function metaPhone(whatsapp: string): string | null {
  const digits = whatsapp.replace(/\D/g, "").replace(/^0+/, "");
  return /^91[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function splitName(fullName: string): { fn: string; ln?: string } {
  const cleaned = fullName
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const parts = cleaned.split(" ").filter(Boolean);
  if (parts.length === 0) return { fn: "" };
  if (parts.length === 1) return { fn: parts[0] };
  return { fn: parts[0], ln: parts[parts.length - 1] };
}

function validIp(value: string): boolean {
  if (value.includes(":")) return /^[0-9a-f:]+$/i.test(value) && value.length <= 45;
  const parts = value.split(".");
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

export function clientIp(forwarded: string | null, realIp: string | null): string | null {
  const first = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "";
  const bare = first.replace(/^\[|\]$/g, "");
  return validIp(bare) ? bare : null;
}

function browser(value: string | null): string | null {
  const agent = value?.replace(/[\r\n]/g, " ").trim() ?? "";
  return agent ? agent.slice(0, 512) : null;
}

function cookieValue(value: string | null): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value).trim();
  } catch {
    return value.trim();
  }
}

export function matchFbp(value: string | null): string | null {
  const cookie = cookieValue(value);
  return /^fb\.[0-2]\.\d{13}\.\d+$/.test(cookie) ? cookie : null;
}

export function matchFbc(value: string | null): string | null {
  const cookie = cookieValue(value);
  return /^fb\.[0-2]\.\d{13}\.[A-Za-z0-9_-]{10,200}$/.test(cookie) ? cookie : null;
}

export function matchClickId(value: string): string | null {
  const id = value.trim();
  return /^[A-Za-z0-9_-]{10,200}$/.test(id) ? id : null;
}

export function eventSourceUrl(protoHeader: string | null, hostHeader: string | null, pagePath: string): string | null {
  const proto = protoHeader?.split(",")[0]?.trim() || "";
  const host = hostHeader?.split(",")[0]?.trim() || "";
  if ((proto !== "https" && proto !== "http") || !/^[A-Za-z0-9.-]+(?::\d+)?$/.test(host)) return null;
  const path = pagePath.startsWith("/") && !pagePath.includes("://") && !pagePath.includes("\\") ? pagePath : "/";
  try {
    const url = new URL(path, `${proto}://${host}`);
    if (url.host !== host) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function buildLeadPayload(input: LeadMatchInput): LeadEventPayload {
  const userData: Record<string, string | string[]> = {};
  const phone = metaPhone(input.whatsapp);
  if (phone) userData.ph = [sha256(phone)];
  const name = splitName(input.fullName);
  if (name.fn) userData.fn = [sha256(name.fn)];
  if (name.ln) userData.ln = [sha256(name.ln)];
  if (input.ip && validIp(input.ip)) userData.client_ip_address = input.ip;
  const agent = browser(input.userAgent);
  if (agent) userData.client_user_agent = agent;
  const fbp = matchFbp(input.fbp);
  if (fbp) userData.fbp = fbp;
  const existingFbc = matchFbc(input.fbc);
  const fbclid = matchClickId(input.fbclid);
  if (existingFbc) userData.fbc = existingFbc;
  else if (fbclid) userData.fbc = `fb.1.${input.observedAt ?? Date.now()}.${fbclid}`;
  if (input.externalId && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.externalId)) {
    userData.external_id = [sha256(input.externalId.toLowerCase())];
  }

  const payload: LeadEventPayload = {
    event_name: "Lead",
    action_source: "website",
    user_data: userData,
  };
  const source = eventSourceUrl(input.proto, input.host, input.pagePath);
  if (source) payload.event_source_url = source;
  return payload;
}

const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000, 6 * 60 * 60_000, 12 * 60 * 60_000];

export function retryDelayMs(attempts: number): number {
  return RETRY_DELAYS_MS[Math.min(Math.max(attempts, 1), RETRY_DELAYS_MS.length) - 1];
}

export function withinEventWindow(eventTime: Date, now: Date): boolean {
  return now.getTime() - eventTime.getTime() < EVENT_WINDOW_MS;
}

const TRANSIENT_CODES = new Set([1, 2, 4, 17, 32, 613]);

export function retryableMetaFailure(status: number, code: number | null): boolean {
  if (status === 429 || status >= 500) return true;
  return code !== null && TRANSIENT_CODES.has(code);
}

export function safeMetaError(status: number, body: string): { error: string; code: number | null } {
  let code: number | null = null;
  let trace = "";
  try {
    const parsed = JSON.parse(body) as { error?: { code?: number; fbtrace_id?: string } };
    if (typeof parsed.error?.code === "number") code = parsed.error.code;
    const id = parsed.error?.fbtrace_id ?? "";
    if (/^[A-Za-z0-9_-]{4,80}$/.test(id)) trace = ` trace_${id}`;
  } catch {
    code = null;
  }
  return { error: `meta_${status}${code === null ? "" : `_${code}`}${trace}`.slice(0, 180), code };
}

const TRACE_ID = /^[A-Za-z0-9_-]{4,80}$/;

function warningText(messages: unknown): string {
  if (!Array.isArray(messages)) return "";
  return messages.map((item) => {
    if (typeof item === "string") return item;
    if (item && typeof item === "object" && "message" in item && typeof item.message === "string") return item.message;
    return "";
  }).filter(Boolean).join(" ");
}

/** Keep a Graph warning without the token, raw contact details, or a long payload. */
export function safeMetaWarning(body: string): string | null {
  let parsed: { messages?: unknown; fbtrace_id?: unknown } = {};
  try {
    parsed = JSON.parse(body) as typeof parsed;
  } catch {
    return null;
  }
  const cleaned = warningText(parsed.messages)
    .replace(/[A-Za-z0-9_-]{40,}/g, "[redacted]")
    .replace(/\+?\d[\d\s().-]{8,}\d/g, "[redacted]")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  const trace = typeof parsed.fbtrace_id === "string" && TRACE_ID.test(parsed.fbtrace_id) ? ` trace_${parsed.fbtrace_id}` : "";
  return `${cleaned}${trace}`.slice(0, 240);
}

export function metaSendDecision(status: number, body: string): { outcome: "sent" | "rejected" | "retry"; detail: string | null } {
  if (status >= 200 && status < 300) {
    let received = 0;
    try {
      const parsed = JSON.parse(body) as { events_received?: number };
      received = typeof parsed.events_received === "number" ? parsed.events_received : 0;
    } catch {
      received = 0;
    }
    if (received >= 1) return { outcome: "sent", detail: safeMetaWarning(body) };
    return { outcome: "rejected", detail: "events_received_0" };
  }
  const diagnostic = safeMetaError(status, body);
  if (retryableMetaFailure(status, diagnostic.code)) return { outcome: "retry", detail: diagnostic.error };
  return { outcome: "rejected", detail: diagnostic.error };
}
