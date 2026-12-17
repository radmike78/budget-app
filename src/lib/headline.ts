/**
 * The one number that answers "what is left?", worked out once so the period card, the spoken answer's
 * neighbours and the home-screen widget can never disagree. Pure.
 *
 * In order: what is left of the overall plan; else what income leaves once spending and the bills still due
 * are taken out (`safeToSpend`); else income less spending; else, with no income at all, what went out.
 */
import type { MonthStats, RecurringRule, Settings } from '@/types';
import { daysBetween } from './dates';
import { safeToSpend, type SafeToSpend } from './safeToSpend';

export type HeadlineKind = 'plan' | 'safe' | 'left' | 'spent';

export interface Headline {
  kind: HeadlineKind;
  /** The number shown, never negative: `short` says which side of zero it is on. */
  amount: number;
  /** Past the plan, or more gone out than came in. Never true for `spent`. */
  short: boolean;
  /** The overall plan, when that is what the number is measured against. */
  plan: number | null;
  /** Safe-to-spend's own parts, when that is where the number came from. */
  safe: SafeToSpend | null;
  /** What is left spread over the days left, when there is anything left to spread. */
  perDay: number | null;
  /** Whether today falls in the period: a period that is over has no bills still due and no days left. */
  current: boolean;
}

export function periodHeadline(stats: MonthStats, settings: Pick<Settings, 'overallLimit'>, rules: RecurringRule[], today: string): Headline {
  const current = stats.period.start <= today && today <= stats.period.end;
  const plan = settings.overallLimit != null && settings.overallLimit > 0 ? settings.overallLimit : null;
  const safe = current ? safeToSpend(stats, rules, today) : null;
  const daysLeft = current ? daysBetween(today, stats.period.end) + 1 : 0;
  if (plan) {
    const remaining = plan - stats.expenses;
    return { kind: 'plan', amount: Math.abs(remaining), short: remaining < 0, plan, safe: null, perDay: remaining >= 0 && daysLeft > 0 ? remaining / daysLeft : null, current };
  }
  if (safe) return { kind: 'safe', amount: Math.abs(safe.amount), short: safe.amount < 0, plan: null, safe, perDay: safe.perDay, current };
  if (stats.income > 0) {
    const left = stats.income - stats.expenses;
    return { kind: 'left', amount: Math.abs(left), short: left < 0, plan: null, safe: null, perDay: null, current };
  }
  return { kind: 'spent', amount: stats.expenses, short: false, plan: null, safe: null, perDay: null, current };
}
