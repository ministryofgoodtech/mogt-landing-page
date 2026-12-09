"use server";

import type { LeadPayload, LeadSubmitResult } from "@/lib/lead";

/**
 * Isolated lead submission.
 * TODO: Set LEAD_ENDPOINT to the real backend URL before launch.
 * Fire Meta Pixel and Google Analytics lead events only after status === "success".
 * Do not log the payload. It contains personal data.
 */
export async function submitLead(input: LeadPayload): Promise<LeadSubmitResult> {
  const endpoint = process.env.LEAD_ENDPOINT;
  if (!endpoint) {
    return { status: "not_configured" };
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      return {
        status: "error",
        message: "We couldn't send your details. Please try again.",
      };
    }

    return { status: "success" };
  } catch {
    return {
      status: "error",
      message: "We couldn't send your details. Check your connection and try again.",
    };
  }
}
