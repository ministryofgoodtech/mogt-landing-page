import type { Actor } from "@/lib/crm/rules";
import { CrmConflictError, CrmWriteError, query } from "@/lib/db/client";
import { buildCrmUserData, crmDeliveryAllowed, decidePayment, decideQualification, parseInrAmount, paymentReference, soldServices } from "@/lib/meta/crm";
import { describeActivity } from "@/lib/crm/activity-text";
import { openSubmissionSecret, submissionSecretHash } from "@/lib/plan-submission";

export type IngestInput = {
  submissionId: string;
  fullName: string;
  whatsapp: string;
  businessName: string;
  businessType: string;
  businessTypeOther: string;
  services: string[];
  websiteStatus: string;
  monthlyBudget: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  gclid: string;
  fbclid: string;
  pageUrl: string;
  placement: string;
};

export async function ingestPublicLead(input: IngestInput): Promise<{ reference: string }> {
  const rows = await query<{ reference: string }>(
    `with inserted as (
      insert into leads (
        submission_id, reference, full_name, whatsapp_number, business_name, business_type, business_type_other,
        selected_services, website_status, monthly_ad_budget, utm_source, utm_medium, utm_campaign, utm_content,
        utm_term, gclid, fbclid, landing_page_url, cta_source
      )
      values (
        $1::uuid,
        upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
        $2, $3, $4, $5, $6, $7::text[], $8, nullif($9, ''),
        nullif($10, ''), nullif($11, ''), nullif($12, ''), nullif($13, ''), nullif($14, ''),
        nullif($15, ''), nullif($16, ''), nullif($17, ''), nullif($18, '')
      )
      on conflict (submission_id) do nothing
      returning id, reference
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, new_value)
      select id, null, 'lead_submitted', 'new' from inserted
      returning lead_id
    )
    select reference from inserted
    union all
    select reference from leads
    where submission_id = $1::uuid and not exists (select 1 from inserted)`,
    [
      input.submissionId, input.fullName, input.whatsapp, input.businessName, input.businessType, input.businessTypeOther,
      input.services, input.websiteStatus, input.monthlyBudget, input.utmSource, input.utmMedium, input.utmCampaign,
      input.utmContent, input.utmTerm, input.gclid, input.fbclid, input.pageUrl, input.placement,
    ],
  );
  const reference = rows[0]?.reference;
  if (!reference) throw new CrmWriteError("We couldn't save your details. Please try again.");
  return { reference };
}

export type IncompleteLeadInput = {
  fullName: string;
  whatsapp: string;
  attemptId: string;
  secretHash: string;
  secretBox: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  gclid: string;
  fbclid: string;
  pageUrl: string;
  placement: string;
  proof: { submissionId: string; secret: string } | null;
};

export async function hasMatchingIncomplete(submissionId: string, secret: string): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `select id::text from leads
     where submission_id = $1::uuid
       and submission_secret_hash = $2
       and form_status = 'incomplete'`,
    [submissionId, submissionSecretHash(secret)],
  );
  return Boolean(rows[0]);
}

export async function updateIncompleteEnquiry(
  proof: { submissionId: string; secret: string },
  fullName: string,
  whatsapp: string,
): Promise<{ submissionId: string; secret: string } | null> {
  const rows = await query<{ submission_id: string }>(
    `update leads
     set full_name = $3, whatsapp_number = $4
     where submission_id = $1::uuid
       and submission_secret_hash = $2
       and form_status = 'incomplete'
     returning submission_id::text`,
    [proof.submissionId, submissionSecretHash(proof.secret), fullName, whatsapp],
  );
  const row = rows[0];
  if (!row) return null;
  return { submissionId: row.submission_id, secret: proof.secret };
}

export async function saveIncompleteEnquiry(input: IncompleteLeadInput): Promise<{ submissionId: string; secret: string }> {
  if (input.proof) {
    const updated = await query<{ submission_id: string }>(
      `update leads
       set full_name = $3, whatsapp_number = $4
       where submission_id = $1::uuid
         and submission_secret_hash = $2
         and form_status = 'incomplete'
       returning submission_id::text`,
      [input.proof.submissionId, submissionSecretHash(input.proof.secret), input.fullName, input.whatsapp],
    );
    if (updated[0]) return { submissionId: input.proof.submissionId, secret: input.proof.secret };
  }

  const rows = await query<{ submission_id: string; submission_secret_box: string }>(
    `with ins as (
      insert into leads (
        submission_id, reference, full_name, whatsapp_number,
        business_name, business_type, business_type_other, selected_services, website_status, monthly_ad_budget,
        form_status, submission_secret_hash, submission_secret_box, client_attempt_id, conversion_event_id,
        utm_source, utm_medium, utm_campaign, utm_content, utm_term, gclid, fbclid, landing_page_url, cta_source
      )
      values (
        gen_random_uuid(),
        upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
        $1, $2,
        null, null, '', '{}', null, null,
        'incomplete', $3, $4, $5::uuid, gen_random_uuid(),
        nullif($6, ''), nullif($7, ''), nullif($8, ''), nullif($9, ''), nullif($10, ''),
        nullif($11, ''), nullif($12, ''), nullif($13, ''), nullif($14, '')
      )
      on conflict (client_attempt_id) do nothing
      returning id, submission_id::text, submission_secret_box
    ),
    upd as (
      update leads
      set full_name = $1, whatsapp_number = $2
      where client_attempt_id = $5::uuid
        and form_status = 'incomplete'
        and not exists (select 1 from ins)
      returning id, submission_id::text, submission_secret_box
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type)
      select id, null, 'incomplete_enquiry_created' from ins
      returning lead_id
    )
    select submission_id, submission_secret_box from ins
    where (select count(*) from logged) >= 0
    union all
    select submission_id, submission_secret_box from upd
    where (select count(*) from logged) >= 0`,
    [
      input.fullName, input.whatsapp, input.secretHash, input.secretBox, input.attemptId,
      input.utmSource, input.utmMedium, input.utmCampaign, input.utmContent, input.utmTerm,
      input.gclid, input.fbclid, input.pageUrl, input.placement,
    ],
  );
  const row = rows[0];
  if (!row) throw new CrmWriteError("We couldn't save your details. Please try again.");
  const secret = openSubmissionSecret(row.submission_secret_box);
  if (!secret) throw new CrmWriteError("We couldn't save your details. Please try again.");
  return { submissionId: row.submission_id, secret };
}

