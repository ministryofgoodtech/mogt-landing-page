"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { site } from "@/config/site";
import { captureAttribution } from "@/lib/attribution";
import {
  adsSelected,
  BUDGETS,
  emptyPlanForm,
  normalizeWhatsApp,
  SERVICES,
  toggleService,
  validatePlanStep,
  WEBSITE_STATUSES,
  type PlanField,
  type PlanFieldErrors,
  type PlanFormValues,
} from "@/lib/plan-lead";
import { savePlanStepOne, submitPlanLead } from "@/lib/submit-plan-lead";

const STEP_FIELDS: Record<1 | 2, PlanField[]> = {
  1: ["fullName", "whatsapp"],
  2: ["businessName", "services", "websiteStatus", "monthlyBudget"],
};

export function LeadModal() {
  const baseId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const fieldsRef = useRef<HTMLDivElement>(null);
  const fieldsScrollRef = useRef(0);
  const budgetToggleRef = useRef(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const scrollYRef = useRef(0);
  const restoreFrameRef = useRef(0);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [values, setValues] = useState<PlanFormValues>(emptyPlanForm);
  const [errors, setErrors] = useState<PlanFieldErrors>({});
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState("");
  const [savedUrl, setSavedUrl] = useState("");
  const [placement, setPlacement] = useState("landing-page");
  const [attribution, setAttribution] = useState<Record<string, string>>({});
  const [pageUrl, setPageUrl] = useState("/");

  const savedUrlRef = useRef("");
  const attemptIdRef = useRef<string | null>(null);
  const pendingRef = useRef(false);
  const valuesRef = useRef(values);
  const skipStepFocusRef = useRef(false);
  const close = useCallback(() => {
    setOpen(false);
    if (!savedUrlRef.current) return;
    savedUrlRef.current = "";
    attemptIdRef.current = null;
    setSavedUrl("");
    valuesRef.current = emptyPlanForm;
    setValues(emptyPlanForm);
    setErrors({});
    setStep(1);
    setFormError("");
  }, []);

  const openFrom = useCallback((trigger: HTMLElement | null, nextPlacement: string) => {
    scrollYRef.current = window.scrollY;
    triggerRef.current = trigger;
    setPlacement(nextPlacement);
    setAttribution(captureAttribution());
    setPageUrl(`${window.location.pathname}${window.location.search}`);
    setFormError("");
    setOpen(true);
    if (window.location.hash !== "#get-plan") {
      const url = new URL(window.location.href);
      url.hash = "get-plan";
      window.history.pushState(null, "", url);
    }
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const href = anchor.getAttribute("href");
      if (href !== "/#get-plan" && href !== "#get-plan") return;
      event.preventDefault();
      openFrom(anchor, anchor.dataset.planCta || "landing-page");
    };
    const onHash = () => {
      if (window.location.hash === "#get-plan") openFrom(null, "deep-link");
    };
    document.addEventListener("click", onClick);
    window.addEventListener("hashchange", onHash);
    const initialHash = window.setTimeout(() => {
      if (window.location.hash === "#get-plan") openFrom(null, "deep-link");
    }, 0);
    return () => {
      window.clearTimeout(initialHash);
      document.removeEventListener("click", onClick);
      window.removeEventListener("hashchange", onHash);
    };
  }, [openFrom]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    cancelAnimationFrame(restoreFrameRef.current);
    const scrollY = scrollYRef.current;
    if (!dialog.open) dialog.showModal();

    const { style } = document.body;
    const previous = { position: style.position, top: style.top, left: style.left, right: style.right, width: style.width };
    style.position = "fixed";
    style.top = `-${scrollY}px`;
    style.left = "0";
    style.right = "0";
    style.width = "100%";

    const viewport = window.visualViewport;
    const fitViewport = () => {
      if (!viewport) return;
      dialog.style.height = `${viewport.height}px`;
      dialog.style.top = `${viewport.offsetTop}px`;
    };
    fitViewport();
    viewport?.addEventListener("resize", fitViewport);
    viewport?.addEventListener("scroll", fitViewport);

    return () => {
      viewport?.removeEventListener("resize", fitViewport);
      viewport?.removeEventListener("scroll", fitViewport);
      dialog.style.height = "";
      dialog.style.top = "";
      if (dialog.open) dialog.close();
      style.position = previous.position;
      style.top = previous.top;
      style.left = previous.left;
      style.right = previous.right;
      style.width = previous.width;
      const root = document.documentElement;
      const previousBehavior = root.style.scrollBehavior;
      const restore = () => {
        root.style.scrollBehavior = "auto";
        window.scrollTo({ top: scrollY, left: 0, behavior: "auto" });
        root.style.scrollBehavior = previousBehavior;
      };
      restore();
      triggerRef.current?.focus({ preventScroll: true });
      restoreFrameRef.current = requestAnimationFrame(restore);
      if (window.location.hash === "#get-plan") {
        const url = new URL(window.location.href);
        url.hash = "";
        window.history.replaceState(null, "", url);
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.scrollTo({ top: 0, behavior: "auto" });
    fieldsRef.current?.scrollTo({ top: 0, behavior: "auto" });
    if (skipStepFocusRef.current) {
      skipStepFocusRef.current = false;
      return;
    }
    const field = step === 1 ? "fullName" : "businessName";
    document.getElementById(`${baseId}-${field}`)?.focus({ preventScroll: true });
  }, [baseId, open, step]);

  function commit(recipe: (prev: PlanFormValues) => PlanFormValues) {
    const next = recipe(valuesRef.current);
    valuesRef.current = next;
    setValues(next);
    if (Object.keys(errors).length > 0) setErrors(validatePlanStep(step, next));
  }

  function update<K extends keyof PlanFormValues>(key: K, value: PlanFormValues[K]) {
    if (key === "services" && fieldsRef.current) {
      const nextServices = value as PlanFormValues["services"];
      if (adsSelected(nextServices) !== adsSelected(valuesRef.current.services)) {
        fieldsScrollRef.current = fieldsRef.current.scrollTop;
        budgetToggleRef.current = true;
      }
    }
    commit((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "services" && !adsSelected(next.services)) next.monthlyBudget = "";
      if (key === "businessType" && value !== "other") next.businessTypeOther = "";
      return next;
    });
  }

  function focusField(field: PlanField) {
    document.getElementById(`${baseId}-${field}`)?.focus();
    document.getElementById(`${baseId}-${field}`)?.scrollIntoView({ block: "center" });
  }

  async function continueStep() {
    if (pendingRef.current) return;
    const nextErrors = validatePlanStep(1, valuesRef.current);
    setErrors(nextErrors);
    setFormError("");
    const first = STEP_FIELDS[1].find((field) => nextErrors[field]);
    if (first) {
      focusField(first);
      return;
    }
    pendingRef.current = true;
    setPending(true);
    attemptIdRef.current ??= crypto.randomUUID();
    let result: Awaited<ReturnType<typeof savePlanStepOne>>;
    try {
      result = await savePlanStepOne(valuesRef.current, {
        placement,
        pageUrl,
        attribution,
        attemptId: attemptIdRef.current,
      });
    } catch {
      pendingRef.current = false;
      setPending(false);
      setFormError("We couldn't save your details. Please try again.");
      return;
    }
    pendingRef.current = false;
    setPending(false);
    if (result.status === "invalid") {
      setErrors(result.errors);
      const invalid = STEP_FIELDS[1].find((field) => result.errors[field]);
      if (invalid) focusField(invalid);
      return;
    }
    if (result.status === "not_configured") {
      setFormError("This form is not connected yet, so your details were not saved.");
      return;
    }
    if (result.status !== "saved") {
      setFormError(result.message);
      return;
    }
    setStep(2);
  }

  async function submit() {
    if (pendingRef.current) return;
    const nextErrors = validatePlanStep(2, valuesRef.current);
    setErrors(nextErrors);
    setFormError("");
    const first = STEP_FIELDS[2].find((field) => nextErrors[field]);
    if (first) {
      focusField(first);
      return;
    }
    pendingRef.current = true;
    setPending(true);
    let result: Awaited<ReturnType<typeof submitPlanLead>>;
    try {
      result = await submitPlanLead(valuesRef.current, { placement, pageUrl, attribution });
    } catch {
      pendingRef.current = false;
      setPending(false);
      setFormError("We couldn't save your details. Please try again.");
      return;
    }
    pendingRef.current = false;
    setPending(false);
    if (result.status === "invalid") {
      setErrors(result.errors);
      const invalid = STEP_FIELDS[2].find((field) => result.errors[field]) ?? STEP_FIELDS[1].find((field) => result.errors[field]);
      if (invalid && STEP_FIELDS[1].includes(invalid)) {
        skipStepFocusRef.current = true;
        setStep(1);
        requestAnimationFrame(() => focusField(invalid));
        return;
      }
      if (invalid) focusField(invalid);
      return;
    }
    if (result.status === "not_configured") {
      setFormError("This form is not connected yet, so your details were not saved.");
      return;
    }
    if (result.status !== "success") {
      setFormError(result.message);
      return;
    }
    savedUrlRef.current = result.whatsappUrl;
    setSavedUrl(result.whatsappUrl);
    attemptIdRef.current = null;
    if (result.trackLead) trackCompletedLead(result.eventId);
    const popup = window.open(result.whatsappUrl, "_blank", "noopener,noreferrer");
    if (popup) popup.opener = null;
  }

  const showBudget = adsSelected(values.services);

  useLayoutEffect(() => {
    if (!budgetToggleRef.current) return;
    budgetToggleRef.current = false;
    const scroller = fieldsRef.current;
    if (!scroller) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pin = () => {
      const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const top = Math.min(fieldsScrollRef.current, max);
      if (!showBudget) {
        scroller.scrollTop = top;
        return;
      }
      const field = document.getElementById(`${baseId}-monthlyBudget`);
      if (!field) return;
      const extra = field.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom + 12;
      scroller.scrollTo({ top: extra > 1 ? top + extra : top, behavior: reduce ? "auto" : "smooth" });
    };
    pin();
    if (!showBudget || reduce) return;
    const timer = window.setTimeout(pin, 220);
    return () => window.clearTimeout(timer);
  }, [baseId, showBudget]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${baseId}-title`}
      className="fixed inset-0 z-[80] m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 backdrop:bg-[#01081A]/72"
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        close();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      {open ? (
        <div
          className="flex h-full items-end justify-center sm:items-center sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            ref={sheetRef}
            className={
              step === 2 && !savedUrl
                ? "flex max-h-[92%] min-h-0 w-full flex-col overflow-hidden rounded-t-[1.375rem] bg-white font-hero text-ink sm:max-h-[calc(100dvh-3rem)] sm:max-w-[32rem] sm:rounded-[1.375rem]"
                : "max-h-[92%] min-h-0 w-full overflow-y-auto overscroll-contain rounded-t-[1.375rem] bg-white px-5 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))] font-hero text-ink sm:max-h-[min(40rem,calc(100dvh-3rem))] sm:max-w-[32rem] sm:rounded-[1.375rem] sm:px-6 sm:pt-6"
            }
          >
            {step === 2 && !savedUrl ? null : (
              <>
                <button
                  type="button"
                  className="float-right -mt-1 grid size-11 place-items-center rounded-full text-2xl leading-none text-ink hover:bg-field"
                  aria-label="Close"
                  onClick={close}
                >
                  ×
                </button>
                <h2 id={`${baseId}-title`} className="mr-12 text-[1.75rem] leading-[1.1] font-black tracking-[-0.035em]">
                  Get Your Free Plan
                </h2>
                <p className="clear-both mt-2 text-[0.9375rem] leading-[1.45] font-normal text-muted">
                  {"Tell us about your business. We'll reach out on WhatsApp."}
                </p>
                {savedUrl ? null : <p className="mt-4 text-[0.8125rem] text-muted">Step {step} of 2</p>}
              </>
            )}

            {savedUrl ? (
              <div className="clear-both mt-5">
                <p className="text-[0.9375rem] leading-snug text-ink">{"Your details were saved. Continue on WhatsApp whenever you're ready."}</p>
                <a
                  href={savedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex min-h-[3.375rem] w-full items-center justify-center rounded-full bg-[#0A5CEB] px-5 text-xs font-semibold tracking-[0.08em] text-white uppercase hover:bg-[#0957DE]"
                >
                  Continue on WhatsApp →
                </a>
              </div>
            ) : (
              <form
                className={step === 2 ? "flex min-h-0 flex-1 flex-col" : "clear-both mt-5"}
                onSubmit={(event) => {
                  event.preventDefault();
                  if (step === 1) continueStep();
                  else void submit();
                }}
              >
                {step === 1 ? (
                  <div className="grid gap-4">
                    <Field id={`${baseId}-fullName`} label="Your name" error={errors.fullName}>
                      <input
                        id={`${baseId}-fullName`}
                        name="name"
                        autoComplete="name"
                        autoCapitalize="words"
                        value={values.fullName}
                        placeholder="Enter your full name"
                        aria-invalid={errors.fullName ? true : undefined}
                        aria-describedby={errors.fullName ? `${baseId}-fullName-error` : undefined}
                        className={inputClass(Boolean(errors.fullName))}
                        onChange={(event) => update("fullName", event.target.value)}
                        onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest" })}
                      />
                    </Field>
                    <Field id={`${baseId}-whatsapp`} label="WhatsApp number" error={errors.whatsapp}>
                      <div className={`mt-2 flex min-h-[3.25rem] overflow-hidden rounded-xl border bg-white ${errors.whatsapp ? "border-danger" : "border-line focus-within:border-[#0A5CEB]"}`}>
                        <span className="grid place-items-center bg-field px-3 text-base font-semibold text-muted">+91</span>
                        <input
                          id={`${baseId}-whatsapp`}
                          name="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          value={values.whatsapp}
                          placeholder="10-digit WhatsApp number"
                          aria-invalid={errors.whatsapp ? true : undefined}
                          aria-describedby={errors.whatsapp ? `${baseId}-whatsapp-error` : undefined}
                          className="min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none focus-visible:outline-none!"
                          onChange={(event) => update("whatsapp", normalizeWhatsApp(event.target.value).slice(0, 10))}
                          onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest" })}
                        />
                      </div>
                    </Field>
                  </div>
                ) : (
                  <>
                    <div className="shrink-0 px-5 pt-2 sm:px-6 sm:pt-3.5">
                      <div className="flex items-center justify-between">
                        <button type="button" className="inline-flex min-h-11 items-center text-sm font-semibold text-ink" onClick={() => setStep(1)}>
                          ← Back
                        </button>
                        <button
                          type="button"
                          className="grid size-11 place-items-center rounded-full text-2xl leading-none text-ink hover:bg-field"
                          aria-label="Close"
                          onClick={close}
                        >
                          ×
                        </button>
                      </div>
                      <h2 id={`${baseId}-title`} className="-mt-1 text-[1.625rem] leading-[1.15] font-black tracking-[-0.035em]">
                        Almost done.
                      </h2>
                      <p className="mt-1 text-[0.9375rem] leading-[1.35] text-muted">A few details so we can tailor your growth plan.</p>
                      <p className="mt-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-muted">STEP 2 OF 2</p>
                    </div>
                    <div ref={fieldsRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-2 sm:px-6">
                      <div className="grid gap-5">
                        <Field id={`${baseId}-businessName`} label="Business name" error={errors.businessName}>
                          <input
                            id={`${baseId}-businessName`}
                            name="organization"
                            autoComplete="organization"
                            autoCapitalize="words"
                            value={values.businessName}
                            placeholder="Your business name"
                            aria-invalid={errors.businessName ? true : undefined}
                            aria-describedby={errors.businessName ? `${baseId}-businessName-error` : undefined}
                            className={inputClass(Boolean(errors.businessName))}
                            onChange={(event) => update("businessName", event.target.value)}
                            onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest" })}
                          />
                        </Field>
                        <ChoiceGroup id={`${baseId}-services`} label="What do you need help with?" error={errors.services} hint="Select all that apply" hintId={`${baseId}-services-hint`}>
                          <div role="group" aria-labelledby={`${baseId}-services-label`} aria-describedby={`${baseId}-services-hint`} className="mt-2 grid grid-cols-2 gap-2">
                            {SERVICES.map((option) => (
                              <ServiceTile
                                key={option.value}
                                pressed={values.services.includes(option.value)}
                                onClick={() => update("services", toggleService(valuesRef.current.services, option.value))}
                              >
                                {option.label}
                              </ServiceTile>
                            ))}
                          </div>
                        </ChoiceGroup>
                        <ChoiceGroup id={`${baseId}-websiteStatus`} label="Do you have a website?" error={errors.websiteStatus}>
                          <div
                            role="radiogroup"
                            aria-labelledby={`${baseId}-websiteStatus-label`}
                            className="mt-2 grid gap-2"
                            onKeyDown={(event) => moveRadio(event, WEBSITE_STATUSES, values.websiteStatus, (value) => update("websiteStatus", value))}
                          >
                            {WEBSITE_STATUSES.map((option, index) => (
                              <RadioRow
                                key={option.value}
                                pressed={values.websiteStatus === option.value}
                                tabIndex={values.websiteStatus === option.value || (!values.websiteStatus && index === 0) ? 0 : -1}
                                onClick={() => update("websiteStatus", option.value)}
                              >
                                {option.label}
                              </RadioRow>
                            ))}
                          </div>
                        </ChoiceGroup>
                        <div className={`grid motion-safe:transition-[grid-template-rows,margin-top] motion-safe:duration-200 motion-safe:ease-out motion-reduce:transition-none ${showBudget ? "grid-rows-[1fr]" : "-mt-5 grid-rows-[0fr]"}`}>
                          <div className="min-h-0 overflow-hidden" inert={!showBudget}>
                            <Field id={`${baseId}-monthlyBudget`} label="What's your monthly ad budget?" error={errors.monthlyBudget} hint="Ad spend only, excluding management fees." hintId={`${baseId}-budget-hint`}>
                              <div className="relative mt-2">
                                <select
                                  id={`${baseId}-monthlyBudget`}
                                  value={values.monthlyBudget}
                                  aria-invalid={errors.monthlyBudget ? true : undefined}
                                  aria-describedby={`${baseId}-budget-hint${errors.monthlyBudget ? ` ${baseId}-monthlyBudget-error` : ""}`}
                                  className={`w-full min-h-11 appearance-none rounded-xl border bg-white px-3 pr-10 text-base text-ink outline-none focus:border-[#0A5CEB] ${errors.monthlyBudget ? "border-danger" : "border-line"}`}
                                  onChange={(event) => {
                                    const value = event.target.value;
                                    update("monthlyBudget", BUDGETS.some((option) => option.value === value) ? (value as PlanFormValues["monthlyBudget"]) : "");
                                  }}
                                  onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest" })}
                                >
                                  <option value="">Select a range</option>
                                  {BUDGETS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                                <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
                                  ▾
                                </span>
                              </div>
                            </Field>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
                <div className={step === 2 ? "shrink-0 border-t border-line bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6" : ""}>
                  {formError ? (
                    <p role="alert" className={step === 2 ? "mb-2 text-sm leading-snug text-danger" : "mt-4 text-sm leading-snug text-danger"}>
                      {formError}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={pending}
                    className={`${step === 2 ? "" : "mt-6 "}inline-flex min-h-[3.375rem] w-full items-center justify-center rounded-full bg-[#0A5CEB] px-5 text-xs font-semibold tracking-[0.08em] text-white uppercase hover:bg-[#0957DE] disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {pending ? "Sending" : step === 1 ? "Continue →" : "Submit & Open WhatsApp →"}
                  </button>
                  {step === 1 ? (
                    <p className="mt-2.5 text-center text-[0.75rem] leading-snug text-muted">
                      {"We'll use your details to contact you about your free plan, even if you don't finish the next step. "}
                      <a href={site.legal.privacyHref} target="_blank" rel="noopener noreferrer" className="underline">
                        {site.legal.privacyLabel}
                      </a>
                    </p>
                  ) : (
                    <p className="mt-2 text-center text-[0.75rem] leading-snug text-muted">Your contact details are already saved.</p>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

const reportedLeads = new Set<string>();

function trackCompletedLead(eventId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)) return;
  if (reportedLeads.has(eventId)) return;
  const send = () => {
    if (typeof window.fbq !== "function") return false;
    reportedLeads.add(eventId);
    window.fbq("track", "Lead", {}, { eventID: eventId });
    window.gtag?.("event", "generate_lead", { event_id: eventId });
    return true;
  };
  if (send()) return;
  const timer = window.setInterval(() => {
    if (send()) window.clearInterval(timer);
  }, 100);
  window.setTimeout(() => window.clearInterval(timer), 8000);
}

function inputClass(invalid: boolean): string {
  return `mt-2 w-full min-h-[3.25rem] rounded-xl border bg-white px-3 text-base text-ink outline-none focus-visible:outline-none! ${invalid ? "border-danger" : "border-line focus:border-[#0A5CEB]"}`;
}

function Field({
  id,
  label,
  error,
  hint,
  hintId,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  hintId?: string;
  children: ReactNode;
}) {
  return (
    <div className="scroll-mt-4">
      <label htmlFor={id} className="text-[0.9375rem] font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="mt-1 text-[0.75rem] leading-[1.4] text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceGroup({
  id,
  label,
  error,
  hint,
  hintId,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  hintId?: string;
  children: ReactNode;
}) {
  return (
    <fieldset id={id} tabIndex={-1} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : hintId} className="scroll-mt-4">
      <legend id={`${id}-label`} className="text-[0.9375rem] font-semibold">
        {label}
      </legend>
      {hint ? (
        <p id={hintId} className="mt-1 text-[0.75rem] leading-[1.4] text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function ServiceTile({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={pressed}
      className={`flex min-h-11 items-center gap-2 rounded-xl border px-2.5 text-left text-sm leading-tight font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A5CEB] ${pressed ? "border-[#0A5CEB] bg-[#EAF2FE] text-ink" : "border-line bg-white text-ink"}`}
      onClick={onClick}
    >
      <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded-[4px] border text-[0.625rem] leading-none ${pressed ? "border-[#0A5CEB] bg-[#0A5CEB] text-white" : "border-line bg-white"}`}>
        {pressed ? "✓" : ""}
      </span>
      <span className="min-w-0">{children}</span>
    </button>
  );
}

function RadioRow({
  pressed,
  tabIndex,
  onClick,
  children,
}: {
  pressed: boolean;
  tabIndex: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={pressed}
      tabIndex={tabIndex}
      className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-left text-sm leading-tight font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A5CEB] ${pressed ? "border-[#0A5CEB] bg-[#EAF2FE] text-ink" : "border-line bg-white text-ink"}`}
      onClick={onClick}
    >
      <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded-full border ${pressed ? "border-[#0A5CEB]" : "border-line"}`}>
        {pressed ? <span className="size-2 rounded-full bg-[#0A5CEB]" /> : null}
      </span>
      <span className="min-w-0">{children}</span>
    </button>
  );
}

function moveRadio<T extends string>(
  event: KeyboardEvent<HTMLDivElement>,
  options: readonly { value: T }[],
  current: T | "",
  onSelect: (value: T) => void,
) {
  const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
  const backward = event.key === "ArrowUp" || event.key === "ArrowLeft";
  if (!forward && !backward) return;
  event.preventDefault();
  const index = Math.max(0, options.findIndex((option) => option.value === current));
  const next = options[(index + (forward ? 1 : -1) + options.length) % options.length];
  if (!next) return;
  onSelect(next.value);
  const group = event.currentTarget;
  requestAnimationFrame(() => {
    group.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')?.focus();
  });
}
