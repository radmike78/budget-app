import type { Category, Frequency, Goal, GoalKind, ReminderRepeat, Transaction, TxType } from '@/types';
import { spokenCurrency } from './currencyHint';
import { FALLBACK_EXPENSE_CATEGORY_ID, FALLBACK_INCOME_CATEGORY_ID } from '@/lib/defaultCategories';
import { applyRules } from './dateRules';
import { nextMonthDay, nextWeekday, pad2 } from './reminderRules';
import { parseVoiceCommand, type VoiceCommand } from './commandRules';
import { parseQuestion, type ParsedQuestion, type QuestionPeriod } from './questionRules';
import { accountSaid, balanceAsked } from './accountRules';
import { normalizeDecimalComma } from './numbers';
import { getPack } from './packs';
import type { LanguagePack } from './types';

export type { VoiceCommand } from './commandRules';
export type { ParsedQuestion, QuestionPeriod };

export type ParseKind = 'transaction' | 'goal' | 'contribution' | 'reminder' | 'question' | 'command' | 'correction' | 'plan' | 'unknown';

/** A change to the last entry, said rather than tapped. Nothing is changed until the card is saved. */
export interface Correction {
  /** "delete that": the entry is removed (and the undo bar can put it back). */
  remove: boolean;
  /** Words naming the entry meant ("the uber", "spotify"), when it is not simply the last one; null for the last one. */
  target: string | null;
  amount: number | null;
  categoryId: string | null;
  /** YYYY-MM-DD */
  date: string | null;
}

export interface ParseResult {
  kind: ParseKind;
  raw: string;
  amount: number | null;
  type: TxType;
  typeConfidence: number;
  categoryId: string | null;
  categoryConfidence: number;
  note: string | null;
  /** YYYY-MM-DD */
  occurredAt: string;
  dateExplicit: boolean;
  /** Goal creation */
  goalName: string | null;
  goalKind: GoalKind;
  targetDate: string | null;
  /** Contribution to an existing goal */
  goalId: string | null;
  /** Reminder: what to say, when (occurredAt holds the date), and how often */
  reminderText: string | null;
  reminderTime: string | null;
  reminderRepeat: ReminderRepeat;
  /** Question about spending or income ("how much have I spent this week on Starbucks?"). */
  question: ParsedQuestion | null;
  /** A spoken settings change ("switch to the coach", "female voice"). Applied at once, never saved as an entry. */
  command: VoiceCommand | null;
  /** Fixing the last entry ("actually it was 14", "make that dining", "delete that"). */
  correction: Correction | null;
  /** A transaction said with a pace ("netflix 15.99 every month"): the card offers to make it a repeating entry. Never saved on its own. */
  repeat: Frequency | null;
  /** Set when the card edits an entry that is already saved rather than adding a new one. */
  editOf?: Transaction | null;
  /** The account named in the sentence ("with cash"); absent when none was, and the card then offers the default one. */
  accountId?: string;
  /**
   * The currency the amount is in when it is not the app's own: said ("20 euros" into a dollar budget), or the one
   * set for a trip (the app adds that one, not the parser). Only on transactions; the card asks what it came to.
   */
  currency?: string;
  /** The rate the card starts from when it reopens a saved entry paid in another currency: that entry's own. */
  rate?: number;
  /** 0..1 overall confidence in the parse */
  confidence: number;
  /** True when the app should ask the user to check the result more carefully (or escalate to Tier 2). */
  needsReview: boolean;
  /** Hint keys shown on the confirmation card (translated by the UI). */
  hints: string[];
}

export interface ParseContext {
  categories: Category[];
  goals: Goal[];
  /** Learned word -> categoryId mappings (user corrections). */
  keywordMap: Record<string, string>;
  /** YYYY-MM-DD */
  today: string;
  /** HH:MM local time, used to decide whether a reminder with no date means today or tomorrow. */
  nowTime?: string;
  /** Language code ('en', 'es', ...). Defaults to English. */
  language?: string;
  /** Display names of default categories in the user's language, so "dining out" is recognised as a category in a question. */
  categoryLabels?: Record<string, string>;
  /** The app's currency code ('USD'), so "20 euros" said into a dollar budget gets a hint. */
  currency?: string;
  /** The repeating entries' names (note, else category name), lower-cased, so "pause netflix" is a command only when there is one to pause. */
  ruleNames?: string[];
  /** The person's accounts, when they keep any: "lunch 12 with cash" names one, "what's my balance" asks about them. */
  accounts?: { id: string; name: string }[];
}

/** Hint identifiers; the UI maps these to translated sentences. */
/** The currency a sentence names when it is not the app's own (`ctx.currency`), else null. */
function otherCurrencySaid(raw: string, ctx: { currency?: string }): string | null {
  const said = ctx.currency ? spokenCurrency(raw, ctx.currency) : null;
  return said && said !== ctx.currency ? said : null;
}

export const HINT = {
  noAmount: 'hint.noAmount',
  multipleNumbers: 'hint.multipleNumbers',
  unsureCategory: 'hint.unsureCategory',
  assumedExpense: 'hint.assumedExpense',
  assumedIncome: 'hint.assumedIncome',
  goalAmount: 'hint.goalAmount',
  debtAmount: 'hint.debtAmount',
  goalName: 'hint.goalName',
  goalNoDate: 'hint.goalNoDate',
  goalPace: 'hint.goalPace',
  currencyDiffers: 'hint.currencyDiffers',
  reminderText: 'hint.reminderText',
  reminderTime: 'hint.reminderTime',
  reminderDate: 'hint.reminderDate',
  contributionAmount: 'hint.contributionAmount',
  stillNoAmount: 'hint.stillNoAmount',
  assistUnavailable: 'hint.assistUnavailable',
} as const;

const WB_START = '(?<![\\p{L}\\p{N}])';
const WB_END = '(?![\\p{L}\\p{N}])';

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Longest alternatives first so "got paid" beats "paid". */
function altRegex(list: string[], boundaries: boolean): RegExp {
  const sorted = [...list].sort((a, b) => b.length - a.length).map(escapeRegex);
  const body = `(?:${sorted.join('|')})`;
  return new RegExp(boundaries ? `${WB_START}${body}${WB_END}` : body, 'iu');
}

interface Compiled {
  pack: LanguagePack;
  incomeRe: RegExp;
  /** The income phrasings of more than one word ("got back", "came in"), for tidying a note; null when there are none. */
  incomePhraseRe: RegExp | null;
  expenseRe: RegExp;
  keywordIndex: Map<string, { categoryId: string; kind: TxType }>;
  keywordPhrases: string[]; // sorted longest first (for cjk)
  maxPhraseWords: number;
  stopwords: Set<string>;
}

const INCOME_IDS = new Set(['salary', 'freelance', 'gift_income', 'other_income']);
const cache = new Map<string, Compiled>();

function compile(pack: LanguagePack): Compiled {
  const cached = cache.get(pack.code);
  if (cached) return cached;
  const boundaries = pack.tokenizer === 'space';
  const keywordIndex = new Map<string, { categoryId: string; kind: TxType }>();
  let maxPhraseWords = 1;
  for (const [categoryId, words] of Object.entries(pack.keywords)) {
    const kind: TxType = INCOME_IDS.has(categoryId) ? 'income' : 'expense';
    for (const raw of words) {
      const w = pack.tokenizer === 'cjk' ? raw.replace(/\s+/g, '') : raw;
      if (!keywordIndex.has(w)) keywordIndex.set(w, { categoryId, kind });
      maxPhraseWords = Math.max(maxPhraseWords, w.split(' ').length);
      // Text is tokenised before lookup ("m'a" becomes "m a"), so a keyword written with an
      // apostrophe is also indexed the same way, or it could never match.
      if (pack.tokenizer !== 'cjk') {
        const t = tokenize(raw).join(' ');
        if (t && t !== w && !keywordIndex.has(t)) keywordIndex.set(t, { categoryId, kind });
      }
    }
  }
  const phrases = pack.incomeVerbs.filter((v) => v.includes(' '));
  const c: Compiled = {
    pack,
    incomeRe: altRegex(pack.incomeVerbs, boundaries),
    incomePhraseRe: phrases.length ? altRegex(phrases, boundaries) : null,
    expenseRe: altRegex(pack.expenseVerbs, boundaries),
    keywordIndex,
    keywordPhrases: [...keywordIndex.keys()].sort((a, b) => b.length - a.length),
    maxPhraseWords,
    stopwords: new Set(pack.stopwords),
  };
  cache.set(pack.code, c);
  return c;
}

