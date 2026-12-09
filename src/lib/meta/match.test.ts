import assert from "node:assert/strict";
import test from "node:test";
import { buildLeadPayload, metaPhone, metaSendDecision, retryableMetaFailure, retryDelayMs, safeMetaError, safeMetaWarning, sha256, splitName } from "./match.ts";

test("phone and name hashes omit raw contact details", () => {
  assert.equal(metaPhone("+91 98111 00199"), "919811100199");
  assert.equal(metaPhone("000"), null);
  assert.deepEqual(splitName("Ada Lovelace"), { fn: "ada", ln: "lovelace" });
  assert.deepEqual(splitName("Priya"), { fn: "priya" });
  const payload = buildLeadPayload({
    fullName: "Ada Lovelace",
    whatsapp: "+919811100199",
    pagePath: "/?utm_source=meta",
    fbclid: "",
    ip: "203.0.113.8",
    userAgent: "TestBrowser/1.0",
    fbp: "fb.1.1710000000000.1234567890",
    fbc: null,
    proto: "https",
    host: "grow.ministryofgoodtech.com",
    observedAt: 1710000000000,
  });
  const encoded = JSON.stringify(payload);
  assert.equal(encoded.includes("9811100199"), false);
  assert.equal(encoded.includes("Ada"), false);
  assert.equal(encoded.includes("Lovelace"), false);
  assert.deepEqual(payload.user_data.ph, [sha256("919811100199")]);
  assert.deepEqual(payload.user_data.fn, [sha256("ada")]);
  assert.deepEqual(payload.user_data.ln, [sha256("lovelace")]);
  assert.equal(payload.user_data.fbp, "fb.1.1710000000000.1234567890");
  assert.equal("fbc" in payload.user_data, false);
  assert.equal(payload.event_source_url, "https://grow.ministryofgoodtech.com/?utm_source=meta");
});

test("a genuine click id builds fbc and missing values stay absent", () => {
  const payload = buildLeadPayload({
    fullName: "Priya",
    whatsapp: "+919811100199",
    pagePath: "/",
    fbclid: "IwAR0realClickId12345",
    ip: null,
    userAgent: null,
    fbp: "not-a-cookie",
    fbc: "fb.1.1710000000000.AbCdEfGhIjKlMn",
    proto: "https",
    host: "grow.ministryofgoodtech.com",
    observedAt: 1710000000000,
  });
  assert.equal("ln" in payload.user_data, false);
  assert.equal("fbp" in payload.user_data, false);
  assert.equal("client_ip_address" in payload.user_data, false);
  assert.equal(payload.user_data.fbc, "fb.1.1710000000000.AbCdEfGhIjKlMn");

  const constructed = buildLeadPayload({
    fullName: "Priya",
    whatsapp: "+919811100199",
    pagePath: "/",
    fbclid: "IwAR0realClickId12345",
    ip: "not-an-ip",
    userAgent: "",
    fbp: null,
    fbc: null,
    proto: "https",
    host: "grow.ministryofgoodtech.com",
    observedAt: 1710000001234,
  });
  assert.equal(constructed.user_data.fbc, "fb.1.1710000001234.IwAR0realClickId12345");
});

test("retry timing stays inside transient failures and errors stay redacted", () => {
  assert.equal(retryDelayMs(1), 60_000);
  assert.equal(retryDelayMs(6), 12 * 60 * 60_000);
  assert.equal(retryableMetaFailure(503, null), true);
  assert.equal(retryableMetaFailure(400, 100), false);
  const diagnostic = safeMetaError(400, JSON.stringify({
    error: { message: "bad phone 919811100199", code: 100, fbtrace_id: "AbC123trace" },
  }));
  assert.equal(diagnostic.code, 100);
  assert.equal(diagnostic.error.includes("919811100199"), false);
  assert.equal(diagnostic.error.includes("AbC123trace"), true);
  const warning = "test_event_code does not match an active session for action source other. Phone +91 98111 00199. Token EAABthisisalongsecrettokenvalue1234567890";
  const receipt = JSON.stringify({
    events_received: 1,
    messages: [warning],
    fbtrace_id: "Ac6TzKas04JVWYORlKVKawi",
  });
  const accepted = metaSendDecision(200, receipt);
  assert.equal(accepted.outcome, "sent");
  assert.equal(accepted.detail?.includes("98111"), false);
  assert.equal(accepted.detail?.includes("EAABthisisalongsecrettokenvalue1234567890"), false);
  assert.equal(accepted.detail?.includes("trace_Ac6TzKas04JVWYORlKVKawi"), true);
  assert.equal(safeMetaWarning(JSON.stringify({ events_received: 1, messages: [] })), null);
  assert.equal(metaSendDecision(200, JSON.stringify({ events_received: 0, messages: ["ignored"] })).outcome, "rejected");
  assert.equal(metaSendDecision(503, JSON.stringify({ error: { code: 1, message: "temporary" } })).outcome, "retry");
  assert.equal(metaSendDecision(400, JSON.stringify({ error: { code: 100, message: "bad" } })).outcome, "rejected");
});
