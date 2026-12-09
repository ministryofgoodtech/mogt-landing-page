# MOGT landing page

The public landing page for MOGT (Ministry of Good Tech), a Mumbai agency that builds conversion-focused websites and runs Google & Meta Ads for small and medium businesses.

The page has one job: get a visitor to request a free growth plan. The request is a two-step form that ends on WhatsApp.

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript. Enquiries are saved to Postgres (Neon) and reported to Meta (Pixel + Conversions API).

```bash
npm install
npm run dev
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Where things are

| What | Where |
|---|---|
| Page composition | `src/app/(site)/page.tsx` |
| Shared layout (header, footer, sticky CTA, form modal, Meta Pixel) | `src/app/(site)/layout.tsx` |
| Sections | `src/components/sections/` |
| Copy | `src/config/content.ts` |
| Brand, contact, SEO, portfolio | `src/config/site.ts` |
| Growth-plan form (two steps) | `src/components/lead/LeadModal.tsx` |
| Form validation and options | `src/lib/plan-lead.ts` |
| Form server action | `src/lib/submit-plan-lead.ts` |
| Styles and design tokens | `src/app/globals.css` |

Live page order: Hero → Selected Work → Results → Growth Plan → FAQ.
`ProblemSection`, `GrowthSystemSection`, `ProcessSection` and `LeadFormSection` are earlier sections that are no longer on the page.

## The form

Any link to `#get-plan` opens the form.

1. Name and WhatsApp number. Saved straight away as an incomplete enquiry.
2. Business name, services, website status and, when ads are chosen, a monthly ad budget. Completes the enquiry, sends one Meta `Lead` event (browser and server share an event ID), and opens WhatsApp with a prefilled message.

UTM parameters, `fbclid` and `gclid` are stored with each enquiry.

## About this repository

This is a public copy of the landing page taken from MOGT's private application, which also contains an internal sales CRM. The CRM is not included. The form's server code still writes to the CRM's database tables, so a few small helper modules under `src/lib/crm`, `src/lib/db` and `src/lib/meta` are included for the form to build. The database schema is not included.

Environment variables are listed in `.env.example`. Without `DATABASE_URL` the page runs and the form reports that it is not connected.
