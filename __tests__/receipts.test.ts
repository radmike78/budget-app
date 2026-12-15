/**
 * Receipt text, as a phone's own scanner hands it over: whole lines, or one flat run of words when it lands
 * in a one-line field. Each must give the total, the shop and the day, in eight languages.
 */
import { looksLikeReceipt, readReceipt, MAX_RECEIPT_TEXT } from '@/receipts/readReceipt';
import { receiptEntry } from '@/receipts/receiptEntry';
import { HINT, type ParseContext } from '@/parser';
import { DEFAULT_CATEGORIES } from '@/lib/defaultCategories';

const TODAY = '2026-12-15';
type Sample = { language: string; text: string; total: number; date: string | null; merchant: string | null };

const SAMPLES: Record<string, Sample> = {
  'en: grocery receipt with tax, cash and change': {
    language: 'en', total: 23.45, date: '2026-12-14', merchant: 'Whole Foods Market',
    text: 'WHOLE FOODS MARKET\n123 Main Street\nTel 555-0100\n12/14/2026 5:42 PM\nBananas 1.29\nMilk 2% 3.99\nBread 4.50\nCoffee beans 11.99\nSUBTOTAL 21.77\nTAX 1.68\nTOTAL 23.45\nCASH 30.00\nCHANGE 6.55\nThank you for shopping',
  },
  'en: restaurant slip with a tip line': {
    language: 'en', total: 58.2, date: '2026-12-01', merchant: "Luigi's Trattoria",
    text: "Luigi's Trattoria\nServer: Ana  Table 12\nDec 1, 2026\n2 Pasta 32.00\n1 Salad 9.50\n2 Wine 14.00\nSubtotal 55.50\nTax 2.70\nTotal 58.20\nTip ______\nVisa ****1234",
  },
  'en: amount due, total on the next line': {
    language: 'en', total: 104.99, date: null, merchant: 'Ace Hardware',
    text: 'ACE HARDWARE\nHammer 24.99\nDrill bits 19.99\nPaint 54.00\nSubtotal 98.98\nSales tax 6.01\nAMOUNT DUE\n$104.99\nMASTERCARD 104.99',
  },
  'en: total including tax on one line': {
    language: 'en', total: 12, date: null, merchant: 'Corner Cafe',
    text: 'Corner Cafe\nFlat white 4.50\nCroissant 3.50\nJuice 4.00\nTotal incl. VAT 12.00\nVAT 20% 2.00',
  },
  'en: flat, as a one-line field receives it': {
    language: 'en', total: 23.45, date: '2026-12-14', merchant: 'Whole Foods Market',
    text: 'WHOLE FOODS MARKET 123 Main Street 12/14/2026 Bananas 1.29 Milk 3.99 Bread 4.50 Coffee beans 11.99 SUBTOTAL 21.77 TAX 1.68 TOTAL 23.45 CASH 30.00 CHANGE 6.55',
  },
  'es: ticket de supermercado': {
    language: 'es', total: 18.75, date: '2026-12-10', merchant: 'Mercadona',
    text: 'MERCADONA S.A.\nC/ Mayor 12, Madrid\n10/12/2026 18:31\nLECHE ENTERA 1,05\nPAN 0,95\nJAMON SERRANO 6,50\nACEITE OLIVA 8,55\nDETERGENTE 1,70\nTOTAL A PAGAR 18,75\nEFECTIVO 20,00\nCAMBIO 1,25\nIVA 10% 1,70\nGracias por su visita',
  },
  'fr: ticket avec total TTC': {
    language: 'fr', total: 27.3, date: '2026-12-09', merchant: 'Boulangerie Paul',
    text: 'BOULANGERIE PAUL\n4 rue de Rivoli\nLe 09/12/2026 à 08:14\nBaguette 1,30\nCroissant x4 5,20\nTarte aux pommes 18,00\nCafé 2,80\nSous-total 27,30\nTOTAL TTC 27,30 €\ndont TVA 5,5% 1,42\nEspèces 30,00\nRendu 2,70\nMerci et à bientôt',
  },
  'de: Kassenbon mit Summe und Rückgeld': {
    language: 'de', total: 15.87, date: '2026-12-11', merchant: 'REWE Markt',
    text: 'REWE Markt\nHauptstr. 5\n11.12.2026 17:20\nBrot 2,49\nKäse 3,99\nÄpfel 2,89\nSaft 1,99\nSchokolade 4,51\nSUMME EUR 15,87\nGegeben Bar 20,00\nRückgeld 4,13\nMwSt 7% 1,04\nVielen Dank für Ihren Einkauf',
  },
  'de: zu zahlen': {
    language: 'de', total: 42.5, date: null, merchant: 'Apotheke am Markt',
    text: 'Apotheke am Markt\nIbuprofen 6,50\nVitamin D 12,00\nSalbe 24,00\nZwischensumme 42,50\nZu zahlen 42,50 EUR\nEC-Karte',
  },
  'it: scontrino': {
    language: 'it', total: 9.6, date: '2026-12-12', merchant: 'Bar Centrale',
    text: 'BAR CENTRALE\nVia Roma 1\n12/12/2026 07:55\nCaffè 1,20\nCornetto 1,40\nPanino 4,50\nAcqua 2,50\nTOTALE EURO 9,60\nContanti 10,00\nResto 0,40\nGrazie e arrivederci',
  },
  'ja: レシート、税込合計とお釣り': {
    language: 'ja', total: 1280, date: '2026-12-13', merchant: 'セブン-イレブン 渋谷店',
    text: 'セブン-イレブン 渋谷店\n電話 03-1234-5678\n2026年12月13日 12:05\nおにぎり ¥150\nサンドイッチ ¥320\nコーヒー ¥180\n弁当 ¥630\n小計 ¥1,280\n(内消費税 ¥94)\n合計 ¥1,280\nお預り ¥2,000\nお釣り ¥720',
  },
  'ko: 영수증': {
    language: 'ko', total: 15500, date: '2026-12-08', merchant: '이마트 성수점',
    text: '이마트 성수점\n2026-12-08 19:22\n우유 3,200원\n라면 4,800원\n계란 7,500원\n합계 15,500원\n부가세 1,409원\n받은 돈 20,000원\n거스름돈 4,500원\n감사합니다',
  },
  'zh: 小票': {
    language: 'zh', total: 86.5, date: '2026-12-07', merchant: '盒马鲜生',
    text: '盒马鲜生\n2026年12月7日 18:40\n牛奶 12.50\n面包 9.00\n鸡蛋 15.00\n水果 50.00\n小计 86.50\n应付金额 86.50\n现金 100.00\n找零 13.50\n谢谢惠顾',
  },
};

