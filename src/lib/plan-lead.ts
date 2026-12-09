export const BUSINESS_TYPES = [
  { value: "manufacturing", label: "Manufacturing" },
  { value: "real-estate", label: "Real Estate" },
  { value: "education", label: "Education / Institute" },
  { value: "ecommerce", label: "E-commerce / Retail" },
  { value: "services", label: "Services / Professional" },
  { value: "other", label: "Other" },
] as const;

export const SERVICES = [
  { value: "website", label: "Website" },
  { value: "google-ads", label: "Google Ads" },
  { value: "meta-ads", label: "Meta Ads" },
  { value: "not-sure", label: "Not sure yet" },
] as const;

export const WEBSITE_STATUSES = [
  { value: "none", label: "No, not yet" },
  { value: "needs-improvement", label: "Yes, but it needs improvement" },
  { value: "working", label: "Yes, it's working fine" },
] as const;

export const BUDGETS = [
  { value: "not-sure", label: "Not sure yet" },
  { value: "under-10000", label: "Under ₹10,000" },
  { value: "10000-20000", label: "₹10,000–₹20,000" },
  { value: "20000-50000", label: "₹20,000–₹50,000" },
  { value: "50000-plus", label: "₹50,000+" },
] as const;

export const PLAN_PLACEMENTS = ["header", "hero", "growth-plan", "sticky", "deep-link", "landing-page"] as const;

type BusinessType = (typeof BUSINESS_TYPES)[number]["value"];
type Service = (typeof SERVICES)[number]["value"];
type WebsiteStatus = (typeof WEBSITE_STATUSES)[number]["value"];
type Budget = (typeof BUDGETS)[number]["value"];
type Placement = (typeof PLAN_PLACEMENTS)[number];

export type PlanFormValues = {
  fullName: string;
  whatsapp: string;
  businessName: string;
  businessType: BusinessType | "";
  businessTypeOther: string;
  services: Service[];
  websiteStatus: WebsiteStatus | "";
  monthlyBudget: Budget | "";
};

export type PlanField =
  | "fullName"
  | "whatsapp"
  | "businessName"
  | "businessType"
  | "services"
  | "websiteStatus"
  | "monthlyBudget";

export type PlanFieldErrors = Partial<Record<PlanField, string>>;

export type PlanLead = {
  fullName: string;
  whatsapp: string;
  businessName: string;
  businessType: BusinessType | "";
  businessTypeOther: string;
  services: Service[];
  websiteStatus: WebsiteStatus;
  monthlyBudget: Budget | "";
  placement: Placement;
  pageUrl: string;
  attribution: Record<string, string>;
};

export const emptyPlanForm: PlanFormValues = {
  fullName: "",
  whatsapp: "",
  businessName: "",
  businessType: "",
  businessTypeOther: "",
  services: [],
  websiteStatus: "",
  monthlyBudget: "",
};

const ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "fbclid", "gclid"] as const;

export type PlanContact = {
  fullName: string;
  whatsapp: string;
  placement: Placement;
  pageUrl: string;
  attribution: Record<string, string>;
};

function readAttribution(attribution: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (!attribution || typeof attribution !== "object") return result;
  for (const key of ATTRIBUTION_KEYS) {
    const value = (attribution as Record<string, unknown>)[key];
    if (typeof value === "string" && value) result[key] = value.slice(0, 200);
  }
  return result;
}

function readContext(context: { placement: string; pageUrl: string }): { placement: Placement; pageUrl: string } {
  return {
    placement: PLAN_PLACEMENTS.find((item) => item === context.placement) ?? "landing-page",
    pageUrl: typeof context.pageUrl === "string" ? context.pageUrl.slice(0, 500) : "/",
  };
}

export function cleanText(value: string, max = 80): string {
  return value.trim().replace(/\s+/g, " ").slice(0, max);
}

