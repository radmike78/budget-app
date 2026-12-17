import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Transaction, TxType } from '@/types';
import { getDb } from '@/db/database';
import { queryTransactionTotals, queryTransactions, type TransactionSort } from '@/db/repositories';
import { useAppStore } from '@/store/useAppStore';
import { spacing, useTheme } from '@/theme';
import { addDays, friendlyDate, isValidDateString, monthKey, monthRange, shiftMonthKey, today } from '@/lib/dates';
import { hasPayRules, periodContaining, shiftPeriod } from '@/lib/periods';
import { categoryName, useDateFormat, useMoney, useT } from '@/i18n';
import { AccountPicker, CategoryPicker } from '@/components/pickers';
import { TransactionRow } from '@/components/TransactionRow';
import { Button, CONTENT_MAX_WIDTH, Chip, ChipRow, EmptyState, Field, Text } from '@/components/ui';

type Range = 'month' | 'last_month' | '90d' | 'all' | 'custom';

/**
 * "See in History" under an answer opens this tab with the entries behind it: a span of days, a type, a sort, and
 * the words or category asked about. Everything comes from the address and is checked like typed text.
 */
function linkFromParams(p: Record<string, string | string[] | undefined>, categoryIds: Set<string>, accountIds: Set<string>) {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
  const from = one(p.from);
  const to = one(p.to);
  const span = isValidDateString(from) && isValidDateString(to) && from <= to ? { start: from, end: to } : null;
  const type = one(p.type);
  const sort = one(p.sort);
  const cat = one(p.cat);
  const acct = one(p.acct);
  return {
    span,
    type: (type === 'expense' || type === 'income' ? type : null) as TxType | null,
    sort: (sort === 'amount' || sort === 'type' || sort === 'date' ? sort : null) as TransactionSort | null,
    search: one(p.q).slice(0, 200),
    categoryId: cat && categoryIds.has(cat) ? cat : null,
    accountId: acct && accountIds.has(acct) ? acct : null,
  };
}

/** Entries loaded at a time. "Show more" adds another page; the totals above always count them all. */
const PAGE = 100;