describe('reading a receipt', () => {
  it.each(Object.entries(SAMPLES))('%s', (_name, s) => {
    expect(looksLikeReceipt(s.text)).toBe(true);
    const r = readReceipt(s.text, { language: s.language, today: TODAY });
    expect({ total: r.total, date: r.date, merchant: r.merchant }).toEqual({ total: s.total, date: s.date, merchant: s.merchant });
    expect(r.totalNamed).toBe(true);
  });

  it('with no word for the total, takes the largest amount that is not cash or change', () => {
    const text = 'Corner Shop\nMilk 1.20\nBread 2.30\nEggs 3.10\nJam 4.40\n11.00\nCash 20.00\nChange 9.00';
    expect(looksLikeReceipt(text)).toBe(true);
    const r = readReceipt(text, { language: 'en', today: TODAY });
    expect(r).toMatchObject({ total: 11, totalNamed: false, merchant: 'Corner Shop' });
  });

  it('never reads a price as a day, and never gives a day in the future', () => {
    expect(readReceipt('Shop\nA 12.05\nB 3.10\nC 1.00\nTotal 16.15', { language: 'de', today: TODAY }).date).toBeNull();
    expect(readReceipt('Shop\n12/31/2026\nA 2.00\nB 3.00\nC 1.00\nTotal 6.00', { language: 'en', today: TODAY }).date).toBeNull();
  });

  it('gives no total when the text has no amounts', () => {
    expect(readReceipt('Thank you for your visit', { language: 'en', today: TODAY })).toEqual({ total: null, totalNamed: false, date: null, merchant: null });
  });
});