export type CompleteLeadInput = {
  submissionId: string;
  secret: string;
  businessName: string;
  businessType: string;
  businessTypeOther: string;
  services: string[];
  websiteStatus: string;
  monthlyBudget: string;
  matchPayload: Record<string, unknown>;
};

export async function completeEnquiry(
  input: CompleteLeadInput,
): Promise<{ reference: string; eventId: string; trackLead: boolean }> {
  const rows = await query<{ reference: string | null; event_id: string | null; track_lead: boolean; found: boolean }>(
    `with matched as (
      select id, form_status::text as form_status, reference, conversion_event_id::text as event_id
      from leads
      where submission_id = $1::uuid
        and submission_secret_hash = $2
    ),
    updated as (
      update leads set
        business_name = $3,
        business_type = nullif($4, ''),
        business_type_other = $5,
        selected_services = $6::text[],
        website_status = $7,
        monthly_ad_budget = nullif($8, ''),
        form_status = 'complete',
        completed_at = coalesce(completed_at, now()),
        meta_fbp = coalesce(meta_fbp, nullif($9::jsonb #>> '{user_data,fbp}', '')),
        meta_fbc = coalesce(meta_fbc, nullif($9::jsonb #>> '{user_data,fbc}', ''))
      where id = (select id from matched where form_status = 'incomplete')
        and form_status = 'incomplete'
      returning id, reference, conversion_event_id::text as event_id, completed_at
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type)
      select id, null, 'enquiry_completed' from updated
      returning lead_id
    ),
    queued as (
      insert into meta_lead_events (lead_id, event_id, event_time, payload)
      select
        updated.id,
        updated.event_id::uuid,
        updated.completed_at,
        jsonb_set(
          jsonb_set($9::jsonb, '{event_time}', to_jsonb(floor(extract(epoch from updated.completed_at))::bigint)),
          '{event_id}',
          to_jsonb(updated.event_id)
        )
      from updated
      on conflict (event_id) do nothing
      returning event_id
    )
    select
      coalesce((select reference from updated), (select reference from matched)) as reference,
      coalesce((select event_id from updated), (select event_id from matched)) as event_id,
      exists (select 1 from updated) as track_lead,
      exists (select 1 from matched) as found
    where (select count(*) from logged) >= 0
      and (select count(*) from queued) >= 0`,
    [
      input.submissionId,
      submissionSecretHash(input.secret),
      input.businessName,
      input.businessType,
      input.businessTypeOther,
      input.services,
      input.websiteStatus,
      input.monthlyBudget,
      JSON.stringify(input.matchPayload),
    ],
  );
  const row = rows[0];
  if (!row?.found || !row.reference || !row.event_id) {
    throw new CrmWriteError("We couldn't save your details. Please try again.");
  }
  return { reference: row.reference, eventId: row.event_id, trackLead: Boolean(row.track_lead) };
}

/*
 * Ownership and versions
 * ----------------------
 * Every lead mutation takes an `actor` and runs the ownership predicate INSIDE the statement that writes
 * (`crm_can_edit(actor, assigned_to)`: the active owner, or an active person holding team.edit), so a reassignment that commits a moment earlier is honoured: Postgres
 * re-evaluates the UPDATE's WHERE against the newest row version after waiting on its lock. Writes that do not
 * update the lead row (notes, follow-ups) lock it with `for share` for the same reason.
 *
 * Field-overwriting mutations also carry the version the user saw (`updated_at` as text, microsecond precision;
 * never a JS Date, which truncates to milliseconds). On zero affected rows the same statement returns the
 * pre-write state of the lead, which tells "not found", "not permitted" and "version conflict" apart.
 */

export type { Actor };

type Diag = {
  found: string | null;
  owner: string | null;
  owner_name: string | null;
  current_version: string | null;
  was_owner: boolean | null;
  status: string | null;
  quality: string | null;
  qualified: boolean | null;
  paid: boolean | null;
  lost_reason: string | null;
  closed_at: string | null;
  deal_value: string | null;
  can_edit: boolean | null;
  access: string | null;
};

/** A CTE named `cur`: the lead as it was when the statement started, plus who owns it and whether the actor used to. */
function leadDiag(lead: string, actor: string): string {
  return `cur as (
      select ld.id, ld.assigned_to, ld.updated_at, ld.status::text as status, ld.lead_quality::text as quality,
        ld.qualified_at is not null as qualified, ld.revenue_received is not null as paid,
        ld.lost_reason, ld.closed_at::text as closed_at, ld.deal_value::text as deal_value, owner.name as owner_name,
        exists (
          select 1 from lead_activities a
          where a.lead_id = ld.id and a.activity_type = 'lead_reassigned' and a.previous_value = ${actor}::uuid::text
        ) as was_owner,
        public.crm_can_edit(${actor}::uuid, ld.assigned_to) as can_edit,
        (select public.crm_access_level(v.id, v.team_full, v.team_summary, v.pool, ld.assigned_to, ld.status) from public.crm_viewer(${actor}::uuid) v) as access
      from leads ld left join profiles owner on owner.id = ld.assigned_to
      where ld.id = ${lead}::uuid
    )`;
}

const DIAG_COLUMNS = `(select id::text from cur) as found,
      (select assigned_to::text from cur) as owner,
      (select owner_name from cur) as owner_name,
      (select updated_at::text from cur) as current_version,
      (select was_owner from cur) as was_owner,
      (select status from cur) as status,
      (select quality from cur) as quality,
      (select qualified from cur) as qualified,
      (select paid from cur) as paid,
      (select lost_reason from cur) as lost_reason,
      (select closed_at from cur) as closed_at,
      (select deal_value from cur) as deal_value,
      (select can_edit from cur) as can_edit,
      (select access from cur) as access`;

/**
 * Why the actor may not change this lead, or null when they may. The database decided `can_edit` and `access` in the same
 * statement. Someone who cannot see the lead at all is told it does not exist, exactly as for a missing id, so a refusal
 * never reveals who owns a lead or that it exists.
 */
