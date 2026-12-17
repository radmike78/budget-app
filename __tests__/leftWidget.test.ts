import type { MonthStats, RecurringRule } from '@/types';
import { periodHeadline } from '@/lib/headline';
import { LEFT_WIDGET_DIR, LEFT_WIDGET_FILE, LEFT_WIDGET_VERSION, MAX_WIDGET_TEXT, leftWidget } from '@/lib/leftWidget';
import { PHONE_BACKUP_DIR } from '@/lib/phoneBackup';
import { getLocale } from '@/i18n';
import fs from 'fs';
import path from 'path';

const read = (rel: string) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const stats = (over: Partial<MonthStats> = {}): MonthStats => ({ month: '2026-09', period: { start: '2026-09-01', end: '2026-09-30' }, income: 0, expenses: 0, byCategory: [], ...over });
const rule = (over: Partial<RecurringRule>): RecurringRule => ({ id: 'r', amount: 100, type: 'expense', categoryId: null, frequency: 'monthly', nextOccurrence: '2026-09-20', anchorDay: 20, note: null, active: true, ...over });
const settings = (over: Record<string, unknown> = {}) => ({ overallLimit: null as number | null, currency: 'USD', onboardingDone: true, appLockEnabled: false, ...over });
const en = getLocale('en');
const build = (s: MonthStats, set = settings(), rules: RecurringRule[] = [], today = '2026-09-17', locale = en) => leftWidget({ stats: s, settings: set, rules, today, strings: locale.s, format: locale.format });

describe('the one number that answers "what is left?"', () => {
  it('is what is left of the overall plan when there is one', () => {
    const h = periodHeadline(stats({ income: 3000, expenses: 500 }), { overallLimit: 2000 }, [], '2026-09-17');
    expect(h).toMatchObject({ kind: 'plan', amount: 1500, short: false, plan: 2000 });
    expect(h.perDay).toBeCloseTo(1500 / 14);
  });
  it('says so when the plan is passed, and spreads nothing over the days', () => {
    expect(periodHeadline(stats({ expenses: 2300 }), { overallLimit: 2000 }, [], '2026-09-17')).toMatchObject({ kind: 'plan', amount: 300, short: true, perDay: null });
  });
  it('without a plan is income less spending and the bills still due', () => {
    const h = periodHeadline(stats({ income: 3000, expenses: 500 }), { overallLimit: null }, [rule({})], '2026-09-17');
    expect(h).toMatchObject({ kind: 'safe', amount: 2400, short: false });
    expect(h.safe?.upcoming).toBe(100);
  });
  it('is short when the bills still due are more than what is left', () => {
    expect(periodHeadline(stats({ income: 1000, expenses: 950 }), { overallLimit: null }, [rule({})], '2026-09-17')).toMatchObject({ kind: 'safe', amount: 50, short: true });
  });
  it('for a period that is over is income less spending, with no bills still due', () => {
    expect(periodHeadline(stats({ income: 3000, expenses: 500 }), { overallLimit: null }, [rule({})], '2026-10-04')).toMatchObject({ kind: 'left', amount: 2500, short: false, current: false });
  });
  it('with no income and no plan is what went out, and never short', () => {
    expect(periodHeadline(stats({ expenses: 42 }), { overallLimit: null }, [], '2026-09-17')).toMatchObject({ kind: 'spent', amount: 42, short: false });
  });
  it('the period card draws from the same function', () => {
    const card = read('src/components/PeriodCard.tsx');
    expect(card).toContain('periodHeadline(stats, settings, rules, today)');
    expect(card).not.toContain('safeToSpend(');
  });
});

