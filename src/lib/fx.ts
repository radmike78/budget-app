/**
 * Entries paid in another currency. Pure.
 *
 * The app never fetches a rate: there is no server to ask and no host it may call. The person says what a
 * payment came to in their own currency once ("20 EUR, 21.63 on my card"), the rate that implies is kept on
 * the phone, and the next entry in that currency is filled in with it, to be corrected when the bank says
 * otherwise. An entry keeps what was paid and in which currency (`origAmount`, `origCurrency`); its `amount`
 * is always in the app's own currency, so totals, plans and answers never have to convert anything.
 *
 * A rate here is how much of the app's currency one unit of the other is worth.
 */
import { MAX_AMOUNT, toCurrencyUnits } from './money';

/** At most this many remembered rates; the one used longest ago goes first. */
export const MAX_RATES = 40;
export const MIN_RATE = 1e-7;
export const MAX_RATE = 1e7;

export type Rates = Record<string, number>;

export const isCurrencyCode = (c: unknown): c is string => typeof c === 'string' && /^[A-Z]{3}$/.test(c);
export const validRate = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= MIN_RATE && n <= MAX_RATE;

/** The other currency of an entry, or null when it is the app's own, missing or not a code. */
export function otherCurrency(code: string | null | undefined, home: string): string | null {
  return isCurrencyCode(code) && code !== home ? code : null;
}

/** What an amount in the other currency comes to at a rate, in the app's units (cents, or whole yen). Null when it does not read. */
export function convert(orig: number | null, rate: number | null, home: string): number | null {
  if (orig == null || !(orig > 0) || !validRate(rate)) return null;
  const value = toCurrencyUnits(orig * rate, home);
  return value > 0 && value <= MAX_AMOUNT ? value : null;
}

/** The rate two amounts imply, or null when either is missing or the result is outside what a rate can be. */
export function impliedRate(orig: number | null | undefined, homeAmount: number | null | undefined): number | null {
  if (orig == null || homeAmount == null || !(orig > 0) || !(homeAmount > 0)) return null;
  const rate = homeAmount / orig;
  return validRate(rate) ? rate : null;
}

/**
 * A rate the way people say it: with the number at one or above. "1 EUR = 1.0815 USD", but
 * "1 USD = 149.8 JPY" rather than "1 JPY = 0.006676 USD".
 */
export function rateWords(code: string, home: string, rate: number): { one: string; other: string; value: number } {
  return rate >= 1 ? { one: code, other: home, value: rate } : { one: home, other: code, value: 1 / rate };
}

/** Four significant digits, no trailing zeros: 1.082, 149.8, 1385. */
export function rateText(value: number, decimalComma = false): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const digits = Math.max(0, 3 - Math.floor(Math.log10(value)));
  const text = value.toFixed(Math.min(digits, 8)).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return decimalComma ? text.replace('.', ',') : text;
}

interface Stored { home: string; rates: Rates }

/** The remembered rates as kept in `app_state`: read like anything stored, and only for the currency they were given in. */
export function readRates(text: string | null | undefined, home: string): Rates {
  if (!text || text.length > 4000) return {};
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return {}; }
  if (!parsed || typeof parsed !== 'object') return {};
  const stored = parsed as Partial<Stored>;
  // Rates given against another currency say nothing once the app's currency has changed.
  if (stored.home !== home || !stored.rates || typeof stored.rates !== 'object') return {};
  const out: Rates = {};
  for (const code of Object.keys(stored.rates)) {
    if (Object.keys(out).length >= MAX_RATES) break;
    const rate = (stored.rates as Record<string, unknown>)[code];
    if (isCurrencyCode(code) && code !== home && validRate(rate)) out[code] = rate;
  }
  return out;
}

/** The text to keep after a rate was used (it moves to the end, the newest) or forgotten (`rate` null). */
export function withRate(rates: Rates, home: string, code: string, rate: number | null): string {
  const next: Rates = {};
  for (const [k, v] of Object.entries(rates)) if (k !== code && isCurrencyCode(k) && k !== home && validRate(v)) next[k] = v;
  if (rate != null && validRate(rate) && isCurrencyCode(code) && code !== home) next[code] = rate;
  const keys = Object.keys(next);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_RATES))) delete next[k];
  return JSON.stringify({ home, rates: next } satisfies Stored);
}

/** An entry's two fields for another currency: both, or neither. */
export function origFields(orig: number | null | undefined, code: string | null | undefined, home: string): { origAmount: number | null; origCurrency: string | null } {
  const currency = otherCurrency(code, home);
  return currency && orig != null && orig > 0 && orig <= MAX_AMOUNT ? { origAmount: Math.round(orig * 100) / 100, origCurrency: currency } : { origAmount: null, origCurrency: null };
}