export function normalize(text: string, pack: LanguagePack): string {
  let t = text
    .toLowerCase()
    .replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 0xff10))
    .replace(/：/g, ':')
    .replace(/[“”"]/g, '')
    .replace(/’/g, "'")
    .replace(/[!?！？]+/g, ' ')
    .replace(/[，、]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (pack.decimalComma) t = normalizeDecimalComma(t);
  return t;
}

interface AmountExtraction {
  amount: number | null;
  text: string;
  confidence: number;
  multiple: boolean;
}

/**
 * Finds the money amount. Prefers numbers with a currency marker ($12, 12 dollars, 12块),
 * then the first bare number. Ordinals, times and percentages are ignored.
 */
interface AmountCandidate { value: number; start: number; end: number; marked: boolean; leadMarked?: boolean; digits?: string }

// "five and a half" as dictation writes it, in the Latin-script languages.
const HALF_RE = /^ (?:and a half|and a half dollars?|y medi[oa]|et demi|e mezzo|und ein halb|einhalb)(?![\p{L}])/iu;
// Dictation writes "four fifty" as "4 50" and "eighty-nine ninety-nine" as "89 99": a whole number followed by exactly
// two digits with one space between is one amount. "at 9 30" is a time, so a time word just before stops the merge.
const TIME_BEFORE_RE = /(?:\bat|\bum|\buhr|\balle|\ba las|\bà|\bkl\.?)\s*$/iu;

/** Joins "4 50" into 4.50 and "5 and a half" into 5.5 where dictation wrote an amount that way. */
function mergeDictated(candidates: AmountCandidate[], text: string, pack: LanguagePack): AmountCandidate[] {
  if (pack.tokenizer !== 'space') return candidates;
  const out: AmountCandidate[] = [];
  for (let i = 0; i < candidates.length; i += 1) {
    const c = { ...candidates[i] };
    const next = candidates[i + 1];
    const whole = c.digits && /^\d+$/.test(c.digits);
    if (whole && next && !next.leadMarked && next.digits && /^\d{2}$/.test(next.digits) && text.slice(c.end, next.start) === ' '
      && !TIME_BEFORE_RE.test(text.slice(0, c.start)) && !/^\s?(?:am|pm|h|uhr|:)\b/i.test(text.slice(next.end, next.end + 4))) {
      c.value = Number(`${c.digits}.${next.digits}`);
      c.end = next.end;
      c.marked = c.marked || next.marked;
      i += 1;
    } else {
      const half = HALF_RE.exec(text.slice(c.end));
      if (half && whole) { c.value += 0.5; c.end += half[0].length; }
    }
    out.push(c);
  }
  return out;
}

const LATIN = /\p{Script=Latin}/u;

/** Every money-looking number in the text, in order, with its span. */
export function findAmounts(text: string, pack: LanguagePack): AmountCandidate[] {
  const candidates: AmountCandidate[] = [];
  const marker = pack.currencyMarkers.source;
  // ".50" (no leading zero) is money too, when it is not the tail of another number.
  const re = new RegExp(`(?:(${marker})\\s?)?(\\d+(?:\\.\\d+)?|(?<![\\d.,])\\.\\d{1,2}(?![\\d.]))(?:\\s?(${marker}))?`, 'giu');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    let full = m[0];
    let start = m.index;
    let lead: string | undefined = m[1];
    let trail: string | undefined = m[3];
    // A currency word that is the end or start of a longer word is not a currency: "starbucks 6.75", "12 krispy".
    // (Latin letters only: "1200円使った" has no spaces and the yen sign is a currency.)
    if (lead && LATIN.test(lead) && LATIN.test(text[start - 1] ?? '')) {
      const cut = full.indexOf(m[2], lead.length);
      start += cut;
      full = full.slice(cut);
      lead = undefined;
    }
    if (trail && LATIN.test(trail) && LATIN.test(text[start + full.length] ?? '')) {
      full = full.slice(0, full.length - trail.length).trimEnd();
      trail = undefined;
    }
    const after = text.slice(start + full.length, start + full.length + 16);
    const before = text.slice(Math.max(0, start - 3), start);
    const marked = Boolean(lead || trail);
    if (!marked) {
      if (/^(st|nd|rd|th|º|ª|°|\.|%|\s?%|:\d|\s?o'clock|\s?x\b|\s?uhr\b|\s?h\b|時|点|시|月|日|월|일|年|년)/iu.test(after) && !/^\.(?:\s|$)/.test(after)) continue;
      // "at 9 am" is a time in English; in German "30 am Kiosk" is thirty at the kiosk.
      if (pack.code === 'en' && /^\s?(?:am|pm)\b/i.test(after)) continue;
      // "12:30" is a time: neither half is money.
      if (/\d[.\-/:]$/.test(before)) continue;
      if (/^[.\-/]\d/.test(after)) continue;
      // "gs25", "7-eleven", "a4": digits glued to letters are part of a name, not money ("15-ish" keeps its 15).
      if (LATIN.test(text[start - 1] ?? '')) continue;
      if (/^-(?!ish\b)\p{L}/u.test(after)) continue;
      if (/^\s?(people|persons|items?|tickets?|days?|weeks?|months?|years?|hours?|minutes?|miles?|km|kg|lbs?|oz|packs?|personas|personnes|persone|personen|个人|名|人|명)\b/iu.test(after)) continue;
      // ("回" is a counter, "回来" / "回去" / "回家" is coming back: "打车45回来" is a 45 fare.)
      if (/^\s?(?:份|杯|个|個|顿|頓|件|张|張|瓶|册|冊|つ|本|枚|台|回(?![来去家])|次|箱|袋|盒|公斤|斤|双|雙|条|條|罐|碗|串|개|잔|번|병|명|그릇|장|권|켤레|벌|대|마리|송이|박)/u.test(after)) continue;
      // "2 of them" is a count; "5000 of debt" is money.
      if (/^\s?of\b/iu.test(after) && Number(m[2]) < 100) continue;
    }
    const value = Number(m[2]);
    if (!Number.isFinite(value)) continue;
    candidates.push({ value, start, end: start + full.length, marked, leadMarked: !!lead, digits: m[2] });
  }
  return mergeDictated(candidates, text, pack);
}

const CENTS_CONNECTORS = 'and|e|ed|y|et|und|con|avec|mit';
const CENTS_WORDS = 'cents?|centimes?|c[ée]ntimos?|centavos?|centesim[oi]|cent';
const centsCache = new Map<string, RegExp | null>();

/**
 * "12 dollars and 50 cents", "12 euros y 50", "12 euro e 50", "douze euros cinquante"
 * (already "12 euros 50" here) are one amount, not two entries: "12.50 dollars".
 * Only currency words count, not symbols, and the cents must be a bare one- or
 * two-digit number that is not itself marked or followed by more digits.
 */
export function mergeCents(text: string, pack: LanguagePack): string {
  if (pack.tokenizer === 'cjk') return text;
  let re = centsCache.get(pack.code);
  if (re === undefined) {
    const words = pack.currencyMarkers.source.split('|').filter((a) => /\p{L}/u.test(a) && !a.includes('('));
    re = words.length
      ? new RegExp(`(?<![\\d.,])(\\d+)\\s+(${words.join('|')})\\s+(?:(?:${CENTS_CONNECTORS})\\s+)?(\\d{1,2})(?:\\s*(?:${CENTS_WORDS}))?(?![\\d.,:%]|\\s?(?:${pack.currencyMarkers.source}))${WB_END}`, 'giu')
      : null;
    centsCache.set(pack.code, re);
  }
  if (!re) return text;
  return text.replace(re, (_m, whole: string, cur: string, cents: string) => `${whole}.${cents.padStart(2, '0')} ${cur}`);
}

/** Normalised, number words converted, cents merged: the text every parse path starts from. */
function prepare(raw: string, pack: LanguagePack): string {
  return mergeCents(pack.numberWords(normalize(raw, pack)), pack);
}

/**
 * "3 x 5 coffee", "coffee 4 x3", "2 coffees 4 each", "half of 50 on lunch": the arithmetic people say is done before the
 * amount is read, so the money is 15, 12, 8 and 25, and the count stays in the note ("2 coffees").
 */
export function applyMultipliers(text: string, pack: LanguagePack): string {
  const fmt = (n: number) => String(Math.round(n * 100) / 100);
  let out = text.replace(/(?<![\p{L}\p{N}.])(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)(?![\p{L}\p{N}.])/giu, (_m, a: string, b: string) => fmt(Number(a) * Number(b)));
  if (pack.multiply?.each) {
    const each = pack.multiply.each.source;
    const word = `(\\p{L}[\\p{L}'-]*(?: \\p{L}[\\p{L}'-]*)?)`;
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}.])(\\d{1,3}) ${word} (\\d+(?:\\.\\d+)?) (?:${each})(?![\\p{L}\\p{N}])`, 'iu'), (_m, n: string, what: string, price: string) => `${n} ${what} ${fmt(Number(n) * Number(price))}`);
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}.])(\\d{1,3}) ${word} (?:${each}) (\\d+(?:\\.\\d+)?)(?![\\p{N}.])`, 'iu'), (_m, n: string, what: string, price: string) => `${n} ${what} ${fmt(Number(n) * Number(price))}`);
  }
  if (pack.multiply?.half) {
    const half = pack.multiply.half.source;
    out = out.replace(new RegExp(`(?<![\\p{L}])(?:${half})\\s*(\\d+(?:\\.\\d+)?)(?![\\p{N}.])`, 'iu'), (_m, n: string) => fmt(Number(n) / 2));
  }
  return out === text ? text : out.replace(/\s+/g, ' ').trim();
}

