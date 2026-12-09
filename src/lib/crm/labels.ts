import { BUDGETS, BUSINESS_TYPES, SERVICES, WEBSITE_STATUSES } from "@/lib/plan-lead";

export const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "contacting", label: "Contacting" },
  { value: "interested", label: "Interested" },
  { value: "proposal_sent", label: "Proposal Sent" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
] as const;

export const QUALITY_OPTIONS = [
  { value: "unrated", label: "Unrated" },
  { value: "hot", label: "Hot" },
  { value: "warm", label: "Warm" },
  { value: "cold", label: "Cold" },
] as const;

export const CONTACT_OPTIONS = [
  { value: "no_answer", label: "No answer" },
  { value: "spoke_to_prospect", label: "Spoke to prospect" },
  { value: "call_back_requested", label: "Call back requested" },
  { value: "contact_other", label: "Other" },
] as const;

const ACTIVITY_LABELS: Record<string, string> = {
  lead_submitted: "Lead submitted",
  incomplete_enquiry_created: "Incomplete enquiry created",
  enquiry_completed: "Business requirements received",
  status_changed: "Status changed",
  lead_claimed: "Claimed",
  lead_assigned: "Assigned",
  lead_reassigned: "Reassigned",
  lead_reopened: "Reopened",
  no_answer: "Called — no answer",
  spoke_to_prospect: "Spoke to prospect",
  call_back_requested: "Call back requested",
  contact_other: "Contact logged",
  whatsapp_opened: "WhatsApp opened",
  dialler_opened: "Phone dialler opened",
  note_added: "Note added",
  follow_up_scheduled: "Follow-up scheduled",
  follow_up_completed: "Follow-up completed",
  follow_up_rescheduled: "Follow-up rescheduled",
  deal_won: "Marked won",
  deal_lost: "Marked lost",
  quality_changed: "Lead quality changed",
  lead_qualified: "Lead qualified",
  qualification_cleared: "Qualification cleared",
  qualification_restored: "Qualification restored",
  payment_recorded: "Received payment recorded",
  meta_event_queued: "CRM event queued",
  meta_event_accepted: "Meta accepted event",
  meta_event_expired: "Meta event expired",
  meta_event_rejected: "Meta event rejected",
  meta_feedback_not_sent: "Meta event not sent",
};

export function labelOf(options: readonly { value: string; label: string }[], value: string | null | undefined): string {
  return options.find((option) => option.value === value)?.label ?? value ?? "—";
}

export function orNotProvided(value: string | null | undefined): string {
  const text = value?.trim();
  return text ? text : "Not provided";
}

export function businessLabel(value: string | null | undefined, other = ""): string {
  if (!value) return "Not provided";
  if (value === "other" && other) return other;
  return labelOf(BUSINESS_TYPES, value);
}

export function serviceList(values: readonly string[]): string {
  return values.map((value) => labelOf(SERVICES, value)).join(", ");
}

export function servicesOrNotProvided(values: readonly string[] | null | undefined): string {
  if (!values?.length) return "Not provided";
  return serviceList(values);
}

export function websiteLabel(value: string | null | undefined): string {
  if (!value) return "Not provided";
  return labelOf(WEBSITE_STATUSES, value);
}

export function budgetLabel(value: string | null): string {
  if (!value) return "Not asked";
  return labelOf(BUDGETS, value);
}

export function statusLabel(value: string): string {
  return labelOf(STATUS_OPTIONS, value);
}

export function qualityLabel(value: string): string {
  return labelOf(QUALITY_OPTIONS, value);
}

export function metaDeliveryLabel(status: string | null): string {
  if (status === "sent") return "Accepted by Meta";
  if (status === "pending" || status === "sending") return "Queued";
  if (status === "failed") return "Failed, retry scheduled";
  if (status === "rejected") return "Rejected";
  if (status === "expired") return "Expired";
  return "Not sent";
}

/** Rupees without paise when the amount is whole (₹25,000), with two decimals otherwise (₹25,000.50). Formatting only. */
export function formatInr(value: number): string {
  const whole = Number.isInteger(value);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(value);
}

export const SOLD_SERVICE_OPTIONS = SERVICES.filter((service) => service.value !== "not-sure");

export function activityLabel(value: string): string {
  return ACTIVITY_LABELS[value] ?? value;
}

export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  return value;
}

export function phoneHref(whatsapp: string): string {
  return `tel:${whatsapp}`;
}

export function whatsAppHref(whatsapp: string): string {
  return `https://wa.me/${whatsapp.replace(/\D/g, "")}`;
}

/** Why a lead was lost. A fixed list keeps the pipeline comparable; "Other" lets the rep write their own. */
export const LOST_REASONS = [
  { value: "Budget too small", label: "Budget too small" },
  { value: "Chose another agency", label: "Chose another agency" },
  { value: "Not interested", label: "Not interested" },
  { value: "Could not reach", label: "Could not reach" },
  { value: "Wrong fit", label: "Wrong fit" },
] as const;

/** The four stages a lead can be in while it is open. Won and Lost are reached through Close deal. */
export const OPEN_STAGES = STATUS_OPTIONS.filter((option) => option.value !== "won" && option.value !== "lost");
