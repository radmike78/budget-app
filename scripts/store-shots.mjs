/**
 * Draft store screenshots: eight captioned frames at Apple's 6.9-inch size
 * (1320×2868), the same eight at Google's phone size (1080×1920), and Google's
 * feature graphic (1024×500). The app screens are captured from the web build
 * with the sample data loaded, then placed in a frame with a caption.
 *
 *   npm run build:web && node scripts/store-shots.mjs dist out/store
 *   node scripts/store-shots.mjs dist out/store --lang es     (es, fr, de, it, ja, ko, zh; into out/store/es)
 *
 * With `--lang` the app runs in that language (it follows the browser's), the captions come from `COPY`
 * below, the sentences typed are ones that language's parser reads, and the sample amounts are put in
 * the market's currency. Without it everything is English and lands in the folder given.
 *
 * These are drafts for deciding what the listing says and shows. The frames
 * submitted to the stores should hold screens captured on a device, since the
 * web build has no status bar and draws text with the browser's fonts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP_LANGUAGES, fullScenario, localeStrings, playwright, restoreScenario, restoreStrings, serve } from './lib/shots.mjs';

/** The full sample plus a card payment this period, so the Debts total is not an empty row. */
const storeScenario = (base) => {
  const s = fullScenario(base);
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 2);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { ...s, transactions: [...s.transactions, { id: 'store-visa', amount: 120, type: 'expense', categoryId: 'debt', note: 'Visa payment', rawInput: null, occurredAt: day, createdAt: `${day}T12:00:00.000Z`, isRecurringInstance: false, recurringRuleId: null, fingerprint: null, importId: null }] };
};

/**
 * The sample's own words in each market's language, so a translated screen does not show English notes.
 * Brand names (Costco, Netflix, Chase Visa) stay as they are everywhere.
 */
const WORDS = {
  es: { Groceries: 'Supermercado', Lunch: 'Almuerzo', Rent: 'Alquiler', Salary: 'Nómina', 'Visa card': 'Tarjeta Visa', 'Trip to Japan': 'Viaje a Japón', 'New bike': 'Bici nueva', 'Store card': 'Tarjeta de tienda', 'Pay rent': 'Pagar el alquiler', 'Visa payment': 'Pago de la Visa' },
  fr: { Groceries: 'Courses', Lunch: 'Déjeuner', Rent: 'Loyer', Salary: 'Salaire', 'Visa card': 'Carte Visa', 'Trip to Japan': 'Voyage au Japon', 'New bike': 'Nouveau vélo', 'Store card': 'Carte magasin', 'Pay rent': 'Payer le loyer', 'Visa payment': 'Paiement Visa' },
  de: { Groceries: 'Einkauf', Lunch: 'Mittagessen', Rent: 'Miete', Salary: 'Gehalt', 'Visa card': 'Visa-Karte', 'Trip to Japan': 'Japanreise', 'New bike': 'Neues Fahrrad', 'Store card': 'Kundenkarte', 'Pay rent': 'Miete zahlen', 'Visa payment': 'Visa-Zahlung' },
  it: { Groceries: 'Spesa', Lunch: 'Pranzo', Rent: 'Affitto', Salary: 'Stipendio', 'Visa card': 'Carta Visa', 'Trip to Japan': 'Viaggio in Giappone', 'New bike': 'Bici nuova', 'Store card': 'Carta del negozio', 'Pay rent': 'Pagare l’affitto', 'Visa payment': 'Pagamento Visa' },
  ja: { Groceries: 'スーパー', Lunch: 'ランチ', Rent: '家賃', Salary: '給料', 'Visa card': 'Visaカード', 'Trip to Japan': '沖縄旅行', 'New bike': '新しい自転車', 'Store card': 'ストアカード', 'Pay rent': '家賃を払う', 'Visa payment': 'Visaの支払い' },
  ko: { Groceries: '장보기', Lunch: '점심', Rent: '월세', Salary: '월급', 'Visa card': 'Visa 카드', 'Trip to Japan': '일본 여행', 'New bike': '새 자전거', 'Store card': '매장 카드', 'Pay rent': '월세 내기', 'Visa payment': 'Visa 결제' },
  zh: { Groceries: '买菜', Lunch: '午饭', Rent: '房租', Salary: '工资', 'Visa card': 'Visa 卡', 'Trip to Japan': '日本旅行', 'New bike': '新自行车', 'Store card': '商场卡', 'Pay rent': '交房租', 'Visa payment': 'Visa 还款' },
};