describe('what the home-screen widget is given', () => {
  it('the number, its label, the day and the last day of the period, and nothing else', () => {
    const w = build(stats({ income: 3000, expenses: 500 }), settings(), [rule({})]);
    expect(w).toEqual({ v: LEFT_WIDGET_VERSION, locked: false, amount: '$2,400', label: 'to spend until September 30', asOf: 'as of Sep 17', short: false, day: '2026-09-17', until: '2026-09-30' });
  });
  it('follows the overall plan', () => {
    expect(build(stats({ expenses: 500 }), settings({ overallLimit: 2000 }))).toMatchObject({ amount: '$1,500', label: 'left of $2,000 plan', short: false });
    expect(build(stats({ expenses: 2300 }), settings({ overallLimit: 2000 }))).toMatchObject({ amount: '$300', label: 'past the $2,000 plan', short: true });
  });
  it('with nothing but spending says what went out', () => {
    expect(build(stats({ expenses: 42.5 }))).toMatchObject({ amount: '$42.50', label: 'spent', short: false });
  });
  it('carries no number while the app lock is on', () => {
    const w = build(stats({ income: 3000, expenses: 500 }), settings({ appLockEnabled: true }));
    expect(w).toEqual({ v: LEFT_WIDGET_VERSION, locked: true, amount: '', label: '', asOf: '', short: false, day: '2026-09-17', until: '2026-09-30' });
    expect(JSON.stringify(w)).not.toMatch(/2,500|2500|3000|\$/);
  });
  it('is nothing at all before onboarding is done, or for a period today is not in', () => {
    expect(build(stats({ income: 3000 }), settings({ onboardingDone: false }))).toBeNull();
    expect(build(stats({ income: 3000 }), settings(), [], '2026-10-01')).toBeNull();
    expect(build(stats({ income: 3000 }), settings(), [], '2026-08-31')).toBeNull();
  });
  it('speaks the app language and writes money the way that language does', () => {
    const de = build(stats({ income: 3000, expenses: 500 }), settings({ currency: 'EUR' }), [], '2026-09-17', getLocale('de'));
    expect(de).toMatchObject({ amount: '2.500\u00a0€', asOf: 'Stand 17. Sept.' });
    const ja = build(stats({ expenses: 4200 }), settings({ currency: 'JPY', overallLimit: 50000 }), [], '2026-09-17', getLocale('ja'));
    expect(ja).toMatchObject({ amount: '¥45,800', asOf: '9月17日時点' });
  });
  it('every language has every word the widget needs, within the length the widget keeps', () => {
    for (const lang of ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh']) {
      const l = getLocale(lang);
      for (const s of [stats({ income: 3000, expenses: 500 }), stats({ income: 100, expenses: 500 }), stats({ expenses: 5 })]) {
        for (const set of [settings(), settings({ overallLimit: 2000 }), settings({ overallLimit: 100 })]) {
          const w = build(s, set, [rule({})], '2026-09-17', l)!;
          for (const text of [w.amount, w.label, w.asOf]) {
            expect(text.length).toBeGreaterThan(0);
            expect(text.length).toBeLessThan(MAX_WIDGET_TEXT);
          }
        }
      }
    }
  });
});

describe('the widget on the native side', () => {
  const app = JSON.parse(read('app.json')).expo;
  const plugin = require('../plugins/withLeftWidget') as { LEFT_WIDGET_STRINGS: Record<string, Record<string, string>>; LEFT_WIDGET_DIR: string; LEFT_WIDGET_FILE: string; LEFT_WIDGET_VERSION: number; LEFT_WIDGET_MAX_TEXT: number };
  const source = read('plugins/withLeftWidget.js');

  it('reads the file the app writes, in the version the app writes', () => {
    expect(app.plugins).toContain('./plugins/withLeftWidget');
    // It borrows the quick-entry widget's buttons and ground.
    expect(app.plugins).toContain('./plugins/withQuickEntry');
    expect(plugin.LEFT_WIDGET_DIR).toBe(LEFT_WIDGET_DIR);
    expect(plugin.LEFT_WIDGET_FILE).toBe(LEFT_WIDGET_FILE);
    expect(plugin.LEFT_WIDGET_VERSION).toBe(LEFT_WIDGET_VERSION);
    expect(plugin.LEFT_WIDGET_MAX_TEXT).toBe(MAX_WIDGET_TEXT);
  });
  it('the file is not in the one directory the phone backup carries', () => {
    expect(LEFT_WIDGET_DIR).not.toBe(PHONE_BACKUP_DIR);
    expect(LEFT_WIDGET_DIR.startsWith(PHONE_BACKUP_DIR)).toBe(false);
    expect(read('plugins/withBackupRules.js')).not.toContain(`'${LEFT_WIDGET_DIR}/'`);
  });
  it('neither the widget nor its starter can be reached by another app, and its taps open only this app', () => {
    expect(source.match(/'android:exported': 'false'/g)?.length).toBe(2);
    expect(source).not.toContain("'android:exported': 'true'");
    expect(source).toContain('.setPackage(context.packageName)');
    expect(source.match(/PendingIntent\.FLAG_IMMUTABLE/g)?.length).toBe(2);
    expect(source).not.toContain('FLAG_MUTABLE');
  });
  it('never opens the database or the network, and shows no number when locked or once the period is over', () => {
    expect(source).not.toMatch(/SQLite|openDatabase|\.db"|HttpURLConnection|java\.net\.|okhttp/i);
    expect(source).toContain('data.optBoolean("locked")');
    expect(source).toContain('today > until');
    expect(source).toContain('file.length() > MAX_BYTES');
  });
  it('has its words in all eight languages', () => {
    expect(Object.keys(plugin.LEFT_WIDGET_STRINGS).sort()).toEqual(['de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'zh']);
    for (const s of Object.values(plugin.LEFT_WIDGET_STRINGS)) {
      expect(Object.keys(s).sort()).toEqual(['description', 'label', 'locked', 'open']);
      for (const v of Object.values(s)) expect(v.length).toBeGreaterThan(1);
    }
  });
  it('the app writes the file only on Android, and the web build writes nothing', () => {
    expect(read('src/lib/leftWidgetFile.ts')).toContain("Platform.OS === 'android'");
    expect(read('src/lib/leftWidgetFile.web.ts')).toContain('leftWidgetSupported = false');
    // The pure builder stays free of React Native.
    expect(read('src/lib/leftWidget.ts')).not.toMatch(/from 'react-native'|from 'expo/);
    expect(read('src/lib/headline.ts')).not.toMatch(/from 'react-native'|from 'expo/);
  });
});
