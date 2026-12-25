import fs from 'fs';
import path from 'path';
import { MAX_RATES, convert, impliedRate, isCurrencyCode, origFields, otherCurrency, rateText, rateWords, readRates, validRate, withRate } from '@/lib/fx';
import { homeCurrencySaid, spokenCurrency } from '@/parser/currencyHint';
import { buildBackup, transactionsToCsv } from '@/lib/export';
import { validateBackup } from '@/lib/validate';
import { DEFAULT_CATEGORIES } from '@/lib/defaultCategories';
import { parseEntries, parseInput } from '@/parser';
import type { Settings, Transaction } from '@/types';

const NOW = '2026-10-17T10:00:00.000Z';
const read = (rel: string) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const tx = (over: Partial<Transaction> = {}): Transaction => ({ id: 't1', amount: 21.6, type: 'expense', categoryId: 'dining', note: 'lunch', rawInput: '20 euros on lunch', occurredAt: '2026-10-17', createdAt: '2026-10-17T10:00:00.000Z', isRecurringInstance: false, recurringRuleId: null, ...over });

describe('what an amount in another currency comes to', () => {
  it('is the amount at the rate, in the units the app keeps', () => {
    expect(convert(20, 1.08, 'USD')).toBe(21.6);
    expect(convert(19.99, 1.0815, 'USD')).toBe(21.62);
    // Yen and won have no cents.
    expect(convert(20, 162.4, 'JPY')).toBe(3248);
    expect(convert(12.5, 1385.21, 'KRW')).toBe(17315);
    expect(convert(1200, 0.0067, 'USD')).toBe(8.04);
  });
  it('is nothing without an amount, without a rate, or when it would round to nothing', () => {
    expect(convert(null, 1.08, 'USD')).toBeNull();
    expect(convert(0, 1.08, 'USD')).toBeNull();
    expect(convert(20, null, 'USD')).toBeNull();
    expect(convert(20, Number.NaN, 'USD')).toBeNull();
    expect(convert(20, Infinity, 'USD')).toBeNull();
    expect(convert(1, 0.001, 'USD')).toBeNull();
    expect(convert(1e12, 1e7, 'USD')).toBeNull();
  });
  it('the rate two amounts imply is what the next entry is filled in with', () => {
    expect(impliedRate(20, 21.6)).toBeCloseTo(1.08);
    expect(convert(5, impliedRate(20, 21.6), 'USD')).toBe(5.4);
    expect(impliedRate(1200, 8.04)).toBeCloseTo(0.0067);
    expect(impliedRate(0, 5)).toBeNull();
    expect(impliedRate(5, 0)).toBeNull();
    expect(impliedRate(null, 5)).toBeNull();
    expect(impliedRate(1, 1e12)).toBeNull();
  });
  it('a rate is said with the number at one or above', () => {
    expect(rateWords('EUR', 'USD', 1.0815)).toEqual({ one: 'EUR', other: 'USD', value: 1.0815 });
    const yen = rateWords('JPY', 'USD', 0.0066756);
    expect(yen.one).toBe('USD');
    expect(yen.other).toBe('JPY');
    expect(rateText(yen.value)).toBe('149.8');
    expect(rateText(1.0816)).toBe('1.082');
    expect(rateText(1.08)).toBe('1.08');
    expect(rateText(1)).toBe('1');
    expect(rateText(1385.21)).toBe('1385');
    expect(rateText(1.0816, true)).toBe('1,082');
    expect(rateText(0)).toBe('');
    expect(rateText(Number.NaN)).toBe('');
  });
  it('knows a currency code and a usable rate when it sees one', () => {
    expect(isCurrencyCode('EUR')).toBe(true);
    for (const bad of ['eur', 'EURO', 'EU', '', null, 5, 'E R', '__proto__']) expect(isCurrencyCode(bad)).toBe(false);
    expect(validRate(1.08)).toBe(true);
    for (const bad of [0, -1, Number.NaN, Infinity, 1e9, '1.08', null]) expect(validRate(bad)).toBe(false);
    expect(otherCurrency('EUR', 'USD')).toBe('EUR');
    expect(otherCurrency('USD', 'USD')).toBeNull();
    expect(otherCurrency('', 'USD')).toBeNull();
    expect(otherCurrency(null, 'USD')).toBeNull();
    expect(otherCurrency('constructor', 'USD')).toBeNull();
  });
  it('an entry keeps both what was paid and its currency, or neither', () => {
    expect(origFields(20, 'EUR', 'USD')).toEqual({ origAmount: 20, origCurrency: 'EUR' });
    expect(origFields(20, 'USD', 'USD')).toEqual({ origAmount: null, origCurrency: null });
    expect(origFields(null, 'EUR', 'USD')).toEqual({ origAmount: null, origCurrency: null });
    expect(origFields(20, null, 'USD')).toEqual({ origAmount: null, origCurrency: null });
    expect(origFields(-5, 'EUR', 'USD')).toEqual({ origAmount: null, origCurrency: null });
    expect(origFields(20, 'euro', 'USD')).toEqual({ origAmount: null, origCurrency: null });
  });
});

