"use client";

import Link from "next/link";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { hero, leadForm } from "@/config/content";
import { site } from "@/config/site";
import { captureAttribution } from "@/lib/attribution";
import type { LeadField, LeadFieldErrors, LeadFormValues, LeadSubmitResult } from "@/lib/lead";
import { emptyLeadForm } from "@/lib/lead";
import { submitLead } from "@/lib/submit-lead";
import { toE164WhatsApp, validateLead } from "@/lib/validate-lead";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SectionContainer } from "@/components/ui/SectionContainer";
import { SectionHeading } from "@/components/ui/SectionHeading";

const fieldOrder: LeadField[] = [
  "fullName",
  "whatsapp",
  "businessName",
  "industry",
  "need",
  "hasWebsite",
  "monthlyBudget",
];

const controlClass =
  "mt-3 w-full min-h-12 rounded-xl border border-ink/15 bg-field px-3 text-base text-ink outline-none";

function Field({
  id,
  label,
  required = false,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="eyebrow block">
        {label}
        {required ? <span aria-hidden="true"> *</span> : <span> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-base text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceField({
  id,
  name,
  label,
  value,
  error,
  onChange,
  options,
}: {
  id: string;
  name: LeadField;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className="scroll-mt-24"
    >
      <legend className="eyebrow">
        {label}
        <span aria-hidden="true"> *</span>
      </legend>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <label key={option.value} className="flex min-h-12 cursor-pointer items-center gap-3 text-base">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 appearance-none border border-line checked:bg-ink"
            />
            {option.label}
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-base text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function LeadFormSection() {
  const baseId = useId();
  const [values, setValues] = useState<LeadFormValues>(emptyLeadForm);
  const [errors, setErrors] = useState<LeadFieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<LeadSubmitResult | null>(null);

  function update(field: LeadField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (submitted) setErrors(validateLead(next));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setResult(null);
    const nextErrors = validateLead(values);
    setErrors(nextErrors);

    const firstInvalid = fieldOrder.find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(`${baseId}-${firstInvalid}`)?.focus();
      return;
    }

    setPending(true);
    const response = await submitLead({
      fullName: values.fullName.trim(),
      whatsapp: toE164WhatsApp(values.whatsapp),
      businessName: values.businessName.trim(),
      industry: values.industry.trim(),
      need: values.need,
      hasWebsite: values.hasWebsite,
      monthlyBudget: values.monthlyBudget,
      attribution: captureAttribution(),
      pagePath: window.location.pathname,
    });
    setPending(false);
    setResult(response);
  }

  const statusMessage =
    result?.status === "not_configured"
      ? process.env.NODE_ENV === "development"
        ? leadForm.notConfigured
        : leadForm.notConfiguredProduction
      : result?.status === "error"
        ? result.message
        : result?.status === "success"
          ? leadForm.success
          : "";

  const errorEntries = fieldOrder.flatMap((field) => {
    const message = errors[field];
    return message ? [{ field, message }] : [];
  });

  return (
    <SectionContainer id="get-plan" labelledBy="get-plan-heading">
      <div className="px-page py-14 text-center lg:py-24">
        <SectionHeading
          id="get-plan-heading"
          title={leadForm.headline}
          description={leadForm.supporting}
          accent="Enquiry"
          align="center"
        />
      </div>
      <form onSubmit={onSubmit} noValidate className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <div className="grid gap-8 px-page py-6 sm:py-8 lg:py-10">
          <p className="text-sm tracking-[0.08em] uppercase">{leadForm.requiredNote}</p>
          {errorEntries.length > 0 ? (
            <div role="alert" className="border border-line px-4 py-3">
              <p className="text-base font-semibold">{leadForm.errorSummary}</p>
              <ul className="mt-2 grid gap-1">
                {errorEntries.map((entry) => (
                  <li key={entry.field}>
                    <a href={`#${baseId}-${entry.field}`} className="text-base text-danger underline">
                      {entry.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id={`${baseId}-fullName`} label={leadForm.fields.fullName} required error={errors.fullName}>
              <input
                id={`${baseId}-fullName`}
                name="fullName"
                type="text"
                autoComplete="name"
                value={values.fullName}
                required
                aria-invalid={errors.fullName ? true : undefined}
                aria-describedby={errors.fullName ? `${baseId}-fullName-error` : undefined}
                placeholder={leadForm.placeholders.fullName}
                onChange={(event) => update("fullName", event.target.value)}
                className={controlClass}
              />
            </Field>
            <Field id={`${baseId}-whatsapp`} label={leadForm.fields.whatsapp} required error={errors.whatsapp}>
              <input
                id={`${baseId}-whatsapp`}
                name="whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={values.whatsapp}
                required
                aria-invalid={errors.whatsapp ? true : undefined}
                aria-describedby={errors.whatsapp ? `${baseId}-whatsapp-error` : undefined}
                placeholder={leadForm.placeholders.whatsapp}
                onChange={(event) => update("whatsapp", event.target.value)}
                className={controlClass}
              />
            </Field>
            <Field
              id={`${baseId}-businessName`}
              label={leadForm.fields.businessName}
              required
              error={errors.businessName}
            >
              <input
                id={`${baseId}-businessName`}
                name="businessName"
                type="text"
                autoComplete="organization"
                value={values.businessName}
                required
                aria-invalid={errors.businessName ? true : undefined}
                aria-describedby={errors.businessName ? `${baseId}-businessName-error` : undefined}
                placeholder={leadForm.placeholders.businessName}
                onChange={(event) => update("businessName", event.target.value)}
                className={controlClass}
              />
            </Field>
            <Field id={`${baseId}-industry`} label={leadForm.fields.industry}>
              <input
                id={`${baseId}-industry`}
                name="industry"
                type="text"
                value={values.industry}
                placeholder={leadForm.placeholders.industry}
                onChange={(event) => update("industry", event.target.value)}
                className={controlClass}
              />
            </Field>
          </div>
          <ChoiceField
            id={`${baseId}-need`}
            name="need"
            label={leadForm.fields.need}
            value={values.need}
            error={errors.need}
            onChange={(value) => update("need", value)}
            options={leadForm.needs}
          />
          <ChoiceField
            id={`${baseId}-hasWebsite`}
            name="hasWebsite"
            label={leadForm.fields.hasWebsite}
            value={values.hasWebsite}
            error={errors.hasWebsite}
            onChange={(value) => update("hasWebsite", value)}
            options={leadForm.website}
          />
          <ChoiceField
            id={`${baseId}-monthlyBudget`}
            name="monthlyBudget"
            label={leadForm.fields.monthlyBudget}
            value={values.monthlyBudget}
            error={errors.monthlyBudget}
            onChange={(value) => update("monthlyBudget", value)}
            options={leadForm.budgets}
          />
          <div>
            <PrimaryButton type="submit" disabled={pending} variant="solid">
              {pending ? leadForm.sending : site.cta.label}
            </PrimaryButton>
            {statusMessage ? (
              <p role="status" className="mt-4 border border-line px-4 py-3 text-base">
                {statusMessage}
              </p>
            ) : null}
          </div>
        </div>
        <aside className="flex flex-col justify-between gap-8 px-page py-6 sm:py-8 lg:py-10">
          <div>
            <p className="eyebrow">{leadForm.detailsLegend}</p>
            <p className="mt-4 text-base leading-relaxed">{site.cta.support}</p>
            <ul className="mt-6 grid gap-3">
              {hero.highlights.map((item) => (
                <li key={item} className="px-4 py-3 text-sm font-medium tracking-[0.08em] uppercase">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-base leading-relaxed">
            {leadForm.consent}{" "}
            <Link href={site.legal.privacyHref} className="underline underline-offset-4">
              {site.legal.privacyLabel}
            </Link>{"."}
          </p>
        </aside>
      </form>
    </SectionContainer>
  );
}
