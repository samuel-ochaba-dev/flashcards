// Spaced repetition: how long until a card comes back, based on how well you knew it.
export type Rating = "again" | "good" | "easy";

const DAY = 24 * 60; // minutes
const MAX = 365 * DAY;

export function nextInterval(prevMinutes: number, rating: Rating): number {
  if (rating === "again") return 10; // see it again in 10 minutes
  if (rating === "good") return prevMinutes < DAY ? DAY : Math.min(Math.round(prevMinutes * 2.5), MAX);
  return prevMinutes < DAY ? 3 * DAY : Math.min(Math.round(prevMinutes * 4), MAX);
}

// 10 → "10m", 90 → "2h", 1440 → "1d", 50000 → "1mo"
export function formatInterval(minutes: number): string {
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))}m`;
  if (minutes < DAY) return `${Math.round(minutes / 60)}h`;
  if (minutes < 30 * DAY) return `${Math.round(minutes / DAY)}d`;
  if (minutes < 365 * DAY) return `${Math.round(minutes / (30 * DAY))}mo`;
  return `${Math.round(minutes / (365 * DAY))}y`;
}

export function formatUntil(iso: string): string {
  return `in ${formatInterval((new Date(iso).getTime() - Date.now()) / 60000)}`;
}
