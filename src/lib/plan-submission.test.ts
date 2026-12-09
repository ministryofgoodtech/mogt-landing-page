import assert from "node:assert/strict";
import test from "node:test";
import {
  isSubmissionId,
  newSubmissionSecret,
  openSubmissionSecret,
  packPlanCookie,
  sealSubmissionSecret,
  submissionSecretHash,
  submissionSecretMatches,
  unpackPlanCookie,
} from "./plan-submission.ts";

test("plan cookie round-trips without putting the secret in a query string", () => {
  process.env.NEON_AUTH_COOKIE_SECRET = "test-only-cookie-secret-with-32-characters";
  const submissionId = "6f1b5c3e-9a20-4d77-8c31-0b6e4a9d12f8";
  const secret = newSubmissionSecret();
  const packed = packPlanCookie(submissionId, secret);
  assert.equal(packed.includes("?"), false);
  assert.deepEqual(unpackPlanCookie(packed), { submissionId, secret });
  assert.equal(unpackPlanCookie("not-a-cookie"), null);
  assert.equal(unpackPlanCookie(`${"0".repeat(36)}.${secret}`), null);
});

test("stored secret can be reissued and a different secret does not match", () => {
  process.env.NEON_AUTH_COOKIE_SECRET = "test-only-cookie-secret-with-32-characters";
  const secret = newSubmissionSecret();
  const opened = openSubmissionSecret(sealSubmissionSecret(secret));
  assert.equal(opened, secret);
  assert.equal(submissionSecretMatches(secret, submissionSecretHash(secret)), true);
  assert.equal(submissionSecretMatches(newSubmissionSecret(), submissionSecretHash(secret)), false);
  assert.equal(openSubmissionSecret("tampered"), null);
  assert.equal(isSubmissionId("6f1b5c3e-9a20-4d77-8c31-0b6e4a9d12f8"), true);
});
