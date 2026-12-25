import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { addDays, friendlyDate, longDate, monthKey, monthName, monthRange, today } from '@/lib/dates';
import { periodContaining, shiftPeriod } from '@/lib/periods';
import { getApiKey } from '@/lib/secrets';
import { parseEntries, type Correction, type ParseResult } from '@/parser';
import { getPack } from '@/parser/packs';
import type { Transaction, TxType } from '@/types';
import { SMART_ASSIST } from '@/lib/features';
import { llmParse } from '@/parser/llmFallback';
import { categoryName, resolveLanguage, useDateFormat, useMoney, useT } from '@/i18n';
import { HINT } from '@/parser';
import { cleanEntry, stripCardNumbers } from '@/lib/validate';
import { mayRunFromLink } from '@/lib/entryLinks';
import { notify } from '@/lib/dialogs';
import { getDb } from '@/db/database';
import { getTransaction, latestSavedTransaction, queryTransactions, recentlySavedTransactions } from '@/db/repositories';
import { getLocale } from '@/i18n';
import { CURRENCIES } from '@/lib/money';
import { impliedRate, otherCurrency } from '@/lib/fx';
import { homeCurrencySaid } from '@/parser/currencyHint';
import { answerAfford, answerQuestion, answerRemaining, answerTop, compareRanges, periodRange, answerBiggest, findGoalByWords, totalOwed, selectRules, dueWithin, rulesSummary, savedTotal, averageOf, countOf } from '@/lib/questions';
import { compareWeeks } from '@/lib/recap';
import { totalBalance } from '@/lib/accounts';
import { receiptEntry } from '@/receipts/receiptEntry';
import { speak } from '@/lib/speak';
import { greeting } from '@/lib/personas';
import type { EntrySource } from './EntryBar';

export interface SpokenAnswer {
  text: string;
  /** True when the answer was read aloud as well as shown. */
  spoken: boolean;
  /** The entries behind the answer, as History can show them ("See in History"). */
  history?: HistoryLink;
  /** A screen the answer came from ("Open repeating entries"). */
  route?: { label: string; href: string };
}

/** Query string for the History tab: a range, a type, a sort and what to search or which category to show. */
export interface HistoryLink {
  from: string;
  to: string;
  type?: TxType;
  sort?: 'date' | 'type' | 'amount';
  search?: string;
  categoryId?: string;
}

/** The trip's currency for this sentence, or null: none is set, or the sentence names the person's own. */
function awayFor(text: string, home: string): string | null {
  const away = otherCurrency(useAppStore.getState().fx.away, home);
  return away && !homeCurrencySaid(text, home, away) ? away : null;
}

/**
 * Text and voice both land here: parse (Tier 1), optionally escalate (Tier 2),
 * then hand the result to a confirmation card. One expense goes to the single
 * card; several in one utterance go to the multi-entry card. Nothing is saved silently.
 */
