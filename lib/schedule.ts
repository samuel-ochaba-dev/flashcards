// Spaced repetition: how long until a card comes back, based on how well you knew it.
export type Rating = "again" | "good" | "easy";

const DAY = 24 * 60; // minutes
const MAX = 365 * DAY;

// How soon "Again" brings a card back: 10 minutes. (Set to e.g. 5 to test reminders quickly.)
export const AGAIN_SECONDS = 10 * 60;

// Fired on window after a card is rated or given a reminder, so the due-card popup re-times itself at once.
export const SCHEDULED_EVENT = "flashcards:scheduled";
// Fired by "Review now": opens the due-card popup straight away.
export const REVIEW_EVENT = "flashcards:review";

// The interval to remember for the card (drives how far "Good"/"Easy" jump next time). "Again" resets it.
export function nextInterval(prevMinutes: number, rating: Rating): number {
  if (rating === "again") return 0;
  if (rating === "good") return prevMinutes < DAY ? DAY : Math.min(Math.round(prevMinutes * 2.5), MAX);
  return prevMinutes < DAY ? 3 * DAY : Math.min(Math.round(prevMinutes * 4), MAX);
}

// How long until the card is due again, in minutes (may be a fraction for "Again").
export function nextDelayMinutes(prevMinutes: number, rating: Rating): number {
  return rating === "again" ? AGAIN_SECONDS / 60 : nextInterval(prevMinutes, rating);
}

// 0.08 → "5s", 10 → "10m", 90 → "2h", 1440 → "1d", 50000 → "1mo"
export function formatInterval(minutes: number): string {
  if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))}s`;
  if (minutes < 60) return `${Math.round(minutes)}m`;
  if (minutes < DAY) return `${Math.round(minutes / 60)}h`;
  if (minutes < 30 * DAY) return `${Math.round(minutes / DAY)}d`;
  if (minutes < 365 * DAY) return `${Math.round(minutes / (30 * DAY))}mo`;
  return `${Math.round(minutes / (365 * DAY))}y`;
}

export function formatUntil(iso: string): string {
  return `in ${formatInterval((new Date(iso).getTime() - Date.now()) / 60000)}`;
}

// One-tap "remind me in…" choices shown under the rating buttons (minutes).
export const QUICK_REMINDERS = [30, 60, 4 * 60, 12 * 60] as const;
