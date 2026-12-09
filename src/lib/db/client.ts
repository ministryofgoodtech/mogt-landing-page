import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;

let cached: { url: string; sql: Sql } | null = null;

export function databaseUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  return url ? url : null;
}

export function getSql(): Sql | null {
  const url = databaseUrl();
  if (!url) return null;
  if (!cached || cached.url !== url) cached = { url, sql: neon(url) };
  return cached.sql;
}

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const db = getSql();
  if (!db) throw new Error("UNAVAILABLE");
  const rows = await db.query(text, params);
  return rows as T[];
}

export class CrmWriteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CrmWriteError";
  }
}

/**
 * A write was refused because the record changed after the user loaded it. Nothing was written.
 * `current` is what is saved now, `attempted` is what the user tried to save, and `version` is the
 * record's current version, so a retry can run against it (the server rechecks permission and version again).
 */
export class CrmConflictError extends CrmWriteError {
  field: string;
  current: string;
  attempted: string;
  version: string;
  /** What changed since the user loaded the record, in a sentence ("Asha set quality to Hot"), when it can be told. */
  summary: string | null;

  constructor(message: string, detail: { field: string; current: string; attempted: string; version: string; summary?: string | null }) {
    super(message);
    this.name = "CrmConflictError";
    this.field = detail.field;
    this.current = detail.current;
    this.attempted = detail.attempted;
    this.version = detail.version;
    this.summary = detail.summary ?? null;
  }
}