function denial(diag: Pick<Diag, "found" | "owner" | "owner_name" | "was_owner" | "can_edit" | "access">, actor: Actor): CrmWriteError | null {
  void actor;
  if (!diag.found || !diag.access || diag.access === "none") return new CrmWriteError("Lead not found.");
  if (diag.can_edit) return null;
  if (!diag.owner) return new CrmWriteError("Claim this lead first to change it.");
  if (diag.was_owner) return new CrmWriteError("You no longer own this lead.");
  return new CrmWriteError(`Only ${diag.owner_name ?? "its owner"} can change this lead.`);
}

/**
 * The latest change made to a lead after the version the user was looking at, as a sentence. This is what tells a user
 * "Priya set quality to Hot" when the field they tried to change is unchanged but something else moved the version on.
 * Failure path only: one extra read, after the write was already refused.
 */
async function changedSince(leadId: string, expectedVersion: string): Promise<string | null> {
  try {
    const rows = await query<{ activity_type: string; previous_value: string | null; new_value: string | null; note: string | null; actor_user_id: string | null; actor_name: string | null }>(
      `select a.activity_type::text, a.previous_value, a.new_value, a.note, a.actor_user_id::text, p.name as actor_name
       from lead_activities a left join profiles p on p.id = a.actor_user_id
       where a.lead_id = $1::uuid and a.created_at > $2::timestamptz
         and a.activity_type not in ('whatsapp_opened', 'dialler_opened')
       order by a.created_at desc limit 1`,
      [leadId, expectedVersion],
    );
    const row = rows[0];
    if (!row) return null;
    const names = new Map<string, string>(row.actor_user_id ? [[row.actor_user_id, row.actor_name ?? "A teammate"]] : []);
    return describeActivity(row, names).text;
  } catch {
    return null;
  }
}

async function freshDiag(leadId: string, actorId: string): Promise<Diag> {
  const rows = await query<Diag>(`with ${leadDiag("$1", "$2")} select ${DIAG_COLUMNS}`, [leadId, actorId]);
  return rows[0];
}

/**
 * The write affected no rows. Decide why and throw. `describe` names the field in the conflict, what is saved
 * now and what the user tried to save.
 */
async function failLead(
  diag: Diag,
  actor: Actor,
  leadId: string,
  expectedVersion: string,
  describe: (state: Diag) => { field: string; current: string; attempted: string },
): Promise<never> {
  const denied = denial(diag, actor);
  if (denied) throw denied;
  let state = diag;
  if (diag.current_version === expectedVersion) {
    // The snapshot looks fine, so the lead changed between the snapshot and the write. Read it again.
    state = await freshDiag(leadId, actor.id);
    const deniedNow = denial(state, actor);
    if (deniedNow) throw deniedNow;
  }
  // `current` is read from the database row (the snapshot taken with the refused write, or a fresh read when the snapshot
  // looked unchanged), never from what the browser believed.
  throw new CrmConflictError("This lead was changed by someone else.", {
    ...describe(state),
    version: state.current_version ?? "",
    summary: await changedSince(leadId, expectedVersion),
  });
}

export type StatusSnapshot = { status: string; lostReason: string | null; closedAt: string | null; dealValue: number | null };

function snapshotOf(diag: Diag): StatusSnapshot {
  return {
    status: diag.status ?? "new",
    lostReason: diag.lost_reason,
    closedAt: diag.closed_at,
    dealValue: diag.deal_value == null ? null : Number(diag.deal_value),
  };
}

/**
 * Changes the sales stage. Returns the new version and the stage as it was, which is exactly what an Undo needs:
 * run this again with `status = previous.status`, `lostReason`/`closedAt` from `previous`, `restoreDealValue`
 * with `dealValue = previous.dealValue`, and the version returned here.
 */
export async function changeStatusRecord(input: {
  leadId: string;
  actor: Actor;
  status: string;
  note: string;
  dealValue: number | null;
  closedAt: string | null;
  lostReason: string;
  expectedVersion: string;
  restoreDealValue?: boolean;
  /** Undo uses this: a lead with a recorded payment is never moved back by an undo. */
  forbidPaid?: boolean;
}): Promise<{ version: string; previous: StatusSnapshot }> {
  const rows = await query<Diag & { new_version: string | null }>(
    `with ${leadDiag("$1", "$7")},
    updated as (
      update leads set
        status = $2::lead_status,
        deal_value = case when $2 = 'won' or $9::boolean then $3::numeric else deal_value end,
        lost_reason = case
          when $2 = 'lost' then nullif(btrim($4), '')
          when $2 not in ('won', 'lost') then null
          else lost_reason
        end,
        closed_at = case
          when $2 in ('won', 'lost') then coalesce($5::timestamptz, now())
          else null
        end
      where id = $1::uuid
        and public.crm_can_edit($8::uuid, assigned_to)
        and updated_at = $6::timestamptz
        and (not $11::boolean or revenue_received is null)
      returning id, updated_at::text as version
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, previous_value, new_value, note)
      select cur.id, $7::uuid,
        case
          when cur.status in ('won', 'lost') and $2 not in ('won', 'lost') then 'lead_reopened'::activity_type
          when $2 = 'won' then 'deal_won'::activity_type
          when $2 = 'lost' then 'deal_lost'::activity_type
          else 'status_changed'::activity_type
        end,
        cur.status, $2::text, nullif(btrim($10), '')
      from cur
      where exists (select 1 from updated)
      returning id
    )
    select ${DIAG_COLUMNS}, (select version from updated) as new_version`,
    [input.leadId, input.status, input.dealValue, input.lostReason, input.closedAt, input.expectedVersion, input.actor.id, input.actor.id, input.restoreDealValue === true, input.note, input.forbidPaid === true],
  );
  const row = rows[0];
  if (row?.new_version) return { version: row.new_version, previous: snapshotOf(row) };
  if (!row) throw new CrmWriteError("Lead not found.");
  const denied = denial(row, input.actor);
  if (denied) throw denied;
  if (input.forbidPaid && row.paid) throw new CrmWriteError("A recorded payment cannot be undone.");
  return failLead(row, input.actor, input.leadId, input.expectedVersion, (state) => ({ field: "status", current: state.status ?? "", attempted: input.status }));
}