describe('sentences stay sentences', () => {
  it.each([
    'lunch 12',
    "I spent $67.99 at Macy's and $121.53 at Fleming's Steakhouse",
    'Lunch was 12. Then 40 on gas and 4 for coffee.',
    'coffee total this month',
    'lunch 12.50, coffee 4.25 and parking 3.00',
    'how much did I spend on groceries this month?',
    'split 60 between groceries and household',
    'pranzo 12, parcheggio 4 e 30 per un maglione',
    'ランチ1200円を現金で',
  ])('%s', (text) => {
    expect(looksLikeReceipt(text)).toBe(false);
  });
});

describe('a crafted paste cannot stall the reader', () => {
  it.each([
    ['digits and separators', '1,'.repeat(40000)],
    ['total words', 'total '.repeat(20000)],
    ['subtotal words and amounts', 'sub total 1.00 '.repeat(10000)],
    ['dates', '12/12/'.repeat(20000)],
    ['spaces', `Shop${' '.repeat(60000)}Total 1.00`],
    ['one long word', `${'a'.repeat(100000)} 1.00 2.00 3.00 total 6.00`],
  ])('%s', (_name, text) => {
    const started = Date.now();
    looksLikeReceipt(text);
    readReceipt(text, { language: 'en', today: TODAY });
    expect(Date.now() - started).toBeLessThan(1500);
    expect(MAX_RECEIPT_TEXT).toBeLessThanOrEqual(4000);
  });
});

describe('a receipt becomes one entry for the card', () => {
  const ctx = (language: string): ParseContext => ({ categories: DEFAULT_CATEGORIES, goals: [], keywordMap: {}, today: TODAY, language });

  it('takes the total, the shop and the day, and keeps nothing else of the text', () => {
    const r = receiptEntry(SAMPLES['en: grocery receipt with tax, cash and change'].text, ctx('en'));
    expect(r).toMatchObject({ kind: 'transaction', type: 'expense', amount: 23.45, note: 'Whole Foods Market', categoryId: 'groceries', occurredAt: '2026-12-14', dateExplicit: true, raw: '', needsReview: false, hints: [] });
  });

  it('reads the same receipt flat, as a one-line field hands it over', () => {
    const r = receiptEntry(SAMPLES['en: flat, as a one-line field receives it'].text, ctx('en'));
    expect(r).toMatchObject({ amount: 23.45, note: 'Whole Foods Market', categoryId: 'groceries', occurredAt: '2026-12-14' });
  });

  it.each([['es', 'es: ticket de supermercado', 18.75], ['fr', 'fr: ticket avec total TTC', 27.3], ['de', 'de: Kassenbon mit Summe und Rückgeld', 15.87], ['it', 'it: scontrino', 9.6], ['ja', 'ja: レシート、税込合計とお釣り', 1280], ['ko', 'ko: 영수증', 15500], ['zh', 'zh: 小票', 86.5]])('%s', (language, name, total) => {
    const r = receiptEntry(SAMPLES[name].text, ctx(language));
    expect(r).toMatchObject({ kind: 'transaction', type: 'expense', amount: total, raw: '' });
    expect(r?.note).toBe(SAMPLES[name].merchant);
  });

  it('asks for a look when the shop names no category or no word names the total', () => {
    const unknown = receiptEntry('Zyxwv Qrst\nThing 1.20\nOther 2.30\nMore 3.10\nTotal 6.60', ctx('en'));
    expect(unknown).toMatchObject({ amount: 6.6, categoryId: 'other_expense', needsReview: true });
    expect(unknown?.hints).toContain(HINT.unsureCategory);
    const unnamed = receiptEntry('Corner Shop\nMilk 1.20\nBread 2.30\nEggs 3.10\nJam 4.40\n11.00\nCash 20.00\nChange 9.00', ctx('en'));
    expect(unnamed?.hints).toContain(HINT.multipleNumbers);
  });

  it('a card number on the slip never reaches the note', () => {
    const r = receiptEntry('4111 1111 1111 1111 Shop\nA 1.20\nB 2.30\nC 3.10\nTotal 6.60', ctx('en'));
    expect(JSON.stringify(r)).not.toContain('4111');
  });

  it('leaves sentences and text with no amount alone', () => {
    expect(receiptEntry('lunch 12.50, coffee 4.25 and parking 3.00', ctx('en'))).toBeNull();
    expect(receiptEntry('', ctx('en'))).toBeNull();
    expect(receiptEntry('x'.repeat(50000), ctx('en'))).toBeNull();
  });
});
