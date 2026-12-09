"use server";

import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { databaseUrl } from "@/lib/db/client";
import { completeEnquiry, saveIncompleteEnquiry, updateIncompleteEnquiry } from "@/lib/db/writes";
import { deliverMetaLead } from "@/lib/meta/deliver";
import { buildLeadPayload, clientIp } from "@/lib/meta/match";
import { parsePlanContact, parsePlanLead, planWhatsAppUrl, type PlanFieldErrors, type PlanFormValues } from "@/lib/plan-lead";
import { planRateLimited } from "@/lib/plan-rate";
import {
  isSubmissionId,
  newSubmissionSecret,
  packPlanCookie,
  PLAN_COOKIE,
  PLAN_COOKIE_MAX_AGE,
  sealSubmissionSecret,
  submissionSecretHash,
  unpackPlanCookie,
} from "@/lib/plan-submission";

export type PlanStepResult =
  | { status: "invalid"; errors: PlanFieldErrors }
  | { status: "not_configured" }
  | { status: "rate_limited"; message: string }
  | { status: "error"; message: string }
  | { status: "saved" };

export type PlanSubmitResult =
  | { status: "invalid"; errors: PlanFieldErrors }
  | { status: "not_configured" }
  | { status: "rate_limited"; message: string }
  | { status: "error"; message: string }
  | { status: "success"; reference: string; whatsappUrl: string; eventId: string; trackLead: boolean };

const SAVE_ERROR = "We couldn't save your details. Please try again.";
const actionLoadedAt = performance.now();

function logStep(outcome: string, queries: number, entered: number, queryStart: number, queryEnd: number): void {
  console.info(
    JSON.stringify({
      source: "plan_step1",
      outcome,
      queries,
      bootMs: Math.round(actionLoadedAt),
      ageMs: Math.round(entered - actionLoadedAt),
      preSqlMs: Math.round(queryStart - entered),
      dbMs: Math.round(queryEnd - queryStart),
      postSqlMs: Math.round(performance.now() - queryEnd),
    }),
  );
}

function attr(attribution: Record<string, string>, key: string): string {
  return attribution[key] ?? "";
}

function boxReady(): boolean {
  return (process.env.NEON_AUTH_COOKIE_SECRET ?? "").length >= 32;
}

async function remember(submissionId: string, secret: string): Promise<void> {
  const store = await cookies();
  store.set(PLAN_COOKIE, packPlanCookie(submissionId, secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PLAN_COOKIE_MAX_AGE,
  });
}

export async function savePlanStepOne(
  input: PlanFormValues,
  context: { placement: string; pageUrl: string; attribution: Record<string, string>; attemptId: string },
): Promise<PlanStepResult> {
  const parsed = parsePlanContact(input, context);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors };
  if (!isSubmissionId(context.attemptId ?? "")) return { status: "error", message: SAVE_ERROR };
  if (!databaseUrl() || !boxReady()) return { status: "not_configured" };

  const entered = performance.now();
  const store = await cookies();
  const proof = unpackPlanCookie(store.get(PLAN_COOKIE)?.value);
  const contact = parsed.contact;
  let queryStart = performance.now();
  let queryEnd = queryStart;

  if (proof) {
    try {
      queryStart = performance.now();
      const updated = await updateIncompleteEnquiry(proof, contact.fullName, contact.whatsapp);
      queryEnd = performance.now();
      if (updated) {
        await remember(updated.submissionId, updated.secret);
        logStep("update", 1, entered, queryStart, queryEnd);
        return { status: "saved" };
      }
    } catch {
      return { status: "error", message: SAVE_ERROR };
    }
  }

  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "unknown";
  if (planRateLimited(`ip:${ip}`, 8)) {
    return { status: "rate_limited", message: "Please wait a few minutes before sending another plan request." };
  }

  const secret = newSubmissionSecret();
  const insertStart = performance.now();
  try {
    const saved = await saveIncompleteEnquiry({
      fullName: contact.fullName,
      whatsapp: contact.whatsapp,
      attemptId: context.attemptId,
      secretHash: submissionSecretHash(secret),
      secretBox: sealSubmissionSecret(secret),
      utmSource: attr(contact.attribution, "utm_source"),
      utmMedium: attr(contact.attribution, "utm_medium"),
      utmCampaign: attr(contact.attribution, "utm_campaign"),
      utmContent: attr(contact.attribution, "utm_content"),
      utmTerm: attr(contact.attribution, "utm_term"),
      gclid: attr(contact.attribution, "gclid"),
      fbclid: attr(contact.attribution, "fbclid"),
      pageUrl: contact.pageUrl,
      placement: contact.placement,
      proof: null,
    });
    const insertEnd = performance.now();
    await remember(saved.submissionId, saved.secret);
    logStep(proof ? "replace" : "insert", proof ? 2 : 1, entered, proof ? queryStart : insertStart, insertEnd);
  } catch {
    return { status: "error", message: SAVE_ERROR };
  }

  return { status: "saved" };
}

export async function submitPlanLead(
  input: PlanFormValues,
  context: { placement: string; pageUrl: string; attribution: Record<string, string> },
): Promise<PlanSubmitResult> {
  const parsed = parsePlanLead(input, context);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors };
  if (!databaseUrl() || !boxReady()) return { status: "not_configured" };

  const store = await cookies();
  const proof = unpackPlanCookie(store.get(PLAN_COOKIE)?.value);
  if (!proof) return { status: "error", message: SAVE_ERROR };

  const lead = parsed.lead;
  const headerList = await headers();
  const matchPayload = buildLeadPayload({
    fullName: lead.fullName,
    whatsapp: lead.whatsapp,
    pagePath: lead.pageUrl,
    fbclid: attr(lead.attribution, "fbclid"),
    ip: clientIp(headerList.get("x-forwarded-for"), headerList.get("x-real-ip")),
    userAgent: headerList.get("user-agent"),
    fbp: store.get("_fbp")?.value ?? null,
    fbc: store.get("_fbc")?.value ?? null,
    externalId: proof.submissionId,
    proto: headerList.get("x-forwarded-proto"),
    host: headerList.get("x-forwarded-host") ?? headerList.get("host"),
  });
  try {
    const saved = await completeEnquiry({
      submissionId: proof.submissionId,
      secret: proof.secret,
      businessName: lead.businessName,
      businessType: lead.businessType,
      businessTypeOther: lead.businessTypeOther,
      services: lead.services,
      websiteStatus: lead.websiteStatus,
      monthlyBudget: lead.monthlyBudget,
      matchPayload,
    });
    await remember(proof.submissionId, proof.secret);
    if (saved.trackLead) after(() => deliverMetaLead(saved.eventId));
    return {
      status: "success",
      reference: saved.reference,
      whatsappUrl: planWhatsAppUrl(lead, saved.reference),
      eventId: saved.eventId,
      trackLead: saved.trackLead,
    };
  } catch {
    return { status: "error", message: SAVE_ERROR };
  }
}