/**
 * The same scenario in another market: the currency set, every amount multiplied so the numbers read
 * like that currency (whole yen and won, since both scales are whole), and the sample's notes and names
 * in the market's language.
 */
const inMarket = (s, { currency, scale }, lang) => {
  const m = (n) => (typeof n === 'number' ? Math.round(n * scale * 100) / 100 : n);
  const table = WORDS[lang] ?? {};
  const w = (text) => (typeof text === 'string' && Object.hasOwn(table, text) ? table[text] : text);
  return {
    ...s,
    settings: { ...s.settings, currency, overallLimit: m(s.settings.overallLimit) },
    categories: s.categories.map((c) => ({ ...c, monthlyLimit: m(c.monthlyLimit) })),
    transactions: s.transactions.map((x) => ({ ...x, amount: m(x.amount), note: w(x.note) })),
    recurringRules: s.recurringRules.map((r) => ({ ...r, amount: m(r.amount), note: w(r.note) })),
    goals: s.goals.map((g) => ({ ...g, name: w(g.name), targetAmount: m(g.targetAmount), currentAmount: m(g.currentAmount) })),
    reminders: (s.reminders ?? []).map((r) => ({ ...r, text: w(r.text) })),
    debts: s.debts.map((x) => ({ ...x, creditor: w(x.creditor), balance: m(x.balance), monthlyPayment: m(x.monthlyPayment), creditLimit: m(x.creditLimit) })),
  };
};

/** The frames, in listing order: the first three carry the page. */
const SCENE_IDS = ['01-say', '02-today', '03-multi', '04-ask', '05-split', '06-goals', '07-debts', '08-private'];

/**
 * Everything that is said in a language. `scenes` is a title and a line for each of SCENE_IDS (titles
 * about as short as the English ones: two lines at most in the frame; a "\n" says where the line turns,
 * for the languages a browser would break in the middle of a phrase), `tagline` and `facts` go on the
 * feature graphic. `say` is what gets typed into the app: one entry, three in a sentence and a
 * question, each checked against that language's parser (`__tests__/phrasings/<lang>.test.ts` holds
 * the forms). `browser` is the locale the app follows on its first run; `currency` and `scale` put the
 * sample amounts in the market's money (2,000 dollars of pay reads as 200,000 yen), and the typed
 * amounts match. Same tone as the app: plain sentences, nothing shouted, no claims.
 */
