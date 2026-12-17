import React from 'react';
import { View } from 'react-native';
import type { Category, MonthStats, RecurringRule, Settings } from '@/types';
import { spacing, useTheme } from '@/theme';
import { longDate } from '@/lib/dates';
import { periodHeadline } from '@/lib/headline';
import { categoryName, useDateFormat, useMoney, useT } from '@/i18n';
import { SpendBar } from '@/components/SpendBar';
import { useCountUp } from '@/components/motion';
import { Card, Row, Text, useTypeScale } from '@/components/ui';

/**
 * The period at a glance, in numbers and key words rather than sentences
 * (the sentences are for the voice). One big number that answers "what is
 * left?", a line of in and out, the spending bar, and one short plan line.
 */
export function PeriodCard({ stats, settings, categories, rules, today, onBarPress }: {
  stats: MonthStats;
  settings: Settings;
  categories: Category[];
  rules: RecurringRule[];
  today: string;
  onBarPress?: () => void;
}) {
  const { colors } = useTheme();
  const t = useT();
  const money = useMoney();
  const fmt = useDateFormat();
  const scale = useTypeScale();
  const h = periodHeadline(stats, settings, rules, today);
  const until = longDate(stats.period.end, today, fmt);

  // The headline number: what is left of the plan; else what income leaves until the period ends; else what went out.
  const headline = h.amount;
  let label: string;
  let detail: string | null = null;
  const tone = h.kind === 'spent' ? colors.text : h.short ? colors.warn : colors.income;
  if (h.kind === 'plan' && h.plan != null) {
    // The headline already is the amount, so the label is words only: never the same number twice.
    label = h.short ? t.pastPlanLabel(money(h.plan, { compact: true })) : t.ofPlanShort(money(h.plan, { compact: true }));
    if (h.perDay != null) detail = t.perDayShort(money(h.perDay, { compact: true }));
  } else if (h.kind === 'safe' && h.safe) {
    // No plan was set, so income is not "the plan". The shortfall counts the bills still due
    // this period, so when there are any it is "short once they are paid", and only without
    // them is it simply "more than came in".
    label = h.short ? t.shortOfIncome(h.safe.upcoming > 0) : t.toSpendUntil(until);
    // The bills kept back are named, so "$310 to spend" with $480 in and nothing out is not a puzzle.
    const parts = [h.perDay != null ? t.perDayShort(money(h.perDay, { compact: true })) : null, h.safe.upcoming > 0 ? t.afterBillsShort(money(h.safe.upcoming, { compact: true })) : null].filter(Boolean);
    if (parts.length) detail = parts.join(' · ');
  } else if (h.kind === 'left') {
    label = t.leftWord;
  } else {
    label = t.spentLabel;
  }
  const shown = useCountUp(headline);

  return (
    <Card>
      <Text variant="display" color={tone} style={{ fontSize: 40 * scale, lineHeight: 48 * scale }} accessibilityLabel={`${money(headline)} ${label}`} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{money(shown, { compact: true })}</Text>
      <Text variant="muted">{label}{detail ? ` · ${detail}` : ''}</Text>
      <Row gap={spacing.lg} style={{ marginTop: spacing.md }}>
        <Text variant="body"><Text variant="label">{t.inShort}</Text> {money(stats.income, { compact: true })}</Text>
        <Text variant="body"><Text variant="label">{t.outShort}</Text> {money(stats.expenses, { compact: true })}</Text>
      </Row>
      {stats.expenses > 0 ? (
        <View style={{ marginTop: spacing.md }}>
          <SpendBar stats={stats} categories={categories} nameOf={(c) => categoryName(c, t)} otherLabel={t.otherSpending} restLabel={t.spendRest} onPress={onBarPress} accessibilityLabel={t.spendBarOpens} />
        </View>
      ) : null}
    </Card>
  );
}
