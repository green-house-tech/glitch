export const RATE_LIMIT_WINDOW_MS = 30 * 60 * 1000;
export const RESUBMIT_KEY_TTL_MS = 24 * 60 * 60 * 1000;

const ipSuccessAt = new Map<string, number>();
const resubmitIssues = new Map<
  string,
  { issueUrl: string; createdAt: number }
>();

export function resetSubmitStore() {
  ipSuccessAt.clear();
  resubmitIssues.clear();
}

function pruneExpired(now: number) {
  for (const [ip, at] of ipSuccessAt) {
    if (now - at >= RATE_LIMIT_WINDOW_MS) ipSuccessAt.delete(ip);
  }
  for (const [key, entry] of resubmitIssues) {
    if (now - entry.createdAt >= RESUBMIT_KEY_TTL_MS) {
      resubmitIssues.delete(key);
    }
  }
}

export function isIpLimited(ip: string, now: number) {
  pruneExpired(now);
  const last = ipSuccessAt.get(ip);
  return last !== undefined && now - last < RATE_LIMIT_WINDOW_MS;
}

export function recordIpSuccess(ip: string, now: number) {
  ipSuccessAt.set(ip, now);
}

export function getIssueForKey(key: string, now: number) {
  pruneExpired(now);
  return resubmitIssues.get(key)?.issueUrl ?? null;
}

export function recordIssueForKey(key: string, issueUrl: string, now: number) {
  resubmitIssues.set(key, { issueUrl, createdAt: now });
}