const COPY = {
  en: {
    browser: 'en-US', currency: 'USD', scale: 1,
    scenes: [
      ['Just say it.', 'It checks with you before anything is saved.'],
      ['One number: what’s left.', 'Until payday, or until the month ends.'],
      ['Three things, one sentence.', 'Each becomes its own entry.'],
      ['Ask what you spent.', 'Answered in plain words, out loud if you like.'],
      ['Needs, debts and wants.', 'See where it goes. Nothing is judged.'],
      ['Goals with an honest pace.', 'Saving up or paying down.'],
      ['A plan to clear your debts.', 'Smallest first or highest rate first, worked out.'],
      ['No bank linking. No account.', 'Your money stays on your phone.'],
    ],
    tagline: 'Just say what you spent.', facts: 'No bank linking · No account · No subscription',
    say: { entry: 'coffee 6.50 at Blue Bottle', several: 'lunch 12, parking 4 and 30 on a sweater', question: 'how much did I spend on groceries this month?' },
  },
  es: {
    browser: 'es-ES', currency: 'EUR', scale: 1,
    scenes: [
      ['Solo dilo.', 'Te lo enseña antes de guardar nada.'],
      ['Una cifra: lo que queda.', 'Hasta el día de cobro, o hasta fin de mes.'],
      ['Tres cosas, una frase.', 'Cada una es un movimiento aparte.'],
      ['Pregunta qué gastaste.', 'Responde con palabras sencillas, en voz alta si quieres.'],
      ['Necesidades, deudas y deseos.', 'Mira a dónde va. No se juzga nada.'],
      ['Metas con un ritmo honesto.', 'Para ahorrar o para pagar una deuda.'],
      ['Un plan para saldar tus deudas.', 'La más pequeña o la de mayor interés primero, ya calculado.'],
      ['Sin vincular bancos. Sin cuenta.', 'Tu dinero se queda en tu teléfono.'],
    ],
    tagline: 'Solo di lo que gastaste.', facts: 'Sin vincular bancos · Sin cuenta · Sin suscripción',
    say: { entry: 'café 6,50 en Blue Bottle', several: 'almuerzo 12, parking 4 y 30 en una camiseta', question: '¿cuánto gasté en el supermercado este mes?' },
  },
  fr: {
    browser: 'fr-FR', currency: 'EUR', scale: 1,
    scenes: [
      ['Dites-le simplement.', 'Il vous montre tout avant d’enregistrer.'],
      ['Un chiffre : ce qui reste.', 'Jusqu’à la paie, ou jusqu’à la fin du mois.'],
      ['Trois choses, une phrase.', 'Chacune devient une opération.'],
      ['Demandez vos dépenses.', 'Une réponse en mots simples, à voix haute si vous voulez.'],
      ['Besoins, dettes et envies.', 'Voyez où va l’argent. Rien n’est jugé.'],
      ['Des objectifs, un rythme honnête.', 'Pour épargner ou pour rembourser.'],
      ['Un plan pour solder vos dettes.', 'Le plus petit solde ou le taux le plus élevé d’abord, tout calculé.'],
      ['Pas de banque liée. Pas de compte.', 'Votre argent reste sur votre téléphone.'],
    ],
    tagline: 'Dites juste ce que vous avez dépensé.', facts: 'Pas de banque liée · Pas de compte · Pas d’abonnement',
    say: { entry: 'café 6,50 chez Blue Bottle', several: 'déjeuner 12, parking 4 et 30 de vêtements', question: 'combien j’ai dépensé en courses ce mois-ci ?' },
  },
  de: {
    browser: 'de-DE', currency: 'EUR', scale: 1,
    scenes: [
      ['Sag es einfach.', 'Du siehst alles, bevor etwas gespeichert wird.'],
      ['Eine Zahl: was übrig ist.', 'Bis zum Zahltag oder bis zum Monatsende.'],
      ['Drei Dinge, ein Satz.', 'Aus jedem wird ein eigener Eintrag.'],
      ['Frag, was du ausgegeben hast.', 'Die Antwort in klaren Worten, auf Wunsch laut.'],
      ['Nötiges, Schulden und Wünsche.', 'Sieh, wohin es geht. Bewertet wird nichts.'],
      ['Ziele mit ehrlichem Tempo.', 'Zum Sparen oder zum Abbezahlen.'],
      ['Ein Plan gegen deine Schulden.', 'Kleinster Saldo oder höchster Zins zuerst, fertig ausgerechnet.'],
      ['Keine Bankverbindung. Kein Konto.', 'Dein Geld bleibt auf deinem Telefon.'],
    ],
    tagline: 'Sag einfach, was du ausgegeben hast.', facts: 'Keine Bankverbindung · Kein Konto · Kein Abo',
    say: { entry: 'Kaffee 6,50 bei Blue Bottle', several: 'Mittagessen 12, Parken 4 und 30 für Kleidung', question: 'Wie viel habe ich diesen Monat für Lebensmittel ausgegeben?' },
  },
  it: {
    browser: 'it-IT', currency: 'EUR', scale: 1,
    scenes: [
      ['Dillo e basta.', 'Ti mostra tutto prima di salvare.'],
      ['Un numero: quanto resta.', 'Fino allo stipendio, o fino a fine mese.'],
      ['Tre cose, una frase.', 'Ognuna diventa una voce a sé.'],
      ['Chiedi quanto hai speso.', 'Risponde con parole semplici, ad alta voce se vuoi.'],
      ['Necessità, debiti e desideri.', 'Guarda dove vanno i soldi. Niente viene giudicato.'],
      ['Obiettivi con un ritmo onesto.', 'Per risparmiare o per ripagare.'],
      ['Un piano per estinguere i debiti.', 'Prima il saldo più piccolo o il tasso più alto, già calcolato.'],
      ['Nessuna banca. Nessun account.', 'I tuoi soldi restano sul tuo telefono.'],
    ],
    tagline: 'Di’ solo cosa hai speso.', facts: 'Nessuna banca collegata · Nessun account · Nessun abbonamento',
    say: { entry: 'caffè 6,50 da Blue Bottle', several: 'pranzo 12, parcheggio 4 e una maglietta 30', question: 'quanto ho speso per la spesa questo mese?' },
  },
  ja: {
    browser: 'ja-JP', currency: 'JPY', scale: 100,
    scenes: [
      ['話すだけ。', '保存する前に、必ず確認できます。'],
      ['見るのは、\n残りの金額ひとつ。', '給料日まで、または月末まで。'],
      ['ひとことで、\n3件まとめて。', 'それぞれが1件の記録になります。'],
      ['使った金額を\n聞くだけ。', 'ふつうの言葉で答えます。\n読み上げもできます。'],
      ['必需、借金、\nほしいもの。', 'お金の行き先が見えます。評価はしません。'],
      ['ペースを正直に\n伝える目標。', '貯めるときも、返すときも。'],
      ['借金を\n返し終える計画。', '残高が少ない順か金利が高い順か、\n計算して示します。'],
      ['銀行連携なし。\nアカウントなし。', 'お金の情報は端末の中に残ります。'],
    ],
    tagline: '使ったお金を話すだけ。', facts: '銀行連携なし · アカウントなし · サブスクなし',
    say: { entry: 'ブルーボトルでコーヒー650円', several: 'ランチ1200円、駐車場400円、Tシャツ3000円', question: '今月食料品にいくら使った？' },
  },
  ko: {
    browser: 'ko-KR', currency: 'KRW', scale: 1000,
    scenes: [
      ['그냥 말하세요.', '저장하기 전에 먼저 보여 줘요.'],
      ['숫자 하나: 남은 돈.', '월급날까지, 또는 월말까지.'],
      ['한 문장에 세 가지.', '각각 하나의 내역이 돼요.'],
      ['얼마 썼는지\n물어보세요.', '쉬운 말로 답하고, 원하면 읽어 줘요.'],
      ['필수, 빚, 원하는 것.', '돈이 어디로 가는지 보여요. 평가는 없어요.'],
      ['속도를 솔직하게\n알려 주는 목표.', '모을 때도, 갚을 때도.'],
      ['빚을 다 갚는 계획.', '잔액 적은 순이나 이자율 높은 순으로\n계산해 줘요.'],
      ['은행 연동 없음.\n계정 없음.', '내 돈 이야기는 휴대폰에 남아요.'],
    ],
    tagline: '쓴 돈을 말하기만 하세요.', facts: '은행 연동 없음 · 계정 없음 · 구독 없음',
    say: { entry: '블루보틀에서 커피 6500원', several: '점심 12000원, 주차 4000원, 티셔츠 30000원', question: '이번 달 장보기에 얼마 썼어?' },
  },
  zh: {
    browser: 'zh-CN', currency: 'CNY', scale: 5,
    scenes: [
      ['直接说就行。', '保存之前，先给你看一遍。'],
      ['一个数字：\n还剩多少。', '到发工资那天，或者到月底。'],
      ['一句话，三笔账。', '每一笔各成一条记录。'],
      ['问问花了多少。', '用平实的话回答，也可以读出来。'],
      ['必需、债务和想要。', '看清钱去了哪里。不做任何评判。'],
      ['目标，\n进度如实告诉你。', '存钱也好，还债也好。'],
      ['一份计划，\n还清债务。', '先还余额最小的，还是利率最高的，\n都替你算好。'],
      ['不连银行。\n没有账号。', '你的钱的事，只留在手机上。'],
    ],
    tagline: '只要说出你花了什么。', facts: '不连银行 · 没有账号 · 没有订阅',
    say: { entry: 'Blue Bottle 咖啡 32块', several: '午饭25，停车10，T恤150', question: '这个月买菜购物花了多少？' },
  },
};

