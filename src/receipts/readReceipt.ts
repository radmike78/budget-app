/**
 * Reads the text of a shop receipt: the total, the shop and the day. Pure.
 *
 * The text comes from the phone's own scanner (the keyboard's "Scan Text", or text copied out of a photo)
 * or from a paste, so it may be whole lines or one flat run of words. Nothing here saves anything: the
 * reading becomes an ordinary confirmation card, where every part of it can be changed.
 */
import { findMoney, type MoneyToken } from '@/statements/money';
import { findDates, resolveDate } from '@/statements/dates';
import { MAX_RECEIPT_LENGTH } from '@/lib/validate';

/** Longer text than this is cut before it is read, so a crafted paste cannot stall the phone. */
export const MAX_RECEIPT_TEXT = MAX_RECEIPT_LENGTH;

export interface ReceiptReading {
  total: number | null;
  /** True when a "total" word named the amount; false when it is only the largest amount on the receipt. */
  totalNamed: boolean;
  /** YYYY-MM-DD, never in the future; null when the receipt shows none that reads. */
  date: string | null;
  merchant: string | null;
}

/** Words that name the amount to pay. Strength 3 says it outright, 2 is a plain "total", 1 is a looser word. */
const TOTAL_WORDS: { re: RegExp; strength: number }[] = [
  { strength: 3, re: /(?<![\p{L}])(?:grand total|total due|amount due|balance due|total to pay|total amount|total a pagar|importe total|total ttc|montant ttc|montant total|net [àa] payer|montant [àa] payer|[àa] payer|gesamtbetrag|gesamtsumme|endbetrag|zu zahlen|zahlbetrag|totale complessivo|importo totale|totale da pagare|da pagare|totale euro|total eur)(?![\p{L}])/giu },
  { strength: 3, re: /合計金額|お会計|お買上計|お買上げ計|ご請求額|総合計|결제 ?금액|받을 ?금액|총 ?결제|应付金额|應付金額|实付金额|實付金額|应付|應付|实付|實付|应收|應收/gu },
  { strength: 2, re: /(?<![\p{L}])(?:total|totale|summe|gesamt|sumă|suma)(?![\p{L}])/giu },
  { strength: 2, re: /合計|総計|합계|총액|총 ?금액|合计|总计|總計|总额|總額/gu },
  { strength: 1, re: /(?<![\p{L}])(?:importe|importo|montant|betrag|amount)(?![\p{L}])/giu },
];

/** Part sums, what was handed over, what came back, money off: an amount after one of these is not the total. */
const OTHER_AMOUNT = /(?<![\p{L}])(?:sub[\s-]?total|subtotale|sous[\s-]?total|zwischensumme|parziale|total (?:tax|vat|savings?|discounts?|items?|qty|units|points)|total (?:art[ií]culos|unidades|ahorro|descuentos?|iva)|total (?:articles|remises?|tva)|totale (?:articoli|pezzi|sconti|iva)|summe (?:mwst|artikel)|tip|gratuity|propina|pourboire|trinkgeld|mancia|change|cambio|vuelto|rendu|monnaie|r[üu]ckgeld|resto|cash|efectivo|esp[èe]ces|bargeld|gegeben|contanti|tendered|paid|pagado|pay[ée]|bezahlt|pagato|discount|descuento|remise|rabatt|sconto|savings?|points?)(?![\p{L}])|小計|小计|お預り|お預かり|お釣り|おつり|釣銭|現金|소계|받은 ?돈|거스름돈|거스름|현금|找零|找赎|现金|优惠|折扣|点数/giu;
/** Tax lines. "Total incl. tax 12.00" is still the total, so a tax word does not end a total word's reach. */
const TAX_AMOUNT = /(?<![\p{L}])(?:tax|vat|tva|iva|mwst|ust)(?![\p{L}])|消費税|内税|外税|税(?![込抜])|부가세|세금|税额|稅額/giu;

function spans(text: string, re: RegExp): [number, number][] {
  const out: [number, number][] = [];
  re.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.push([m.index, m.index + m[0].length]);
  return out;
}

/** Words on a receipt's first lines that are not the shop's name. */
const NOT_MERCHANT = /(?<![\p{L}])(?:receipt|invoice|tax invoice|order|welcome|thank|thanks|customer|copy|tel|phone|fax|www|http|https|recibo|ticket|factura|gracias|bienvenid[oa]s?|re[çc]u|facture|merci|bienvenue|quittung|rechnung|beleg|kassenbon|danke|willkommen|scontrino|ricevuta|fattura|grazie|benvenut[oi])(?![\p{L}])|領収|レシート|ありがとう|いらっしゃいませ|영수증|감사합니다|어서 ?오세요|小票|收据|收據|发票|發票|谢谢|謝謝|欢迎|歡迎/iu;

const LETTERS = /\p{L}/gu;
const DIGITS = /\d/g;
const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;
const cents = (n: number) => Math.round(n * 100) / 100;

