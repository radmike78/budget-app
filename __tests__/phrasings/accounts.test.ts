/**
 * Accounts by voice, in every language: naming one in an entry ("lunch 12 with cash"), asking what is in
 * one, and the sentences that must stay what they were. Read only when the person keeps accounts.
 */
import { DEFAULT_CATEGORIES } from '@/lib/defaultCategories';
import { parseEntries } from '@/parser';
import { GOALS, TODAY } from './harness';

type Acc = { id: string; name: string };
const parse = (text: string, language: string, accounts: Acc[]) =>
  parseEntries(text, { categories: DEFAULT_CATEGORIES, goals: GOALS, keywordMap: {}, today: TODAY, nowTime: '12:00', language, accounts });

/** [sentence, account id or null, amount, a word the note must not keep] */
type Entry = [string, string | null, number, string?];
/** [sentence, account id, or null for every account] */
type Ask = [string, string | null];

const LANGS: Record<string, { accounts: Acc[]; entries: Entry[]; asks: Ask[]; untouched: string[] }> = {
  en: {
    accounts: [{ id: 'cash', name: 'Cash' }, { id: 'chk', name: 'Checking' }, { id: 'visa', name: 'Visa' }, { id: 'sav', name: 'Chase savings' }],
    entries: [
      ['lunch 12 with cash', 'cash', 12, 'cash'], ['coffee 4.50 cash', 'cash', 4.5, 'cash'], ['paid 30 with my visa for gas', 'visa', 30, 'visa'],
      ['groceries 82 on the visa card', 'visa', 82, 'card'], ['45 from checking for the dentist', 'chk', 45, 'checking'], ['uber 18 using visa', 'visa', 18],
      ['netflix 15.99 from my checking account', 'chk', 15.99, 'account'], ['got paid 2400 into checking', 'chk', 2400], ['pizza 22 out of chase savings', 'sav', 22, 'chase'],
      ['put 50 in chase savings', null, 50], ['moved 200 to checking', null, 200], ['lunch 12 in cash', 'cash', 12, 'cash'], ['visa fee 20', null, 20], ['cash back 5', null, 5], ['lunch 12', null, 12], ['checking the car 60', null, 60],
    ],
    asks: [["what's my balance?", null], ['how much is in checking?', 'chk'], ['how much do I have in my chase savings account', 'sav'], ['visa balance', 'visa'], ["what's in cash", 'cash'], ['account balance', null], ['how much money is in checking', 'chk'], ['what is the balance on my visa card', 'visa']],
    untouched: ["what's left for groceries", 'how much did I spend on gas this week', 'how much have I spent this month', 'delete that', 'remind me to pay rent tomorrow'],
  },
  es: {
    accounts: [{ id: 'cash', name: 'Efectivo' }, { id: 'chk', name: 'Cuenta corriente' }, { id: 'visa', name: 'Visa' }],
    entries: [['almuerzo 12 con efectivo', 'cash', 12, 'efectivo'], ['café 3 en efectivo', 'cash', 3], ['gasolina 40 con la visa', 'visa', 40, 'visa'], ['supermercado 60 con la tarjeta visa', 'visa', 60, 'tarjeta'], ['luz 55 de la cuenta corriente', 'chk', 55], ['pan 2 efectivo', 'cash', 2], ['pasé 300 a la cuenta corriente', null, 300], ['almuerzo 12', null, 12]],
    asks: [['¿cuál es mi saldo?', null], ['¿cuánto hay en la cuenta corriente?', 'chk'], ['saldo de la visa', 'visa'], ['cuánto tengo en efectivo', 'cash']],
    untouched: ['¿cuánto he gastado este mes?', 'cuánto me queda para comida', 'borra eso'],
  },
  fr: {
    accounts: [{ id: 'cash', name: 'Espèces' }, { id: 'chk', name: 'Compte courant' }, { id: 'visa', name: 'Visa' }],
    entries: [['déjeuner 12 en espèces', 'cash', 12, 'espèces'], ['essence 40 avec la visa', 'visa', 40, 'visa'], ['courses 60 avec ma carte visa', 'visa', 60, 'carte'], ['loyer 800 depuis le compte courant', 'chk', 800], ['café 3 espèces', 'cash', 3], ['déjeuner 12', null, 12]],
    asks: [['quel est mon solde ?', null], ['combien y a-t-il sur le compte courant ?', 'chk'], ['solde du compte courant', 'chk'], ["combien j'ai en espèces", 'cash']],
    untouched: ["combien j'ai dépensé ce mois-ci ?", 'combien il me reste pour les courses', 'supprime ça'],
  },
  de: {
    accounts: [{ id: 'cash', name: 'Bargeld' }, { id: 'chk', name: 'Girokonto' }, { id: 'visa', name: 'Visa' }],
    entries: [['Mittagessen 12 vom Girokonto', 'chk', 12, 'girokonto'], ['Kaffee 3 mit Bargeld', 'cash', 3, 'bargeld'], ['Tanken 40 mit der Visa', 'visa', 40], ['Einkauf 60 mit der Visa-Karte', 'visa', 60, 'karte'], ['Brot 2 Bargeld', 'cash', 2], ['Mittagessen 12', null, 12]],
    asks: [['wie ist mein Kontostand?', null], ['wie viel ist auf dem Girokonto?', 'chk'], ['Kontostand Girokonto', 'chk'], ['wie viel habe ich noch auf dem Girokonto', 'chk']],
    untouched: ['wie viel habe ich diesen Monat ausgegeben?', 'wie viel bleibt für Lebensmittel', 'lösch das'],
  },
  it: {
    accounts: [{ id: 'cash', name: 'Contanti' }, { id: 'chk', name: 'Conto corrente' }, { id: 'visa', name: 'Visa' }],
    entries: [['pranzo 12 in contanti', 'cash', 12, 'contanti'], ['benzina 40 con la visa', 'visa', 40], ['spesa 60 con la carta visa', 'visa', 60, 'carta'], ['bolletta 55 dal conto corrente', 'chk', 55], ['caffè 1 contanti', 'cash', 1], ['pranzo 12', null, 12]],
    asks: [['qual è il mio saldo?', null], ["quanto c'è sul conto corrente?", 'chk'], ['saldo della visa', 'visa'], ['quanto ho in contanti', 'cash']],
    untouched: ['quanto ho speso questo mese?', 'quanto mi resta per la spesa', 'cancellalo'],
  },
  ja: {
    accounts: [{ id: 'cash', name: '現金' }, { id: 'chk', name: '普通預金' }, { id: 'card', name: '楽天' }],
    entries: [['ランチ1200円を現金で', 'cash', 1200, '現金'], ['コーヒー500円 現金払い', 'cash', 500], ['スーパー3000円 楽天カードで', 'card', 3000, 'カード'], ['電気代8000円 普通預金から', 'chk', 8000], ['ランチ1200円 現金', 'cash', 1200], ['ランチ1200円', null, 1200]],
    asks: [['残高はいくら？', null], ['普通預金にいくらある？', 'chk'], ['現金の残高', 'cash'], ['楽天カードの残高は？', 'card']],
    untouched: ['今月いくら使った？', '食費はあといくら？', 'それ消して'],
  },
  ko: {
    accounts: [{ id: 'cash', name: '현금' }, { id: 'chk', name: '입출금 통장' }, { id: 'card', name: '신한' }],
    entries: [['점심 12000원 현금으로', 'cash', 12000, '현금'], ['커피 4500원 신한카드로', 'card', 4500, '카드'], ['전기세 50000원 입출금 통장에서', 'chk', 50000], ['점심 12000원 현금', 'cash', 12000], ['점심 12000원', null, 12000]],
    asks: [['잔액이 얼마야?', null], ['입출금 통장에 얼마 있어?', 'chk'], ['현금 잔액', 'cash'], ['신한카드 잔액 알려줘', 'card']],
    untouched: ['이번 달에 얼마 썼어?', '식비 얼마 남았어?', '그거 지워'],
  },
  zh: {
    accounts: [{ id: 'cash', name: '现金' }, { id: 'chk', name: '储蓄卡' }, { id: 'card', name: '信用卡' }],
    entries: [['午饭30用现金', 'cash', 30, '现金'], ['咖啡25刷信用卡', 'card', 25, '信用卡'], ['电费200从储蓄卡', 'chk', 200], ['打车40 现金支付', 'cash', 40], ['午饭30 现金', 'cash', 30], ['午饭30', null, 30]],
    asks: [['我的余额是多少？', null], ['储蓄卡里有多少钱？', 'chk'], ['现金余额', 'cash'], ['信用卡余额是多少', 'card']],
    untouched: ['这个月花了多少？', '买菜还剩多少', '删掉那个'],
  },
};