describe('the rates kept on the phone', () => {
  it('are kept per currency, the newest last, and read back only for the currency they were given in', () => {
    let text = withRate({}, 'USD', 'EUR', 1.08);
    text = withRate(readRates(text, 'USD'), 'USD', 'JPY', 0.0067);
    text = withRate(readRates(text, 'USD'), 'USD', 'EUR', 1.09);
    expect(readRates(text, 'USD')).toEqual({ JPY: 0.0067, EUR: 1.09 });
    expect(Object.keys(readRates(text, 'USD'))).toEqual(['JPY', 'EUR']);
    // The app's currency changed: a rate against dollars says nothing about pounds.
    expect(readRates(text, 'GBP')).toEqual({});
  });
  it('forgets one when asked, and never keeps the app’s own currency or a bad rate', () => {
    const text = withRate({ EUR: 1.08, JPY: 0.0067 }, 'USD', 'EUR', null);
    expect(readRates(text, 'USD')).toEqual({ JPY: 0.0067 });
    expect(readRates(withRate({}, 'USD', 'USD', 1), 'USD')).toEqual({});
    expect(readRates(withRate({}, 'USD', 'EUR', Number.NaN), 'USD')).toEqual({});
    expect(readRates(withRate({}, 'USD', 'eur', 1.08), 'USD')).toEqual({});
  });
  it('holds at most so many, dropping the one used longest ago', () => {
    let rates: Record<string, number> = {};
    const codes: string[] = [];
    for (let i = 0; i < MAX_RATES + 5; i += 1) codes.push(`${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))}X`);
    for (const code of codes) rates = readRates(withRate(rates, 'USD', code, 2), 'USD');
    expect(Object.keys(rates)).toHaveLength(MAX_RATES);
    expect(rates[codes[0]]).toBeUndefined();
    expect(rates[codes[codes.length - 1]]).toBe(2);
  });
  it('reads what is stored like anything else that was stored: nothing it does not understand', () => {
    expect(readRates(null, 'USD')).toEqual({});
    expect(readRates('', 'USD')).toEqual({});
    expect(readRates('not json', 'USD')).toEqual({});
    expect(readRates('[]', 'USD')).toEqual({});
    expect(readRates('{"home":"USD","rates":null}', 'USD')).toEqual({});
    expect(readRates('{"home":"USD","rates":{"EUR":"1.08","JPY":-1,"usd":2,"USD":1,"GBP":1.27,"__proto__":3}}', 'USD')).toEqual({ GBP: 1.27 });
    expect(readRates(`{"home":"USD","rates":{"EUR":1.08},"pad":"${'x'.repeat(5000)}"}`, 'USD')).toEqual({});
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('the currency a sentence names', () => {
  it('is read against the app’s own', () => {
    expect(spokenCurrency('20 euros on lunch', 'USD')).toBe('EUR');
    expect(spokenCurrency('£5 coffee', 'USD')).toBe('GBP');
    expect(spokenCurrency('20 dollars on lunch', 'EUR')).toBe('USD');
    expect(spokenCurrency('20 dollars on lunch', 'USD')).toBeNull();
    expect(spokenCurrency('20 dollars on lunch', 'AUD')).toBeNull();
    expect(spokenCurrency('$20 lunch', 'GBP')).toBe('USD');
    expect(spokenCurrency('$20 lunch', 'MXN')).toBeNull();
    expect(spokenCurrency('R$20 almoço', 'EUR')).toBeNull();
    expect(spokenCurrency('20 canadian dollars', 'EUR')).toBeNull();
    expect(spokenCurrency('カナダドルで20', 'JPY')).toBeNull();
    expect(spokenCurrency('20 kanadische Dollar', 'EUR')).toBeNull();
    expect(spokenCurrency('20 dollars canadiens', 'EUR')).toBeNull();
    expect(spokenCurrency('20 us dollars', 'CAD')).toBe('USD');
    // Two amounts in two currencies in one sentence is not one entry's currency.
    expect(spokenCurrency('20 euros or 17 pounds', 'USD')).toBeNull();
    // Without the app's currency nothing is guessed about dollars.
    expect(spokenCurrency('20 dollars on lunch')).toBeNull();
  });
  it('a currency word that is also an ordinary word counts only where it touches a number', () => {
    // A park, a hospital, an idol, a weight, a cake, a verb, a shop: none of them money.
    expect(spokenCurrency('円山公園でランチ 1200', 'USD')).toBeNull();
    expect(spokenCurrency('병원 20', 'USD')).toBeNull();
    expect(spokenCurrency('엔터테인먼트 30', 'USD')).toBeNull();
    expect(spokenCurrency('アイドルのライブ 5000', 'JPY')).toBeNull();
    expect(spokenCurrency('2 pounds of ground beef for 12', 'USD')).toBeNull();
    expect(spokenCurrency('pound cake 6', 'USD')).toBeNull();
    expect(spokenCurrency('won 100 on a scratch card', 'USD')).toBeNull();
    expect(spokenCurrency('8 at the dollar store', 'EUR')).toBeNull();
    // The same words as money.
    expect(spokenCurrency('ランチに1200円使った', 'USD')).toBe('JPY');
    expect(spokenCurrency('二千円のランチ', 'USD')).toBe('JPY');
    expect(spokenCurrency('점심 12000원', 'USD')).toBe('KRW');
    expect(spokenCurrency('점심 5만원', 'USD')).toBe('KRW');
    expect(spokenCurrency('라멘에 1200엔', 'KRW')).toBe('JPY');
    expect(spokenCurrency('ライブに50ドル', 'JPY')).toBe('USD');
    expect(spokenCurrency('5 pounds for a pint', 'USD')).toBe('GBP');
    expect(spokenCurrency('paid 12000 won for lunch', 'USD')).toBe('KRW');
    expect(spokenCurrency('eur 20 taxi', 'USD')).toBe('EUR');
    // Said in words, with no digit anywhere: the currency word stands.
    expect(spokenCurrency('twenty euros on lunch', 'USD')).toBe('EUR');
    expect(spokenCurrency('veinte dólares de comida', 'EUR')).toBe('USD');
  });
  it('on a trip, an entry that names the person’s own currency stays in it', () => {
    expect(homeCurrencySaid('20 dollars at duty free', 'USD', 'EUR')).toBe(true);
    expect(homeCurrencySaid('$20 at duty free', 'USD', 'EUR')).toBe(true);
    expect(homeCurrencySaid('lunch 12', 'USD', 'EUR')).toBe(false);
    expect(homeCurrencySaid('20 euros lunch', 'EUR', 'USD')).toBe(true);
    // In Mexico "$" is pesos, and in Canada "dollars" is theirs: the trip's currency wins.
    expect(homeCurrencySaid('$50 tacos', 'USD', 'MXN')).toBe(false);
    expect(homeCurrencySaid('50 dollars tacos', 'USD', 'MXN')).toBe(true);
    expect(homeCurrencySaid('20 dollars poutine', 'USD', 'CAD')).toBe(false);
    expect(homeCurrencySaid('200 pesos de tacos', 'MXN', 'USD')).toBe(true);
    expect(homeCurrencySaid('200 pesos', 'MXN', 'ARS')).toBe(false);
    // An idol is not a dollar: the entry stays in the trip's currency.
    expect(homeCurrencySaid('アイドルのライブ 5000', 'USD', 'JPY')).toBe(false);
  });
});

describe('the parser carries the currency and never converts', () => {
  const ctx = (currency: string, language = 'en') => ({ categories: DEFAULT_CATEGORIES, goals: [], keywordMap: {}, today: '2026-10-17', language, currency });
  it.each([
    ['20 euros on lunch', 'USD', 'en', 20, 'EUR'],
    ['spent £5 on coffee', 'USD', 'en', 5, 'GBP'],
    ['1200 yen for ramen', 'USD', 'en', 1200, 'JPY'],
    ['20 dollars on lunch', 'EUR', 'en', 20, 'USD'],
    ['20 euros de comida', 'MXN', 'es', 20, 'EUR'],
    ['déjeuner 20 dollars', 'EUR', 'fr', 20, 'USD'],
    ['20 Dollar fürs Mittagessen', 'EUR', 'de', 20, 'USD'],
    ['20 dollari di pranzo', 'EUR', 'it', 20, 'USD'],
    ['ラーメンに15ユーロ', 'JPY', 'ja', 15, 'EUR'],
    ['라멘에 1200엔', 'KRW', 'ko', 1200, 'JPY'],
    ['拉面1200日元', 'CNY', 'zh', 1200, 'JPY'],
  ])('%s into a %s budget', (text, home, language, amount, currency) => {
    expect(parseInput(text, ctx(home, language))).toMatchObject({ kind: 'transaction', amount, currency });
  });
  it('each entry of a sentence that holds several carries it', () => {
    const many = parseEntries('10 euros on lunch and 4 euros on coffee', ctx('USD'));
    expect(many).toHaveLength(2);
    for (const e of many) expect(e.currency).toBe('EUR');
  });
  it('a purchase split across categories says its currency once, and every part carries it', () => {
    const parts = parseEntries('split 60 euros between groceries and household', ctx('USD'));
    expect(parts).toHaveLength(2);
    for (const e of parts) expect(e).toMatchObject({ kind: 'transaction', amount: 30, currency: 'EUR' });
    for (const e of parseEntries('split 60 between groceries and household', ctx('USD'))) expect(e.currency).toBeUndefined();
  });
  it('a goal and money toward one stay in the app’s currency and say so', () => {
    const goal = parseInput('goal: save 500 euros for a trip by December', ctx('USD'));
    expect(goal).toMatchObject({ kind: 'goal', amount: 500 });
    expect(goal.hints).toContain('hint.currencyDiffers');
    expect(parseInput('goal: save 500 for a trip by December', ctx('USD')).hints).not.toContain('hint.currencyDiffers');
    const goals = [{ id: 'g1', name: 'Trip', kind: 'saving' as const, targetAmount: 500, currentAmount: 0, targetDate: null, createdAt: '2026-10-01T00:00:00.000Z', completed: false }];
    const toward = parseInput('add 50 euros to the trip', { ...ctx('USD'), goals });
    expect(toward).toMatchObject({ kind: 'contribution', amount: 50 });
    expect(toward.currency).toBeUndefined();
    expect(toward.hints).toContain('hint.currencyDiffers');
    expect(parseInput('add 50 to the trip', { ...ctx('USD'), goals }).hints).not.toContain('hint.currencyDiffers');
  });
  it('a goal, a question and an entry in the app’s own currency carry none', () => {
    expect(parseInput('goal: save 500 euros for a trip by December', ctx('USD')).currency).toBeUndefined();
    expect(parseInput('how much did I spend on lunch this week', ctx('USD')).currency).toBeUndefined();
    expect(parseInput('spent 12 on lunch', ctx('USD')).currency).toBeUndefined();
    expect(parseInput('20 euros on lunch', ctx('EUR')).currency).toBeUndefined();
  });
});

describe('what was paid travels with the entry', () => {
  const settings = { currency: 'USD', theme: 'system', language: 'en', onboardingDone: true } as unknown as Settings;
  const backup = (transactions: unknown[]) => JSON.parse(JSON.stringify({ ...buildBackup({ settings, categories: DEFAULT_CATEGORIES, transactions: [], recurringRules: [], goals: [], keywords: [] }, '2026-10-17T10:00:00.000Z'), transactions }));
  it('through a backup and back', () => {
    const data = validateBackup(backup([tx({ origAmount: 20, origCurrency: 'EUR' }), tx({ id: 't2' })]), NOW);
    expect(data.transactions[0]).toMatchObject({ amount: 21.6, origAmount: 20, origCurrency: 'EUR' });
    expect(data.transactions[1]).toMatchObject({ origAmount: null, origCurrency: null });
  });
  it('a file with half a pair, a made-up code or a bad amount is refused; the file’s own currency is dropped', () => {
    expect(() => validateBackup(backup([tx({ origAmount: 20 })]), NOW)).toThrow();
    expect(() => validateBackup(backup([{ ...tx(), origCurrency: 'EUR' }]), NOW)).toThrow();
    expect(() => validateBackup(backup([{ ...tx(), origAmount: 20, origCurrency: 'euro' }]), NOW)).toThrow();
    expect(() => validateBackup(backup([{ ...tx(), origAmount: 20, origCurrency: '__proto__' }]), NOW)).toThrow();
    expect(() => validateBackup(backup([{ ...tx(), origAmount: -3, origCurrency: 'EUR' }]), NOW)).toThrow();
    expect(() => validateBackup(backup([{ ...tx(), origAmount: 0, origCurrency: 'EUR' }]), NOW)).toThrow();
    expect(() => validateBackup(backup([{ ...tx(), origAmount: 'lots', origCurrency: 'EUR' }]), NOW)).toThrow();
    expect(validateBackup(backup([tx({ origAmount: 20, origCurrency: 'USD' })]), NOW).transactions[0]).toMatchObject({ origAmount: null, origCurrency: null });
  });
  it('a backup from before this carries nothing and reads as before', () => {
    const old = backup([tx()]);
    old.version = 7;
    expect(validateBackup(old, NOW).transactions[0]).toMatchObject({ amount: 21.6, origAmount: null, origCurrency: null });
  });
  it('the CSV gets two columns only when an entry was paid in another currency', () => {
    const plain = transactionsToCsv([tx()], DEFAULT_CATEGORIES);
    expect(plain.split('\n')[0]).toBe('date,type,amount,category,note,recurring,original_input,id');
    const csv = transactionsToCsv([tx({ origAmount: 20, origCurrency: 'EUR' }), tx({ id: 't2', amount: 4 })], DEFAULT_CATEGORIES).split('\n');
    expect(csv[0]).toBe('date,type,amount,category,note,recurring,original_input,id,paid_amount,paid_currency');
    expect(csv[1].endsWith(',t1,20.00,EUR')).toBe(true);
    expect(csv[2].endsWith(',t2,,')).toBe(true);
  });
});

describe('rules the code keeps', () => {
  it('no rate is ever fetched: the currency code names no host and opens no connection', () => {
    for (const file of ['src/lib/fx.ts', 'src/components/OtherCurrency.tsx', 'app/settings/currencies.tsx', 'src/parser/currencyHint.ts']) {
      const src = read(file);
      expect(src).not.toMatch(/fetch\(|XMLHttpRequest|https?:\/\/|WebSocket/);
    }
    // The pure part stays free of React Native.
    expect(read('src/lib/fx.ts')).not.toMatch(/from 'react-native'|from 'expo/);
  });
  it('every writer puts the two fields through the same check, and the schema change is its own migration', () => {
    const store = read('src/store/useAppStore.ts');
    expect(store).toContain('...origFields(input.origAmount, input.origCurrency, home)');
    expect(store).toContain('...origFields(t.origAmount, t.origCurrency, home)');
    const db = read('src/db/database.ts');
    expect(db).toContain('ALTER TABLE transactions ADD COLUMN orig_amount REAL;');
    expect(db).toContain('ALTER TABLE transactions ADD COLUMN orig_currency TEXT;');
    // SQL stays parameterised: the two values are bound, never written into the statement.
    const repo = read('src/db/repositories.ts');
    expect(repo).toContain('orig_amount = ?, orig_currency = ? WHERE id = ?');
    expect(repo).not.toMatch(/orig_currency = '\$\{|orig_amount = \$\{/);
  });
  it('"same again" opens an entry paid in another currency the way it was paid, and History finds it by what was paid', () => {
    const flow = read('src/components/useEntryFlow.ts');
    expect(flow).toContain('amount: hit.origAmount, currency: paidIn }');
    const repo = read('src/db/repositories.ts');
    expect(repo).toContain("(orig_amount IS NOT NULL AND printf('%.2f', orig_amount) LIKE ? ESCAPE");
    expect(repo).toContain('params.push(like, like, like, like, like);');
  });
  it('every language still has the words for a goal said in another currency', () => {
    for (const lang of ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh']) expect(read(`src/i18n/locales/${lang}.ts`)).toContain("'hint.currencyDiffers'");
  });
  it('the card saves what it came to and remembers the rate only after a save', () => {
    const card = read('src/components/ConfirmationCard.tsx');
    expect(card).toContain("if (fx.homeAmount == null || fx.homeAmount <= 0) { setError(t.cameToMissing(fx.home)); return; }");
    expect(card).toContain('await addTransaction({ ...paid, amount: saved,');
    expect(card.indexOf('rememberRate(foreign, saved / amount)')).toBeGreaterThan(card.indexOf('await addTransaction({ ...paid, amount: saved,'));
  });
});
