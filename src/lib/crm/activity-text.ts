import { formatInr, qualityLabel, statusLabel } from "@/lib/crm/labels";
import { UNDO_NOTE } from "@/lib/crm/rules";
import { formatIst } from "@/lib/crm/time";

/*
 * The activity timeline in plain sentences. Pure: names and the clock format come in as arguments, so it can be tested.
 * `tone` drives the dot: "state" for changes to the lead's stage, owner, qualification or payment (ink dot),
 * "plain" for everything else (neutral dot), "quiet" for taps on Call and WhatsApp (small, grey line).
 */
export type ActivityInput = {
  activity_type: string;
  previous_value: string | null;
  new_value: string | null;
  note: string | null;
  actor_user_id: string | null;
};

export type ActivityLine = { text: string; detail: string | null; tone: "state" | "plain" | "quiet" };

const META_NOT_SENT: Record<string, string> = {
  unmatched: "no customer details to match",
  preview: "test site",
  disabled: "feedback is off",
  purchase_disabled: "disabled",
};

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function describeActivity(
  activity: ActivityInput,
  names: ReadonlyMap<string, string>,
  format: (iso: string) => string = (iso) => formatIst(iso),
): ActivityLine {
  const who = activity.actor_user_id ? names.get(activity.actor_user_id) ?? "A teammate" : "";
  const said = (text: string, tone: ActivityLine["tone"] = "plain", detail: string | null = null): ActivityLine => ({
    text: who ? `${who} ${text}` : capitalise(text),
    detail,
    tone,
  });
  const name = (value: string | null) => (value ? names.get(value) ?? "a teammate" : "nobody");
  const when = (value: string | null) => (value ? format(value.includes(" ") ? value.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00") : value) : "a later time");
  const rawNote = activity.note?.trim() || null;
  const undone = rawNote === UNDO_NOTE || rawNote === "Undo";
  const note = undone ? null : rawNote;
  const previous = activity.previous_value;
  const next = activity.new_value;

  // An undone stage change is not a new decision: say what it put back.
  if (undone && ["status_changed", "lead_reopened", "deal_won", "deal_lost"].includes(activity.activity_type)) {
    return said(`undid the stage change (back to ${next ? statusLabel(next) : "the earlier stage"})`, "state");
  }

  switch (activity.activity_type) {
    case "lead_submitted":
      return { text: "Enquiry received", detail: null, tone: "plain" };
    case "incomplete_enquiry_created":
      return { text: "Started the form (name and number only)", detail: null, tone: "plain" };
    case "enquiry_completed":
      return { text: "Finished the form", detail: null, tone: "plain" };
    case "status_changed":
      return said(`moved the stage from ${previous ? statusLabel(previous) : "New"} to ${next ? statusLabel(next) : "a new stage"}`, "state", note);
    case "lead_reopened":
      return said(`reopened the lead as ${next ? statusLabel(next) : "open"}`, "state", note);
    case "deal_won":
      return said("marked the deal Won", "state", note);
    case "deal_lost":
      return said("marked the deal Lost", "state", note);
    case "lead_claimed":
      return said("claimed this lead", "state");
    case "lead_assigned":
      return said(`assigned this lead to ${name(next)}`, "state");
    case "lead_reassigned":
      return next ? said(`reassigned this lead from ${name(previous)} to ${name(next)}`, "state", note) : said(`unassigned this lead (was ${name(previous)})`, "state", note);
    case "lead_released":
      return said(`released this lead to unclaimed enquiries (was ${name(previous)})`, "state", note);
    case "ownership_requested":
      return said(next === "release" ? "asked to release this lead" : "asked to hand this lead over", "plain", note);
    case "ownership_request_declined":
      return said(next === "release" ? "declined the request to release this lead" : "declined the request to hand this lead over", "plain", note);
    case "no_answer":
      return said("called: no answer", "plain", note);
    case "spoke_to_prospect":
      return said("spoke to the prospect", "plain", note);
    case "call_back_requested":
      return said("logged a call back request", "plain", note);
    case "contact_other":
      return said("logged a contact", "plain", note);
    case "whatsapp_opened":
      return said("opened WhatsApp", "quiet");
    case "dialler_opened":
      return said("opened the phone dialler", "quiet");
    case "note_added":
      return said("added a note", "plain", note);
    case "follow_up_scheduled":
      return note === "Completion undone" ? said(`reopened a follow-up due ${when(next)}`) : said(`scheduled a follow-up for ${when(next)}`, "plain", note);
    case "follow_up_completed":
      return said("completed a follow-up", "plain", note);
    case "follow_up_rescheduled":
      return said(`moved a follow-up from ${when(previous)} to ${when(next)}`, "plain", note);
    case "quality_changed":
      return said(`set quality to ${next ? qualityLabel(next) : "Unrated"} (was ${previous ? qualityLabel(previous) : "Unrated"})`);
    case "lead_qualified":
      return said("marked the lead as qualified", "state", note);
    case "qualification_cleared":
      return said("cleared the qualification", "state", note);
    case "qualification_restored":
      return said("restored the qualification (Meta already has the event)", "state", note);
    case "payment_recorded": {
      const amount = Number(next);
      return said(`recorded a payment of ${Number.isFinite(amount) ? formatInr(amount) : "an amount"}`, "state");
    }
    case "meta_event_queued":
      return { text: note === "QualifiedLead" ? "Qualification queued for Meta" : "Update queued for Meta", detail: null, tone: "plain" };
    case "meta_event_accepted":
      return { text: "Meta accepted the update", detail: null, tone: "plain" };
    case "meta_event_expired":
      return { text: "Meta wasn’t notified in time (expired)", detail: null, tone: "plain" };
    case "meta_event_rejected":
      if (note === "purchase_disabled") return { text: "Purchase event not sent (disabled)", detail: null, tone: "plain" };
      if (note === "preview_blocked") return { text: "Meta not notified (test site)", detail: null, tone: "plain" };
      return { text: "Meta did not accept the update", detail: null, tone: "plain" };
    case "meta_feedback_not_sent": {
      const reason = note ? META_NOT_SENT[note] : undefined;
      return { text: reason ? (note === "purchase_disabled" ? "Purchase event not sent (disabled)" : `Meta not notified (${reason})`) : "Meta not notified", detail: null, tone: "plain" };
    }
    default:
      return { text: capitalise(activity.activity_type.replaceAll("_", " ")), detail: note, tone: "plain" };
  }
}
