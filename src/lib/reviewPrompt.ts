/**
 * When the app asks, once, whether the person would rate it. The stores' own sheet is used (no screen of the
 * app's), it is asked a single time and never again, only after a save, and only once the app has been useful
 * for a while. Pure: the rule. The sheet itself is `src/lib/storeReview.ts`.
 */
import { daysBetween } from './dates';

/** Entries logged before the question: someone trying the app for a day is not asked. */
export const REVIEW_AFTER_ENTRIES = 25;
/** Days since the first entry. */
export const REVIEW_AFTER_DAYS = 14;

export interface ReviewInput {
  /** How many entries exist. */
  entries: number;
  /** The day of the earliest entry, or null with none. */
  firstEntryDay: string | null;
  /** The day the sheet was asked for, or null. Once set, it is never asked again. */
  askedOn: string | null;
  today: string;
  /** The free month is over and nothing was bought: adding is stopped, and that is no moment to ask. */
  trialEnded: boolean;
}

export function shouldAskForReview({ entries, firstEntryDay, askedOn, today, trialEnded }: ReviewInput): boolean {
  if (askedOn || trialEnded) return false;
  if (entries < REVIEW_AFTER_ENTRIES || !firstEntryDay) return false;
  // A first entry dated ahead of today (a clock that was wrong, or a future-dated entry) counts as no time at all.
  return daysBetween(firstEntryDay, today) >= REVIEW_AFTER_DAYS;
}
