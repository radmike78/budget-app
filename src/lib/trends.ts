/**
 * Spending across budget periods: the last few periods side by side, in total and by category.
 * Pure. The periods are the same ones Today and Budget show (calendar months, or payday to payday),
 * so a bar here is the number the period card showed while that period was the current one.
 */
import type { BudgetPeriodMode, Period, RecurringRule, TxType } from '@/types';
import { type DateFormat, EN_DATE_FORMAT, fromDateString } from './dates';
import { isWholeMonth, periodContaining, shiftPeriod } from './periods';

type PayRule = Pick<RecurringRule, 'type' | 'active' | 'frequency' | 'nextOccurrence' | 'anchorDay' | 'amount'>;

export const TREND_SPANS = [6, 12] as const;
export type TrendSpan = (typeof TREND_SPANS)[number];
export type TrendMeasure = 'out' | 'in' | 'kept';

/** One row of money per day, category and direction, as the database adds it up. */
export interface DayTotal {
  day: string;
  categoryId: string | null;
  type: TxType;
  total: number;
}

export interface TrendBucket {
  period: Period;
  /** The period that contains today: its numbers are "so far". */
  current: boolean;
  out: number;
  in: number;
  /** Spending by category id; spending with no category is under ''. */
  byCategory: Record<string, number>;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** The current period and the ones before it, oldest first. */
export function trendPeriods(mode: BudgetPeriodMode, rules: PayRule[], todayStr: string, count: number): Period[] {
  const out: Period[] = [];
  let p = periodContaining(mode, rules, todayStr);
  for (let i = 0; i < count; i += 1) {
    out.unshift(p);
    const before = shiftPeriod(mode, rules, p, -1);
    // A schedule that cannot step back (it never should) ends the list rather than repeating a period.
    if (before.start >= p.start) break;
    p = before;
  }
  return out;
}

/** Puts each day's totals into the period it falls in. Days outside every period are left out. */
export function buildTrend(periods: Period[], rows: DayTotal[], todayStr: string): TrendBucket[] {
  const buckets: TrendBucket[] = periods.map((period) => ({ period, current: period.start <= todayStr && todayStr <= period.end, out: 0, in: 0, byCategory: Object.create(null) as Record<string, number> }));
  for (const r of rows) {
    if (!Number.isFinite(r.total)) continue;
    const b = buckets.find((x) => x.period.start <= r.day && r.day <= x.period.end);
    if (!b) continue;
    if (r.type === 'income') b.in = cents(b.in + r.total);
    else {
      b.out = cents(b.out + r.total);
      const key = r.categoryId ?? '';
      b.byCategory[key] = cents((b.byCategory[key] ?? 0) + r.total);
    }
  }
  return buckets;
}

/** What a bar shows for one period: all spending, one category's spending, money in, or what was kept. */
export function trendValue(b: TrendBucket, measure: TrendMeasure, categoryId: string | null = null): number {
  if (measure === 'in') return b.in;
  if (measure === 'kept') return cents(b.in - b.out);
  return categoryId == null ? b.out : b.byCategory[categoryId] ?? 0;
}

/**
 * The average over the periods that are over, counted from the first period the app was used in:
 * months before the first entry would pull the average toward nothing, and the current period is not finished.
 * Null when no finished period has anything in it.
 */
export function trendAverage(buckets: TrendBucket[], measure: TrendMeasure, categoryId: string | null = null): number | null {
  const first = buckets.findIndex((b) => b.out > 0 || b.in > 0);
  if (first < 0) return null;
  const done = buckets.slice(first).filter((b) => !b.current);
  if (done.length === 0) return null;
  return cents(done.reduce((sum, b) => sum + trendValue(b, measure, categoryId), 0) / done.length);
}

/** Categories with any spending in the range, biggest first; ties by id so the order never flickers. */
export function trendCategories(buckets: TrendBucket[]): { categoryId: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const b of buckets) for (const [id, n] of Object.entries(b.byCategory)) totals.set(id, cents((totals.get(id) ?? 0) + n));
  return [...totals.entries()].filter(([, n]) => n > 0).map(([categoryId, total]) => ({ categoryId, total })).sort((a, b) => b.total - a.total || (a.categoryId < b.categoryId ? -1 : 1));
}

/** A short name for a period under its bar: "Oct" for a calendar month, else the day it starts ("Oct 3"). */
export function trendLabel(period: Period, fmt: DateFormat = EN_DATE_FORMAT): string {
  const d = fromDateString(period.start);
  if (isWholeMonth(period)) return fmt.monthsShort[d.getMonth()];
  return (fmt.dayMonth ?? EN_DATE_FORMAT.dayMonth!)(d.getDate(), fmt.monthsShort[d.getMonth()]);
}

/** The tallest bar's value, never zero, so heights can be divided by it. "Kept" may be negative: its size counts. */
export function trendScale(buckets: TrendBucket[], measure: TrendMeasure, categoryId: string | null = null): number {
  return Math.max(1, ...buckets.map((b) => Math.abs(trendValue(b, measure, categoryId))));
}
