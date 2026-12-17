#!/usr/bin/env node
/**
 * How the app holds up with years of entries: loads a large sample into the web build through the backup
 * screen, then times every screen and the everyday actions.
 *
 *   npm run build:web && node scripts/ui-perf.mjs [dist] [out/perf] [--years 5]
 *
 * About seven entries a day, so five years is some 13,000 entries and twenty years 52,000. The web build keeps
 * its database in the browser's own file store, where reading the whole table costs far more than on a phone,
 * so these are the worst case: a query that takes a second here takes a few milliseconds in a phone's SQLite.
 * What to look for is a time that grows faster than the data, or a screen that reads the whole history for
 * something it could ask the database to count.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fullScenario, playwright, restoreScenario, serve } from './lib/shots.mjs';

const args = process.argv.slice(2);
const yearsAt = args.indexOf('--years');
const YEARS = yearsAt >= 0 ? Number(args[yearsAt + 1]) : 5;
const plain = args.filter((a, i) => a !== '--years' && i !== yearsAt + 1);
const dist = path.resolve(plain[0] ?? 'dist');
const S = path.resolve(plain[1] ?? 'out/perf');
fs.mkdirSync(S, { recursive: true });
const { server, origin } = await serve(dist);
const browser = await playwright.chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-US', acceptDownloads: true });
const page = await context.newPage();
page.on('dialog', (d) => d.accept());
const goto = async (r) => { await page.goto(origin + r, { waitUntil: 'load' }); await page.waitForTimeout(1200); };
const bodyText = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
const finish = async () => { await browser.close(); server.close(); };

const pad = (n) => String(n).padStart(2, '0');
const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let seed = 42;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const SPEND = [
  ['groceries', ['Groceries', 'Costco', 'Trader Joes', 'Safeway', 'Farmers market'], 18, 140],
  ['dining', ['Lunch', 'Starbucks', 'Coffee', 'Pizza', 'Thai place', 'Burrito', 'Sushi', 'Bakery'], 4, 60],
  ['transport', ['Gas', 'Uber', 'Parking', 'Bus pass', 'Train'], 3, 70],
  ['shopping', ['Amazon', 'Target', 'Shoes', 'Books', 'Hardware store'], 8, 160],
  ['entertainment', ['Movies', 'Concert', 'Bowling', 'Museum'], 8, 90],
  ['health', ['Pharmacy', 'Dentist', 'Gym'], 10, 120],
  ['utilities', ['Electric', 'Water', 'Internet', 'Phone'], 30, 140],
];
let total = 0;
const big = (base) => {
  const s = fullScenario(base);
  const tx = [];
  const today = new Date(); today.setHours(12, 0, 0, 0);
  let n = 0;
  for (let back = YEARS * 365; back >= 1; back -= 1) {
    const d = new Date(today); d.setDate(d.getDate() - back);
    const when = day(d);
    const count = 4 + Math.floor(rnd() * 7); // 4 to 10 a day, about 7
    for (let i = 0; i < count; i += 1) {
      const [categoryId, notes, lo, hi] = pick(SPEND);
      const amount = Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
      tx.push({ id: `perf-${++n}`, amount, type: 'expense', categoryId, note: pick(notes), rawInput: null, occurredAt: when, createdAt: `${when}T${pad(8 + i)}:00:00.000Z`, isRecurringInstance: false, recurringRuleId: null, fingerprint: null, importId: null });
    }
    if (back % 14 === 0) tx.push({ id: `perf-${++n}`, amount: 2000, type: 'income', categoryId: 'salary', note: 'Salary', rawInput: null, occurredAt: when, createdAt: `${when}T07:00:00.000Z`, isRecurringInstance: false, recurringRuleId: null, fingerprint: null, importId: null });
    if (d.getDate() === 1) tx.push({ id: `perf-${++n}`, amount: 1400, type: 'expense', categoryId: 'rent', note: 'Rent', rawInput: null, occurredAt: when, createdAt: `${when}T07:30:00.000Z`, isRecurringInstance: false, recurringRuleId: null, fingerprint: null, importId: null });
  }
  total = tx.length + s.transactions.length;
  return { ...s, transactions: [...tx, ...s.transactions] };
};

const results = [];
const time = async (name, act, done, timeout = 60000) => {
  const t0 = Date.now();
  try {
    await act();
    await page.waitForFunction(done.fn, done.arg, { timeout, polling: 25 });
  } catch (e) { console.log('     ?      ', name, '(could not time: ' + String(e).split('\n')[0].slice(0, 110) + ')'); return -1; }
  const ms = Date.now() - t0;
  results.push([name, ms]);
  console.log(String(ms).padStart(6), 'ms ', name);
  return ms;
};
const has = (text) => ({ fn: (t) => document.body.innerText.replace(/\s+/g, ' ').includes(t), arg: text });
const matches = (source) => ({ fn: (src) => new RegExp(src).test(document.body.innerText.replace(/\s+/g, ' ')), arg: source });
const tab = (name) => page.getByRole('tab', { name }).first().click().catch(() => page.getByText(name, { exact: true }).last().click());

const t0 = Date.now();
await restoreScenario(page, { origin, out: S, name: 'perf', transform: big });
await page.waitForFunction(() => /Restored [\d,]+ entr/.test(document.body.innerText), null, { timeout: 600000, polling: 100 });
console.log('restore (incl. onboarding and file handling):', Date.now() - t0, 'ms');
await goto('/history');
await page.getByText('All time', { exact: true }).first().click({ timeout: 5000 });
await page.waitForFunction((n) => document.body.innerText.includes(`${n} entries`), total, { timeout: 60000 });
console.log('entries on the phone:', total);

await time('cold start to Today', () => page.goto(origin + '/', { waitUntil: 'commit' }), matches('THIS PAY PERIOD|THIS MONTH'));
await page.waitForTimeout(800);
await time('Today → Budget', () => tab('Budget'), matches('WHERE IT GOES|Over time'));
await time('Budget → Goals', () => tab('Goals'), matches('Trip to Japan'));
await time('Goals → History', () => tab('History'), matches('entr(y|ies) · in'));
await time('History: All time', () => page.getByText('All time', { exact: true }).first().click({ timeout: 5000 }), has(`${total} entries`));
await time('History: sort by amount', () => page.getByText('Amount', { exact: true }).first().click({ timeout: 5000 }), matches('Amount [↓↑]'));
await time('History: Show more', async () => { const b = page.getByText('Show more', { exact: true }).first(); await b.scrollIntoViewIfNeeded({ timeout: 5000 }); await b.click({ timeout: 5000 }); }, { fn: () => document.querySelectorAll('[role="button"]').length > 150, arg: null });
await page.evaluate(() => window.scrollTo(0, 0));
await time('History: search "starbucks"', async () => { const box = page.getByRole('textbox').first(); await box.fill('starbucks'); }, matches('[\\d,]+ entries · in \\$0'));
await time('History → Settings', () => tab('Settings'), has('Backup & export'));
await time('Settings → Today', () => tab('Today'), matches('THIS PAY PERIOD|THIS MONTH'));
await time('Over time, 6 periods', () => page.goto(origin + '/trends', { waitUntil: 'commit' }), matches('Average of the finished periods'));
await time('Over time, 12 periods', () => page.getByRole('radio', { name: /^12 / }).click({ timeout: 5000 }), { fn: () => document.querySelectorAll('[role="button"][aria-label*=": "]').length >= 12, arg: null });
await time('Accounts screen', () => page.goto(origin + '/accounts', { waitUntil: 'commit' }), has('An account is a place'));
await time('Repeating entries', () => page.goto(origin + '/recurring', { waitUntil: 'commit' }), matches('Netflix|Rent'));
await time('Backup screen', () => page.goto(origin + '/settings/backup', { waitUntil: 'commit' }), has('Send my entries'));
{
  const t = Date.now();
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.getByRole('button', { name: /^Full backup/ }).click()]);
  await d.path(); results.push(['Full backup file', Date.now() - t]); console.log(String(Date.now() - t).padStart(6), 'ms  Full backup file');
  const t2 = Date.now();
  const [c] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.getByRole('button', { name: /CSV/ }).first().click()]);
  await c.path(); results.push(['CSV file', Date.now() - t2]); console.log(String(Date.now() - t2).padStart(6), 'ms  CSV file');
}
await goto('/');
await page.waitForTimeout(800);
const ask = async (name, words, source) => time(name, async () => { const box = page.getByRole('textbox').first(); await box.click(); await box.fill(words); await page.keyboard.press('Enter'); }, matches(source));
await ask('entry: "lunch 12" to the card', 'lunch 12', 'Money out Cancel');
await time('entry: Save to the toast', () => page.getByRole('button', { name: /^Save$/ }).click({ timeout: 5000 }), matches('Logged \\$12'));
await page.waitForTimeout(4200);
await ask('"delete that"', 'delete that', 'Undo');
await ask('"same again"', 'same again', 'Money out Cancel');
await page.keyboard.press('Escape'); await page.waitForTimeout(2500);
await time('Import screen', () => page.goto(origin + '/import', { waitUntil: 'commit' }), matches('PDF|statement'));
console.log('\nSLOWEST'); for (const [n, ms] of [...results].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(String(ms).padStart(6), 'ms ', n);
await finish();
