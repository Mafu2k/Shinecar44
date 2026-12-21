const DAY_MS = 86_400_000;

function toTime(iso: string): number | null {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : time;
}

export function isWithinWindow(startsAt: string | null, endsAt: string | null, now: Date): boolean {
  const current = now.getTime();
  if (startsAt !== null) {
    const start = toTime(startsAt);
    if (start === null || current < start) return false;
  }
  if (endsAt !== null) {
    const end = toTime(endsAt);
    if (end === null || current > end) return false;
  }
  return true;
}

export function daysLeft(endsAt: string | null, now: Date): number | null {
  if (endsAt === null) return null;
  const end = toTime(endsAt);
  if (end === null) return null;
  return Math.max(0, Math.floor((end - now.getTime()) / DAY_MS));
}
