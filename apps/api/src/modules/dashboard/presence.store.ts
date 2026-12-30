export interface PresencePingInput {
  session_id: string;
  user_id?: string;
  page?: string;
  city?: string;
}

interface PresenceEntry {
  sessionId: string;
  userId: string | null;
  page: string;
  city: string | null;
  lastSeenAt: number;
}

const ACTIVE_TTL_MS = 3 * 60 * 1000;
const PULSE_MINUTES = 12;

const activeSessions = new Map<string, PresenceEntry>();
const minuteBuckets = new Map<number, Set<string>>();

let currentDayIso = new Date().toISOString().slice(0, 10);
const todaySessions = new Set<string>();

function ensureCurrentDay(now: number): void {
  const dayIso = new Date(now).toISOString().slice(0, 10);
  if (dayIso !== currentDayIso) {
    currentDayIso = dayIso;
    todaySessions.clear();
  }
}

function pruneStale(now: number): void {
  for (const [sid, entry] of activeSessions.entries()) {
    if (now - entry.lastSeenAt > ACTIVE_TTL_MS) {
      activeSessions.delete(sid);
    }
  }
  const minBucketToKeep = Math.floor(now / 60_000) - (PULSE_MINUTES + 2);
  for (const bucketKey of minuteBuckets.keys()) {
    if (bucketKey < minBucketToKeep) {
      minuteBuckets.delete(bucketKey);
    }
  }
}

function normalizePage(rawPage?: string): string {
  const trimmed = (rawPage ?? '').trim().replace(/^\/+/, '');
  if (!trimmed) return 'index.html';
  return trimmed.slice(0, 64);
}

export function recordPresencePing(input: PresencePingInput): void {
  const sid = input.session_id.trim();
  if (!sid) return;
  const now = Date.now();
  ensureCurrentDay(now);
  pruneStale(now);

  activeSessions.set(sid, {
    sessionId: sid,
    userId: input.user_id?.trim() || null,
    page: normalizePage(input.page),
    city: input.city?.trim() || null,
    lastSeenAt: now
  });

  todaySessions.add(sid);

  const minuteKey = Math.floor(now / 60_000);
  let bucket = minuteBuckets.get(minuteKey);
  if (!bucket) {
    bucket = new Set<string>();
    minuteBuckets.set(minuteKey, bucket);
  }
  bucket.add(sid);
}

export function getRealtimePresenceSnapshot(): {
  online_now: number;
  logged_in_now: number;
  guest_now: number;
  sessions_today: number;
  top_pages: Array<{ page: string; count: number }>;
  pulse: Array<{ label: string; count: number }>;
} {
  const now = Date.now();
  ensureCurrentDay(now);
  pruneStale(now);

  let loggedInNow = 0;
  let guestNow = 0;
  const pageCounts = new Map<string, number>();

  for (const entry of activeSessions.values()) {
    if (entry.userId) {
      loggedInNow += 1;
    } else {
      guestNow += 1;
    }
    pageCounts.set(entry.page, (pageCounts.get(entry.page) ?? 0) + 1);
  }

  const topPages = Array.from(pageCounts.entries())
    .map(([page, count]) => ({ page, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const currentMinuteKey = Math.floor(now / 60_000);
  const pulse: Array<{ label: string; count: number }> = [];
  for (let i = PULSE_MINUTES - 1; i >= 0; i -= 1) {
    const key = currentMinuteKey - i;
    const dt = new Date(key * 60_000);
    const label = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
    pulse.push({
      label,
      count: minuteBuckets.get(key)?.size ?? 0
    });
  }

  return {
    online_now: activeSessions.size,
    logged_in_now: loggedInNow,
    guest_now: guestNow,
    sessions_today: todaySessions.size,
    top_pages: topPages,
    pulse
  };
}
