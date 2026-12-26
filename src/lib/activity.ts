// The activity heatmap: 12 weeks, Monday to Sunday, ending with the current week.
// Used at build time and again in the browser, so "today" is always right.
export const WEEKS = 12;

export interface Day {
  date: string; // 2026-01-31
  count: number;
  level: 0 | 1 | 2 | 3;
  future: boolean;
}

const DAY_MS = 86_400_000;

/** The local calendar date as 2026-01-31. */
export function localDate(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function buildDays(today: string, counts: Record<string, number>): Day[] {
  const now = Date.parse(today); // midnight UTC, so adding days is safe across clock changes
  const weekday = (new Date(now).getUTCDay() + 6) % 7; // Monday is 0
  const start = now - (weekday + (WEEKS - 1) * 7) * DAY_MS;
  return Array.from({ length: WEEKS * 7 }, (_, i) => {
    const date = new Date(start + i * DAY_MS).toISOString().slice(0, 10);
    const count = counts[date] ?? 0;
    return { date, count, level: Math.min(count, 3) as Day["level"], future: date > today };
  });
}

export function describeDay({ date, count }: Day): string {
  const label = new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return `${label}: ${count === 0 ? "no entries" : count === 1 ? "1 entry" : `${count} entries`}`;
}

export function describeTotal(days: Day[]): string {
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const active = days.filter((day) => day.count > 0).length;
  if (total === 0) return "No log entries in the last 12 weeks";
  return `${total} ${total === 1 ? "entry" : "entries"} on ${active} ${active === 1 ? "day" : "days"} in 12 weeks`;
}
