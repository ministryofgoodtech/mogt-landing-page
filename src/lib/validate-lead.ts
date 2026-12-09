import type { LeadFieldErrors, LeadFormValues } from "@/lib/lead";

export function normalizeWhatsApp(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function toE164WhatsApp(value: string): string {
  return `+91${normalizeWhatsApp(value)}`;
}

export function validateLead(values: LeadFormValues): LeadFieldErrors {
  const errors: LeadFieldErrors = {};
  const name = values.fullName.trim();
  const business = values.businessName.trim();
  const whatsapp = normalizeWhatsApp(values.whatsapp);

  if (name.length < 2) errors.fullName = "Enter your full name.";
  if (!values.whatsapp.trim()) {
    errors.whatsapp = "Enter your WhatsApp number.";
  } else if (!/^[6-9]\d{9}$/.test(whatsapp)) {
    errors.whatsapp = "Enter a 10-digit WhatsApp number.";
  }
  if (business.length < 2) errors.businessName = "Enter your business name.";
  if (!values.need) errors.need = "Select what you need.";
  if (!values.hasWebsite) errors.hasWebsite = "Tell us whether you have a website.";
  if (!values.monthlyBudget) {
    errors.monthlyBudget = "Select a monthly advertising budget.";
  }

  return errors;
}
