export type LeadPayload = {
  fullName: string;
  whatsapp: string;
  businessName: string;
  industry: string;
  need: string;
  hasWebsite: string;
  monthlyBudget: string;
  attribution: Record<string, string>;
  pagePath: string;
};

export type LeadSubmitResult =
  | { status: "not_configured" }
  | { status: "success" }
  | { status: "error"; message: string };

export type LeadFormValues = {
  fullName: string;
  whatsapp: string;
  businessName: string;
  industry: string;
  need: string;
  hasWebsite: string;
  monthlyBudget: string;
};

export type LeadField = keyof LeadFormValues;

export type LeadFieldErrors = Partial<Record<LeadField, string>>;

export const emptyLeadForm: LeadFormValues = {
  fullName: "",
  whatsapp: "",
  businessName: "",
  industry: "",
  need: "",
  hasWebsite: "",
  monthlyBudget: "",
};