describe.each(Object.entries(LANGS))('accounts by voice: %s', (language, set) => {
  // Every row gets its fourth value: with fewer values than parameters, jest reads the last one as a callback.
  it.each(set.entries.map(([a, b, c, d]) => [a, b, c, d ?? ''] as const))('%s', (text, accountId, amount, gone) => {
    const r = parse(text, language, set.accounts);
    const got = r[0];
    const summary = JSON.stringify({ n: r.length, kind: got.kind, amount: got.amount, accountId: got.accountId, note: got.note, categoryId: got.categoryId });
    if (r.length !== 1 || got.amount !== amount || (got.accountId ?? null) !== accountId) throw new Error(`"${text}" want ${accountId} ${amount}, got ${summary}`);
    if (gone && (got.note ?? '').toLowerCase().includes(gone)) throw new Error(`"${text}" kept "${gone}" in the note: ${summary}`);
  });

  it.each(set.asks)('%s', (text, accountId) => {
    const r = parse(text, language, set.accounts);
    const q = r[0].question;
    if (r.length !== 1 || r[0].kind !== 'question' || q?.ask !== 'balance' || (q.accountId ?? null) !== accountId) throw new Error(`"${text}" want balance of ${accountId}, got ${JSON.stringify({ kind: r[0].kind, q })}`);
  });

  it.each(set.untouched)('stays as it was: %s', (text) => {
    const withAccounts = parse(text, language, set.accounts);
    const without = parse(text, language, []);
    expect(withAccounts).toEqual(without);
  });

  it('without accounts nothing is read as one', () => {
    for (const text of [...set.entries.map((e) => e[0]), ...set.asks.map((a) => a[0])]) {
      const r = parse(text, language, []);
      expect(r.every((x) => x.accountId === undefined && x.question?.ask !== 'balance')).toBe(true);
    }
  });
});
