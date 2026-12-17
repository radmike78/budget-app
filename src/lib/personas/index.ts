/**
 * The voice that talks back after an entry. Pure: no React Native.
 *
 * Rules, in order, and all of them are tested:
 * - Plain says nothing. The other voices add exactly one line after a save.
 * - A language speaks only when its lines were written for it (`PERSONA_PACKS`); any other gets nothing.
 * - Necessities are never joked about: rent, bills, groceries, health, childcare,
 *   debt and the like get no line at all, whatever the voice or attitude.
 * - Past a category plan or past the overall plan there is no line either: the
 *   plain sentence already says what happened, and a joke there is shame.
 * - Big amounts are talked to gently: at or above BIG_AMOUNT the attitude drops to nice.
 * - Categories the app cannot judge (transport, custom ones) never get spicy.
 * - A line that was said recently is not said again while others are available.
 */
import type { Attitude, TxType, Voice } from '@/types';
import { NECESSITY_WORDS } from '@/lib/tiers';
import type { Flavor, LineSet, Situation } from './lines.en';
import { PERSONA_PACKS } from './packs';
import { PERSONA_WORDS } from './words';

export type { Flavor, Situation } from './lines.en';

/** Default category ids that are never material for a joke. */
export const PROTECTED_CATEGORIES = new Set(['rent', 'utilities', 'groceries', 'health', 'debt', 'savings', 'other_expense']);
/** Default category ids the voices may tease at full strength. */
export const TEASABLE_CATEGORIES = new Set(['dining', 'entertainment', 'shopping', 'subscriptions']);
/** At or above this amount the attitude is always nice. In dollars, euros, pounds and money of about that size. */
export const BIG_AMOUNT = 500;
/**
 * How many units of a currency are about one dollar's worth, in round steps: 500 yen is a snack and 500 won a
 * sweet, so "a big amount" is 50,000 yen or 500,000 won. Rough on purpose; it only decides when to be gentle.
 */
const AMOUNT_SCALE: Record<string, number> = { JPY: 100, KRW: 1000, INR: 50, CNY: 5, SEK: 10, NOK: 10, DKK: 5, PLN: 4, BRL: 5, MXN: 20, ARS: 1000, COP: 4000, CLP: 1000, ZAR: 20, HKD: 8, TWD: 30, PHP: 50 };
export function amountScale(currency: string | null | undefined): number {
  return currency && Object.hasOwn(AMOUNT_SCALE, currency) ? AMOUNT_SCALE[currency] : 1;
}
/** How many recent lines are avoided when picking the next one (kept across launches). */
export const RECENT_WINDOW = 24;

/** Whether the voices have lines in this app language. Screens offer them only then. */
export function personasAvailable(language: string): boolean {
  return Object.hasOwn(PERSONA_PACKS, language) && Object.hasOwn(PERSONA_WORDS, language);
}

const FLAVOR_BY_CATEGORY: Record<string, Flavor> = { dining: 'restaurant', shopping: 'shopping', subscriptions: 'subscriptions', entertainment: 'entertainment' };

export interface PersonaEvent {
  kind: 'transaction' | 'contribution';
  amount: number;
  type: TxType;
  categoryId: string | null;
  /** Category name as shown to the user, or null. */
  categoryName: string | null;
  /** What the user typed or said, cleaned; used as the place ("Starbucks"). */
  note: string | null;
  /** The category's effective plan this period and what is spent in it, including this entry. */
  plan: number | null;
  spent: number;
  /** The overall plan and total spending this period, including this entry. */
  overallPlan: number | null;
  overallSpent: number;
  /** For contributions. */
  goal?: { name: string; current: number; target: number } | null;
}

export interface PersonaPrefs {
  voice: Voice;
  attitude: Attitude;
  /** App language code ('en', 'es', ...). */
  language: string;
  /** `amountScale` of the app's currency; 1 when left out. */
  scale?: number;
}

