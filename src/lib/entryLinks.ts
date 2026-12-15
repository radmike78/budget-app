/**
 * Links that open the app on its entry bar: `<scheme>://speak` starts listening, `<scheme>://add` puts the
 * cursor in the bar, and `<scheme>://add?text=coffee 4` hands over a sentence. They are what the app icon's
 * quick actions and the Android widget open, and what a Shortcut ("Open URL") or any other app can open.
 *
 * Anything on the phone can open a link, so its words are not the person's own. The rules here are what keep
 * that safe: the text is cleaned like typed text, and it is only ever *submitted* when the result ends on a
 * card the person must still confirm, or is a question (which changes nothing). A sentence that would act at
 * once, a correction ("delete that") or a command ("switch to spanish", "pause netflix"), is left in the bar
 * unsent, for the person to send or not. Pure.
 */
import { cleanEntry } from './validate';

export type EntryLink = { action: 'speak' } | { action: 'add'; text: string };

/** One value from the link's parameters, as the router hands it over (a string, a list, or nothing). */
function first(v: unknown): string {
  const one = Array.isArray(v) ? v[0] : v;
  return typeof one === 'string' ? one : '';
}

/** Reads the parameters Today was opened with. Null when they are not a link of ours. */
export function entryLinkFrom(params: Record<string, unknown>): EntryLink | null {
  const action = first(params.link);
  if (action === 'speak') return { action: 'speak' };
  if (action === 'add') return { action: 'add', text: cleanEntry(first(params.text)) };
  return null;
}

/** The parser kinds that may be submitted straight from a link: each ends on a card to confirm, or only answers. */
const OPENS_A_CARD = new Set(['transaction', 'goal', 'contribution', 'reminder', 'plan', 'unknown', 'question']);

/** Whether a sentence from a link may be submitted, given what the parser made of it. */
export function mayRunFromLink(kinds: readonly string[]): boolean {
  return kinds.length > 0 && kinds.every((k) => OPENS_A_CARD.has(k));
}