export async function setQualityRecord(input: { leadId: string; quality: string; actor: Actor; expectedVersion: string }): Promise<{ version: string; previous: string }> {
  const rows = await query<Diag & { new_version: string | null }>(
    `with ${leadDiag("$1", "$4")},
    updated as (
      update leads set lead_quality = $2::lead_quality
      where id = $1::uuid
        and public.crm_can_edit($5::uuid, assigned_to)
        and updated_at = $3::timestamptz
      returning id, updated_at::text as version
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, previous_value, new_value)
      select id, $4::uuid, 'quality_changed', quality, $2::text from cur
      where exists (select 1 from updated)
      returning id
    )
    select ${DIAG_COLUMNS}, (select version from updated) as new_version`,
    [input.leadId, input.quality, input.expectedVersion, input.actor.id, input.actor.id],
  );
  const row = rows[0];
  if (row?.new_version) return { version: row.new_version, previous: row.quality ?? "unrated" };
  if (!row) throw new CrmWriteError("Lead not found.");
  return failLead(row, input.actor, input.leadId, input.expectedVersion, (state) => ({ field: "quality", current: state.quality ?? "", attempted: input.quality }));
}

/** Append-only: checks ownership, never conflicts. */
export async function addNoteRecord(leadId: string, note: string, actor: Actor): Promise<void> {
  const rows = await query<Diag & { logged: string | null }>(
    `with ${leadDiag("$1", "$2")},
    lead as materialized (
      select id from leads where id = $1::uuid and public.crm_can_edit($4::uuid, assigned_to) for share
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, note)
      select id, $2::uuid, 'note_added', $3 from lead
      returning id
    )
    select ${DIAG_COLUMNS}, (select id::text from logged) as logged`,
    [leadId, actor.id, note, actor.id],
  );
  const row = rows[0];
  if (row?.logged) return;
  const denied = row ? denial(row, actor) : new CrmWriteError("Lead not found.");
  throw denied ?? new CrmWriteError("That change could not be saved. Try again.");
}

/**
 * One outcome write: the call result, an optional stage change and an optional follow-up land together or not at all.
 * - "No answer" needs `dueAt` (checked here and again inside the statement).
 * - With `status`, the lead's version must match (`expectedVersion`); a mismatch writes nothing at all.
 * - Without `status` it is append-only: ownership is checked, the version is not.
 * - With `completeFollowUp` ("Log & done" from Follow-ups) the call and the completion of that follow-up land together:
 *   the follow-up row is locked and re-checked (pending, this lead, the version the user saw) inside the statement, so a
 *   stale or already-completed follow-up writes nothing at all.
 * - Approved product rule (final release review): logging a real call outcome also completes every pending follow-up on
 *   the lead that is due by the end of today (IST), i.e. due today or overdue. Future follow-ups stay open. This happens only
 *   when the call itself is written, in the same statement, so a refused write (permission, version, No answer without a
 *   time, a follow-up that cannot be created) completes nothing and the lead keeps its actionable follow-up. The row is
 *   re-read under the update, so a follow-up someone just moved to a later day is left alone. Opening the dialler does not
 *   go through here and never completes anything.
 * - The follow-up goes to the lead's owner (the actor when the lead is unassigned). Only someone holding team.edit may pick `assigneeId`.
 */
export async function logContactRecord(input: {
  leadId: string;
  actor: Actor;
  kind: string;
  note: string;
  dueAt: string | null;
  followUpNote: string;
  assigneeId?: string | null;
  status?: string | null;
  expectedVersion?: string | null;
  lostReason?: string;
  dealValue?: number | null;
  closedAt?: string | null;
  completeFollowUp?: { id: string; version: string } | null;
}): Promise<{ version: string; followUpId: string | null; followUpVersion: string | null; completedFollowUp: boolean; completedCount: number }> {
  if (input.kind === "no_answer" && !input.dueAt) throw new CrmWriteError("No answer needs a follow-up time.");
  const status = input.status ?? null;
  if (status && !input.expectedVersion) throw new CrmWriteError("This lead was changed by someone else.");
  const change = `($9::text is not null and $9::text <> status::text)`;
  const rows = await query<Diag & { new_version: string | null; follow_id: string | null; follow_version: string | null; assignee_ok: boolean; done_count: number; fu_status: string | null; fu_version: string | null; fu_lead: string | null }>(
    `with ${leadDiag("$1", "$2")},
    assignee as (
      select p.id from profiles p
      where p.is_active
        and p.id = case
          when public.crm_perm($3::uuid, 'team.edit') then coalesce($8::uuid, (select assigned_to from cur), $2::uuid)
          else coalesce((select assigned_to from cur), $2::uuid)
        end
    ),
    fu as materialized (
      select id, note from follow_ups
      where id = $14::uuid and lead_id = $1::uuid and status = 'pending' and updated_at = $15::timestamptz
      for update
    ),
    touched as (
      update leads set
        last_contacted_at = now(),
        reached_at = case when $4::text = 'spoke_to_prospect' then coalesce(reached_at, now()) else reached_at end,
        status = case when ${change} then $9::lead_status else status end,
        deal_value = case when ${change} and $9::text = 'won' then $12::numeric else deal_value end,
        lost_reason = case
          when not ${change} then lost_reason
          when $9::text = 'lost' then nullif(btrim($11), '')
          when $9::text not in ('won', 'lost') then null
          else lost_reason
        end,
        closed_at = case
          when not ${change} then closed_at
          when $9::text in ('won', 'lost') then coalesce($13::timestamptz, now())
          else null
        end
      where id = $1::uuid
        and public.crm_can_edit($3::uuid, assigned_to)
        and ($9::text is null or updated_at = $10::timestamptz)
        and ($4::text <> 'no_answer' or $6::timestamptz is not null)
        and ($6::timestamptz is null or exists (select 1 from assignee))
        and ($14::uuid is null or exists (select 1 from fu))
      returning id, updated_at::text as version
    ),
    done as (
      update follow_ups set status = 'completed', completed_at = now(), completed_by = $2::uuid
      where exists (select 1 from touched)
        and (
          id in (select id from fu)
          or (
            lead_id = $1::uuid
            and status = 'pending'
            and due_at < (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day') at time zone 'Asia/Kolkata'
          )
        )
      returning id, lead_id, note
    ),
    done_log as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, note)
      select lead_id, $2::uuid, 'follow_up_completed', nullif(note, '') from done
      returning id
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, note)
      select id, $2::uuid, $4::text::activity_type, nullif(btrim($5), '') from touched
      returning id
    ),
    stage_log as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, previous_value, new_value)
      select cur.id, $2::uuid,
        case
          when cur.status in ('won', 'lost') and $9::text not in ('won', 'lost') then 'lead_reopened'::activity_type
          when $9::text = 'won' then 'deal_won'::activity_type
          when $9::text = 'lost' then 'deal_lost'::activity_type
          else 'status_changed'::activity_type
        end,
        cur.status, $9::text
      from cur
      where exists (select 1 from touched) and $9::text is not null and $9::text <> cur.status
      returning id
    ),
    follow as (
      insert into follow_ups (lead_id, assigned_to, due_at, note)
      select $1::uuid, assignee.id, $6::timestamptz, left(btrim($7), 2000)
      from assignee
      where $6::timestamptz is not null and exists (select 1 from touched)
      returning id, updated_at::text as version
    ),
    follow_log as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, new_value, note)
      select $1::uuid, $2::uuid, 'follow_up_scheduled', $6::timestamptz::text, nullif(btrim($7), '')
      where exists (select 1 from follow)
      returning id
    )
    select ${DIAG_COLUMNS},
      (select version from touched) as new_version,
      (select id::text from follow) as follow_id,
      (select version from follow) as follow_version,
      exists (select 1 from assignee) as assignee_ok,
      (select count(*)::int from done) as done_count,
      (select status::text from follow_ups where id = $14::uuid) as fu_status,
      (select updated_at::text from follow_ups where id = $14::uuid) as fu_version,
      (select lead_id::text from follow_ups where id = $14::uuid) as fu_lead`,
    [
      input.leadId,
      input.actor.id,
      input.actor.id,
      input.kind,
      input.note,
      input.dueAt,
      input.followUpNote,
      input.assigneeId ?? null,
      status,
      input.expectedVersion ?? null,
      input.lostReason ?? "",
      input.dealValue ?? null,
      input.closedAt ?? null,
      input.completeFollowUp?.id ?? null,
      input.completeFollowUp?.version ?? null,
    ],
  );
  const row = rows[0];
  if (row?.new_version) {
    const completedCount = Number(row.done_count) || 0;
    return { version: row.new_version, followUpId: row.follow_id, followUpVersion: row.follow_version, completedFollowUp: completedCount > 0, completedCount };
  }
  if (!row) throw new CrmWriteError("Lead not found.");
  const denied = denial(row, input.actor);
  if (denied) throw denied;
  if (input.completeFollowUp) {
    if (!row.fu_status || row.fu_lead !== input.leadId) throw new CrmWriteError("This follow-up no longer exists.");
    if (row.fu_status !== "pending" || row.fu_version !== input.completeFollowUp.version) {
      throw new CrmConflictError("This follow-up was changed by someone else.", { field: "follow_up", current: row.fu_status, attempted: "completed", version: row.fu_version ?? "" });
    }
  }
  if (input.dueAt && !row.assignee_ok) throw new CrmWriteError("Choose an active teammate.");
  if (!status) throw new CrmWriteError("That change could not be saved. Try again.");
  return failLead(row, input.actor, input.leadId, input.expectedVersion ?? "", (state) => ({ field: "status", current: state.status ?? "", attempted: status }));
}