export function normalizeWhatsApp(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function adsSelected(services: readonly string[]): boolean {
  return services.includes("google-ads") || services.includes("meta-ads");
}

export function toggleService(current: Service[], value: Service): Service[] {
  if (value === "not-sure") return current.includes("not-sure") ? [] : ["not-sure"];
  const without = current.filter((item) => item !== "not-sure" && item !== value);
  return current.includes(value) ? without : [...without, value];
}

function isOneOf<T extends string>(value: string, options: readonly { value: T }[]): value is T {
  return options.some((option) => option.value === value);
}

export function validatePlanStep(step: 1 | 2, values: PlanFormValues): PlanFieldErrors {
  const errors: PlanFieldErrors = {};
  const name = cleanText(values.fullName);
  const whatsapp = normalizeWhatsApp(values.whatsapp);

  if (name.length < 2) errors.fullName = "Enter your full name.";
  if (!values.whatsapp.trim()) errors.whatsapp = "Enter your WhatsApp number.";
  else if (!/^[6-9]\d{9}$/.test(whatsapp)) errors.whatsapp = "Enter a 10-digit WhatsApp number.";

  if (step === 1) return errors;

  if (cleanText(values.businessName).length < 2) errors.businessName = "Enter your business name.";
  if (values.services.length === 0) errors.services = "Select what you need help with.";
  if (values.services.includes("not-sure") && values.services.length > 1) {
    errors.services = "Choose services, or “Not sure yet” on its own.";
  }
  if (!values.websiteStatus) errors.websiteStatus = "Tell us whether you have a website.";
  if (adsSelected(values.services) && !values.monthlyBudget) {
    errors.monthlyBudget = "Select a monthly ad budget.";
  }
  return errors;
}

export function parsePlanContact(
  input: unknown,
  context: { placement: string; pageUrl: string; attribution: unknown },
): { ok: true; contact: PlanContact } | { ok: false; errors: PlanFieldErrors } {
  if (!input || typeof input !== "object") return { ok: false, errors: { fullName: "Enter your full name." } };
  const raw = input as Partial<PlanFormValues>;
  const values: PlanFormValues = {
    ...emptyPlanForm,
    fullName: typeof raw.fullName === "string" ? raw.fullName : "",
    whatsapp: typeof raw.whatsapp === "string" ? raw.whatsapp : "",
  };
  const errors = validatePlanStep(1, values);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const where = readContext(context);
  return {
    ok: true,
    contact: {
      fullName: cleanText(values.fullName),
      whatsapp: `+91${normalizeWhatsApp(values.whatsapp)}`,
      placement: where.placement,
      pageUrl: where.pageUrl,
      attribution: readAttribution(context.attribution),
    },
  };
}

export function parsePlanLead(
  input: unknown,
  context: { placement: string; pageUrl: string; attribution: unknown },
): { ok: true; lead: PlanLead } | { ok: false; errors: PlanFieldErrors } {
  if (!input || typeof input !== "object") return { ok: false, errors: { fullName: "Enter your full name." } };
  const raw = input as Partial<PlanFormValues>;
  const values: PlanFormValues = {
    fullName: typeof raw.fullName === "string" ? raw.fullName : "",
    whatsapp: typeof raw.whatsapp === "string" ? raw.whatsapp : "",
    businessName: typeof raw.businessName === "string" ? raw.businessName : "",
    businessType: typeof raw.businessType === "string" && isOneOf(raw.businessType, BUSINESS_TYPES) ? raw.businessType : "",
    businessTypeOther: typeof raw.businessTypeOther === "string" ? cleanText(raw.businessTypeOther) : "",
    services: Array.isArray(raw.services)
      ? raw.services.filter((item): item is Service => typeof item === "string" && isOneOf(item, SERVICES))
      : [],
    websiteStatus: typeof raw.websiteStatus === "string" && isOneOf(raw.websiteStatus, WEBSITE_STATUSES) ? raw.websiteStatus : "",
    monthlyBudget: typeof raw.monthlyBudget === "string" && isOneOf(raw.monthlyBudget, BUDGETS) ? raw.monthlyBudget : "",
  };
  if (!adsSelected(values.services)) values.monthlyBudget = "";
  if (values.businessType !== "other") values.businessTypeOther = "";

  const errors = validatePlanStep(2, values);
  if (Object.keys(errors).length > 0 || !values.websiteStatus) {
    return { ok: false, errors };
  }

  const attribution = readAttribution(context.attribution);
  const { placement, pageUrl } = readContext(context);

  return {
    ok: true,
    lead: {
      fullName: cleanText(values.fullName),
      whatsapp: `+91${normalizeWhatsApp(values.whatsapp)}`,
      businessName: cleanText(values.businessName),
      businessType: values.businessType,
      businessTypeOther: values.businessTypeOther,
      services: SERVICES.map((item) => item.value).filter((value) => values.services.includes(value)),
      websiteStatus: values.websiteStatus,
      monthlyBudget: values.monthlyBudget,
      placement,
      pageUrl,
      attribution,
    },
  };
}

export function serviceLabels(services: readonly string[]): string {
  return SERVICES.filter((item) => services.includes(item.value))
    .map((item) => item.label)
    .join(", ");
}

export function planWhatsAppUrl(lead: Pick<PlanLead, "businessName" | "services">, reference: string): string {
  const text = [
    "Hi MOGT! I've just requested my free growth plan.",
    "",
    `Business: ${lead.businessName}`,
    `Interested in: ${serviceLabels(lead.services)}`,
    "",
    "I'd like to discuss the next steps.",
    "",
    `Reference: ${reference}`,
  ].join("\n");
  return `https://wa.me/919137323029?text=${encodeURIComponent(text)}`;
}
