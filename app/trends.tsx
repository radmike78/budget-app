import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { getDb } from '@/db/database';
import { dayTotals } from '@/db/repositories';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, useTheme } from '@/theme';
import { today } from '@/lib/dates';
import { isWholeMonth, periodLabel } from '@/lib/periods';
import { TREND_SPANS, buildTrend, trendAverage, trendCategories, trendLabel, trendPeriods, trendScale, trendValue, type DayTotal, type TrendMeasure, type TrendSpan } from '@/lib/trends';
import { categoryName, useDateFormat, useMoney, useT } from '@/i18n';
import { Button, Card, Icon, Row, Screen, SectionTitle, Segmented, Text } from '@/components/ui';

const CHART_HEIGHT = 132;

/** The last periods side by side: all spending, one category, money in, or what was kept. */
export default function Trends() {
  const router = useRouter();
  const { colors } = useTheme();
  const t = useT();
  const fmt = useDateFormat();
  const money = useMoney();
  const settings = useAppStore((s) => s.settings);
  const rules = useAppStore((s) => s.rules);
  const categories = useAppStore((s) => s.categories);
  const [span, setSpan] = useState<TrendSpan>(6);
  const [measure, setMeasure] = useState<TrendMeasure>('out');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [rows, setRows] = useState<DayTotal[] | null>(null);
  const todayStr = today();
  const mode = settings?.budgetPeriod ?? 'month';
  const periods = useMemo(() => trendPeriods(mode, rules, todayStr, span), [mode, rules, todayStr, span]);
  const from = periods[0].start;
  const to = periods[periods.length - 1].end;

  useFocusEffect(useCallback(() => {
    let live = true;
    getDb().then((db) => dayTotals(db, from, to)).then((r) => { if (live) setRows(r); }).catch(() => { if (live) setRows([]); });
    return () => { live = false; };
  }, [from, to]));

  const buckets = useMemo(() => buildTrend(periods, rows ?? [], todayStr), [periods, rows, todayStr]);
  const byCategory = useMemo(() => trendCategories(buckets), [buckets]);
  if (!settings || rows == null) return null;

  // A category only narrows spending: money in and what was kept are whole-period numbers.
  const cat = measure === 'out' ? categoryId : null;
  const scale = trendScale(buckets, measure, cat);
  const average = trendAverage(buckets, measure, cat);
  const shown = picked != null && picked < buckets.length ? picked : buckets.length - 1;
  const bucket = buckets[shown];
  const value = trendValue(bucket, measure, cat);
  const months = periods.every(isWholeMonth);
  const nameOf = (id: string) => {
    const c = categories.find((x) => x.id === id);
    return c ? categoryName(c, t) : t.uncategorized;
  };
  const glyphOf = (id: string) => categories.find((x) => x.id === id)?.icon ?? null;
  const heading = measure === 'in' ? t.moneyIn : measure === 'kept' ? t.trendKept : cat != null ? nameOf(cat) : t.trendAllSpending;
  const empty = buckets.every((b) => b.out === 0 && b.in === 0);
  // Twelve pay periods have no room for twelve dates: every other one is named.
  const labelEvery = span === 12 && !months ? 2 : 1;
  const signed = (n: number) => (n < 0 ? `−${money(-n, { compact: true })}` : money(n, { compact: true }));

  const openHistory = () => {
    const params: Record<string, string> = { from: bucket.period.start, to: bucket.period.end };
    if (measure !== 'kept') params.type = measure === 'in' ? 'income' : 'expense';
    if (cat) params.cat = cat;
    router.push({ pathname: '/history', params });
  };

  return (
    <Screen>
      <View style={{ marginTop: spacing.sm }}>
        <Segmented<TrendMeasure> value={measure} onChange={(m) => { setMeasure(m); setPicked(null); }} options={[{ value: 'out', label: t.trendOut }, { value: 'in', label: t.moneyIn }, { value: 'kept', label: t.trendKept }]} />
      </View>

      <Card style={{ marginTop: spacing.md }}>
        <Text variant="label">{heading}</Text>
        <Text variant="title" style={{ marginTop: spacing.xs }}>{signed(value)}</Text>
        <Text variant="small" style={{ marginTop: 2 }}>{bucket.current ? `${periodLabel(bucket.period, todayStr, fmt)} · ${t.trendSoFar}` : periodLabel(bucket.period, todayStr, fmt)}</Text>

        {empty ? (
          <Text variant="muted" style={{ marginTop: spacing.lg }}>{t.trendNone}</Text>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: CHART_HEIGHT, marginTop: spacing.lg, gap: span === 12 ? 3 : 8 }}>
              {buckets.map((b, i) => {
                const v = trendValue(b, measure, cat);
                const h = Math.max(v === 0 ? 2 : 4, Math.round((Math.abs(v) / scale) * CHART_HEIGHT));
                const selected = i === shown;
                // The period under way is drawn lighter: its number is not final. A period that kept less than nothing is grey, never red.
                const fill = v < 0 ? colors.muted : b.current ? colors.accentSoft : colors.accent;
                return (
                  <Pressable key={b.period.start} accessibilityRole="button" accessibilityLabel={`${periodLabel(b.period, todayStr, fmt)}: ${signed(v)}`} accessibilityState={{ selected }} aria-selected={selected} onPress={() => setPicked(i)} style={{ flex: 1, height: CHART_HEIGHT, justifyContent: 'flex-end' }}>
                    <View style={{ height: h, borderRadius: radius.sm, backgroundColor: fill, borderWidth: b.current || selected ? 2 : 0, borderColor: selected ? colors.text : colors.accent, opacity: v === 0 ? 0.35 : 1 }} />
                  </Pressable>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', marginTop: spacing.xs, gap: span === 12 ? 3 : 8 }}>
              {buckets.map((b, i) => (
                <View key={b.period.start} style={{ flex: 1, alignItems: 'center' }}>
                  <Text variant="small" numberOfLines={1} style={{ fontSize: span === 12 ? 10 : 12, fontWeight: i === shown ? '700' : '400', color: i === shown ? colors.text : colors.muted }}>{(buckets.length - 1 - i) % labelEvery === 0 ? trendLabel(b.period, fmt) : ''}</Text>
                </View>
              ))}
            </View>
            {average != null ? <Text variant="small" style={{ marginTop: spacing.md }}>{t.trendAverage(signed(average))}</Text> : null}
            <View style={{ marginTop: spacing.md }}>
              <Segmented<'6' | '12'> value={String(span) as '6' | '12'} onChange={(v) => { setSpan(Number(v) as TrendSpan); setPicked(null); }} options={TREND_SPANS.map((n) => ({ value: String(n) as '6' | '12', label: t.trendSpan(n, months) }))} />
            </View>
            <Row style={{ marginTop: spacing.sm, justifyContent: 'flex-end' }}>
              <Button tone="ghost" small title={t.seeInHistory} onPress={openHistory} />
            </Row>
          </>
        )}
      </Card>

      {measure === 'out' && byCategory.length > 0 ? (
        <>
          <SectionTitle>{t.trendByCategory}</SectionTitle>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: cat == null }} aria-selected={cat == null} onPress={() => setCategoryId(null)}>
            <Card style={{ marginBottom: spacing.sm, borderWidth: 2, borderColor: cat == null ? colors.accent : colors.border, backgroundColor: cat == null ? colors.accentSoft : colors.card }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="body" style={{ flex: 1 }} numberOfLines={1}>{t.trendAllSpending}</Text>
                <Text variant="money">{money(buckets.reduce((n, b) => n + b.out, 0), { compact: true })}</Text>
              </Row>
            </Card>
          </Pressable>
          {byCategory.map((c) => {
            const selected = cat === c.categoryId;
            const top = trendScale(buckets, 'out', c.categoryId);
            return (
              <Pressable key={c.categoryId || 'none'} accessibilityRole="button" accessibilityState={{ selected }} aria-selected={selected} onPress={() => { setCategoryId(c.categoryId); setPicked(null); }}>
                <Card style={{ marginBottom: spacing.sm, borderWidth: 2, borderColor: selected ? colors.accent : colors.border, backgroundColor: selected ? colors.accentSoft : colors.card }}>
                  <Row style={{ alignItems: 'center', gap: spacing.md }}>
                    <Icon glyph={c.categoryId ? glyphOf(c.categoryId) : '⋯'} size={22} />
                    <Text variant="body" style={{ flex: 1 }} numberOfLines={1}>{c.categoryId ? nameOf(c.categoryId) : t.uncategorized}</Text>
                    {/* The same periods as the chart above, small: the shape of this category over time. */}
                    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ flexDirection: 'row', alignItems: 'flex-end', height: 24, gap: 2 }}>
                      {buckets.map((b) => (
                        <View key={b.period.start} style={{ width: span === 12 ? 3 : 5, height: Math.max(2, Math.round(((b.byCategory[c.categoryId] ?? 0) / top) * 24)), borderRadius: 1, backgroundColor: b.current ? colors.muted : colors.accent }} />
                      ))}
                    </View>
                    <Text variant="money">{money(c.total, { compact: true })}</Text>
                  </Row>
                </Card>
              </Pressable>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}
