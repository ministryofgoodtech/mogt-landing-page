import assert from "node:assert/strict";
import test from "node:test";
import { emptyPlanForm, parsePlanLead, toggleService, validatePlanStep, type PlanFormValues } from "./plan-lead.ts";

const context = { placement: "hero", pageUrl: "/", attribution: {} };

function stepTwo(overrides: Partial<PlanFormValues> = {}): PlanFormValues {
  return {
    ...emptyPlanForm,
    fullName: "QA Form",
    whatsapp: "9811100311",
    businessName: "QA Business",
    services: ["website"],
    websiteStatus: "none",
    ...overrides,
  };
}

test("step 2 does not require an industry", () => {
  const parsed = parsePlanLead(stepTwo(), context);
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.lead.businessType, "");
});

test("website and meta ads stay selected together and keep the budget", () => {
  const parsed = parsePlanLead(stepTwo({ services: ["website", "meta-ads"], monthlyBudget: "under-10000" }), context);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.lead.services, ["website", "meta-ads"]);
  assert.equal(parsed.lead.monthlyBudget, "under-10000");
});

test("a website-only enquiry drops a previously chosen budget", () => {
  const parsed = parsePlanLead(stepTwo({ services: ["website"], monthlyBudget: "20000-50000" }), context);
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.equal(parsed.lead.monthlyBudget, "");
});

test("not sure yet cannot sit beside another service", () => {
  assert.deepEqual(toggleService(["website", "google-ads"], "not-sure"), ["not-sure"]);
  assert.deepEqual(toggleService(["not-sure"], "website"), ["website"]);
  const errors = validatePlanStep(2, stepTwo({ services: ["not-sure"], monthlyBudget: "under-10000" }));
  assert.equal(errors.monthlyBudget, undefined);
  assert.equal(errors.businessType, undefined);
});

test("ads still require a budget and a website answer", () => {
  const errors = validatePlanStep(2, stepTwo({ services: ["google-ads"], websiteStatus: "", monthlyBudget: "" }));
  assert.equal(errors.websiteStatus, "Tell us whether you have a website.");
  assert.equal(errors.monthlyBudget, "Select a monthly ad budget.");
});