export function useEntryFlow() {
  const t = useT();
  const money = useMoney();
  const fmt = useDateFormat();
  const [pending, setPending] = useState<ParseResult | null>(null);
  const [pendingMany, setPendingMany] = useState<ParseResult[] | null>(null);
  // The callbacks below outlive a render, so they read the open card through refs.
  const pendingRef = useRef<ParseResult | null>(null);
  const pendingManyRef = useRef<ParseResult[] | null>(null);
  useEffect(() => { pendingRef.current = pending; }, [pending]);
  useEffect(() => { pendingManyRef.current = pendingMany; }, [pendingMany]);
  const [answer, setAnswer] = useState<SpokenAnswer | null>(null);
  // After the free month a sentence that would add something shows the purchase card instead of a confirmation card;
  // questions, corrections and voice commands still go through.
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  /** How the entry on the card came in, so a spoken entry can get a spoken reply. */
  const [lastSource, setLastSource] = useState<EntrySource>('typed');

  /** Builds the plain sentence for a question and reads it aloud when the setting says so. */
  const answerFor = useCallback(async (result: ParseResult, source: EntrySource, language: string) => {
    const q = result.question;
    if (!q) return;
    const { categories, settings, rules, goals, debts, accounts, accountBalances } = useAppStore.getState();
    const todayStr = today();
    // The budget period: payday to payday in pay mode, else the month. With no period said, a question means this one.
    const current = periodContaining(settings?.budgetPeriod ?? 'month', rules, todayStr);
    const month = monthRange(monthKey(todayStr));
    const isPayPeriod = current.start !== month.start || current.end !== month.end;
    const nameOf = (id: string) => { const c = categories.find((x) => x.id === id); return c ? categoryName(c, t) : id; };
    // How the period is said back: "this week", "the last 7 days", or the month's own name for "in August".
    const periodLabel = (period: string, range: { from: string }): string => {
      if (period === 'recentDays') return t.periodLastDays(q.days ?? 7);
      if (period === 'day') return range.from === todayStr ? t.periodNames.today : range.from === addDays(todayStr, -1) ? t.periodNames.yesterday : t.periodOnDay(friendlyDate(range.from, todayStr, fmt));
      if (period === 'namedMonth') return monthName(range.from.slice(0, 7), fmt);
      if (period === 'budget' && !isPayPeriod) return t.periodNames.month;
      return t.periodNames[period] ?? period;
    };
    let text: string;
    let history: HistoryLink | undefined;
    let route: SpokenAnswer['route'];
    const ruleName = (r: { note: string | null; categoryId: string | null }) => r.note || (r.categoryId ? nameOf(r.categoryId) : t.otherSpending);

    if (q.ask === 'due' || q.ask === 'rules') {
      // "when is rent due", "what's due this week", "how much are my subscriptions a month": the repeating entries.
      const chosen = selectRules(rules, q, categories, t.categoryNames);
      const what = q.categoryId ? nameOf(q.categoryId) : q.target;
      route = { label: t.openRepeating, href: '/recurring' };
      if (q.ask === 'rules' || (q.target && q.periodDefaulted && chosen.length === 1)) {
        if (!chosen.length) text = t.answerDueNone(t.dueWindow.days(31), what);
        else if (chosen.length === 1) { const r = chosen[0]; text = t.answerDueOne(ruleName(r), money(r.amount), t.frequency[r.frequency], friendlyDate(r.nextOccurrence, todayStr, fmt)); }
        else { const s = rulesSummary(chosen); text = t.answerRules(what, money(s.perMonth), s.rules.slice(0, 6).map((r) => t.answerRuleItem(ruleName(r), money(r.amount), t.frequency[r.frequency]))); }
      } else {
        // The window: this week, this month, until payday, the next N days, else the next 31 days.
        let to: string; let window: string;
        if (q.periodDefaulted) { to = addDays(todayStr, 31); window = t.dueWindow.days(31); }
        else if (q.period === 'week' || q.period === 'lastWeek') { to = addDays(periodRange('week', todayStr, current, 7, fmt.firstDay ?? 0).from, 6); window = t.dueWindow.week; }
        else if (q.period === 'month' || q.period === 'lastMonth' || q.period === 'namedMonth') { to = month.end; window = t.dueWindow.month; }
        else if (q.period === 'budget' && isPayPeriod) { to = current.end; window = t.dueWindow.budget; }
        else if (q.period === 'recentDays') { to = addDays(todayStr, q.days ?? 7); window = t.dueWindow.days(q.days ?? 7); }
        else { to = addDays(todayStr, 31); window = t.dueWindow.days(31); }
        const items = dueWithin(chosen, todayStr, to);
        if (!items.length) text = t.answerDueNone(window, chosen.length ? null : what);
        else text = t.answerDueList(window, items.slice(0, 6).map((i) => t.answerDueItem(ruleName(i.rule), money(i.rule.amount), friendlyDate(i.date, todayStr, fmt))), money(items.reduce((acc, i) => acc + i.rule.amount, 0)));
      }
    } else if (q.ask === 'saved') {
      // A goal by name answers its progress; otherwise what went toward goals and savings in the period.
      const g = q.target ? findGoalByWords(q.target, goals, getPack(language).goalNouns) : null;
      if (g) text = t.answerGoalLeft(g.name, money(Math.max(0, g.targetAmount - g.currentAmount)), money(g.currentAmount), money(g.targetAmount));
      else {
        const period = q.periodDefaulted && isPayPeriod ? 'budget' : q.period;
        const range = periodRange(period, todayStr, current, q.days, fmt.firstDay ?? 0, q.month, q.date);
        const db = await getDb();
        const rows = await queryTransactions(db, { type: 'expense', from: range.from, to: range.to, limit: 100000 });
        const s = savedTotal(rows, range);
        const periodName = periodLabel(period, range);
        text = s.count > 0 ? t.answerSaved(periodName, money(s.total), s.count) : t.answerSavedNone(periodName);
        history = { from: range.from, to: range.to, type: 'expense', categoryId: 'savings' };
      }
    } else if (q.ask === 'average' || q.ask === 'count') {
      const period = q.periodDefaulted && isPayPeriod ? 'budget' : q.period;
      const range = periodRange(period, todayStr, current, q.days, fmt.firstDay ?? 0, q.month, q.date);
      const db = await getDb();
      const rows = await queryTransactions(db, { type: 'expense', from: range.from, to: range.to, limit: 100000 });
      const periodName = periodLabel(period, range);
      const a = q.ask === 'average' ? averageOf({ ...q, type: 'expense' }, rows, range, categories, todayStr) : countOf({ ...q, type: 'expense' }, rows, range, categories);
      const cat = a.categoryId ? categories.find((c) => c.id === a.categoryId) : null;
      const what = cat && !a.usedFallback ? categoryName(cat, t) : a.target;
      text = q.ask === 'average' ? t.answerAverage(periodName, money((a as ReturnType<typeof averageOf>).perUnit), q.per ?? 'day', what, money(a.total), a.count) : t.answerCount(periodName, a.count, what, money(a.total));
      if (a.usedFallback && cat && a.count > 0) text = `${text} ${t.answerFallback(a.target ?? '', categoryName(cat, t))}`;
      history = { from: range.from, to: range.to, type: 'expense', ...(a.categoryId && !a.usedFallback ? { categoryId: a.categoryId } : a.target ? { search: a.target } : null) };
    } else if (q.ask === 'last') {
      const db = await getDb();
      const last = (await recentlySavedTransactions(db, 1))[0];
      if (!last) text = t.answerLastNone;
      else {
        const cat = last.categoryId ? categories.find((c) => c.id === last.categoryId) : null;
        text = t.answerLast(last.note || (cat ? categoryName(cat, t) : t.otherSpending), money(last.amount), friendlyDate(last.occurredAt, todayStr, fmt), last.type === 'income');
        history = { from: last.occurredAt, to: last.occurredAt, type: last.type };
      }
    } else if (q.ask === 'balance') {
      // "what's my balance", "how much is in checking": one account, or every account added up.
      const one = q.accountId ? accounts.find((a) => a.id === q.accountId) : null;
      route = { label: t.openAccounts, href: '/accounts' };
      if (!accounts.length) text = t.answerBalanceNone;
      else if (one) text = t.answerBalance(one.name, money(accountBalances[one.id] ?? one.startingBalance));
      else if (accounts.length === 1) text = t.answerBalance(accounts[0].name, money(accountBalances[accounts[0].id] ?? accounts[0].startingBalance));
      else text = `${t.answerBalanceAll(money(totalBalance(accounts, accountBalances)), accounts.length)} ${accounts.slice(0, 6).map((a) => t.answerBalance(a.name, money(accountBalances[a.id] ?? a.startingBalance))).join(' ')}`;
    } else if (q.ask === 'owed') {
      text = t.answerOwed(q.target, q.price != null ? money(q.price) : null);
    } else if (q.ask === 'owe') {
      const owed = totalOwed(debts, goals);
      text = owed.count > 0 ? t.answerOwe(money(owed.total), owed.count) : t.answerOweNone;
    } else if (q.ask === 'left' && q.target && !q.categoryId && !q.categoryIds && findGoalByWords(q.target, goals, getPack(language).goalNouns)) {
      // "how much is left on my credit card goal": the goal, not the Debt category's plan.
      const g = findGoalByWords(q.target, goals, getPack(language).goalNouns)!;
      text = t.answerGoalLeft(g.name, money(Math.max(0, g.targetAmount - g.currentAmount)), money(g.currentAmount), money(g.targetAmount));
    } else if (q.ask === 'compare') {
      // The period so far against the same point in the one before, so half a month never meets a whole one.
      const kind = q.period === 'budget' && !isPayPeriod ? 'month' : q.period;
      const previous = shiftPeriod(settings?.budgetPeriod ?? 'month', rules, current, -1);
      const whole = kind === 'lastWeek' || kind === 'lastMonth' || kind === 'lastYear' || kind === 'yesterday' || kind === 'weekend' || kind === 'recentDays' || kind === 'today' || kind === 'namedMonth';
      const r = compareRanges(kind, todayStr, current, previous, fmt.firstDay ?? 0, q.days, q.month, q.date);
      const db = await getDb();
      const rows = await queryTransactions(db, { type: 'expense', from: r.before.from, to: r.now.to, limit: 100000 });
      const spentQ = { ...q, ask: 'spent' as const };
      const now = answerQuestion(spentQ, rows, r.now, categories);
      const before = answerQuestion(spentQ, rows, r.before, categories);
      const cat = now.categoryId ? categories.find((c) => c.id === now.categoryId) : null;
      const what = now.categoryIds ? now.target : cat && !now.usedFallback ? categoryName(cat, t) : now.target;
      const periodName = periodLabel(kind, r.now);
      const prev = kind === 'recentDays' ? t.comparePrevDays(q.days ?? 7) : kind === 'namedMonth' ? t.comparePrev.lastMonth : t.comparePrev[kind] ?? kind;
      history = { from: r.now.from, to: r.now.to, type: 'expense', ...(now.categoryId && !now.usedFallback ? { categoryId: now.categoryId } : now.target && !now.categoryIds ? { search: now.target } : null) };
      text = t.answerCompare(periodName, money(now.total), what, compareWeeks(now.total, before.total), money(Math.abs(now.total - before.total)), prev, whole);
    } else if (q.ask === 'biggest') {
      // The single largest entry: said with its day, and History can show the rest biggest first.
      const period = q.periodDefaulted && isPayPeriod ? 'budget' : q.period;
      const range = periodRange(period, todayStr, current, q.days, fmt.firstDay ?? 0, q.month, q.date);
      const db = await getDb();
      const rows = await queryTransactions(db, { type: 'expense', from: range.from, to: range.to, limit: 100000 });
      const periodName = periodLabel(period, range);
      const b = answerBiggest(q, rows, range, categories);
      if (!b) text = t.answerNone(periodName, q.target, false);
      else {
        const cat = b.categoryId ? categories.find((c) => c.id === b.categoryId) : null;
        const what = cat && !b.usedFallback ? categoryName(cat, t) : b.target;
        const entryCat = b.entry.categoryId ? categories.find((c) => c.id === b.entry.categoryId) : null;
        const name = b.entry.note || (entryCat ? categoryName(entryCat, t) : t.otherSpending);
        text = t.answerBiggest(periodName, what, name, money(b.entry.amount), friendlyDate(b.entry.occurredAt, todayStr, fmt), b.count, money(b.total));
        if (b.usedFallback && cat) text = `${text} ${t.answerFallback(b.target ?? '', categoryName(cat, t))}`;
      }
      history = { from: range.from, to: range.to, type: 'expense', sort: 'amount', ...(b?.categoryId ? { categoryId: b.categoryId } : q.target ? { search: q.target } : null) };
    } else if (q.ask === 'top') {
      const period = q.periodDefaulted && isPayPeriod ? 'budget' : q.period;
      const range = periodRange(period, todayStr, current, q.days, fmt.firstDay ?? 0, q.month, q.date);
      const db = await getDb();
      const rows = await queryTransactions(db, { type: 'expense', from: range.from, to: range.to, limit: 100000 });
      const periodName = periodLabel(period, range);
      const top = answerTop(rows, range);
      text = top ? t.answerTop(periodName, top.categoryId ? nameOf(top.categoryId) : t.otherSpending, money(top.amount), money(top.total)) : t.answerNone(periodName, null, false);
      history = { from: range.from, to: range.to, type: 'expense', sort: 'amount', ...(top?.categoryId ? { categoryId: top.categoryId } : null) };
    } else if (q.ask === 'afford') {
      await useAppStore.getState().goToCurrentPeriod();
      const { stats, carry } = useAppStore.getState();
      if (!stats) return;
      const a = answerAfford(q, { stats, categories, carry, overallLimit: settings?.overallLimit ?? null, rules, today: todayStr });
      const until = longDate(stats.period.end, todayStr, fmt);
      const price = money(q.price ?? 0);
      if (a.kind === 'unknown') text = t.answerAffordUnknown(price);
      else {
        const what = a.categoryIds ? (a.categoryIds.length === 1 ? nameOf(a.categoryIds[0]) : q.target) : null;
        text = a.after >= 0 ? t.answerAffordFits(price, money(a.after), what, until) : t.answerAffordShort(price, money(-a.after), what, until);
      }
    } else if (q.ask === 'left') {
      // What is left is always about now, so the screens move to the current period with the answer.
      await useAppStore.getState().goToCurrentPeriod();
      const { stats, carry } = useAppStore.getState();
      if (!stats) return;
      const r = answerRemaining(q, { stats, categories, carry, overallLimit: settings?.overallLimit ?? null, rules, today: todayStr });
      const until = longDate(stats.period.end, todayStr, fmt);
      const m = (n: number) => money(Math.abs(n));
      switch (r.kind) {
        case 'overall': text = r.left >= 0 ? t.answerLeft(m(r.left), m(r.plan), null, until) : t.answerPast(m(r.left), m(r.plan), null); break;
        case 'income': text = r.left >= 0 ? t.answerIncomeLeft(m(r.left), until, r.billsDue > 0) : t.answerIncomeShort(m(r.left), r.billsDue > 0); break;
        case 'plans': text = r.left >= 0 ? t.answerPlansLeft(m(r.left), m(r.plan), until) : t.answerPast(m(r.left), m(r.plan), null); break;
        case 'nothing': text = t.answerNothingSet(m(r.spent)); break;
        case 'category': {
          const what = r.ids.length === 1 ? nameOf(r.ids[0]) : (q.target ?? r.ids.map(nameOf).join(', '));
          text = r.left >= 0 ? t.answerLeft(m(r.left), m(r.plan), what, until) : t.answerPast(m(r.left), m(r.plan), what);
          break;
        }
        case 'categoryNoPlan': text = t.answerNoPlanFor(r.ids.length === 1 ? nameOf(r.ids[0]) : (q.target ?? r.ids.map(nameOf).join(', ')), r.spent > 0 ? m(r.spent) : null); break;
        case 'unknown': default: text = t.answerNoCategory(q.target ?? ''); break;
      }
    } else {
      const period = q.periodDefaulted && isPayPeriod ? 'budget' : q.period;
      const range = periodRange(period, todayStr, current, q.days, fmt.firstDay ?? 0, q.month, q.date);
      const db = await getDb();
      const rows = await queryTransactions(db, { type: q.type, from: range.from, to: range.to, limit: 100000 });
      const a = answerQuestion(q, rows, range, categories);
      history = { from: range.from, to: range.to, type: q.type, ...(a.categoryId && !a.usedFallback ? { categoryId: a.categoryId } : a.target && !a.categoryIds ? { search: a.target } : null) };
      const periodName = periodLabel(period, range);
      const cat = a.categoryId ? categories.find((c) => c.id === a.categoryId) : null;
      const what = a.categoryIds ? a.target : cat && !a.usedFallback ? categoryName(cat, t) : a.target;
      text = a.count > 0 ? t.answerTotal(periodName, money(a.total), what, a.count, q.type === 'income') : t.answerNone(periodName, what, q.type === 'income');
      if (a.usedFallback && cat && a.count > 0) text = `${text} ${t.answerFallback(a.target ?? '', categoryName(cat, t))}`;
    }
    const mode = settings?.answerMode ?? 'auto';
    const spoken = mode === 'speak' || (mode === 'auto' && source === 'voice');
    setAnswer({ text, spoken, history, route });
    if (spoken) await speak(text, language, settings?.voiceGender ?? 'female');
  }, [t, money, fmt]);

  /** Shows a short spoken-style reply under the bar, read aloud under the same rule as answers. */
  const reply = useCallback(async (text: string, source: EntrySource, language: string) => {
    const settings = useAppStore.getState().settings;
    const mode = settings?.answerMode ?? 'auto';
    const spoken = mode === 'speak' || (mode === 'auto' && source === 'voice');
    setAnswer({ text, spoken });
    if (spoken) await speak(text, language, settings?.voiceGender ?? 'female');
  }, []);

  /**
   * "actually it was 14", "make that dining", "delete that". With a card open, the card
   * changes and nothing is saved until Save. Otherwise the entry saved last opens in a card
   * with the change made, so it is still the person who saves it; "delete that" removes it at
   * once and the undo bar can put it back, like removing any entry.
   */
  /** Removes a saved entry, or opens it in the card with the new value filled in, so the person still saves it. */
  const applyToSaved = useCallback(async (tx: Transaction, fix: Correction, result: ParseResult, source: EntrySource, language: string) => {
    const { categories } = useAppStore.getState();
    const catKind = fix.categoryId ? categories.find((c) => c.id === fix.categoryId)?.kind ?? null : null;
    const cat = categories.find((c) => c.id === tx.categoryId) ?? null;
    const what = tx.note ?? (cat ? categoryName(cat, t) : null);
    if (fix.remove) {
      await useAppStore.getState().deleteTransaction(tx.id);
      // The undo bar is the receipt on screen; a spoken request also gets the sentence aloud.
      setAnswer(null);
      const settings = useAppStore.getState().settings;
      const mode = settings?.answerMode ?? 'auto';
      if (mode === 'speak' || (mode === 'auto' && source === 'voice')) await speak(t.correctionRemoved(money(tx.amount), what), language, settings?.voiceGender ?? 'female');
      return;
    }
    setAnswer(null);
    setPendingMany(null);
    const paidIn = tx.origAmount != null ? otherCurrency(tx.origCurrency, useAppStore.getState().settings?.currency ?? 'USD') : null;
    setPending({
      kind: 'transaction',
      raw: result.raw,
      // An entry paid in another currency opens the way it was said: "make that 14" is 14 of what was paid.
      ...(paidIn ? { amount: fix.amount ?? tx.origAmount ?? tx.amount, currency: paidIn, rate: impliedRate(tx.origAmount, tx.amount) ?? undefined } : { amount: fix.amount ?? tx.amount }),
      type: catKind ?? tx.type,
      typeConfidence: 1,
      categoryId: fix.categoryId ?? tx.categoryId,
      categoryConfidence: 1,
      note: tx.note,
      occurredAt: fix.date ?? tx.occurredAt,
      dateExplicit: true,
      goalName: null, goalKind: 'saving', targetDate: null, goalId: null,
      reminderText: null, reminderTime: null, reminderRepeat: 'none',
      question: null, command: null, correction: null, repeat: null,
      editOf: tx,
      confidence: 1,
      needsReview: false,
      hints: [],
    });
  }, [t, money, reply]);

  const applyCorrection = useCallback(async (result: ParseResult, source: EntrySource, language: string) => {
    const fix = result.correction!;
    const open = pendingRef.current;
    const { categories } = useAppStore.getState();
    const catKind = fix.categoryId ? categories.find((c) => c.id === fix.categoryId)?.kind ?? null : null;
    if (pendingManyRef.current) { await reply(t.correctionOnCard, source, language); return; }
    // "the uber was 32": the entry named, not the last one. An open card counts only when it is that entry.
    const labelOf = (categoryId: string | null) => { const c = categories.find((x) => x.id === categoryId); return c ? categoryName(c, t).toLowerCase() : ''; };
    const names = (note: string | null, categoryId: string | null) => `${(note ?? '').toLowerCase()} ${labelOf(categoryId)}`;
    const isMeant = (note: string | null, categoryId: string | null) => !fix.target || fix.target.split(' ').every((w) => names(note, categoryId).includes(w));
    if (open && (open.kind === 'transaction' || open.kind === 'unknown') && isMeant(open.note, open.categoryId)) {
      setAnswer(null);
      if (fix.remove) { setPending(null); await reply(t.correctionCancelled, source, language); return; }
      setPending({
        ...open,
        raw: open.raw,
        amount: fix.amount ?? open.amount,
        categoryId: fix.categoryId ?? open.categoryId,
        type: catKind ?? open.type,
        occurredAt: fix.date ?? open.occurredAt,
        dateExplicit: open.dateExplicit || fix.date != null,
        hints: [],
        needsReview: false,
      });
      return;
    }
    if (open && !fix.target) {
      // A goal, contribution or reminder card is changed on the card; "never mind" still closes it.
      if (fix.remove) { setPending(null); await reply(t.correctionCancelled, source, language); return; }
      await reply(t.correctionOnCard, source, language);
      return;
    }
    const db = await getDb();
    if (fix.target) {
      // The newest entry whose note or category says those words ("spotify", "uber"); a plain substring test, never a RegExp.
      const found = (await recentlySavedTransactions(db, 500)).find((x) => isMeant(x.note, x.categoryId));
      if (!found) { await reply(t.correctionNoMatch(fix.target), source, language); return; }
      await applyToSaved(found, fix, result, source, language);
      return;
    }
    const lastId = useAppStore.getState().lastSavedId;
    // '' means the last thing saved was not an entry (a goal, a reminder, an import): nothing to reach back to.
    if (lastId === '') { await reply(fix.remove ? t.correctionNothingToRemove : t.correctionNothing, source, language); return; }
    // Only the entry saved last; once it is gone, "fix that" never reaches for an older one the person did not mean.
    // (No id at all is a fresh launch, where the newest entry they saved is the one.)
    const tx = lastId ? await getTransaction(db, lastId) : await latestSavedTransaction(db);
    if (!tx) { await reply(fix.remove ? t.correctionNothingToRemove : t.correctionNothing, source, language); return; }
    await applyToSaved(tx, fix, result, source, language);
  }, [t, reply, applyToSaved]);


  /** One tap on a frequent entry: the same card as a typed sentence, dated today, still saved by the person. */
  const prefill = useCallback((entry: { note: string | null; categoryId: string | null; amount: number; currency?: string | null }) => {
    if (useAppStore.getState().license?.state === 'ended') { setPending(null); setPendingMany(null); setBlocked(true); return; }
    setAnswer(null);
    setBlocked(false);
    setPendingMany(null);
    setLastSource('typed');
    setPending({
      kind: 'transaction', raw: entry.note ?? '', amount: entry.amount, type: 'expense', typeConfidence: 1, categoryId: entry.categoryId, categoryConfidence: 1,
      note: entry.note, occurredAt: today(), dateExplicit: false, goalName: null, goalKind: 'saving', targetDate: null, goalId: null,
      reminderText: null, reminderTime: null, reminderRepeat: 'none', question: null, command: null, correction: null, repeat: null, confidence: 1, needsReview: false, hints: [],
      ...(entry.currency ? { currency: entry.currency } : null),
    });
  }, []);

  /** Everything the parser is told about the phone right now. */
  const parseNow = useCallback((text: string) => {
    const { categories, goals, keywordMap, settings, rules } = useAppStore.getState();
    const now = new Date();
    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const language = resolveLanguage(settings?.language);
    const catLabel = (id: string | null) => (id ? categoryName(categories.find((c) => c.id === id) ?? ({ id, name: id } as never), t) : '');
    const ruleNames = rules.map((r) => (r.note || catLabel(r.categoryId)).toLowerCase().trim()).filter(Boolean);
    const ctx = { categories, goals, keywordMap, today: today(), nowTime, language, categoryLabels: t.categoryNames, currency: settings?.currency, ruleNames, accounts: useAppStore.getState().accounts.map((a) => ({ id: a.id, name: a.name })) };
    // On a trip (Settings → Other currencies) an entry that names no currency is in the trip's.
    const away = awayFor(text, settings?.currency ?? 'USD');
    const entries = parseEntries(stripCardNumbers(text), ctx).map((e) => (away && (e.kind === 'transaction' || e.kind === 'unknown') && !e.currency ? { ...e, currency: away } : e));
    return { entries, ctx, categories, goals, settings, language, catLabel };
  }, [t]);

  const submitInner = useCallback(async (raw: string, source: EntrySource = 'typed') => {
    // A receipt's text (the keyboard's Scan Text, or a paste) is read as a receipt, not as a sentence: one card
    // with its total, shop and day. It adds an entry, so after the free month it meets the same card as any other.
    const receipt = source === 'typed' ? receiptEntry(raw, parseNow('').ctx) : null;
    if (receipt) {
      setLastSource(source);
      setAnswer(null);
      setPendingMany(null);
      if (useAppStore.getState().license?.state === 'ended') { setPending(null); setBlocked(true); return; }
      setBlocked(false);
      // A receipt on a trip is in the trip's currency; its "$" says nothing about which dollar or peso.
      const tripCurrency = otherCurrency(useAppStore.getState().fx.away, useAppStore.getState().settings?.currency ?? 'USD');
      setPending(tripCurrency ? { ...receipt, currency: tripCurrency } : receipt);
      return;
    }
    const text = cleanEntry(raw);
    if (!text) return;
    setLastSource(source);
    const { entries, ctx, categories, goals, settings, language, catLabel } = parseNow(text);
    setBlocked(false);
    if (entries.length === 1 && entries[0].kind === 'correction' && entries[0].correction) {
      await applyCorrection(entries[0], source, language);
      return;
    }
    if (entries.length === 1 && entries[0].kind === 'command' && entries[0].command) {
      // A settings change, never an entry: applied at once, then the chosen voice says hello.
      setPending(null);
      setPendingMany(null);
      const cmd = entries[0].command;
      const store = useAppStore.getState();
      const sayBack = async (text: string, route?: SpokenAnswer['route']) => {
        const mode = store.settings?.answerMode ?? 'auto';
        const spoken = mode === 'speak' || (mode === 'auto' && source === 'voice');
        setAnswer({ text, spoken, route });
        if (spoken) await speak(text, language, store.settings?.voiceGender ?? 'female');
      };
      if (cmd.rule) {
        // "pause netflix": the rule whose note or category holds the words; "resume" looks among the paused ones.
        const nameOf = (r: { note: string | null; categoryId: string | null }) => (r.note || catLabel(r.categoryId)).trim();
        const wanted = cmd.rule.action === 'resume' ? store.rules.filter((r) => !r.active) : store.rules.filter((r) => r.active);
        const target = cmd.rule.target;
        const hit = wanted.find((r) => nameOf(r).toLowerCase().includes(target) || target.includes(nameOf(r).toLowerCase()));
        if (!hit) { await sayBack(t.ruleNoMatch(target)); return; }
        if (cmd.rule.action === 'remove') await store.removeRule(hit.id);
        else await store.saveRule({ ...hit, active: cmd.rule.action === 'resume' });
        await sayBack(cmd.rule.action === 'pause' ? t.rulePaused(nameOf(hit)) : cmd.rule.action === 'resume' ? t.ruleResumed(nameOf(hit)) : t.ruleRemoved(nameOf(hit)), { label: t.openRepeating, href: '/recurring' });
        return;
      }
      if (cmd.goal) {
        const g = goals.find((x) => x.id === cmd.goal!.id);
        if (!g) return;
        const done = cmd.goal.action === 'done';
        if (g.completed === done) { await sayBack(done ? t.goalAlreadyDone(g.name) : t.goalAlreadyOpen(g.name)); return; }
        await store.saveGoal({ ...g, completed: done });
        await sayBack(done ? t.goalMarkedDone(g.name) : t.goalReopened(g.name));
        return;
      }
      if (cmd.again) {
        // "same again", "another coffee": the newest entry (matching the words, if any) opens in a card dated today.
        const db = await getDb();
        const recentRows = (await recentlySavedTransactions(db, 500)).filter((tx) => !tx.isRecurringInstance && !tx.importId && !tx.goalId);
        const target = cmd.again.target;
        const matches = (tx: { note: string | null; categoryId: string | null }, words: string) => (tx.note ?? '').toLowerCase().includes(words) || catLabel(tx.categoryId).toLowerCase().includes(words);
        const singular = target && target.length > 3 && /s$/i.test(target) ? target.replace(/s$/i, '') : null;
        const hit = target ? recentRows.find((tx) => matches(tx, target)) ?? (singular ? recentRows.find((tx) => matches(tx, singular)) : undefined) : recentRows[0];
        if (!hit) { await sayBack(t.againNone); return; }
        // The same thing again is the same price where it was paid: an entry in another currency opens in it, at the rate kept now.
        const paidIn = hit.origAmount != null ? otherCurrency(hit.origCurrency, store.settings?.currency ?? 'USD') : null;
        prefill(paidIn && hit.origAmount != null ? { note: hit.note, categoryId: hit.categoryId, amount: hit.origAmount, currency: paidIn } : { note: hit.note, categoryId: hit.categoryId, amount: hit.amount });
        return;
      }
      if (cmd.help) { await sayBack(t.helpHint, { label: t.openHelp, href: '/settings/help' }); return; }
      if (cmd.language || cmd.currency || cmd.theme) {
        await store.updateSettings({ ...(cmd.language ? { language: cmd.language } : null), ...(cmd.currency ? { currency: cmd.currency } : null), ...(cmd.theme ? { theme: cmd.theme } : null) });
        // Said in the language just chosen, not the one the sentence came in.
        const text = cmd.language ? getLocale(cmd.language).s.languageSwitched : cmd.currency ? t.currencySwitched(CURRENCIES.find((c) => c.code === cmd.currency)?.name ?? cmd.currency) : t.themeSwitched(cmd.theme === 'dark' ? t.themeDark : cmd.theme === 'light' ? t.themeLight : t.themeSystem);
        const mode = store.settings?.answerMode ?? 'auto';
        const spoken = mode === 'speak' || (mode === 'auto' && source === 'voice');
        setAnswer({ text, spoken });
        if (spoken) await speak(text, cmd.language ?? language, store.settings?.voiceGender ?? 'female');
        return;
      }
      await useAppStore.getState().updateSettings({ ...(cmd.voice ? { voice: cmd.voice } : null), ...(cmd.attitude ? { attitude: cmd.attitude } : null), ...(cmd.gender ? { voiceGender: cmd.gender } : null) });
      const next = useAppStore.getState().settings;
      if (!next) return;
      const names = { plain: t.voicePlain, friend: t.voiceFriend, coach: t.voiceCoach, roaster: t.voiceRoaster };
      const attitudes = { nice: t.attitudeNice, playful: t.attitudePlayful, spicy: t.attitudeSpicy };
      const summary = next.voice === 'plain' ? `${names[next.voice]} · ${next.voiceGender === 'male' ? t.voiceMale : t.voiceFemale}` : `${names[next.voice]} · ${attitudes[next.attitude]} · ${next.voiceGender === 'male' ? t.voiceMale : t.voiceFemale}`;
      const hello = greeting(next.voice, language);
      const text = hello ? `${t.voiceSwitched(summary)} ${hello}` : t.voiceSwitched(summary);
      const mode = next.answerMode;
      const spoken = mode === 'speak' || (mode === 'auto' && source === 'voice');
      setAnswer({ text, spoken });
      if (spoken) await speak(hello ?? text, language, next.voiceGender);
      return;
    }
    if (entries.length === 1 && entries[0].kind === 'question') {
      // A question is answered, never saved: nothing reaches the confirmation card.
      setPending(null);
      setPendingMany(null);
      await answerFor(entries[0], source, language);
      return;
    }
    setAnswer(null);
    if (useAppStore.getState().license?.state === 'ended') {
      // Reading, asking and fixing are never gated; adding is what the purchase is for.
      setPending(null);
      setPendingMany(null);
      setBlocked(true);
      return;
    }
    if (entries.length > 1) {
      // Several expenses in one go: each becomes its own row on the card.
      setPending(null);
      setPendingMany(entries.map((e) => (e.kind === 'unknown' ? { ...e, kind: 'transaction' as const } : e)));
      return;
    }
    let result = entries[0];
    // Money for a goal that is already done: said, never saved as spending.
    if (result.kind === 'contribution' && result.goalId) {
      const target = goals.find((g) => g.id === result.goalId);
      if (target?.completed) {
        setPending(null);
        setPendingMany(null);
        const mode = settings?.answerMode ?? 'auto';
        const spoken = mode === 'speak' || (mode === 'auto' && source === 'voice');
        const text = t.goalAlreadyDone(target.name);
        setAnswer({ text, spoken });
        if (spoken) await speak(text, language, settings?.voiceGender);
        return;
      }
    }

    if (SMART_ASSIST && result.needsReview && settings?.smartParseEnabled) {
      setBusy(true);
      try {
        const key = await getApiKey();
        if (key) {
          const assist = await llmParse(text, categories, key, ctx.today, ctx.language);
          if (assist) {
            result = {
              ...result,
              ...assist,
              kind: assist.kind ?? (result.kind === 'unknown' ? 'transaction' : result.kind),
              hints: [],
              needsReview: assist.amount == null,
            };
            if (result.amount == null) result.hints = [HINT.stillNoAmount];
          } else {
            result.hints = [...result.hints, HINT.assistUnavailable];
          }
        }
      } finally {
        setBusy(false);
      }
    }
    if (result.kind === 'unknown') result = { ...result, kind: 'transaction' };
    setPendingMany(null);
    setPending(result);
  }, [answerFor, applyCorrection, t, prefill, parseNow]);

  // The typed text is already gone from the bar, so a failure has to say so instead of vanishing.
  const submit = useCallback(async (raw: string, source: EntrySource = 'typed') => {
    try {
      await submitInner(raw, source);
    } catch (e) {
      setBusy(false);
      notify(t.didntWork((e as Error).message));
    }
  }, [submitInner, t]);

  /**
   * Words that came in through a link, not from the person's own hand or voice. They are submitted only when the
   * result ends on a card to confirm, or is a question; anything that would act at once is not run. Answers
   * whether the words were submitted, so the caller can leave them in the bar instead.
   */
  const submitFromLink = useCallback(async (raw: string): Promise<boolean> => {
    const text = cleanEntry(raw);
    if (!text) return false;
    if (!mayRunFromLink(parseNow(text).entries.map((e) => e.kind))) return false;
    await submit(text, 'typed');
    return true;
  }, [parseNow, submit]);

  const dismiss = useCallback(() => { setPending(null); setPendingMany(null); setBlocked(false); }, []);

  const dismissAnswer = useCallback(() => setAnswer(null), []);

  return { pending, pendingMany, answer, busy, blocked, submit, submitFromLink, prefill, dismiss, dismissAnswer, lastSource };
}