function totalWords(text: string): { start: number; end: number; strength: number }[] {
  const skip = spans(text, OTHER_AMOUNT);
  let m: RegExpExecArray | null;
  const out: { start: number; end: number; strength: number }[] = [];
  for (const { re, strength } of TOTAL_WORDS) {
    re.lastIndex = 0;
    while ((m = re.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      // "subtotal", "total tax": a total word inside a line that is not the total.
      if (skip.some(([a, b]) => start < b && end > a)) continue;
      // A stronger phrase already covers these words ("total" inside "total due").
      if (out.some((o) => start < o.end && end > o.start)) continue;
      out.push({ start, end, strength });
    }
  }
  return out;
}

/** How far after a total word its amount may stand: the rest of its line and the next, or a few words in flat text. */
const REACH = 48;

function amountAfter(text: string, from: number, tokens: MoneyToken[], stops: number[]): MoneyToken | null {
  const nextStop = stops.find((s) => s > from) ?? Infinity;
  for (const t of tokens) {
    if (t.start < from) continue;
    if (t.start - from > REACH || t.start >= nextStop) return null;
    // More than one line break between the word and the number: the number belongs to something else.
    if (count(text.slice(from, t.start), /\n/g) > 1) return null;
    return t;
  }
  return null;
}

function readTotal(text: string): { total: number | null; named: boolean } {
  const tokens = findMoney(text).filter((t) => t.value > 0 && !t.negative);
  if (!tokens.length) return { total: null, named: false };
  const words = totalWords(text);
  // The next "not the total" word ends a total word's reach: "TOTAL  CASH 20.00" has no total on that line.
  const other = spans(text, OTHER_AMOUNT);
  const stops: number[] = [...words.map((w) => w.start), ...other.map(([a]) => a)].sort((a, b) => a - b);
  let best: { value: number; strength: number } | null = null;
  for (const w of words) {
    const t = amountAfter(text, w.end, tokens, stops);
    if (!t) continue;
    if (!best || w.strength > best.strength || (w.strength === best.strength && t.value > best.value)) best = { value: t.value, strength: w.strength };
  }
  if (best) return { total: cents(best.value), named: true };
  // No word names it: the largest amount that is not what was handed over or what came back.
  let largest: number | null = null;
  for (const t of tokens) {
    const before = text.slice(Math.max(0, t.start - 24), t.start);
    if (spans(before, OTHER_AMOUNT).length || spans(before, TAX_AMOUNT).length) continue;
    if (largest == null || t.value > largest) largest = t.value;
  }
  return { total: largest == null ? null : cents(largest), named: false };
}

function readDate(text: string, language: string, today: string): string | null {
  for (const hit of findDates(text, language)) {
    // "12.05" is twelve and five cents far more often than the 5th of December: a day with a dot needs its year.
    if (hit.year == null && /^\d{1,2}\.\d{1,2}$/.test(hit.raw.trim())) continue;
    const date = resolveDate(hit, null, today);
    if (date && date <= today) return date;
  }
  return null;
}

/** "S.A.", "GmbH", "Inc.": the company form closing a shop's name. */
const LEGAL_FORM = /[\s,]+(?:s\.?a\.?u?\.?|s\.?l\.?u?\.?|s\.?r\.?l\.?|s\.?p\.?a\.?|s\.?a\.?s\.?|sarl|gmbh(?: & co\.? kg)?|ag|kg|inc\.?|llc|ltd\.?|plc|co\.?|corp\.?)$/iu;
const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s\-'’&/])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());

function tidyName(raw: string): string | null {
  let name = raw.replace(/[*#|_=~<>]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–—.,:;]+|[\s\-–—.,:;]+$/g, '').trim();
  // The company form is not part of the name anyone would write in a note.
  name = name.replace(LEGAL_FORM, '').trim();
  if (name.length > 40) name = name.slice(0, 40).replace(/\s+\S*$/, '').trim();
  if (count(name, LETTERS) < 2) return null;
  // A name in capitals from the printer reads better in the note as a name.
  if (name === name.toUpperCase() && name !== name.toLowerCase()) name = titleCase(name);
  return name;
}

function readMerchant(text: string): string | null {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length >= 3) {
    for (const line of lines.slice(0, 6)) {
      if (NOT_MERCHANT.test(line)) continue;
      if (count(line, DIGITS) > count(line, LETTERS)) continue;
      if (findMoney(line).length) continue;
      const name = tidyName(line);
      if (name) return name;
    }
    return null;
  }
  // One flat run of words: the name is what stands before the first number.
  const head = text.slice(0, 80);
  const firstDigit = head.search(/\d/);
  const lead = (firstDigit < 0 ? head : head.slice(0, firstDigit)).trim();
  if (!lead || NOT_MERCHANT.test(lead)) return null;
  const words = lead.split(/\s+/).slice(0, 4).join(' ');
  return tidyName(words);
}

/**
 * Whether text put into the entry bar is a receipt rather than a sentence: several amounts and a word for the
 * total, or many lines of amounts. An ordinary sentence, however many things it lists, is left to the parser.
 */
export function looksLikeReceipt(input: string): boolean {
  const text = input.slice(0, MAX_RECEIPT_TEXT);
  if (text.length < 40) return false;
  const amounts = findMoney(text).length;
  if (amounts < 3) return false;
  const lines = count(text, /\n/g);
  if (totalWords(text).length > 0) return amounts >= 4 || lines >= 3 || text.length >= 160;
  return lines >= 4 && amounts >= 4;
}

/** Reads a receipt's text. `language` decides how "03/04" is read; `today` keeps the day out of the future. */
export function readReceipt(input: string, opts: { language: string; today: string }): ReceiptReading {
  const text = input.slice(0, MAX_RECEIPT_TEXT);
  const { total, named } = readTotal(text);
  return { total, totalNamed: named, date: readDate(text, opts.language, opts.today), merchant: readMerchant(text) };
}