// `--lang xx` (or `--lang=xx`) anywhere among the arguments; the rest are the build and the output folder.
const positional = [];
let asked = null;
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '--lang') asked = process.argv[++i] ?? '';
  else if (a.startsWith('--lang=')) asked = a.slice('--lang='.length);
  else positional.push(a);
}
if (asked !== null && !COPY[asked]) {
  console.error(`--lang takes one of: ${APP_LANGUAGES.join(', ')}`);
  process.exit(2);
}
const lang = asked ?? 'en';
const copy = COPY[lang];
/** English as it always ran: its own buttons by name, the frames exactly as they were. */
const english = lang === 'en';
const SCENES = SCENE_IDS.map((id, i) => ({ id, title: copy.scenes[i][0], sub: copy.scenes[i][1] }));
/** What the script clicks or scrolls to, as the app says it in this language. */
const t = english ? null : localeStrings(lang);
const ui = t
  ? { carryIt: t('carryIt'), cancel: t('cancel'), entertainment: t('categoryNames.entertainment'), payoff: new RegExp(`^\\s*${t('planTitle').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i') }
  : { carryIt: /Add it to this period/, cancel: /Cancel/, entertainment: 'Entertainment', payoff: 'Pay-off plan' };

const dist = path.resolve(positional[0] || 'dist');
// A language asked for by name gets its own folder, so one run never overwrites another's frames.
const out = path.resolve(positional[1] || 'out/store', asked ?? '');
for (const d of ['raw', 'apple', 'google']) fs.mkdirSync(path.join(out, d), { recursive: true });
const { server, origin } = await serve(dist);
const FONT = pathToFileURL(path.resolve('node_modules/@expo-google-fonts/fraunces/700Bold/Fraunces_700Bold.ttf')).href;
const SANS = '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
// Fraunces has no Chinese, Japanese or Korean glyphs: those captions use the system face, as the app's headings do.
const DISPLAY = ['ja', 'ko', 'zh'].includes(lang) ? SANS : 'Fraunces, Georgia, serif';
const HTML_TAG = english ? '<html>' : `<html lang="${copy.browser}">`;

// ---------- 1. the app screens, at the 6.9-inch iPhone's point size ----------
const PHONE = { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'light', locale: copy.browser, acceptDownloads: true };
const browser = await playwright.chromium.launch({ headless: true });
{
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  page.on('dialog', (d) => d.accept());
  const goto = async (r) => { await page.goto(origin + r, { waitUntil: 'load' }); await page.waitForTimeout(1300); };
  const raw = (id) => path.join(out, 'raw', `${id}.png`);
  const shot = async (id) => { await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : null)); await page.waitForTimeout(900); await page.screenshot({ path: raw(id), animations: 'disabled' }); console.log('  screen', id); };
  const say = async (text) => {
    await goto('/');
    const box = page.getByRole('textbox').first();
    await box.click(); await box.fill(text); await page.keyboard.press('Enter');
    await page.waitForTimeout(1200);
  };
  /** Brings a piece of text to the top of the screen's scroller, a little below the header. */
  const scrollTo = async (text, offset = 90) => {
    await page.getByText(text, { exact: false }).first().evaluate((el, off) => {
      let s = el.parentElement;
      while (s && !(['auto', 'scroll'].includes(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight)) s = s.parentElement;
      if (s) s.scrollTop += el.getBoundingClientRect().top - s.getBoundingClientRect().top - off;
    }, offset);
  };

  if (english) await restoreScenario(page, { origin, out: path.join(out, 'raw'), name: 'store', transform: storeScenario });
  else await restoreScenario(page, { origin, out: path.join(out, 'raw'), name: 'store', transform: (base) => inMarket(storeScenario(base), copy, lang), strings: restoreStrings(lang) });
  // Answer last period's roll-over question, as anyone would on the first look, so Today reads cleanly.
  await goto('/');
  await page.getByRole('button', { name: ui.carryIt }).first().click().catch(() => {});
  await page.waitForTimeout(900);

  await say(copy.say.entry);
  await shot('01-say');
  await page.getByRole('button', { name: ui.cancel }).first().click(); await page.waitForTimeout(500);

  await goto('/');
  await shot('02-today');

  await say(copy.say.several);
  await shot('03-multi');
  await page.getByRole('button', { name: ui.cancel }).first().click(); await page.waitForTimeout(500);

  await say(copy.say.question);
  await shot('04-ask');

  await goto('/budget');
  await scrollTo(ui.entertainment, 14);
  await shot('05-split');

  await goto('/goals');
  await shot('06-goals');

  await goto('/debts');
  // A plan with something extra going in is the one worth showing.
  await page.getByPlaceholder('200').first().fill(String(200 * copy.scale));
  await page.waitForTimeout(700);
  // In English the words also match the screen's own title, which no scroller holds, so the page stays at
  // its top with the plan's first lines in view. Another language's page can run longer: there the plan's
  // heading (matched whole, so not the title) is brought up to where the English one sits.
  await scrollTo(ui.payoff, english ? 100 : 580);
  await shot('07-debts');

  await goto('/settings/about');
  await shot('08-private');
  await context.close();
}

// ---------- 2. the frames ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** A caption with its own line breaks, where a language gave any. */
const captionHtml = (s) => esc(s).replace(/\n/g, '<br>');
// Korean turns a line between words, never inside one.
const KOREAN_CSS = lang === 'ko' ? '\nh1, p { word-break: keep-all; }' : '';
const frameHtml = ({ w, h, img, title, sub, phoneW, phoneTop, titleSize, subSize, padTop }) => `<!doctype html>${HTML_TAG}<head><meta charset="utf-8"><style>
@font-face { font-family: Fraunces; src: url("${FONT}"); font-weight: 700; }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${w}px; height: ${h}px; overflow: hidden; }
body { background: #3D6B5E; color: #FFFFFF; font-family: ${SANS}; position: relative; }
/* A faint lighter field behind the phone, so the frame has depth without a second colour. */
body::after { content: ""; position: absolute; left: 50%; top: ${phoneTop + 40}px; width: ${phoneW * 1.9}px; height: ${phoneW * 1.9}px; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(closest-side, rgba(255,255,255,.10), rgba(255,255,255,0)); }
.copy { position: absolute; top: ${padTop}px; left: 0; right: 0; padding: 0 ${Math.round(w * 0.08)}px; text-align: center; z-index: 2; }
h1 { font-family: ${DISPLAY}; font-weight: 700; font-size: ${titleSize}px; line-height: 1.08; letter-spacing: -0.015em; text-wrap: balance; }
p { margin-top: ${Math.round(subSize * 0.7)}px; font-size: ${subSize}px; line-height: 1.35; color: rgba(255,255,255,.84); text-wrap: balance; }
.phone { position: absolute; z-index: 1; left: 50%; top: ${phoneTop}px; width: ${phoneW}px; transform: translateX(-50%); border: ${Math.round(phoneW * 0.028)}px solid #141412; border-radius: ${Math.round(phoneW * 0.15)}px; overflow: hidden; background: #F7F6F3; box-shadow: 0 ${Math.round(phoneW * 0.08)}px ${Math.round(phoneW * 0.2)}px rgba(10,24,20,.45); }
.phone img { display: block; width: 100%; height: auto; }${KOREAN_CSS}
</style></head><body>
<div class="copy"><h1>${captionHtml(title)}</h1><p>${captionHtml(sub)}</p></div>
<div class="phone"><img src="${pathToFileURL(img).href}"></div>
</body></html>`;

/**
 * A translated caption can run longer than the English it was written beside. The title is taken down
 * a pixel at a time (to 70% at most) until it sits on two lines and the copy ends above the phone, then
 * the line under it (to 85%). English is left exactly as it was set.
 */
const fitCopy = (page, bottom) => page.evaluate((limit) => {
  const box = document.querySelector('.copy');
  const h1 = box.querySelector('h1');
  const p = box.querySelector('p');
  const px = (el) => parseFloat(getComputedStyle(el).fontSize);
  const lines = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  const low = () => box.getBoundingClientRect().bottom > limit;
  const title = px(h1);
  for (let size = title; (low() || lines(h1) > 2) && size > title * 0.7; size -= 1) h1.style.fontSize = `${size - 1}px`;
  const line = px(p);
  for (let size = line; low() && size > line * 0.85; size -= 0.5) p.style.fontSize = `${size - 0.5}px`;
  return { title: px(h1) / title, line: px(p) / line, fits: !low() && lines(h1) <= 2 };
}, bottom);

const FORMATS = [
  // Apple 6.9-inch: 440×956 points at 3x is 1320×2868.
  { dir: 'apple', w: 440, h: 956, scale: 3, phoneW: 316, phoneTop: 232, titleSize: 40, subSize: 18, padTop: 62 },
  // Google phone: 360×640 at 3x is 1080×1920 (Play allows at most 2:1, so the iPhone frames cannot be reused).
  { dir: 'google', w: 360, h: 640, scale: 3, phoneW: 206, phoneTop: 168, titleSize: 29, subSize: 14, padTop: 40 },
];

for (const f of FORMATS) {
  const context = await browser.newContext({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: f.scale });
  const page = await context.newPage();
  for (const s of SCENES) {
    const html = path.join(out, f.dir, `${s.id}.html`);
    fs.writeFileSync(html, frameHtml({ ...f, img: path.join(out, 'raw', `${s.id}.png`), title: s.title, sub: s.sub }));
    await page.goto(pathToFileURL(html).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    if (!english) {
      const fit = await fitCopy(page, f.phoneTop - Math.round(f.titleSize * 0.35));
      if (!fit.fits) console.warn(`  ${f.dir}/${s.id}: the caption does not fit even at its smallest size; shorten it in COPY.${lang}`);
    }
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(out, f.dir, `${s.id}.png`) });
    fs.unlinkSync(html);
  }
  console.log(`  ${f.dir}: ${SCENES.length} frames at ${f.w * f.scale}×${f.h * f.scale}`);
  await context.close();
}

// ---------- 3. Google's feature graphic, 1024×500 ----------
{
  const context = await browser.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const html = path.join(out, 'feature.html');
  fs.writeFileSync(html, `<!doctype html>${HTML_TAG}<head><meta charset="utf-8"><style>
@font-face { font-family: Fraunces; src: url("${FONT}"); font-weight: 700; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1024px; height: 500px; overflow: hidden; }
body { background: #3D6B5E; color: #FFFFFF; font-family: ${SANS}; position: relative; }
.copy { position: absolute; left: 76px; top: 0; bottom: 0; width: 560px; display: flex; flex-direction: column; justify-content: center; }
h1 { font-family: Fraunces, Georgia, serif; font-size: 78px; line-height: 1; letter-spacing: -0.02em; }
.tag { margin-top: 18px; font-family: ${DISPLAY};${DISPLAY === SANS ? ' font-weight: 700;' : ''} font-size: 32px; line-height: 1.2; color: rgba(255,255,255,.92); }
.facts { margin-top: 30px; font-size: 19px; font-weight: 600; letter-spacing: .02em; color: rgba(255,255,255,.78); }
.phone { position: absolute; right: 92px; top: 46px; width: 250px; border: 7px solid #141412; border-radius: 38px; overflow: hidden; background: #F7F6F3; box-shadow: 0 24px 60px rgba(10,24,20,.45); }
.phone img { display: block; width: 100%; }
</style></head><body>
<div class="copy"><h1>OnlyBudget</h1><div class="tag">${esc(copy.tagline)}</div><div class="facts">${esc(copy.facts)}</div></div>
<div class="phone"><img src="${pathToFileURL(path.join(out, 'raw', '02-today.png')).href}"></div>
</body></html>`);
  await page.goto(pathToFileURL(html).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // A longer tagline turns onto two even lines, and the three facts stay on one: set a little smaller
  // rather than wrapped.
  if (!english) await page.evaluate(() => {
    document.querySelector('.tag').style.textWrap = 'balance';
    const facts = document.querySelector('.facts');
    facts.style.whiteSpace = 'nowrap';
    for (let size = 19; facts.scrollWidth > facts.clientWidth && size > 13; size -= 0.5) facts.style.fontSize = `${size - 0.5}px`;
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(out, 'google', 'feature-graphic.png') });
  fs.unlinkSync(html);
  console.log('  google: feature graphic at 1024×500');
  await context.close();
}

await browser.close();
server.close();
console.log(`\nDrafts in ${out}`);
