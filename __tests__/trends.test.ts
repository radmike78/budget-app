import { buildTrend, trendAverage, trendCategories, trendLabel, trendPeriods, trendScale, trendValue, type DayTotal } from '../src/lib/trends';
import type { RecurringRule } from '../src/types';

const TODAY = '2026-12-15';
const row = (day: string, total: number, categoryId: string | null = 'groceries', type: 'income' | 'expense' = 'expense'): DayTotal => ({ day, categoryId, type, total });

describe('the periods a trend covers', () => {
  it('calendar months: the current one last, the ones before it in order', () => {
    const p = trendPeriods('month', [], TODAY, 6);
    expect(p.map((x) => x.start)).toEqual(['2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01']);
    expect(p[5]).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(trendPeriods('month', [], '2026-02-10', 12)[0].start).toBe('2025-03-01');
  });
  it('pay periods: payday to the day before the next, the same periods Today shows', () => {
    const pay = [{ type: 'income', active: true, frequency: 'biweekly', nextOccurrence: '2026-12-18', anchorDay: null, amount: 2000 }] as unknown as RecurringRule[];
    const p = trendPeriods('pay', pay, TODAY, 4);
    expect(p.map((x) => x.start)).toEqual(['2026-10-23', '2026-11-06', '2026-11-20', '2026-12-04']);
    expect(p[3].end).toBe('2026-12-17');
    for (let i = 1; i < p.length; i += 1) expect(p[i - 1].end < p[i].start).toBe(true);
  });
  it('pay mode with no repeating income falls back to months', () => {
    expect(trendPeriods('pay', [], TODAY, 2).map((x) => x.start)).toEqual(['2026-11-01', '2026-12-01']);
  });
});

describe('adding the days up', () => {
  const periods = trendPeriods('month', [], TODAY, 4); // Sep, Oct, Nov, Dec
  const rows = [
    row('2026-10-03', 120), row('2026-10-20', 80.5), row('2026-10-21', 40, 'dining'),
    row('2026-11-02', 100), row('2026-11-30', 60, null),
    row('2026-12-01', 30), row('2026-12-14', 12.25, 'dining'),
    row('2026-10-15', 2000, 'salary', 'income'), row('2026-11-15', 2000, 'salary', 'income'),
    row('2026-08-31', 999), // before the range
    row('2027-01-01', 999), // after it
  ];
  const t = buildTrend(periods, rows, TODAY);
  it('each day lands in its period; days outside are left out', () => {
    expect(t.map((b) => b.out)).toEqual([0, 240.5, 160, 42.25]);
    expect(t.map((b) => b.in)).toEqual([0, 2000, 2000, 0]);
    expect(t[1].byCategory).toEqual({ groceries: 200.5, dining: 40 });
    expect(t[2].byCategory).toEqual({ groceries: 100, '': 60 });
  });
  it('only the period holding today is current', () => {
    expect(t.map((b) => b.current)).toEqual([false, false, false, true]);
  });
  it('a bar is all spending, one category, money in, or what was kept', () => {
    expect(trendValue(t[1], 'out')).toBe(240.5);
    expect(trendValue(t[1], 'out', 'dining')).toBe(40);
    expect(trendValue(t[1], 'out', 'coffee')).toBe(0);
    expect(trendValue(t[1], 'in')).toBe(2000);
    expect(trendValue(t[1], 'kept')).toBe(1759.5);
    expect(trendValue(t[3], 'kept')).toBe(-42.25);
  });
  it('the average covers finished periods from the first one used, never the current one or the months before', () => {
    // September had nothing and comes before the first entry: it is not counted. December is not over.
    expect(trendAverage(t, 'out')).toBe(200.25); // (240.5 + 160) / 2
    expect(trendAverage(t, 'out', 'dining')).toBe(20);
    expect(trendAverage(t, 'in')).toBe(2000);
  });
  it('a finished period with nothing in it, after the app was first used, does count', () => {
    const gap = buildTrend(periods, [row('2026-09-10', 90), row('2026-11-10', 30)], TODAY);
    expect(trendAverage(gap, 'out')).toBe(40); // (90 + 0 + 30) / 3
  });
  it('no average with nothing logged, or with only the current period', () => {
    expect(trendAverage(buildTrend(periods, [], TODAY), 'out')).toBeNull();
    expect(trendAverage(buildTrend(periods, [row('2026-12-02', 5)], TODAY), 'out')).toBeNull();
  });
  it('categories come biggest first across the whole range', () => {
    expect(trendCategories(t)).toEqual([{ categoryId: 'groceries', total: 330.5 }, { categoryId: '', total: 60 }, { categoryId: 'dining', total: 52.25 }]);
  });
  it('the scale is the tallest bar and never zero', () => {
    expect(trendScale(t, 'out')).toBe(240.5);
    expect(trendScale(t, 'kept')).toBe(1840);
    expect(trendScale(buildTrend(periods, [], TODAY), 'out')).toBe(1);
  });
  it('totals that are not numbers are ignored, and cents never drift', () => {
    const odd = buildTrend(periods, [row('2026-10-01', 0.1), row('2026-10-02', 0.2), row('2026-10-03', NaN), row('2026-10-04', Infinity)], TODAY);
    expect(odd[1].out).toBe(0.3);
  });
  it('a category named like an object key is just a category', () => {
    const odd = buildTrend(periods, [row('2026-10-01', 5, '__proto__'), row('2026-10-02', 7, 'constructor')], TODAY);
    expect(odd[1].out).toBe(12);
    expect(trendCategories(odd).map((c) => c.categoryId).sort()).toEqual(['__proto__', 'constructor']);
  });
});

describe('what goes under a bar', () => {
  it('a month is its short name; a pay period is the day it starts', () => {
    expect(trendLabel({ start: '2026-10-01', end: '2026-10-31' })).toBe('Oct');
    expect(trendLabel({ start: '2026-10-23', end: '2026-11-05' })).toBe('Oct 23');
  });
  it('in every language the pay-period label is a day and a month, with no weekday and no year', () => {
    const { getLocale } = require('../src/i18n') as typeof import('../src/i18n');
    const want: Record<string, string> = { en: 'Oct 23', es: '23 oct', fr: '23 oct.', de: '23. Okt', it: '23 ott', ja: '10月23日', ko: '10월 23일', zh: '10月23日' };
    for (const [code, label] of Object.entries(want)) {
      const got = trendLabel({ start: '2026-10-23', end: '2026-11-05' }, getLocale(code).format);
      expect(got.replace(/\.$/, '')).toBe(label.replace(/\.$/, ''));
      expect(got).not.toMatch(/null|undefined/);
    }
  });
});