export function extractAmount(text: string, pack: LanguagePack): AmountExtraction {
  text = applyMultipliers(text, pack);
  const candidates = findAmounts(text, pack);
  if (candidates.length === 0) return { amount: null, text, confidence: 0, multiple: false };
  const markedOnes = candidates.filter((c) => c.marked);
  // "2 coffees 8", "sold 3 shirts for 45": a small whole number right before a word of its own, with another
  // number later and nothing marked, is a count; the money is the number after it. "12 on lunch" stays money.
  const isCount = (c: AmountCandidate, i: number): boolean => {
    if (!pack.countStop || markedOnes.length > 0 || i === candidates.length - 1) return false;
    if (c.marked || !Number.isInteger(c.value) || c.value < 1 || c.value > 20 || /[.,]/.test(c.digits ?? '')) return false;
    const next = text.slice(c.end).match(/^\s+(\p{L}[\p{L}'-]*)/u);
    return !!next && !pack.countStop.test(next[1] ?? '');
  };
  const chosen = markedOnes[0] ?? candidates.find((c, i) => !isCount(c, i)) ?? candidates[0];
  const multiple = candidates.length > 1;
  const cleaned = (text.slice(0, chosen.start) + ' ' + text.slice(chosen.end)).replace(/\s+/g, ' ').trim();
  let confidence = chosen.marked ? 0.95 : 0.85;
  if (multiple && markedOnes.length !== 1) confidence -= 0.25;
  return { amount: Math.round(chosen.value * 100) / 100, text: cleaned, confidence, multiple };
}

function tokenize(text: string): string[] {
  return text
    // "d'essence", "l'épicerie", "dell'acqua": the elided article is its own token. "joe's" keeps its apostrophe.
    .replace(/(?<![\p{L}])(d|l|j|m|t|s|c|n|qu|un|dell|all|nell|dall|sull|dal|quest)'(?=\p{L})/giu, '$1 ')
    .replace(/[^\p{L}\p{N}'&+\-\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

interface CategoryMatch {
  categoryId: string;
  kind: TxType;
  confidence: number;
  matched: string | null;
}

/**
 * Category detection. Priority: learned keywords > custom category names >
 * built-in dictionary (longer phrases first). Returns null when nothing matched.
 */
export function detectCategory(text: string, ctx: ParseContext, pack: LanguagePack = getPack(ctx.language)): CategoryMatch | null {
  const c = compile(pack);
  const active = ctx.categories.filter((cat) => !cat.archived);
  const byId = new Map(active.map((cat) => [cat.id, cat]));

  const customNameIndex = new Map<string, Category>();
  for (const cat of active) {
    if (cat.isDefault) continue;
    const name = cat.name.toLowerCase().trim();
    if (name) customNameIndex.set(name, cat);
    if (pack.tokenizer === 'space') {
      const words = tokenize(name).filter((w) => !c.stopwords.has(w));
      if (words.length) customNameIndex.set(words.join(' '), cat);
      for (const w of words) if (w.length > 2 && !customNameIndex.has(w)) customNameIndex.set(w, cat);
    }
  }

  const lookup = (phrase: string, len: number): CategoryMatch | null => {
    const learned = ctx.keywordMap[phrase];
    if (learned && byId.has(learned)) return { categoryId: learned, kind: byId.get(learned)!.kind, confidence: 0.95, matched: phrase };
    const custom = customNameIndex.get(phrase);
    if (custom) return { categoryId: custom.id, kind: custom.kind, confidence: 0.9, matched: phrase };
    const entry = c.keywordIndex.get(phrase);
    if (entry && byId.has(entry.categoryId)) return { categoryId: entry.categoryId, kind: entry.kind, confidence: len > 1 ? 0.9 : 0.8, matched: phrase };
    return null;
  };

  if (pack.tokenizer === 'cjk') {
    const compact = text.replace(/\s+/g, '');
    // Learned and custom phrases first (longest first), then the dictionary.
    const learnedPhrases = Object.keys(ctx.keywordMap).sort((a, b) => b.length - a.length);
    for (const p of learnedPhrases) if (p && compact.includes(p.replace(/\s+/g, ''))) { const r = lookup(p, 2); if (r) return r; }
    const customPhrases = [...customNameIndex.keys()].sort((a, b) => b.length - a.length);
    for (const p of customPhrases) if (p && compact.includes(p.replace(/\s+/g, ''))) { const r = lookup(p, 2); if (r) return r; }
    for (const p of c.keywordPhrases) if (compact.includes(p)) { const r = lookup(p, p.length > 1 ? 2 : 1); if (r) return r; }
    return null;
  }

  const tokens = tokenize(text);
  // A custom category's whole name comes before any dictionary phrase, however long it is
  // ("kids extracurricular activities and school supplies" would otherwise lose to "school supplies").
  {
    const joined = ` ${tokens.join(' ')} `;
    const long = [...customNameIndex.keys()].filter((k) => k.includes(' ')).sort((a, b) => b.length - a.length);
    for (const k of long) if (joined.includes(` ${k} `)) { const r = lookup(k, 2); if (r) return r; }
  }
  for (let len = Math.max(c.maxPhraseWords, 3); len >= 1; len -= 1) {
    for (let i = 0; i + len <= tokens.length; i += 1) {
      const phrase = tokens.slice(i, i + len).join(' ');
      const variants = len === 1 && pack.singularForms ? [phrase, ...pack.singularForms(phrase)] : [phrase];
      // "öffi-jahreskarte", "tram-billett": the parts are words of their own.
      if (len === 1 && phrase.includes('-')) for (const part of phrase.split('-')) if (part.length > 2) variants.push(part, ...(pack.singularForms?.(part) ?? []));
      for (const v of variants) {
        const r = lookup(v, len);
        // Matched through a singular form or a hyphen part: the words as said are what the caller removes.
        if (r) return v === phrase ? r : { ...r, matched: phrase };
      }
    }
  }
  return null;
}

function detectType(text: string, c: Compiled): { type: TxType | null; confidence: number; verb: string | null } {
  const income = text.match(c.incomeRe);
  if (income) return { type: 'income', confidence: 0.9, verb: income[0] };
  const expense = text.match(c.expenseRe);
  if (expense) return { type: 'expense', confidence: 0.9, verb: expense[0] };
  return { type: null, confidence: 0, verb: null };
}

/** Turns the leftover words into a short human note. */
export function deriveNote(leftover: string, pack: LanguagePack): string | null {
  let s = leftover
    .replace(pack.currencyWords, ' ')
    .replace(/[,;:，、。]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const re of pack.noteStrip) s = s.replace(re, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(pack.leadingFiller, '').replace(pack.trailingFiller, '').trim();
  s = s.replace(/^[\-–—.]+|[\-–—.]+$/g, '').trim();
  // "$-20 refund" or "coffee $" leave a bare symbol behind; it is not part of what was bought.
  s = s.replace(/(^|\s)[$€£¥₩₹₱]+(?=\s|$)/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}]/u.test(s)) return null;
  // "got a refund of $45" leaves "of": a lone stopword is no note.
  if (pack.tokenizer === 'space' && !s.includes(' ') && pack.stopwords.includes(s)) return null;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Notes are derived from lowercased text. When the same words appear in what
 * the user actually typed or said, keep their casing ("Fleming's Steakhouse",
 * not "Fleming's steakhouse") so the place reads back the way they said it.
 */
export function restoreCase(note: string | null, raw: string): string | null {
  if (!note) return note;
  const source = raw.replace(/’/g, "'").replace(/[“”"]/g, '').replace(/\s+/g, ' ');
  const idx = source.toLowerCase().indexOf(note.toLowerCase());
  if (idx >= 0) {
    const found = source.slice(idx, idx + note.length);
    return found.charAt(0).toUpperCase() + found.slice(1);
  }
  // The note's words were not said together ("coffee 6.50 at Blue Bottle" has the amount in
  // between), so each word takes the casing it was said with. Plain string lookups only.
  const said = new Map<string, string>();
  for (const token of source.split(' ')) {
    const word = token.replace(/[.,;:!?]+$/, '');
    if (word && !said.has(word.toLowerCase())) said.set(word.toLowerCase(), word);
  }
  const rebuilt = note.split(' ').map((w) => said.get(w.toLowerCase()) ?? w).join(' ');
  return rebuilt.charAt(0).toUpperCase() + rebuilt.slice(1);
}

function findGoal(name: string, goals: Goal[], c: Compiled): Goal | null {
  const cjk = c.pack.tokenizer === 'cjk';
  // Space-separated languages compare without accents ("Japon" is "Japón") and read a hyphen as a space ("Japan-Kasse").
  // Stopwords and goal nouns are checked on the words as said, before folding ("für" is a stopword, "fur" is not).
  const fold = (s: string) => (cjk ? s : s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'));
  const spaced = (s: string) => s.toLowerCase().replace(cjk ? /\s+/g : /(?<=\p{L})-(?=\p{L})|\s+/gu, cjk ? '' : ' ').trim();
  const said = spaced(name);
  const needle = fold(said);
  if (!needle) return null;
  const open = goals.filter((g) => !g.completed);
  const norm = (s: string) => fold(spaced(s));
  const exact = open.find((g) => norm(g.name) === needle);
  if (exact) return exact;
  const contains = open.find((g) => needle.includes(norm(g.name)) || norm(g.name).includes(needle));
  if (contains) return contains;
  // A goal that is done can still be named ("add 20 to the trip"): the flow then says it is done rather than logging spending.
  const done = goals.find((g) => g.completed && (norm(g.name) === needle || needle.includes(norm(g.name)) || norm(g.name).includes(needle)));
  if (done) return done;
  if (cjk) return null;
  // "the Japan fund" or "my Japan savings": once the generic words are gone, what is left must name the goal.
  const nouns = c.pack.goalNouns;
  if (nouns) {
    const core = fold(tokenize(said).filter((w) => !c.stopwords.has(w) && !nouns.test(w)).join(' '));
    if (core && core !== needle) {
      const hits = open.filter((g) => ` ${norm(g.name)} `.includes(` ${core} `));
      if (hits.length === 1) return hits[0];
    }
  }
  const needleWords = new Set(tokenize(said).filter((w) => !c.stopwords.has(w)).map(fold));
  let best: { goal: Goal; score: number } | null = null;
  for (const g of open) {
    const words = tokenize(spaced(g.name)).filter((w) => !c.stopwords.has(w));
    const overlap = words.filter((w) => needleWords.has(fold(w)) || (c.pack.singularForms?.(w) ?? []).some((f) => needleWords.has(fold(f)))).length;
    // One shared word is not a match for a multi-word goal ("emergency room" vs "Emergency fund").
    const needed = words.length >= 2 ? Math.max(2, Math.ceil(words.length / 2)) : 1;
    if (overlap >= needed && (!best || overlap > best.score)) best = { goal: g, score: overlap };
  }
  return best?.goal ?? null;
}

function cleanGoalName(s: string, pack: LanguagePack): string | null {
  const goalWordRe = new RegExp(`${WB_START}(?:${pack.goalWords})${WB_END}`, 'giu');
  let name = s.replace(goalWordRe, ' ').replace(pack.currencyWords, ' ').replace(/\s+/g, ' ').trim();
  for (const re of pack.noteStrip) name = name.replace(re, ' ').replace(/\s+/g, ' ').trim();
  if (pack.tokenizer === 'cjk') {
    name = name.replace(new RegExp(pack.contributionVerbs.source, 'gu'), ' ').replace(/\s+/g, ' ').trim();
    name = name.replace(pack.leadingFiller, '').trim();
  }
  name = name.replace(pack.trailingFiller, '').replace(pack.articles, '').replace(/[.,;:!。]+$/g, '').trim();
  name = name.replace(new RegExp(`^(?:${pack.forWords})(?:\\s+|$)`, 'iu'), '').trim();
  if (!name) return null;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const FREQUENCY_ORDER: Frequency[] = ['yearly', 'biweekly', 'weekly', 'monthly'];

/** Which frequency a pace phrase names ("every other week" → biweekly); null for one the rules cannot repeat (per paycheck, daily). */
function repeatFrequency(phrase: string, pack: LanguagePack): Frequency | null {
  if (!pack.repeatOf) return null;
  for (const f of FREQUENCY_ORDER) {
    const re = pack.repeatOf[f];
    if (re && re.test(phrase)) return f;
  }
  return null;
}

export function baseResult(raw: string, today: string): ParseResult {
  return {
    kind: 'unknown', raw, amount: null, type: 'expense', typeConfidence: 0, categoryId: null, categoryConfidence: 0,
    note: null, occurredAt: today, dateExplicit: false, goalName: null, goalKind: 'saving', targetDate: null, goalId: null,
    reminderText: null, reminderTime: null, reminderRepeat: 'none', command: null, correction: null, question: null, repeat: null,
    confidence: 0, needsReview: true, hints: [],
  };
}

/**
 * "remind me to pay rent on the 1st at 9am", "every evening at 8 remind me to log receipts".
 * Pulls out repeat, time and day, and keeps the rest as the reminder text.
 */
function parseReminder(text: string, raw: string, ctx: ParseContext, pack: LanguagePack): ParseResult {
  const rp = pack.reminder;
  const r = baseResult(raw, ctx.today);
  r.kind = 'reminder';
  let rest = text.replace(rp.lead, ' ').replace(/\s+/g, ' ').trim();

  let weekday: number | null = null;
  let dayOfMonth: number | null = null;
  let impliedHour: number | null = null;
  for (const rule of rp.repeat) {
    const m = rest.match(rule.re);
    if (!m) continue;
    r.reminderRepeat = rule.repeat;
    weekday = rule.weekday ? rule.weekday(m) : null;
    dayOfMonth = rule.dayOfMonth ? rule.dayOfMonth(m) : null;
    impliedHour = rule.hour ?? null;
    rest = (rest.slice(0, m.index) + ' ' + rest.slice((m.index ?? 0) + m[0].length)).replace(/\s+/g, ' ').trim();
    break;
  }

  let time: string | null = null;
  for (const rule of rp.time) {
    const m = rest.match(rule.re);
    if (!m) continue;
    const t = rule.resolve(m);
    if (!t) continue;
    // "every evening at 8": the repeat phrase already said which half of the day.
    if (!t.explicit && impliedHour != null && impliedHour >= 12 && t.hour < 12) t.hour += 12;
    time = `${pad2(t.hour)}:${pad2(t.minute)}`;
    rest = (rest.slice(0, m.index) + ' ' + rest.slice((m.index ?? 0) + m[0].length)).replace(/\s+/g, ' ').trim();
    break;
  }

  let dated = applyRules(rp.day, rest, ctx.today);
  if (!dated.date) dated = applyRules(pack.futureDateRules, rest, ctx.today);
  if (!dated.date) dated = applyRules(rp.dayLate, rest, ctx.today);
  let date = dated.date;
  rest = dated.text;
  if (!time) {
    if (impliedHour != null) time = `${pad2(impliedHour)}:00`;
    else { time = '09:00'; r.hints.push(HINT.reminderTime); }
  }
  if (!date) {
    if (weekday != null) date = nextWeekday(weekday, ctx.today, true);
    else if (dayOfMonth != null) date = nextMonthDay(dayOfMonth, ctx.today);
    else if (r.reminderRepeat !== 'none') date = ctx.today;
    else {
      const later = !ctx.nowTime || time > ctx.nowTime;
      date = later ? ctx.today : nextDay(ctx.today);
      r.hints.push(HINT.reminderDate);
    }
  } else if (weekday != null && r.reminderRepeat === 'weekly') {
    date = nextWeekday(weekday, date, true);
  }
  r.occurredAt = date;
  r.dateExplicit = dated.date != null;
  r.reminderTime = time;

  let body = rest;
  for (const re of rp.strip) body = body.replace(re, ' ').replace(/\s+/g, ' ').trim();
  body = body.replace(/^[\s,.;:!?、。，]+|[\s,.;:!?、。，]+$/g, '').trim();
  const cased = restoreCase(body || null, raw);
  r.reminderText = cased ? cased.charAt(0).toUpperCase() + cased.slice(1) : null;
  if (!r.reminderText) r.hints.push(HINT.reminderText);
  r.confidence = r.reminderText ? 0.85 : 0.3;
  r.needsReview = !r.reminderText;
  return r;
}

function nextDay(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/**
 * "pay off my credit card in 6 months", "pay down 5000 of debt": a pay-down
 * goal when the sentence names a debt or a deadline and is not about a past payment.
 */
function isDebtGoal(text: string, pack: LanguagePack, today: string): boolean {
  if (!pack.debtIntent.test(text)) return false;
  const rest = text.replace(new RegExp(pack.debtIntent.source, 'giu'), ' ');
  if (pack.goalPastVerbs.test(rest)) return false;
  return pack.debtWords.test(text) || applyRules(pack.futureDateRules, text, today).date != null;
}

function parseGoal(afterLead: string, raw: string, ctx: ParseContext, pack: LanguagePack): ParseResult {
  const r = baseResult(raw, ctx.today);
  r.kind = 'goal';
  const future = applyRules(pack.futureDateRules, afterLead, ctx.today);
  r.targetDate = future.date;
  const amt = extractAmount(future.text, pack);
  r.amount = amt.amount;
  // "save 200 a month for a car": 200 is the pace, not the total; the card asks for the total.
  const paced = amt.amount != null && pack.perPeriod != null && pack.perPeriod.test(amt.text);
  if (paced) { r.amount = null; amt.text = amt.text.replace(new RegExp(pack.perPeriod!.source, 'giu'), ' ').replace(/\s+/g, ' ').trim(); }
  const debt = pack.debtIntent.test(afterLead) || pack.debtWords.test(afterLead);
  if (debt) r.goalKind = 'debt';
  let rest = amt.text.replace(new RegExp(pack.goalIntent.source, 'giu'), ' ').replace(/\s+/g, ' ').trim();
  if (debt) rest = rest.replace(new RegExp(pack.debtIntent.source, 'giu'), ' ').replace(/\s+/g, ' ').trim().replace(pack.leadingFiller, '').trim();
  const forWord = pack.tokenizer === 'cjk'
    ? new RegExp(`^(.+?)(?:${pack.forWords})`, 'u')
    : new RegExp(`${WB_START}(?:${pack.forWords})\\s+(.+)$`, 'iu');
  let namePart: string;
  if (pack.tokenizer === 'cjk') {
    namePart = rest.replace(new RegExp(`(?:${pack.forWords})`, 'gu'), ' ');
  } else {
    const forMatch = rest.match(forWord);
    namePart = forMatch ? forMatch[1] : rest.replace(new RegExp(`^(?:${pack.forWords})\\s+`, 'iu'), '');
  }
  r.goalName = restoreCase(cleanGoalName(namePart, pack), raw);
  // "save 500 for christmas": the occasion set the date and would leave no name, yet it is what the goal is for.
  if (!r.goalName && future.date && pack.tokenizer !== 'cjk') {
    const said = extractAmount(afterLead, pack).text.replace(new RegExp(pack.goalIntent.source, 'giu'), ' ').replace(/\s+/g, ' ').trim();
    const forSaid = said.match(forWord);
    if (forSaid) r.goalName = restoreCase(cleanGoalName(forSaid[1].replace(/^(?:by|before|until|till|antes de|avant|prima di|vor|bis)\s+/iu, ''), pack), raw);
  }
  if (!r.goalName && debt) r.goalName = null;
  r.confidence = (r.amount ? 0.6 : 0.2) + (r.goalName ? 0.3 : 0) + (r.targetDate ? 0.1 : 0);
  if (!r.amount) r.hints.push(paced ? HINT.goalPace : debt ? HINT.debtAmount : HINT.goalAmount);
  if (!r.goalName) r.hints.push(HINT.goalName);
  if (!r.targetDate) r.hints.push(HINT.goalNoDate);
  // A goal is kept in the app's own currency: "save 500 euros" into a dollar budget is told so.
  if (r.amount && otherCurrencySaid(raw, ctx)) r.hints.push(HINT.currencyDiffers);
  r.needsReview = !r.amount || !r.goalName;
  return r;
}

/**
 * Tier 1 parser: rule-based, instant, offline. Handles the common phrasings
 * in the selected language. Returns a ParseResult the confirmation card can
 * show and the user can edit.
 */
export function parseInput(input: string, ctx: ParseContext): ParseResult {
  const pack = getPack(ctx.language);
  const c = compile(pack);
  const raw = input.trim();
  if (!raw) return baseResult(raw, ctx.today);
  let text = prepare(raw, pack);

  // ---- Reminder ----
  if (pack.reminder.lead.test(text)) return parseReminder(text, raw, ctx, pack);

  // ---- Goal creation ----
  const lead = text.match(pack.goalLead);
  if (lead) return parseGoal(text.slice(lead[0].length), raw, ctx, pack);
  const intent = text.match(pack.goalIntent);
  if (intent && !pack.goalPastVerbs.test(text)) {
    const forRe = new RegExp(pack.tokenizer === 'cjk' ? `(?:${pack.forWords})` : `${WB_START}(?:${pack.forWords})${WB_END}`, 'iu');
    const hasDate = applyRules(pack.futureDateRules, text, ctx.today).date != null;
    const bare = pack.tokenizer === 'space' && intent[0].trim().split(' ').length === 1;
    // "save 50 a week": an amount per period is a saving plan, even with nothing it is for.
    const looksLikeGoal = forRe.test(text) || hasDate || !bare || (pack.perPeriod?.test(text) ?? false);
    if (looksLikeGoal) return parseGoal(text, raw, ctx, pack);
  }
  if (isDebtGoal(text, pack, ctx.today)) return parseGoal(text, raw, ctx, pack);

  // ---- Contribution to an existing goal ----
  if (ctx.goals.length > 0 && pack.contributionVerbs.test(text)) {
    const m = pack.tokenizer === 'cjk'
      ? text.match(new RegExp(`(.+?)(?:${pack.contributionPreps})`, 'u'))
      : text.match(new RegExp(`${WB_START}(?:${pack.contributionPreps})\\s+(?:${pack.articles.source.replace(/^\^|\+$/g, '')})?(.+?)(?:\\s+(?:${pack.goalWords}))?$`, 'iu'));
    const said = m ? m[1].replace(pack.currencyWords, ' ').replace(/\d+(?:\.\d+)?/g, ' ').replace(new RegExp(pack.contributionVerbs.source, 'gu'), ' ').trim() : '';
    // "add 50 to it" right after making a goal: the newest open goal is the one meant.
    const newest = pack.goalPronoun && said && pack.goalPronoun.test(said) ? [...ctx.goals].filter((g) => !g.completed).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] ?? null : null;
    const goal = newest ?? (m ? findGoal(said, ctx.goals, c) : null);
    if (goal) {
      const r = baseResult(raw, ctx.today);
      const dated = applyRules(pack.pastDateRules, text, ctx.today);
      if (dated.date) { r.occurredAt = dated.date; r.dateExplicit = true; }
      const amt = extractAmount(dated.text, pack);
      r.kind = 'contribution';
      r.goalId = goal.id;
      r.goalName = goal.name;
      r.amount = amt.amount;
      r.type = 'expense';
      r.typeConfidence = 0.9;
      const payCat = goal.kind === 'debt' ? 'debt' : 'savings';
      r.categoryId = ctx.categories.find((cat) => cat.id === payCat && !cat.archived)?.id ?? null;
      r.categoryConfidence = 0.9;
      r.note = null;
      r.confidence = r.amount ? 0.9 : 0.3;
      r.needsReview = !r.amount;
      if (!r.amount) r.hints.push(HINT.contributionAmount);
      // Money toward a goal moves the goal by the same number, so it stays in the app's currency, and says so.
      else if (otherCurrencySaid(raw, ctx)) r.hints.push(HINT.currencyDiffers);
      return r;
    }
  }

  // ---- Regular transaction ----
  const r = baseResult(raw, ctx.today);
  r.kind = 'transaction';

  const dated = applyRules(pack.pastDateRules, text, ctx.today);
  if (dated.date) { r.occurredAt = dated.date; r.dateExplicit = true; }
  text = dated.text;

  // "netflix 15.99 every month": the pace names a repeating entry the card can set up, and its words leave the note
  // either way. It goes before the amount so "toutes les deux semaines" never hands over its "deux" as the money.
  const pace = pack.perPeriod ? text.match(pack.perPeriod) : null;
  if (pace) text = text.replace(new RegExp(pack.perPeriod!.source, 'giu'), ' ').replace(/\s+/g, ' ').trim();

  const amt = extractAmount(text, pack);
  r.amount = amt.amount;
  text = amt.text;
  if (pace && r.amount != null) r.repeat = repeatFrequency(pace[0], pack);

  // "spent 40 on groceries last payday": the pay word is a time, so the type and the category are read without it.
  const typeText = pack.notIncome ? text.replace(pack.notIncome, ' ').replace(/\s+/g, ' ').trim() : text;
  const typeGuess = detectType(typeText, c);
  const cat = detectCategory(typeText, ctx, pack);

  let type: TxType;
  let typeConfidence: number;
  if (typeGuess.type) {
    type = typeGuess.type;
    typeConfidence = typeGuess.confidence;
    if (cat && cat.kind !== type && cat.confidence >= 0.9) typeConfidence = 0.7;
  } else if (cat) {
    type = cat.kind;
    typeConfidence = 0.8;
  } else {
    type = 'expense';
    typeConfidence = 0.6;
  }
  r.type = type;
  r.typeConfidence = typeConfidence;

  const has = (id: string) => ctx.categories.some((cat2) => cat2.id === id && !cat2.archived);
  if (cat && cat.kind === type) {
    r.categoryId = cat.categoryId;
    r.categoryConfidence = cat.confidence;
  } else if (cat && cat.kind !== type) {
    const remapped = cat.categoryId === 'gift_income' ? 'shopping' : null;
    const fallback = type === 'income' ? FALLBACK_INCOME_CATEGORY_ID : FALLBACK_EXPENSE_CATEGORY_ID;
    const target = remapped && has(remapped) ? remapped : fallback;
    r.categoryId = has(target) ? target : null;
    r.categoryConfidence = remapped ? 0.7 : 0.35;
  } else {
    const fallback = type === 'income' ? FALLBACK_INCOME_CATEGORY_ID : FALLBACK_EXPENSE_CATEGORY_ID;
    r.categoryId = has(fallback) ? fallback : null;
    r.categoryConfidence = 0.35;
  }

  let leftover = text;
  // Chinese and Japanese write no spaces, so a verb of two characters or more ("花了", "買った") is taken out where it
  // stands; a single character ("花" in "花店") could be part of a word and stays. Korean verbs carry their endings.
  const verbInside = (pack.code === 'zh' || pack.code === 'ja') && typeGuess.verb != null && typeGuess.verb.trim().length >= 2;
  if (typeGuess.verb) leftover = leftover.replace(new RegExp(verbInside ? escapeRegex(typeGuess.verb) : `${WB_START}${escapeRegex(typeGuess.verb)}${WB_END}`, 'iu'), ' ');
  // "returned the shoes, got 60 back" says money in twice; a second phrasing of it does not belong in the note
  // (a single word is kept: "me cayó la nómina" names the pay).
  if (type === 'income' && typeGuess.verb && c.incomePhraseRe) for (let pass = 0; pass < 2; pass += 1) leftover = leftover.replace(c.incomePhraseRe, ' ');
  r.note = restoreCase(deriveNote(leftover, pack), raw);
  // "me pagaron 2400" with nothing else said: the verb alone means a paycheck.
  if (type === 'income' && !cat && !r.note && typeGuess.verb && pack.bareIncomeIsPay?.test(typeGuess.verb.trim()) && has('salary')) {
    r.categoryId = 'salary';
    r.categoryConfidence = 0.7;
  }

  if (!r.amount) {
    r.confidence = 0;
    r.hints.push(HINT.noAmount);
  } else {
    r.confidence = Math.min(amt.confidence, 0.5 * typeConfidence + 0.5 * Math.max(r.categoryConfidence, 0.35) + 0.15);
    if (amt.multiple && amt.confidence < 0.8) r.hints.push(HINT.multipleNumbers);
    if (r.categoryConfidence < 0.5) r.hints.push(HINT.unsureCategory);
    if (typeConfidence < 0.7) r.hints.push(type === 'expense' ? HINT.assumedExpense : HINT.assumedIncome);
    // "20 euros on groceries" into a dollar budget: the number is kept as said, and the card asks what it came to.
    const said = otherCurrencySaid(raw, ctx);
    if (said) r.currency = said;
  }
  r.confidence = Math.max(0, Math.min(1, r.confidence));
  r.needsReview = !r.amount || r.confidence < 0.55;
  return r;
}

/**
 * Splits "spent $67.99 at Macy's and $121.53 at Fleming's" into one segment per
 * amount, cutting at a list separator between two amounts. Space-separated
 * languages cut at the last separator before the next amount; CJK languages
 * (where whitespace itself separates phrases) cut at the first one. Returns
 * the whole text as a single segment when there is nothing to split.
 */
export function splitEntries(text: string, pack: LanguagePack): string[] {
  const all = findAmounts(text, pack);
  const marked = all.filter((a) => a.marked);
  const amounts = marked.length >= 2 ? marked : all;
  if (amounts.length < 2) return [text];
  const alt = [...pack.listSeparators].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const cjk = pack.tokenizer === 'cjk';
  const sepRe = cjk
    ? new RegExp(`(?:${alt}|\\s+)`, 'gu')
    : new RegExp(`(?:\\s*[,;]\\s*|\\s+(?:${alt})\\s+)`, 'giu');
  const cuts: { start: number; end: number }[] = [];
  for (let i = 0; i + 1 < amounts.length; i += 1) {
    const from = amounts[i].end;
    const to = amounts[i + 1].start;
    const between = text.slice(from, to);
    let chosen: RegExpExecArray | null = null;
    let m: RegExpExecArray | null;
    sepRe.lastIndex = 0;
    while ((m = sepRe.exec(between)) !== null) {
      if (m[0].length === 0) { sepRe.lastIndex += 1; continue; }
      chosen = m;
      if (cjk) break;
    }
    if (chosen) cuts.push({ start: from + chosen.index, end: from + chosen.index + chosen[0].length });
  }
  if (cuts.length === 0) return [text];
  const out: string[] = [];
  let pos = 0;
  for (const c of cuts) { out.push(text.slice(pos, c.start).trim()); pos = c.end; }
  out.push(text.slice(pos).trim());
  return out.filter(Boolean);
}

const ABBREV = /(?:\b(?:jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|mr|mrs|ms|dr|st|vs|approx|ca|etc|ene|abr|ago|dic|janv|févr|fevr|juil|déc|gen|mag|giu|lug|set|sett|ott|okt|dez|nr|ca|bzw|z\.b|u\.a)|\b\p{L})\.$/iu;

/**
 * Splits free text into sentences on . ! ? and CJK equivalents, keeping decimals and
 * abbreviations intact. With `ordinalDots` (German), "am 1. um 9 Uhr" and "3. September"
 * keep their day ordinal: a one- or two-digit number, a dot and then a lowercase word or a digit.
 */
export function splitSentences(raw: string, ordinalDots = false): string[] {
  const parts: string[] = [];
  let buf = '';
  const chars = [...raw];
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    buf += ch;
    const next = chars[i + 1] ?? '';
    if (ch === '\n') { parts.push(buf); buf = ''; continue; }
    if (ch === '。' || ch === '！' || ch === '？') { parts.push(buf); buf = ''; continue; }
    if ((ch === '.' || ch === '!' || ch === '?') && (next === '' || /\s/.test(next))) {
      const prev = chars[i - 1] ?? '';
      if (ch === '.' && (/\d/.test(prev) && /\d/.test(chars[i + 2] ?? '') || ABBREV.test(buf.trim()))) continue;
      if (ch === '.' && ordinalDots && /(?<!\d)\d{1,2}\.$/.test(buf) && /[\p{Ll}\d]/u.test(chars[i + 2] ?? '')) continue;
      parts.push(buf);
      buf = '';
    }
  }
  if (buf.trim()) parts.push(buf);
  // "Payday! 2400" or "給料日！25万円": a bare amount belongs to the words before it.
  const out: string[] = [];
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    const prev = out[out.length - 1];
    if (prev !== undefined && !/\d/.test(prev) && BARE_AMOUNT.test(p)) out[out.length - 1] = `${prev} ${p}`;
    else out.push(p);
  }
  return out;
}

/** A sentence that is only an amount, with at most a currency word or sign. */
const BARE_AMOUNT = /^[^\p{L}\p{N}]*\d[\d.,\s]*(?:\s?(?:k|万|萬|千|円|元|块|塊|원|만|천|euros?|eur|dollars?|bucks|usd|€|\$|£|¥|₩))*[^\p{L}\p{N}]*$/iu;

/**
 * Parses free text that may describe several entries, in one sentence or
 * many. Goals and contributions are never split. A date phrase and an
 * income/expense verb carry forward to later entries that have none
 * ("yesterday I spent 12 on lunch and 40 on gas. Then $9 at Zizzle.").
 */
const MAX_QUESTION_LENGTH = 160;

/** A name said for a repeating entry or a goal: the words as said, lower-cased, trimmed of punctuation. */
const saidName = (s: string) => s.toLowerCase().replace(/^[\s,.;:!?¿¡'"()]+|[\s,.;:!?¿¡'"()]+$/gu, '').trim();

/**
 * "pause netflix", "stop the gym", "delete the spotify subscription", "mark the trip goal done", "reopen the car fund".
 * A command only when the words name a repeating entry (`ctx.ruleNames`) or a goal that exists; otherwise the
 * sentence goes on to be a correction, a question or an entry.
 */
/**
 * A number makes it an entry ("cancel netflix 15.99" is the cancellation fee, "veinticinco dólares" is money), never
 * a command. Number words count in the space-tokenized languages; in the CJK ones a counter ("もう一回") is not money,
 * so only digits as said count.
 */
function saysNumber(raw: string, text: string, pack: LanguagePack): boolean {
  return /\d/.test(raw) || (pack.tokenizer === 'space' && /\d/.test(text));
}

function parseControl(raw: string, ctx: ParseContext, pack: LanguagePack): VoiceCommand | null {
  const text = prepare(raw, pack);
  if (!text || saysNumber(raw, text, pack)) return null;
  // A goal named with its finishing or reopening words comes first: "再開" reopens a goal as well as resuming a rule.
  const gc = pack.goalControl;
  if (gc && ctx.goals.length) {
    const c = compile(pack);
    for (const action of ['reopen', 'done'] as const) {
      const m = gc[action]?.exec(text);
      const target = m ? saidName(m.slice(1).find((g) => g != null) ?? '') : '';
      if (!target) continue;
      // The goal in the state the words expect first, else any goal by that name: the flow then says it is already there.
      const wanted = ctx.goals.filter((g) => (action === 'done' ? !g.completed : g.completed));
      const goal = findGoal(target, wanted.map((g) => ({ ...g, completed: false })), c) ?? findGoal(target, ctx.goals.map((g) => ({ ...g, completed: false })), c);
      if (goal) return { goal: { action, id: goal.id } };
    }
  }
  const rc = pack.ruleControl;
  if (rc && ctx.ruleNames) {
    for (const action of ['remove', 'resume', 'pause'] as const) {
      const m = rc[action]?.exec(text);
      const target = m ? saidName(m.slice(1).find((g) => g != null) ?? '') : '';
      if (!target || target.length > 80) continue;
      if (ctx.ruleNames.some((n) => n.includes(target) || target.includes(n))) return { rule: { action, target } };
      // "pause hulu" with no such rule: still a command, answered with what did not match, not an entry card.
      if (rc.strong?.test(text)) return { rule: { action, target } };
    }
  }
  return null;
}

/** "switch to spanish", "change currency to euros", "dark mode", "what can I say": a setting or the Help screen. */
function parseSpokenSetting(raw: string, pack: LanguagePack): VoiceCommand | null {
  const text = prepare(raw, pack);
  const sc = pack.settingsControl;
  if (!text || !sc || saysNumber(raw, text, pack)) return null;
  if (sc.help?.test(text)) return { help: true };
  if (sc.languageLead?.test(text) && sc.languages) for (const [code, re] of Object.entries(sc.languages)) if (re.test(text)) return { language: code };
  if (sc.currencyLead?.test(text) && sc.currencies) for (const [code, re] of Object.entries(sc.currencies)) if (re.test(text)) return { currency: code };
  if (sc.themeLead?.test(text) && sc.themes) for (const theme of ['dark', 'light', 'system'] as const) if (sc.themes[theme]?.test(text)) return { theme };
  return null;
}

/** "same again", "another coffee", "log that again": the last entry (matching the words, if any) opens again, dated today. */
function parseAgain(raw: string, pack: LanguagePack): VoiceCommand | null {
  const text = prepare(raw, pack);
  if (!text || !pack.againLead || saysNumber(raw, text, pack)) return null;
  const m = pack.againLead.exec(text);
  if (!m) return null;
  const target = saidName(m.slice(1).find((g) => g != null) ?? '');
  return { again: { target: target || null } };
}

/**
 * One purchase across several categories. "costco 60, 40 groceries 20 household": the first amount is the total and
 * the rest, each followed by words, add up to it. "split 60 between groceries and household": equal parts, or each
 * part with its own amount. Returns the entries, with the purchase as the note, or null.
 */
function parseSplit(raw: string, ctx: ParseContext, pack: LanguagePack): ParseResult[] | null {
  const text = prepare(raw, pack);
  if (!text) return null;
  // "split 60 euros between groceries and household": the currency was said once, for the whole purchase.
  const said = otherCurrencySaid(raw, ctx);
  const build = (note: string | null, parts: { amount: number; words: string }[]): ParseResult[] | null => {
    if (parts.length < 2 || parts.some((p) => !(p.amount > 0))) return null;
    return parts.map((p) => {
      const r = parseInput(`${p.amount} ${p.words}`.trim(), ctx);
      r.kind = 'transaction';
      if (said) r.currency = said;
      r.amount = p.amount;
      r.raw = raw;
      // The purchase names the entry; the part's words name the category and stay in the note only when they are not one.
      const isCategory = r.categoryId != null && r.categoryConfidence >= 0.8;
      r.note = restoreCase(note && isCategory ? note : note ? `${note} ${p.words}` : p.words, raw) ?? r.note;
      r.needsReview = false;
      r.confidence = Math.max(r.confidence, 0.8);
      return r;
    });
  };
  // "split 60 between groceries and household" / "split 60 into 40 groceries and 20 household"
  const sl = pack.splitLead?.exec(text);
  if (sl) {
    const head = sl[1] ?? '';
    const tail = sl[2] ?? '';
    const total = extractAmount(head, pack);
    const names = tail.split(pack.splitJoin ?? /\s*(?:,|;| and )\s*/u).map((s) => s.trim()).filter(Boolean);
    if (total.amount != null && names.length >= 2 && names.length <= 6) {
      const withAmounts = names.map((n) => extractAmount(n, pack));
      const parts = withAmounts.every((w) => w.amount != null)
        ? withAmounts.map((w) => ({ amount: w.amount!, words: w.text }))
        : names.map((n, i) => ({ amount: Math.round((total.amount! / names.length) * 100) / 100 + (i === 0 ? Math.round((total.amount! - Math.round((total.amount! / names.length) * 100) / 100 * names.length) * 100) / 100 : 0), words: n }));
      const sum = parts.reduce((a, p) => a + p.amount, 0);
      if (Math.abs(sum - total.amount) < 0.011) return build(total.text.trim() || null, parts);
    }
  }
  // "costco 60, 40 groceries 20 household"
  const amounts = findAmounts(text, pack);
  if (amounts.length >= 3 && amounts.length <= 7) {
    const [first, ...rest] = amounts;
    const sum = rest.reduce((a, c) => a + c.value, 0);
    if (Math.abs(sum - first.value) < 0.011 && first.value > 0) {
      const note = text.slice(0, first.start).replace(/[,;:]+$/u, '').trim();
      const parts: { amount: number; words: string }[] = [];
      for (let i = 0; i < rest.length; i += 1) {
        const words = text.slice(rest[i].end, i + 1 < rest.length ? rest[i + 1].start : text.length).replace(/^[\s,;:]+|[\s,;:]+$/gu, '').replace(/\s+(?:and|y|et|und|e)$/iu, '').trim();
        if (!words || !/\p{L}/u.test(words)) return null;
        parts.push({ amount: rest[i].value, words });
      }
      return build(note || null, parts);
    }
  }
  return null;
}

/** "how much have I spent this week on Starbucks?" -> a question result, or null when the text is not a question. */
function parseQuestionText(raw: string, ctx: ParseContext, pack: LanguagePack): ParseResult | null {
  // Questions are short sentences; long input is an entry (or noise) and skips these patterns.
  if (raw.length > MAX_QUESTION_LENGTH) return null;
  const text = prepare(raw, pack);
  if (!text) return null;
  // "remind me to check how much I spent" is a reminder, not a question.
  if (pack.reminder.lead.test(text)) return null;
  const q = parseQuestion(text, pack.question, {
    categories: ctx.categories,
    categoryLabels: ctx.categoryLabels,
    detect: (t) => { const m = detectCategory(t, ctx, pack); return m ? { categoryId: m.categoryId, matched: m.matched } : null; },
    restoreCase: (fragment) => restoreCase(fragment, raw) ?? fragment,
    amount: (t) => { const a = extractAmount(t, pack); return { amount: a.multiple ? null : a.amount, text: a.text }; },
    pastDate: (t) => { const d = applyRules(pack.pastDateRules, t, ctx.today); return { date: d.date, text: d.text, phrase: d.phrase }; },
    isGoal: pack.goalLead.test(text) || (pack.goalIntent.test(text) && !pack.goalPastVerbs.test(text)) || isDebtGoal(text, pack, ctx.today),
  });
  if (!q) return null;
  return { ...baseResult(raw, ctx.today), kind: 'question', type: q.type, question: q, confidence: 0.9, needsReview: false };
}

const MAX_CORRECTION_LENGTH = 100;

/** A category named by the words: its name or label, a word that starts it ("dining" is "Dining out"), then the dictionary. */
export function categoryFromWords(words: string, ctx: ParseContext, pack: LanguagePack = getPack(ctx.language)): { categoryId: string; matched: string } | null {
  const key = words.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!key) return null;
  const compact = key.replace(/\s+/g, '');
  const forms = [key, ...(pack.tokenizer === 'space' && pack.singularForms ? pack.singularForms(key) : [])];
  const active = ctx.categories.filter((cat) => !cat.archived);
  const namesOf = (cat: Category) => [cat.name, ctx.categoryLabels?.[cat.id]].filter((n): n is string => typeof n === 'string' && !!n).map((n) => n.toLowerCase().trim());
  for (const cat of active) if (namesOf(cat).some((n) => forms.includes(n) || n.replace(/\s+/g, '') === compact)) return { categoryId: cat.id, matched: words };
  if (pack.tokenizer === 'space') {
    for (const cat of active) {
      const parts = namesOf(cat).flatMap((n) => n.split(/\s*[/&,]\s*/u)).map((x) => x.trim()).filter(Boolean);
      if (parts.some((x) => forms.includes(x) || forms.includes(x.split(/\s+/u)[0]))) return { categoryId: cat.id, matched: words };
    }
  }
  const m = detectCategory(key, ctx, pack);
  return m && m.matched ? { categoryId: m.categoryId, matched: m.matched } : null;
}

/** "actually it was 14", "make that dining", "that was yesterday", "delete that": a change to the last entry, or null. */
function parseCorrectionText(raw: string, ctx: ParseContext, pack: LanguagePack): ParseResult | null {
  const rules = pack.correction;
  if (!rules || raw.length > MAX_CORRECTION_LENGTH) return null;
  const text = prepare(raw, pack).replace(/[.。]+$/u, '').trim();
  if (!text) return null;
  // "erano 14 non 12", "it was 14 not 12": for the plain lead the number being corrected is dropped first, so only
  // the new one is left. The named forms ("that uber was 32 not 23") read the whole sentence, tail included.
  const noTail = rules.notTail ? text.replace(rules.notTail, '').trim() : text;
  const base = baseResult(raw, ctx.today);
  if (rules.remove.test(text)) {
    return { ...base, kind: 'correction', correction: { remove: true, target: null, amount: null, categoryId: null, date: null }, confidence: 0.9, needsReview: false };
  }
  // "forget the spotify one", "delete the uber": removal of a named entry.
  const removeNamed = rules.removeTarget?.exec(text);
  if (removeNamed?.groups?.target) {
    const target = cleanTarget(removeNamed.groups.target, pack);
    if (target) return { ...base, kind: 'correction', correction: { remove: true, target, amount: null, categoryId: null, date: null }, confidence: 0.85, needsReview: false };
  }
  let target: string | null = null;
  let rest: string;
  const lead = rules.lead.exec(noTail);
  // "it was 15 not 51": with the old number named at the end, "it was" alone marks a fix.
  const tailLead = noTail !== text && rules.tailLead ? rules.tailLead.exec(noTail) : null;
  if (lead && lead.index === 0) {
    rest = noTail.slice(lead[0].length).trim();
  } else if (tailLead && tailLead.index === 0) {
    rest = noTail.slice(tailLead[0].length).trim();
  } else {
    // "that uber was 32 not 23", "change the uber to 32": a named entry and its new value.
    let named: RegExpExecArray | null = null;
    for (const re of rules.targetLeads ?? []) { named = re.exec(text); if (named?.groups?.target && named.groups.rest) break; named = null; }
    if (!named) return null;
    target = cleanTarget(named.groups!.target, pack);
    if (!target) return null;
    rest = named.groups!.rest.trim();
  }
  const c = compile(pack);
  const dated = applyRules(pack.pastDateRules, rest, ctx.today);
  rest = dated.text;
  const amt = extractAmount(rest, pack);
  if (amt.multiple) return null;
  rest = amt.text;
  let categoryId: string | null = null;
  let leftover = rest;
  const words = deriveNote(rest, pack);
  if (words) {
    // The words as said are tried too: tidying a note can take a verb off the front of a category word
    // ("买菜", groceries, would be read as "菜"), and the longer match is the one meant.
    const tidy = categoryFromWords(words, ctx, pack);
    const said = categoryFromWords(rest.trim(), ctx, pack);
    const cat = tidy && said ? (said.matched.length > tidy.matched.length ? said : tidy) : tidy ?? said;
    if (!cat) return null;
    categoryId = cat.categoryId;
    const at = leftover.toLowerCase().indexOf(cat.matched.toLowerCase());
    leftover = at >= 0 ? `${leftover.slice(0, at)} ${leftover.slice(at + cat.matched.length)}` : '';
    // Anything said besides the new value means this was not a correction after all.
    if (deriveNote(leftover, pack)) return null;
  }
  // "actually spent 14 on lunch" says what happened: a new entry, not a fix. The verb is looked for outside the
  // category's own words, so "改成买菜" (groceries, which holds 买 "buy") is still a fix.
  if (c.expenseRe.test(leftover) || c.incomeRe.test(leftover)) return null;
  if (amt.amount == null && dated.date == null && categoryId == null) return null;
  return {
    ...base,
    kind: 'correction',
    correction: { remove: false, target, amount: amt.amount, categoryId, date: dated.date },
    confidence: 0.9,
    needsReview: false,
  };
}

/** The words naming an entry, without articles or "entry"/"one" tails: "the spotify one" is "spotify". */
function cleanTarget(words: string, pack: LanguagePack): string | null {
  let s = words.trim().replace(pack.articles, '').replace(/\s+/g, ' ').trim();
  s = s.replace(/^(?:the|that|this|my|our)\s+/iu, '').replace(/\s+(?:one|entry|expense|purchase|thing|item|charge)$/iu, '').trim();
  return s && !/^\d/.test(s) ? s.toLowerCase() : null;
}

const ENTRY_KINDS = new Set<ParseKind>(['transaction', 'unknown', 'contribution']);

/**
 * Everything said in one go. With accounts, a sentence that names one ("lunch 12 with cash") is read without
 * those words and the entries carry the account; anything that is not an entry is read whole, as ever.
 */
export function parseEntries(input: string, ctx: ParseContext): ParseResult[] {
  const whole = parseAll(input, ctx);
  if (!ctx.accounts?.length || !whole.every((r) => ENTRY_KINDS.has(r.kind))) return whole;
  const pack = getPack(ctx.language);
  const said = accountSaid(input.trim(), ctx.accounts, pack.account, pack.tokenizer === 'space');
  if (!said) return whole;
  const rest = parseAll(said.rest, ctx);
  if (!rest.every((r) => ENTRY_KINDS.has(r.kind))) return whole;
  // "put 300 into savings" is money put away, not spending from the savings account: an account money goes into counts only for money in.
  if (said.how === 'toward' && !rest.every((r) => r.type === 'income' && r.kind !== 'contribution')) return whole;
  // "in cash" names an account, "put 50 in savings" a category, "paid 200 on the card" a debt: the looser words count
  // only when the entry is the same without the name, or still knows its category without it.
  if (said.how === 'loose' && !(rest.length === whole.length && rest.every((r, i) => {
    const w = whole[i];
    return r.kind === w.kind && r.type === w.type && r.amount === w.amount && r.goalId === w.goalId && (r.categoryId === w.categoryId || r.categoryConfidence >= 0.5);
  }))) return whole;
  return rest.map((r) => ({ ...r, accountId: said.accountId }));
}

function parseAll(input: string, ctx: ParseContext): ParseResult[] {
  const pack = getPack(ctx.language);
  const raw = input.trim();
  if (!raw) return [baseResult(raw, ctx.today)];
  const question = parseQuestionText(raw, ctx, pack);
  // "what's my balance", "how much is in checking": only for someone who keeps accounts, and never with an amount said.
  if (ctx.accounts?.length && raw.length <= MAX_QUESTION_LENGTH) {
    const q = question?.question;
    const bare = !q || (q.ask === 'left' && !q.categoryId && !q.categoryIds && !q.target);
    const balance = balanceAsked(prepare(raw, pack), ctx.accounts, pack.account, pack.tokenizer === 'space', bare);
    if (balance) return [{ ...baseResult(raw, ctx.today), kind: 'question', question: { type: 'expense', ask: 'balance', period: 'all', periodDefaulted: true, target: null, categoryId: null, categoryIds: null, fallbackCategoryId: null, accountId: balance.accountId }, confidence: 1, needsReview: false }];
  }
  // A plan ("set my groceries budget to 400") opens the plan card; money someone owes is answered. Neither is an entry nor a correction.
  if (question?.question?.ask === 'plan') {
    const q = question.question;
    return [{ ...baseResult(raw, ctx.today), kind: 'plan', amount: q.price ?? null, categoryId: q.categoryId ?? q.fallbackCategoryId ?? null, categoryConfidence: q.categoryId ? 1 : 0.6, note: q.target, confidence: 0.9, needsReview: false }];
  }
  if (question?.question?.ask === 'owed') return [question];
  // "pause netflix", "mark the trip goal done": only when the words name a repeating entry or a goal that exists.
  const control = raw.length <= MAX_QUESTION_LENGTH ? parseControl(raw, ctx, pack) : null;
  if (control) return [{ ...baseResult(raw, ctx.today), kind: 'command', command: control, confidence: 1, needsReview: false }];
  // "nimm den Spötter", "mets la voix taquine": a change of voice in the app's language is read before a fix, since the
  // verbs are the same ("take", "put") and what follows names a voice, never an amount, a category or a day.
  const voiceChange = pack.voiceControl && raw.length <= MAX_QUESTION_LENGTH && !saysNumber(raw, prepare(raw, pack), pack) ? parseVoiceCommand(raw, pack.voiceControl) : null;
  if (voiceChange && !question) return [{ ...baseResult(raw, ctx.today), kind: 'command', command: voiceChange, confidence: 1, needsReview: false }];
  const correction = parseCorrectionText(raw, ctx, pack);
  if (correction) return [correction];
  if (question) return [question];
  const command = raw.length <= MAX_QUESTION_LENGTH ? (pack.code === 'en' ? parseVoiceCommand(raw) : voiceChange) ?? parseSpokenSetting(raw, pack) ?? parseAgain(raw, pack) : null;
  if (command) return [{ ...baseResult(raw, ctx.today), kind: 'command', command, confidence: 1, needsReview: false }];
  // "costco 60, 40 groceries 20 household", "split 60 between groceries and household": several entries from one purchase.
  const split = parseSplit(raw, ctx, pack);
  if (split) return split;
  const sentences = splitSentences(raw, pack.code === 'de');
  const results: ParseResult[] = [];
  let sharedDate: string | null = null;
  let sharedType: { type: TxType; confidence: number } | null = null;
  let multi = false;

  for (const sentence of sentences) {
    const text = prepare(sentence, pack);
    if (!text) continue;
    const isGoal = pack.reminder.lead.test(text) || pack.goalLead.test(text) || (pack.goalIntent.test(text) && !pack.goalPastVerbs.test(text)) || isDebtGoal(text, pack, ctx.today);
    if (isGoal) { results.push(parseInput(sentence, ctx)); continue; }
    // "paid", "put" or "saved" may be a goal contribution; only when it really resolves to one does
    // the sentence stay whole, otherwise "gas 40 and got paid 500" still splits into two entries.
    if (ctx.goals.length > 0 && pack.contributionVerbs.test(text)) {
      const whole = parseInput(sentence, ctx);
      if (whole.kind === 'contribution') { results.push(whole); continue; }
    }

    const dated = applyRules(pack.pastDateRules, text, ctx.today);
    const segments = splitEntries(dated.text, pack);
    if (segments.length > 1 || sentences.length > 1) multi = true;
    const group = segments.length > 1
      ? segments.map((seg) => { const r = parseInput(seg, ctx); r.note = restoreCase(r.note, sentence); return r; })
      : [parseInput(sentence, ctx)];
    if (dated.date) sharedDate = dated.date;
    const lead = group[0];
    if (lead.typeConfidence >= 0.8) sharedType = { type: lead.type, confidence: lead.typeConfidence };

    for (const [i, r] of group.entries()) {
      if (sharedDate && !r.dateExplicit) { r.occurredAt = sharedDate; r.dateExplicit = true; }
      // "uber to the airport 45 and back 50": "back" is the same kind of thing as the entry before it.
      const prev = group[i - 1];
      if (prev && pack.continuation && r.categoryConfidence < 0.5 && r.note && pack.continuation.test(r.note) && prev.categoryId && prev.type === r.type) {
        r.categoryId = prev.categoryId;
        r.categoryConfidence = Math.min(prev.categoryConfidence, 0.8);
        r.hints = r.hints.filter((h) => h !== HINT.unsureCategory);
      }
      if (sharedType && r.typeConfidence <= 0.6) {
        if (r.type !== sharedType.type) {
          r.type = sharedType.type;
          const fallback = r.type === 'income' ? FALLBACK_INCOME_CATEGORY_ID : FALLBACK_EXPENSE_CATEGORY_ID;
          if (r.categoryConfidence < 0.5) r.categoryId = ctx.categories.some((c) => c.id === fallback && !c.archived) ? fallback : null;
        }
        r.typeConfidence = 0.8;
        r.hints = r.hints.filter((h) => h !== HINT.assumedExpense && h !== HINT.assumedIncome);
      }
      if (segments.length > 1) r.hints = r.hints.filter((h) => h !== HINT.multipleNumbers);
      if (r.amount != null) {
        r.confidence = Math.min(0.95, 0.5 * r.typeConfidence + 0.5 * Math.max(r.categoryConfidence, 0.35) + 0.15);
        r.needsReview = r.confidence < 0.55;
      }
      results.push(r);
    }
  }
  if (!multi && results.length === 1) return [parseInput(raw, ctx)];
  return results.length ? results : [baseResult(raw, ctx.today)];
}

/**
 * Words from a phrase worth remembering when the user corrects the category.
 * Skips stopwords, numbers and anything shorter than three letters. For CJK
 * languages the whole leftover phrase is remembered as one key.
 */
export function learnableWords(rawInput: string, language?: string): string[] {
  const pack = getPack(language);
  const c = compile(pack);
  const text = prepare(rawInput, pack);
  const dated = applyRules(pack.pastDateRules, text, '2000-01-01');
  const amt = extractAmount(dated.text, pack);
  let leftover = amt.text.replace(pack.currencyWords, ' ');
  leftover = leftover.replace(c.incomeRe, ' ').replace(c.expenseRe, ' ');
  if (pack.tokenizer === 'cjk') {
    const note = deriveNote(leftover, pack);
    const key = note?.toLowerCase().replace(/\s+/g, '') ?? '';
    return key.length >= 1 && key.length <= 12 ? [key] : [];
  }
  const words = tokenize(leftover);
  const out: string[] = [];
  for (const w of words) {
    if (w.length < 3 || c.stopwords.has(w) || /^\d+$/.test(w)) continue;
    if (c.incomeRe.test(w) || c.expenseRe.test(w)) continue;
    if (!out.includes(w)) out.push(w);
  }
  return out;
}