/** Records that Call or WhatsApp was opened. Silently skipped when the actor may not change the lead. */
export async function recordChannel(leadId: string, actor: Actor, channel: "phone" | "whatsapp"): Promise<void> {
  const kind = channel === "whatsapp" ? "whatsapp_opened" : "dialler_opened";
  await query(
    `with lead as materialized (
       select id from leads where id = $1::uuid and public.crm_can_edit($4::uuid, assigned_to) for share
     )
     insert into lead_activities (lead_id, actor_user_id, activity_type)
     select id, $2::uuid, $3::activity_type from lead`,
    [leadId, actor.id, kind, actor.id],
  );
}

/**
 * Append-only: ownership only. The follow-up goes to the lead's owner (the actor when unassigned);
 * only someone holding team.edit may choose another active teammate with `assigneeId`.
 */
export async function scheduleFollowUpRecord(input: {
  leadId: string;
  actor: Actor;
  assigneeId: string | null;
  dueAt: string;
  note: string;
}): Promise<{ followUpId: string; followUpVersion: string }> {
  const rows = await query<Diag & { created_id: string | null; created_version: string | null; assignee_ok: boolean }>(
    `with ${leadDiag("$1", "$2")},
    lead as materialized (
      select id, assigned_to from leads where id = $1::uuid and public.crm_can_edit($3::uuid, assigned_to) for share
    ),
    assignee as (
      select p.id from profiles p
      where p.is_active
        and p.id = case
          when public.crm_perm($3::uuid, 'team.edit') then coalesce($4::uuid, (select assigned_to from lead), $2::uuid)
          else coalesce((select assigned_to from lead), $2::uuid)
        end
    ),
    created as (
      insert into follow_ups (lead_id, assigned_to, due_at, note)
      select lead.id, assignee.id, $5::timestamptz, left(btrim($6), 2000)
      from lead, assignee
      returning id, lead_id, updated_at::text as version
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, new_value, note)
      select lead_id, $2::uuid, 'follow_up_scheduled', $5::timestamptz::text, nullif(btrim($6), '') from created
      returning id
    )
    select ${DIAG_COLUMNS},
      (select id::text from created) as created_id,
      (select version from created) as created_version,
      exists (select 1 from assignee) as assignee_ok`,
    [input.leadId, input.actor.id, input.actor.id, input.assigneeId, input.dueAt, input.note],
  );
  const row = rows[0];
  if (row?.created_id && row.created_version) return { followUpId: row.created_id, followUpVersion: row.created_version };
  if (!row) throw new CrmWriteError("Lead not found.");
  const denied = denial(row, input.actor);
  if (denied) throw denied;
  if (!row.assignee_ok) throw new CrmWriteError("Choose an active teammate.");
  throw new CrmWriteError("Choose a follow-up time.");
}

type FollowDiag = {
  found: string | null;
  lead_id: string | null;
  owner: string | null;
  owner_name: string | null;
  was_owner: boolean | null;
  status: string | null;
  due_at: string | null;
  note: string | null;
  current_version: string | null;
  can_edit: boolean | null;
  access: string | null;
};