export interface PersonaLine {
  text: string;
  /** Identifies the template so it can be kept out of the next few picks. */
  key: string;
}

export type Tone = 'teasable' | 'neutral' | 'protected';

/** How freely a category may be talked about. Custom categories are judged by their name. */
export function toneFor(categoryId: string | null, categoryName: string | null): Tone {
  if (categoryId && PROTECTED_CATEGORIES.has(categoryId)) return 'protected';
  if (categoryName && NECESSITY_WORDS.test(categoryName)) return 'protected';
  if (categoryId && TEASABLE_CATEGORIES.has(categoryId)) return 'teasable';
  return 'neutral';
}

/**
 * The kind of purchase, so the line can fit it; null when there is nothing specific to say. What was bought is
 * read from the note with the language's own static patterns (`words.ts`), never one built from the note.
 */
export function flavorFor(e: Pick<PersonaEvent, 'type' | 'note' | 'categoryId'>, language = 'en'): Flavor | null {
  if (e.type !== 'expense') return null;
  const note = e.note ?? '';
  const words = Object.hasOwn(PERSONA_WORDS, language) ? PERSONA_WORDS[language] : PERSONA_WORDS.en;
  if (words.coffee.test(note)) return 'coffee';
  if (words.delivery.test(note)) return 'delivery';
  return e.categoryId ? FLAVOR_BY_CATEGORY[e.categoryId] ?? null : null;
}

/** Which situation an event is in, or null when the voice must stay quiet. */
export function situationFor(e: PersonaEvent): Situation | null {
  if (e.kind === 'contribution') return e.goal ? 'contribution' : null;
  if (e.type === 'income') return 'income';
  if (toneFor(e.categoryId, e.categoryName) === 'protected') return null;
  if (e.overallPlan != null && e.overallSpent > e.overallPlan) return null;
  if (e.plan == null || e.plan <= 0) return 'spend_free';
  const remaining = e.plan - e.spent;
  if (remaining < 0) return null;
  return remaining <= e.plan * 0.25 ? 'spend_close' : 'spend_under';
}

const PLACE_FLAVORS = new Set<Flavor>(['coffee', 'restaurant', 'delivery']);
const THING_RE = /^(?:coffee|coffees|latte|lattes|espresso|cappuccino|americano|mocha|matcha|chai|tea|lunch|dinner|breakfast|brunch|drinks?|beers?|wine|takeout|take-out|delivery|pizza|snacks?|sushi|tacos?|burgers?|sandwich)$/i;
const WHERE_RE = /\s(at|on|for|from)\s+(\S.*)$/i;

/**
 * "at {place}" in a template becomes a phrase that fits the note: "dinner at the thai
 * place" keeps its own preposition, a café is "at Starbucks", a thing is "on Laptop".
 */
export function wherePhrase(e: Pick<PersonaEvent, 'type' | 'note' | 'categoryId' | 'categoryName'>): string {
  const note = (e.note ?? '').trim();
  const m = note.match(WHERE_RE);
  if (m) return `${m[1].toLowerCase()} ${m[2]}`;
  const subject = note || e.categoryName || 'that';
  const flavor = flavorFor(e);
  // "coffee" is a thing, so "on coffee"; "Starbucks" is a place, so "at Starbucks".
  const thing = THING_RE.test(note);
  return `${flavor && PLACE_FLAVORS.has(flavor) && !thing ? 'at' : 'on'} ${thing ? subject.toLowerCase() : subject}`;
}

