import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "crypto";

export const PLAN_COOKIE = "mogt_plan";
export const PLAN_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isSubmissionId(value: string): boolean {
  return UUID.test(value);
}

export function newSubmissionSecret(): string {
  return randomBytes(32).toString("base64url");
}

export function submissionSecretHash(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function submissionSecretMatches(secret: string, storedHash: string): boolean {
  const actual = createHash("sha256").update(secret).digest();
  const expected = Buffer.from(storedHash, "hex");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(actual, expected);
}

function boxKey(): Buffer {
  const material = process.env.NEON_AUTH_COOKIE_SECRET ?? "";
  if (material.length < 32) throw new Error("MISSING_BOX_KEY");
  return createHash("sha256").update(`mogt-plan-submission:${material}`).digest();
}

export function sealSubmissionSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", boxKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function openSubmissionSecret(box: string): string | null {
  try {
    const raw = Buffer.from(box, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", boxKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function packPlanCookie(submissionId: string, secret: string): string {
  return `${submissionId}.${secret}`;
}

export function unpackPlanCookie(value: string | undefined | null): { submissionId: string; secret: string } | null {
  if (!value) return null;
  const dot = value.indexOf(".");
  if (dot <= 0) return null;
  const submissionId = value.slice(0, dot);
  const secret = value.slice(dot + 1);
  if (!isSubmissionId(submissionId) || secret.length < 32) return null;
  return { submissionId, secret };
}