function followDiag(followUp: string, actor: string): string {
  return `cur as (
      select f.id, f.lead_id, f.status::text as status, f.due_at::text as due_at, f.note, f.updated_at,
        l.assigned_to, owner.name as owner_name,
        exists (
          select 1 from lead_activities a
          where a.lead_id = f.lead_id and a.activity_type = 'lead_reassigned' and a.previous_value = ${actor}::uuid::text
        ) as was_owner,
        public.crm_can_edit(${actor}::uuid, l.assigned_to) as can_edit,
        (select public.crm_access_level(v.id, v.team_full, v.team_summary, v.pool, l.assigned_to, l.status) from public.crm_viewer(${actor}::uuid) v) as access
      from follow_ups f
      join leads l on l.id = f.lead_id
      left join profiles owner on owner.id = l.assigned_to
      where f.id = ${followUp}::uuid
    ),
    own as materialized (
      select l.id from leads l
      where l.id = (select lead_id from follow_ups where id = ${followUp}::uuid)
        and public.crm_can_edit($3::uuid, l.assigned_to)
      for share
    )`;
}

const FOLLOW_DIAG_COLUMNS = `(select id::text from cur) as found,
      (select lead_id::text from cur) as lead_id,
      (select assigned_to::text from cur) as owner,
      (select owner_name from cur) as owner_name,
      (select was_owner from cur) as was_owner,
      (select status from cur) as status,
      (select due_at from cur) as due_at,
      (select note from cur) as note,
      (select updated_at::text from cur) as current_version,
      (select can_edit from cur) as can_edit,
      (select access from cur) as access`;

async function failFollowUp(
  diag: FollowDiag | undefined,
  actor: Actor,
  describe: (state: FollowDiag) => { field: string; current: string; attempted: string },
): Promise<never> {
  if (!diag?.found) throw new CrmWriteError("This follow-up no longer exists.");
  const denied = denial({ found: diag.lead_id, owner: diag.owner, owner_name: diag.owner_name, was_owner: diag.was_owner, can_edit: diag.can_edit, access: diag.access }, actor);
  if (denied) throw denied.message === "Lead not found." ? new CrmWriteError("This follow-up no longer exists.") : denied;
  throw new CrmConflictError("This follow-up was changed by someone else.", { ...describe(diag), version: diag.current_version ?? "" });
}

/** Marks a pending follow-up done. Needs the follow-up's version and ownership of the lead. */
export async function completeFollowUpRecord(input: { followUpId: string; actor: Actor; expectedVersion: string }): Promise<{ followUpVersion: string }> {
  const rows = await query<FollowDiag & { new_version: string | null }>(
    `with ${followDiag("$1", "$2")},
    done as (
      update follow_ups
      set status = 'completed', completed_at = now(), completed_by = $2::uuid
      where id = $1::uuid and status = 'pending' and updated_at = $4::timestamptz and exists (select 1 from own)
      returning lead_id, note, updated_at::text as version
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, note)
      select lead_id, $2::uuid, 'follow_up_completed', nullif(note, '') from done
      returning id
    )
    select ${FOLLOW_DIAG_COLUMNS}, (select version from done) as new_version`,
    [input.followUpId, input.actor.id, input.actor.id, input.expectedVersion],
  );
  if (rows[0]?.new_version) return { followUpVersion: rows[0].new_version };
  return failFollowUp(rows[0], input.actor, (state) => ({ field: "follow_up", current: state.status ?? "", attempted: "completed" }));
}

/** Undo of Done: a completed follow-up goes back to pending. */
export async function reopenFollowUpRecord(input: { followUpId: string; actor: Actor; expectedVersion: string }): Promise<{ followUpVersion: string }> {
  const rows = await query<FollowDiag & { new_version: string | null }>(
    `with ${followDiag("$1", "$2")},
    reopened as (
      update follow_ups
      set status = 'pending', completed_at = null, completed_by = null
      where id = $1::uuid and status = 'completed' and updated_at = $4::timestamptz and exists (select 1 from own)
      returning lead_id, due_at, updated_at::text as version
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, new_value, note)
      select lead_id, $2::uuid, 'follow_up_scheduled', due_at::text, 'Completion undone' from reopened
      returning id
    )
    select ${FOLLOW_DIAG_COLUMNS}, (select version from reopened) as new_version`,
    [input.followUpId, input.actor.id, input.actor.id, input.expectedVersion],
  );
  if (rows[0]?.new_version) return { followUpVersion: rows[0].new_version };
  return failFollowUp(rows[0], input.actor, (state) => ({ field: "follow_up", current: state.status ?? "", attempted: "pending" }));
}

/**
 * Moves a pending follow-up. Returns the time and note it had, so Undo can move it back with
 * `exactNote: true` (an empty note then means "no note", instead of "keep the current one").
 */
export async function rescheduleFollowUpRecord(input: {
  followUpId: string;
  dueAt: string;
  note: string;
  exactNote?: boolean;
  actor: Actor;
  expectedVersion: string;
}): Promise<{ followUpVersion: string; previous: { dueAt: string; note: string } }> {
  const rows = await query<FollowDiag & { new_version: string | null }>(
    `with ${followDiag("$1", "$2")},
    moved as (
      update follow_ups
      set due_at = $5::timestamptz,
          note = case when $7::boolean then left(btrim($6), 2000) else left(btrim(coalesce(nullif($6, ''), note)), 2000) end
      where id = $1::uuid and status = 'pending' and updated_at = $4::timestamptz and exists (select 1 from own)
      returning id, lead_id, updated_at::text as version
    ),
    logged as (
      insert into lead_activities (lead_id, actor_user_id, activity_type, previous_value, new_value, note)
      select cur.lead_id, $2::uuid, 'follow_up_rescheduled', cur.due_at, $5::timestamptz::text, nullif(btrim($6), '')
      from cur
      where exists (select 1 from moved)
      returning id
    )
    select ${FOLLOW_DIAG_COLUMNS}, (select version from moved) as new_version`,
    [input.followUpId, input.actor.id, input.actor.id, input.expectedVersion, input.dueAt, input.note, input.exactNote === true],
  );
  const row = rows[0];
  if (row?.new_version) return { followUpVersion: row.new_version, previous: { dueAt: row.due_at ?? "", note: row.note ?? "" } };
  return failFollowUp(row, input.actor, (state) => ({ field: "due_at", current: state.status === "pending" ? state.due_at ?? "" : state.status ?? "", attempted: input.dueAt }));
}