function fill(template: string, e: PersonaEvent, money: (n: number) => string, language: string): string {
  const that = PERSONA_WORDS[language]?.that ?? 'that';
  const place = (e.note ?? '').trim() || e.categoryName || that;
  // Only English fits a preposition to the note; the other languages' lines are written so that none is needed.
  if (language === 'en') template = template.replace(/at \{place\}/g, wherePhrase(e));
  const remaining = e.plan != null ? Math.max(0, e.plan - e.spent) : 0;
  const pct = e.goal && e.goal.target > 0 ? Math.min(100, Math.round((e.goal.current / e.goal.target) * 100)) : 0;
  return template
    .replace(/\{amount\}/g, money(e.amount))
    .replace(/\{place\}/g, place)
    .replace(/\{category\}/g, e.categoryName ?? that)
    .replace(/\{left\}/g, money(remaining))
    .replace(/\{plan\}/g, money(e.plan ?? 0))
    .replace(/\{goal\}/g, e.goal?.name ?? '')
    .replace(/\{current\}/g, money(e.goal?.current ?? 0))
    .replace(/\{target\}/g, money(e.goal?.target ?? 0))
    .replace(/\{pct\}/g, String(pct));
}

/**
 * The one line to show after a save, or null for silence.
 * `random` is injectable so tests are deterministic.
 */
export function personaLine(e: PersonaEvent, prefs: PersonaPrefs, money: (n: number) => string, recent: string[] = [], random: () => number = Math.random): PersonaLine | null {
  if (prefs.voice === 'plain') return null;
  const pack = Object.hasOwn(PERSONA_PACKS, prefs.language) ? PERSONA_PACKS[prefs.language] : null;
  if (!pack) return null;
  const situation = situationFor(e);
  if (!situation) return null;
  let attitude = prefs.attitude;
  if (e.amount >= BIG_AMOUNT * (prefs.scale ?? 1)) attitude = 'nice';
  if (attitude === 'spicy' && situation.startsWith('spend') && toneFor(e.categoryId, e.categoryName) !== 'teasable') attitude = 'playful';
  const set: LineSet = pack.lines[prefs.voice];
  const pool: { template: string; key: string }[] = set[situation][attitude].map((template, i) => ({ template, key: `${prefs.voice}:${situation}:${attitude}:${i}` }));
  // Lines that fit what was bought join the pool; with a plan, they get the useful number appended.
  const flavor = situation.startsWith('spend') ? flavorFor(e, prefs.language) : null;
  if (flavor) {
    const suffix = situation === 'spend_free' ? '' : pack.leftSuffixes[Math.min(pack.leftSuffixes.length - 1, Math.floor(random() * pack.leftSuffixes.length))];
    for (const [i, template] of pack.flavors[prefs.voice][flavor][attitude].entries()) pool.push({ template: template + suffix, key: `${prefs.voice}:${flavor}:${attitude}:${i}` });
  }
  if (pool.length === 0) return null;
  const fresh = pool.filter((p) => !recent.includes(p.key));
  const choices = fresh.length > 0 ? fresh : pool;
  const pick = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
  return { text: fill(pick.template, e, money, prefs.language), key: pick.key };
}

/** The line a voice says when it is chosen; nothing in a language the voices do not speak. */
export function greeting(voice: Voice, language: string, random: () => number = Math.random): string | null {
  if (!Object.hasOwn(PERSONA_PACKS, language)) return null;
  const pool = PERSONA_PACKS[language].greetings[voice];
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))] ?? null;
}

/** Keeps the last few line keys so the same joke does not come back too soon. */
export function remember(recent: string[], key: string): string[] {
  return [...recent.filter((k) => k !== key), key].slice(-RECENT_WINDOW);
}

/**
 * A sample line for the settings screen: 20 at Starbucks with 43 left of a 150 dining plan. `scale` puts the
 * numbers in the currency's own range (20 dollars, 2,000 yen), and `categoryName` is the category as the app shows it.
 */
export function sampleLine(prefs: PersonaPrefs, money: (n: number) => string, random: () => number = Math.random, categoryName = 'Dining out', scale = 1): string | null {
  const e: PersonaEvent = { kind: 'transaction', amount: 20 * scale, type: 'expense', categoryId: 'dining', categoryName, note: 'Starbucks', plan: 150 * scale, spent: 107 * scale, overallPlan: null, overallSpent: 0 };
  return personaLine(e, { ...prefs, scale }, money, [], random)?.text ?? null;
}
