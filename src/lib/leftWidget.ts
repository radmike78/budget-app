/**
 * What the Android "what's left" widget shows. Pure: the store hands in the current period's numbers and the
 * locale, this returns the few words the widget draws, already in the app's language and currency.
 *
 * The widget is a few lines of native code with no access to the database: it reads one small file the app
 * writes whenever its numbers change (`leftWidgetFile.ts`, path below, which `plugins/withLeftWidget.js`
 * must match). The file holds the one number and its label, nothing else: no entries, names or notes.
 *
 * - With the app lock on, the file says only that: the home screen shows no number.
 * - Before onboarding is done there is no file at all.
 * - The number is the period card's own (`periodHeadline`), so the two always agree.
 * - `day` and `until` let the widget tell a number from another day ("as of") from one whose period is over
 *   (not shown: the widget asks to open the app instead).
 */
import type { MonthStats, RecurringRule, Settings } from '@/types';
import type { Strings } from '@/i18n/types';
import { fromDateString, longDate, type DateFormat } from './dates';
import { formatMoney, type MoneyFormat } from './money';
import { periodHeadline } from './headline';

export const LEFT_WIDGET_DIR = 'widget';
export const LEFT_WIDGET_FILE = 'left.json';
export const LEFT_WIDGET_VERSION = 1;
/** The widget cuts every text it reads to this many characters, and so does the builder. */
export const MAX_WIDGET_TEXT = 60;

export interface LeftWidgetPayload {
  v: typeof LEFT_WIDGET_VERSION;
  /** True with the app lock on; then `amount`, `label` and `asOf` are empty. */
  locked: boolean;
  /** The number as shown, e.g. "$412". */
  amount: string;
  /** What the number is, e.g. "to spend until Dec 31". */
  label: string;
  /** "as of Dec 12": shown by the widget only once the day is no longer `day`. */
  asOf: string;
  /** Past the plan, or short once the bills are paid: drawn in the calm warning colour, never red. */
  short: boolean;
  /** The day the number was worked out (YYYY-MM-DD). */
  day: string;
  /** The last day of the period the number belongs to; after it the widget shows no number. */
  until: string;
}

type WidgetStrings = Pick<Strings, 'ofPlanShort' | 'pastPlanLabel' | 'toSpendUntil' | 'shortOfIncome' | 'leftWord' | 'spentLabel' | 'widgetAsOf'>;

const cut = (s: string) => s.slice(0, MAX_WIDGET_TEXT);

export function leftWidget(input: {
  stats: MonthStats;
  settings: Pick<Settings, 'overallLimit' | 'currency' | 'onboardingDone' | 'appLockEnabled'>;
  rules: RecurringRule[];
  today: string;
  strings: WidgetStrings;
  format: DateFormat & MoneyFormat;
}): LeftWidgetPayload | null {
  const { stats, settings, rules, today, strings: t, format } = input;
  if (!settings.onboardingDone) return null;
  // The widget only ever shows the period today is in.
  if (today < stats.period.start || today > stats.period.end) return null;
  const base = { v: LEFT_WIDGET_VERSION, day: today, until: stats.period.end } as const;
  if (settings.appLockEnabled) return { ...base, locked: true, amount: '', label: '', asOf: '', short: false };
  const money = (n: number) => formatMoney(n, settings.currency, { compact: true, format });
  const h = periodHeadline(stats, settings, rules, today);
  let label: string;
  if (h.kind === 'plan' && h.plan != null) label = h.short ? t.pastPlanLabel(money(h.plan)) : t.ofPlanShort(money(h.plan));
  else if (h.kind === 'safe' && h.safe) label = h.short ? t.shortOfIncome(h.safe.upcoming > 0) : t.toSpendUntil(longDate(stats.period.end, today, format));
  else if (h.kind === 'left') label = t.leftWord;
  else label = t.spentLabel;
  const d = fromDateString(today);
  const dayText = format.dayMonth ? format.dayMonth(d.getDate(), format.monthsShort[d.getMonth()]) : format.shortDate(d.getDate(), format.monthsShort[d.getMonth()], null, null);
  return { ...base, locked: false, amount: cut(money(h.amount)), label: cut(label), asOf: cut(t.widgetAsOf(dayText)), short: h.short };
}
