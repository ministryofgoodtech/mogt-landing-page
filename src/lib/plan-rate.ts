const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

export function planRateLimited(key: string, max: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}