export default function HistoryScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const t = useT();
  const money = useMoney();
  const insets = useSafeAreaInsets();
  const categories = useAppStore((s) => s.categories);
  const recent = useAppStore((s) => s.recent); // changes whenever data changes; used to re-query
  const fmt = useDateFormat();
  const params = useLocalSearchParams<{ from?: string; to?: string; type?: string; sort?: string; q?: string; cat?: string; acct?: string }>();
  const accounts = useAppStore((s) => s.accounts);
  const link = useMemo(() => linkFromParams(params, new Set(categories.map((c) => c.id)), new Set(accounts.map((a) => a.id))), [params, categories, accounts]);
  const [search, setSearch] = useState(link.search);
  const [type, setType] = useState<TxType | null>(link.type);
  const [categoryId, setCategoryId] = useState<string | null>(link.categoryId);
  const [accountId, setAccountId] = useState<string | null>(link.accountId);
  const [showAccount, setShowAccount] = useState(false);
  // An account opened from its own screen shows everything in it, whenever it happened.
  const [range, setRange] = useState<Range>(link.span ? 'custom' : link.accountId ? 'all' : 'month');
  const [customSpan, setCustomSpan] = useState(link.span);
  const [sort, setSort] = useState<TransactionSort>(link.sort ?? 'date');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  // A later "See in History" while the tab is already open replaces the filters with the new ones.
  const linkKey = `${link.span?.start}|${link.span?.end}|${link.type}|${link.sort}|${link.search}|${link.categoryId}|${link.accountId}`;
  const firstLink = useRef(linkKey);
  useEffect(() => {
    if (firstLink.current === linkKey) return;
    firstLink.current = linkKey;
    if (!link.span && !link.accountId) return;
    setSearch(link.search); setType(link.type); setCategoryId(link.categoryId); setAccountId(link.accountId); setRange(link.span ? 'custom' : 'all'); setCustomSpan(link.span); setSort(link.sort ?? 'date'); setDirection('desc');
  }, [linkKey, link]);
  const [showCat, setShowCat] = useState(false);
  const [rows, setRows] = useState<Transaction[]>([]);
  // Counted in SQL over every match, so the one line under the filters is true
  // whether the list below it holds a page or everything.
  const [totals, setTotals] = useState({ count: 0, income: 0, expenses: 0 });
  // How many rows are loaded, kept with the filters it belongs to: a new filter is back at the first page in the
  // same render, so the list is read once for it (an effect that reset the page read the old list once more first).
  const [page, setPage] = useState({ key: '', shown: PAGE });
  // Queries can finish out of order while typing; only the latest one may set the rows.
  const requestId = useRef(0);
  const lastLoad = useRef(0);
  const settings = useAppStore((s) => s.settings);
  const rules = useAppStore((s) => s.rules);

  // In pay mode the first two chips are the pay periods Today and Budget show, so the totals here can match theirs.
  const payMode = settings?.budgetPeriod === 'pay' && hasPayRules(rules);
  const ranges: { value: Range; label: string }[] = [
    { value: 'month', label: payMode ? t.thisPeriod : t.rangeThisMonth },
    { value: 'last_month', label: payMode ? t.lastPayPeriod : t.rangeLastMonth },
    { value: '90d', label: t.range90d },
    { value: 'all', label: t.rangeAll },
  ];

  // Typed search waits a beat before querying: every keystroke would otherwise scan the whole table twice.
  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(search), 150);
    return () => clearTimeout(timer);
  }, [search]);
  // "This month" and "90 days" follow the calendar when the screen is still open at midnight or comes back days later.
  const [day, setDay] = useState(today());
  useFocusEffect(useCallback(() => { setDay(today()); }, []));
  const bounds = useMemo(() => {
    const now = day;
    if (range === 'custom' && customSpan) return customSpan;
    if (payMode) {
      const current = periodContaining('pay', rules, now);
      if (range === 'month') return current;
      if (range === 'last_month') return shiftPeriod('pay', rules, current, -1);
    }
    if (range === 'month') return monthRange(monthKey(now));
    if (range === 'last_month') return monthRange(shiftMonthKey(monthKey(now), -1));
    if (range === '90d') return { start: addDays(now, -89), end: now };
    return { start: null, end: null };
  }, [range, day, payMode, rules, customSpan]);

  const filterKey = `${searchQuery}|${type}|${categoryId}|${accountId}|${range}`;
  const shown = page.key === filterKey ? page.shown : PAGE;
  const load = useCallback(async () => {
    const id = ++requestId.current;
    lastLoad.current = Date.now();
    const db = await getDb();
    const query = { search: searchQuery, type, categoryId, accountId, from: bounds.start, to: bounds.end };
    const [list, sums] = await Promise.all([
      queryTransactions(db, { ...query, sort, direction, limit: shown }),
      queryTransactionTotals(db, query),
    ]);
    if (id === requestId.current) { setRows(list); setTotals(sums); }
  }, [searchQuery, type, categoryId, accountId, bounds, shown, sort, direction]);

  useEffect(() => { load(); }, [load, recent]);
  // Coming back to the tab reads again; a change of filter is already read by the effect above, and reading it
  // a second time in the same breath scanned the whole history twice.
  useFocusEffect(useCallback(() => { if (Date.now() - lastLoad.current > 400) load(); }, [load]));

  const category = categories.find((c) => c.id === categoryId);
  const account = accounts.find((a) => a.id === accountId);
  // An account removed while it was the filter would leave an empty list behind a chip that says "Any account".
  useEffect(() => { if (accountId && !account) setAccountId(null); }, [accountId, account]);
  // A category deleted while it was the filter would leave an empty list behind a chip that says "Any category".
  useEffect(() => { if (categoryId && !category) setCategoryId(null); }, [categoryId, category]);

  // A category of the other kind would leave an empty list, so the filter drops with the type.
  // Tapping the chosen sort again turns it round: newest or oldest, money out or in, biggest or smallest first.
  const changeSort = (next: TransactionSort) => {
    if (next === sort) setDirection((d) => (d === 'desc' ? 'asc' : 'desc'));
    else { setSort(next); setDirection('desc'); }
  };
  const sortWords: Record<TransactionSort, [string, string]> = { date: [t.sortNewestFirst, t.sortOldestFirst], type: [t.sortOutFirst, t.sortInFirst], amount: [t.sortBiggestFirst, t.sortSmallestFirst] };
  const sortChip = (s: TransactionSort, label: string) => {
    const chosen = sort === s;
    const way = sortWords[s][chosen && direction === 'asc' ? 1 : 0];
    return <Chip key={s} label={chosen ? `${label} ${direction === 'desc' ? '↓' : '↑'}` : label} selected={chosen} onPress={() => changeSort(s)} accessibilityLabel={`${t.sortBy} ${label}, ${way}`} />;
  };

  const changeType = (next: TxType | null) => {
    setType(next);
    if (next && category && category.kind !== next) setCategoryId(null);
  };

  const header = (
    <View style={{ paddingTop: spacing.sm }}>
      <Field placeholder={t.searchPlaceholder} value={search} onChangeText={setSearch} autoCorrect={false} autoCapitalize="none" clearButtonMode="while-editing" style={{ marginBottom: spacing.sm }} />
      <ChipRow style={{ marginBottom: spacing.sm }}>
        {customSpan ? <Chip label={customSpan.start === customSpan.end ? friendlyDate(customSpan.start, day, fmt) : `${friendlyDate(customSpan.start, day, fmt)} – ${friendlyDate(customSpan.end, day, fmt)}`} selected={range === 'custom'} onPress={() => setRange('custom')} /> : null}
        {ranges.map((r) => <Chip key={r.value} label={r.label} selected={range === r.value} onPress={() => setRange(r.value)} />)}
      </ChipRow>
      <ChipRow style={{ marginBottom: spacing.md }}>
        <Chip label={t.all} selected={type === null} onPress={() => changeType(null)} />
        <Chip label={t.moneyOut} selected={type === 'expense'} onPress={() => changeType('expense')} />
        <Chip label={t.moneyIn} selected={type === 'income'} onPress={() => changeType('income')} />
        <Chip label={category ? `${category.icon ?? ''} ${categoryName(category, t)}`.trim() : t.anyCategory} selected={!!categoryId} onPress={() => (categoryId ? setCategoryId(null) : setShowCat(true))} />
        {accounts.length > 0 ? <Chip label={account ? account.name : t.anyAccount} selected={!!accountId} onPress={() => (accountId ? setAccountId(null) : setShowAccount(true))} /> : null}
      </ChipRow>
      <ChipRow style={{ marginBottom: spacing.md }}>
        {sortChip('date', t.sortDate)}
        {sortChip('type', t.sortType)}
        {sortChip('amount', t.sortAmount)}
      </ChipRow>
      <Text variant="small" style={{ marginBottom: spacing.md }}>{t.historySummary(totals.count, money(totals.income, { compact: true }), money(totals.expenses, { compact: true }))}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={rows}
        keyExtractor={(tx) => tx.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => <TransactionRow tx={item} onPress={() => router.push(`/entry/${item.id}`)} />}
        ListEmptyComponent={<EmptyState title={t.noMatches} body={t.noMatchesBody} />}
        ListFooterComponent={rows.length < totals.count ? <Button tone="secondary" title={t.showMore} onPress={() => setPage({ key: filterKey, shown: shown + PAGE })} style={{ marginTop: spacing.md }} /> : null}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.xxl, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
      <CategoryPicker visible={showCat} onClose={() => setShowCat(false)} onPick={(c) => setCategoryId(c.id)} kind={type ?? 'all'} selectedId={categoryId} categories={categories} />
      <AccountPicker visible={showAccount} onClose={() => setShowAccount(false)} onPick={setAccountId} selectedId={accountId} accounts={accounts} none={t.anyAccount} />
    </View>
  );
}
