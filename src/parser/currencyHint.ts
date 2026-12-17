/**
 * The currency a sentence names, when it names one without doubt: "20 euros", "£5", "1200円".
 * Pure: no React Native.
 *
 * A currency word counts only right after a number ("20 euros", "5만원"; a sign or a code also right before
 * one: "€20", "EUR 20"), or in a sentence with
 * no digits at all (the amount was said in words: "twenty euros"). So "円山公園でランチ 1200", "병원 20",
 * "アイドルのライブ 5000" and "pound cake 6" name no currency: those are a park, a hospital, an idol and a cake.
 * "$" and "dollars" are read only against the app's own currency (see `spokenCurrency`); "kr" is left alone.
 */
const CODES: [RegExp, string][] = [
  [/€|\beuros?\b|\beuri\b|\beur\b|ユーロ|欧元|유로/giu, 'EUR'],
  // ("2 pounds of beef" is a weight.)
  [/£|\bpounds?\b(?!\s+of\b)|\bquid\b|\bgbp\b|英镑|ポンド|파운드/giu, 'GBP'],
  [/\byen\b|\bjpy\b|円|日元|엔/giu, 'JPY'],
  // ("won 100 on a scratch card" is the English verb, not the currency: a number or "on" after it says so.)
  [/₩|\bwon\b(?!\s*(?:[$€£¥]?\d|on\b|at\b|a\b|an\b|the\b|some\b|my\b|big\b|in\b|from\b|money\b))|\bkrw\b|원|韓元|ウォン/giu, 'KRW'],
  [/₹|\brupees?\b|\binr\b/giu, 'INR'],
  [/\bchf\b|\bfranken\b|\bfrancs?\b|\bfranchi\b/giu, 'CHF'],
  [/\bcad\b/giu, 'CAD'],
  [/\baud\b/giu, 'AUD'],
  [/\busd\b|\bus\s?dollars?\b|米ドル/giu, 'USD'],
  [/人民币|\brmb\b|\bcny\b|위안/giu, 'CNY'],
];

/** The currencies people call "dollars", and the ones they call "pesos"; both are written with "$". */
const DOLLARS = new Set(['USD', 'CAD', 'AUD', 'NZD', 'SGD', 'HKD', 'TWD']);
const PESOS = new Set(['MXN', 'ARS', 'COP', 'CLP', 'PHP']);
// The word for dollars, without a country in front of or behind it ("カナダドル", "dólares canadienses" name another one).
const DOLLAR_NAME = /(?<!\b(?:canadian|australian|aussie|new zealand|hong kong|singapore|taiwan|kanadische[rn]?|australische[rn]?)\s)\bdollars?\b(?!\s+(?:canadiens?|australiens?))|\bd[oó]lar(?:es)?\b(?!\s+(?:canadienses?|australianos?))|\bdollar[io]\b(?!\s+(?:canades[ei]|australian[io]))|(?<!カナダ|豪|香港|台湾|シンガポール|ニュージーランド)ドル|(?<!캐나다\s?|호주\s?|홍콩\s?)달러|美元|美金/giu;
const DOLLAR_SIGN = /(?<![A-Za-z])\$/gu;
const DOLLAR_WORDS = /\bdollars?\b|\bbucks?\b|\bd[oó]lar(?:es)?\b|\bdollar[io]\b|ドル|달러|美元|美金/giu;
const PESO_WORDS = /\bpesos?\b|ペソ|페소|比索/giu;

// A digit, or a numeral the East Asian languages write amounts with, right before; a digit right after.
const NUMBER_BEFORE = /[\d０-９〇一二三四五六七八九十百千万億兆천백십만억]\s?$/u;
const NUMBER_AFTER = /^\s?[\d０-９]/u;
const ANY_DIGIT = /[\d０-９]/u;
const SIGN_OR_CODE = /^(?:[^\p{L}\d\s]+|[a-z]{3})$/iu;

/** Whether the pattern (a global one from this file) appears in the text as money: touching a number. */
function saysMoney(re: RegExp, text: string): boolean {
  const wordsOnly = !ANY_DIGIT.test(text);
  re.lastIndex = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m[0] === '') { re.lastIndex += 1; continue; }
    if (wordsOnly) return true;
    if (NUMBER_BEFORE.test(text.slice(0, m.index))) return true;
    // A sign or a three-letter code may also stand in front of its number ("€20", "EUR 20"); a word may not ("병원 20").
    if (SIGN_OR_CODE.test(m[0]) && NUMBER_AFTER.test(text.slice(m.index + m[0].length))) return true;
  }
  return false;
}

/**
 * `home` is the app's own currency. With it, "dollars" said into a budget that is not kept in any kind of
 * dollar means US dollars, and so does a bare "$" unless the app's currency is a peso, which is written the
 * same way. Without it, or in a dollar budget, those stay unread.
 */
export function spokenCurrency(text: string, home?: string): string | null {
  const found = new Set<string>();
  for (const [re, code] of CODES) if (saysMoney(re, text)) found.add(code);
  if (home && !DOLLARS.has(home) && (saysMoney(DOLLAR_NAME, text) || (!PESOS.has(home) && saysMoney(DOLLAR_SIGN, text)))) found.add('USD');
  // Two different currencies in one sentence ("changed 20 euros to pounds") is not an entry's currency.
  return found.size === 1 ? [...found][0] : null;
}

/**
 * Whether the sentence names the app's own currency, so an entry said on a trip ("20 dollars at duty free")
 * is not put in the trip's currency (`away`). The unambiguous names count; "dollars" or "pesos" count when the
 * app's own currency goes by that word and the trip's does not; a bare "$" counts only when the trip's
 * currency is not written with it too.
 */
export function homeCurrencySaid(text: string, home: string, away?: string | null): boolean {
  if (spokenCurrency(text, home) === home) return true;
  const awayDollar = !!away && DOLLARS.has(away);
  const awayPeso = !!away && PESOS.has(away);
  if (DOLLARS.has(home) && !awayDollar && saysMoney(DOLLAR_WORDS, text)) return true;
  if (PESOS.has(home) && !awayPeso && saysMoney(PESO_WORDS, text)) return true;
  return (DOLLARS.has(home) || PESOS.has(home)) && !awayDollar && !awayPeso && saysMoney(DOLLAR_SIGN, text);
}