type CrmSource = {
  id: string;
  form_status: string;
  submission_id: string;
  full_name: string;
  whatsapp_number: string;
  qualified_at: string | Date | null;
  fbclid: string | null;
  meta_fbp: string | null;
  meta_fbc: string | null;
  created_at: string | Date;
  revenue_received: string | number | null;
  payload_fbp: string | null;
  payload_fbc: string | null;
  qualified_event: string | null;
  feedback_enabled: boolean | null;
};

function present(value: unknown): boolean {
  return value !== null && value !== undefined;
}

function observedMs(value: string | Date): number | null {
  const time = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

async function loadCrmSource(leadId: string): Promise<CrmSource | null> {
  const rows = await query<CrmSource>(
    `select
       l.id::text,
       l.form_status::text,
       l.submission_id::text,
       l.full_name,
       l.whatsapp_number,
       l.qualified_at,
       l.fbclid,
       l.meta_fbp,
       l.meta_fbc,
       l.created_at,
       l.revenue_received,
       w.payload #>> '{user_data,fbp}' as payload_fbp,
       w.payload #>> '{user_data,fbc}' as payload_fbc,
       q.event_id::text as qualified_event,
       s.feedback_enabled
     from leads l
     left join lateral (
       select payload from meta_lead_events
       where lead_id = l.id and event_kind = 'website_lead'
       order by created_at asc
       limit 1
     ) w on true
     left join lateral (
       select event_id from meta_lead_events
       where lead_id = l.id and event_kind = 'crm_qualified'
       limit 1
     ) q on true
     left join crm_integration s on s.id = 1
     where l.id = $1::uuid`,
    [leadId],
  );
  return rows[0] ?? null;
}

function matchFor(row: CrmSource) {
  return buildCrmUserData({
    submissionId: row.submission_id,
    fullName: row.full_name,
    whatsapp: row.whatsapp_number,
    fbp: row.meta_fbp || row.payload_fbp,
    fbc: row.meta_fbc || row.payload_fbc,
    fbclid: row.fbclid,
    observedAtMs: observedMs(row.created_at),
  });
}

export async function qualifyLeadRecord(input: {
  leadId: string;
  actor: Actor;
  note: string;
  expectedVersion: string;
}): Promise<{ outcome: "missing" | "incomplete" | "noop" | "restore" | "saved" | "queued"; eventId: string | null; version: string | null }> {
  const { leadId, actor, note, expectedVersion } = input;
  // Permission first, so nothing about a lead the actor may not change (not even whether its form is complete) is revealed.
  const gate = await freshDiag(leadId, actor.id);
  const refused = gate ? denial(gate, actor) : new CrmWriteError("Lead not found.");
  if (refused) throw refused;
  const row = await loadCrmSource(leadId);
  if (!row) return { outcome: "missing", eventId: null, version: null };
  const userData = matchFor(row);
  const decision = decideQualification({
    formStatus: row.form_status,
    qualifiedNow: present(row.qualified_at),
    eventQueued: present(row.qualified_event),
    feedbackEnabled: row.feedback_enabled !== false,
    production: crmDeliveryAllowed(),
    hasMatch: userData !== null,
  });
  if (decision.type === "reject") return { outcome: "incomplete", eventId: null, version: null };
  if (decision.type === "noop") return { outcome: "noop", eventId: null, version: null };
  const mode = decision.type === "enqueue" ? "enqueue" : decision.type === "restore" ? "restore" : "save";
  const reason = decision.type === "save" ? decision.reason : "";
  const saved = await query<Diag & { updated: string | null; event_id: string | null; new_version: string | null }>(
    `with ${leadDiag("$1", "$2")},
     updated as (
       update leads set
         qualified_at = now(),
         first_qualified_at = coalesce(first_qualified_at, now()),
         qualified_by = $2::uuid,
         qualification_note = nullif(btrim($3), ''),
         qualification_revoked_at = null
       where id = $1::uuid
         and form_status = 'complete'
         and qualified_at is null
         and public.crm_can_edit($7::uuid, assigned_to)
         and updated_at = $8::timestamptz
       returning id, qualified_at, updated_at::text as version
     ),
     queued as (
       insert into meta_lead_events (lead_id, event_id, event_time, event_kind, payload)
       select
         updated.id,
         ids.event_id,
         updated.qualified_at,
         'crm_qualified',
         jsonb_build_object(
           'event_name', 'QualifiedLead',
           'event_time', floor(extract(epoch from updated.qualified_at))::bigint,
           'event_id', ids.event_id::text,
           'action_source', 'other',
           'user_data', $4::jsonb
         )
       from updated
       cross join lateral (select gen_random_uuid() as event_id) ids
       where $5 = 'enqueue'
       on conflict (lead_id, event_kind) where event_kind in ('crm_qualified', 'crm_purchase') do nothing
       returning event_id
     ),
     logged as (
       insert into lead_activities (lead_id, actor_user_id, activity_type, note)
       select id, $2::uuid,
         case when $5 = 'restore' then 'qualification_restored'::activity_type else 'lead_qualified'::activity_type end,
         nullif(btrim($3), '')
       from updated
       returning id
     ),
     meta_log as (
       insert into lead_activities (lead_id, actor_user_id, activity_type, new_value, note)
       select updated.id, null, 'meta_event_queued', queued.event_id::text, 'QualifiedLead'
       from updated
       join queued on true
       returning id
     ),
     skip_log as (
       insert into lead_activities (lead_id, actor_user_id, activity_type, note)
       select id, null, 'meta_feedback_not_sent', $6
       from updated
       where $5 = 'save'
       returning id
     )
     select ${DIAG_COLUMNS},
       (select id::text from updated) as updated,
       (select event_id::text from queued) as event_id,
       (select version from updated) as new_version`,
    [leadId, actor.id, note, JSON.stringify(userData ?? {}), mode, reason, actor.id, expectedVersion],
  );
  const result = saved[0];
  if (result?.updated) {
    if (mode === "restore") return { outcome: "restore", eventId: null, version: result.new_version };
    if (result.event_id) return { outcome: "queued", eventId: result.event_id, version: result.new_version };
    return { outcome: "saved", eventId: null, version: result.new_version };
  }
  if (!result) return { outcome: "missing", eventId: null, version: null };
  const denied = denial(result, actor);
  if (denied) throw denied;
  if (result.qualified) return { outcome: "noop", eventId: null, version: result.current_version };
  return failLead(result, actor, leadId, expectedVersion, (state) => ({
    field: "qualification",
    current: state.qualified ? "qualified" : "not qualified",
    attempted: "qualified",
  }));
}

export async function clearQualificationRecord(input: {
  leadId: string;
  actor: Actor;
  note: string;
  expectedVersion: string;
}): Promise<{ outcome: "missing" | "cleared"; version: string | null }> {
  const { leadId, actor, note, expectedVersion } = input;
  const rows = await query<Diag & { updated: string | null; new_version: string | null }>(
    `with ${leadDiag("$1", "$2")},
     updated as (
       update leads
       set qualified_at = null, qualification_revoked_at = now()
       where id = $1::uuid
         and qualified_at is not null
         and public.crm_can_edit($4::uuid, assigned_to)
         and updated_at = $5::timestamptz
       returning id, updated_at::text as version
     ),
     logged as (
       insert into lead_activities (lead_id, actor_user_id, activity_type, note)
       select id, $2::uuid, 'qualification_cleared', nullif(btrim($3), '')
       from updated
       returning id
     )
     select ${DIAG_COLUMNS}, (select id::text from updated) as updated, (select version from updated) as new_version`,
    [leadId, actor.id, note, actor.id, expectedVersion],
  );
  const row = rows[0];
  if (row?.updated) return { outcome: "cleared", version: row.new_version };
  if (!row?.found) throw new CrmWriteError("Lead not found.");
  const denied = denial(row, actor);
  if (denied) throw denied;
  if (!row.qualified) return { outcome: "missing", version: row.current_version };
  return failLead(row, actor, leadId, expectedVersion, (state) => ({
    field: "qualification",
    current: state.qualified ? "qualified" : "not qualified",
    attempted: "not qualified",
  }));
}

/**
 * Records money received and marks the lead Won. Payments are internal to the CRM: no Meta Purchase event is
 * queued and no "not sent" activity is logged.
 */
export async function recordPaymentRecord(input: {
  leadId: string;
  actor: Actor;
  expectedVersion: string;
  amountRaw: string;
  services: string[];
  referenceRaw: string;
  paidAt: string | null;
}): Promise<{ outcome: "missing" | "incomplete" | "recorded" | "amount" | "services" | "reference" | "date" | "saved"; version: string | null }> {
  const { actor, expectedVersion } = input;
  const gate = await freshDiag(input.leadId, actor.id);
  const refused = gate ? denial(gate, actor) : new CrmWriteError("Lead not found.");
  if (refused) throw refused;
  const row = await loadCrmSource(input.leadId);
  if (!row) return { outcome: "missing", version: null };
  const amount = parseInrAmount(input.amountRaw);
  const services = soldServices(input.services);
  const reference = paymentReference(input.referenceRaw);
  const paidAt = input.paidAt ? new Date(input.paidAt) : null;
  const userData = matchFor(row);
  const decision = decidePayment({
    formStatus: row.form_status,
    alreadyRecorded: present(row.revenue_received),
    amount,
    services,
    reference,
    paidAt,
    now: new Date(),
    feedbackEnabled: row.feedback_enabled !== false,
    production: crmDeliveryAllowed(),
    hasMatch: userData !== null,
  });
  if (decision.type === "reject") {
    return { outcome: decision.error, version: null };
  }
  if (amount === null || !services || !reference || !paidAt) return { outcome: "amount", version: null };
  const saved = await query<Diag & { updated: string | null; new_version: string | null }>(
    `with ${leadDiag("$1", "$6")},
     updated as (
       update leads set
         revenue_received = $2::numeric,
         revenue_currency = 'INR',
         services_sold = $3::text[],
         paid_at = $4::timestamptz,
         transaction_reference = $5,
         won_by = $6::uuid,
         status = 'won',
         closed_at = coalesce(closed_at, $4::timestamptz)
       where id = $1::uuid
         and form_status = 'complete'
         and revenue_received is null
         and public.crm_can_edit($7::uuid, assigned_to)
         and updated_at = $8::timestamptz
       returning id, updated_at::text as version
     ),
     logged as (
       insert into lead_activities (lead_id, actor_user_id, activity_type, new_value)
       select id, $6::uuid, 'payment_recorded', $2::text from updated
       returning id
     ),
     won_log as (
       insert into lead_activities (lead_id, actor_user_id, activity_type, previous_value, new_value)
       select updated.id, $6::uuid, 'deal_won', cur.status, 'won'
       from updated join cur on cur.id = updated.id
       where cur.status is distinct from 'won'
       returning id
     )
     select ${DIAG_COLUMNS}, (select id::text from updated) as updated, (select version from updated) as new_version`,
    [input.leadId, amount, services, paidAt.toISOString(), reference, actor.id, actor.id, expectedVersion],
  );
  const result = saved[0];
  if (result?.updated) return { outcome: "saved", version: result.new_version };
  if (!result?.found) return { outcome: "missing", version: null };
  const denied = denial(result, actor);
  if (denied) throw denied;
  if (result.paid) return { outcome: "recorded", version: null };
  return failLead(result, actor, input.leadId, expectedVersion, (state) => ({ field: "status", current: state.status ?? "", attempted: "won" }));
}

// Purchase events are disabled: only QualifiedLead rows are ever re-queued here.
export async function setCrmFeedbackRecord(enabled: boolean, actorId: string): Promise<string[]> {
  await query(
    `update crm_integration
     set feedback_enabled = $1, updated_at = now(), updated_by = $2::uuid
     where id = 1`,
    [enabled, actorId],
  );
  if (!enabled) return [];
  const rows = await query<{ event_id: string }>(
    `update meta_lead_events
     set next_attempt_at = now(), last_error = null
     where event_kind = 'crm_qualified'
       and status = 'pending'
       and last_error = 'feedback_paused'
       and event_time > now() - interval '7 days'
     returning event_id::text`,
    [],
  );
  return rows.map((row) => row.event_id);
}

export async function retryFailedCrmEventsRecord(): Promise<string[]> {
  const rows = await query<{ event_id: string }>(
    `update meta_lead_events
     set next_attempt_at = now(), last_error = null
     where event_kind = 'crm_qualified'
       and status = 'failed'
       and event_time > now() - interval '7 days'
     returning event_id::text`,
  );
  return rows.map((row) => row.event_id);
}
