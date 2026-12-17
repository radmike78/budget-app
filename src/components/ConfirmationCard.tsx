import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAppStore } from '@/store/useAppStore';
import { personaLineForContribution, personaLineForTransaction } from '@/components/persona';
import { radius, spacing, useTheme } from '@/theme';
import { clockLabel, friendlyDate, longDate, nowIso, today } from '@/lib/dates';
import { moneyInputText, parseMoneyInput } from '@/lib/money';
import { goalPlanSentence } from '@/lib/plain';
import { newId } from '@/lib/ids';
import { categoryName, hintText, useDateFormat, useLocale, useMoney, useT } from '@/i18n';
import type { ParseResult } from '@/parser';
import type { GoalKind, ReminderRepeat, TxType } from '@/types';
import { AccountPicker, CategoryPicker, DatePicker, Sheet, TimePicker } from './pickers';
import { defaultAccount } from '@/lib/accounts';
import { notify } from '@/lib/dialogs';
import { reminderSentence } from '@/lib/plain';
import { reminderDateTime } from '@/lib/reminders';
import { Button, Field, Row, Segmented, Text } from './ui';
import { CameToField, CurrencyPicker, useCameTo, useOtherCurrencyUsed } from './OtherCurrency';

/**
 * Shows what was understood and lets the user fix any field with one tap
 * before saving. Handles transactions, new goals, and goal contributions.
 */
export function ConfirmationCard({ result, onDone, onCancel }: { result: ParseResult | null; onDone: (message: string, line?: string | null) => void; onCancel: () => void }) {
  const { colors } = useTheme();
  const t = useT();
  const locale = useLocale();
  const money = useMoney();
  const fmt = useDateFormat();
  const categories = useAppStore((s) => s.categories);
  const goals = useAppStore((s) => s.goals);
  const saveCategory = useAppStore((s) => s.saveCategory);
  const payMode = useAppStore((s) => s.settings?.budgetPeriod === 'pay');
  const addTransaction = useAppStore((s) => s.addTransaction);
  const updateTransaction = useAppStore((s) => s.updateTransaction);
  const saveGoal = useAppStore((s) => s.saveGoal);
  const saveRule = useAppStore((s) => s.saveRule);
  const contributeToGoal = useAppStore((s) => s.contributeToGoal);
  const currency = useAppStore((s) => s.settings?.currency ?? 'USD');
  const learnCategory = useAppStore((s) => s.learnCategory);
  const addReminder = useAppStore((s) => s.addReminder);
  const accounts = useAppStore((s) => s.accounts);
  const rememberRate = useAppStore((s) => s.rememberRate);
  // Paid in another currency: only on an entry. The amount field then holds what was paid, and `fx` what it came to.
  const fx = useCameTo();
  const fxUsed = useOtherCurrencyUsed();
  const [showCurrency, setShowCurrency] = useState(false);

  const [amountText, setAmountTextState] = useState('');
  const [type, setType] = useState<TxType>('expense');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  const [goalName, setGoalName] = useState('');
  const [goalKind, setGoalKind] = useState<GoalKind>('saving');
  const [reminderText, setReminderText] = useState('');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [reminderRepeat, setReminderRepeat] = useState<ReminderRepeat>('none');
  const [showTime, setShowTime] = useState(false);
  const [targetDate, setTargetDate] = useState<string | null>(null);
  const [logTransfer, setLogTransfer] = useState(true);
  const [repeat, setRepeat] = useState(true);
  // Only for someone who keeps accounts: the one said ("with cash"), else where new entries go; an edit keeps the entry's own.
  const [accountId, setAccountId] = useState<string | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [showCat, setShowCat] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [showTargetDate, setShowTargetDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!result) return;
    setAmountTextState(result.amount != null ? moneyInputText(result.amount, locale.format.decimal === ',') : '');
    setType(result.type);
    setCategoryId(result.categoryId);
    setAccountId(result.editOf ? result.editOf.accountId ?? null : result.accountId ?? defaultAccount(accounts)?.id ?? null);
    setNote(result.note ?? '');
    setDate(result.occurredAt);
    setGoalName(result.goalName ?? '');
    setGoalKind(result.goalKind ?? 'saving');
    setReminderText(result.reminderText ?? '');
    setReminderTime(result.reminderTime ?? '09:00');
    setReminderRepeat(result.reminderRepeat ?? 'none');
    setTargetDate(result.targetDate);
    setLogTransfer(true);
    setRepeat(true);
    setError(null);
    fx.start(result.kind === 'transaction' || result.kind === 'unknown' ? result.currency : null, result.amount, result.rate);
  }, [result]);

  const category = useMemo(() => categories.find((c) => c.id === categoryId) ?? null, [categories, categoryId]);
  const amount = parseMoneyInput(amountText, locale.format.decimal === ',');
  const setAmountText = (text: string) => {
    setAmountTextState(text);
    fx.paidChanged(parseMoneyInput(text, locale.format.decimal === ','));
  };
  const isEntry = result?.kind === 'transaction' || result?.kind === 'unknown';
  const foreign = isEntry ? fx.currency : null;
  const goal = result?.goalId ? goals.find((g) => g.id === result.goalId) : null;

  const changeType = (next: TxType) => {
    setType(next);
    if (category && category.kind !== next) {
      const fallback = categories.find((c) => !c.archived && c.kind === next && c.id === (next === 'income' ? 'other_income' : 'other_expense'));
      setCategoryId(fallback?.id ?? categories.find((c) => !c.archived && c.kind === next)?.id ?? null);
    }
  };

  const save = async () => {
    if (!result) return;
    if (result.kind === 'reminder') {
      if (!reminderText.trim()) { setError(t.giveReminderText); return; }
      // A one-off for a time already gone would be saved but never ring.
      if (reminderRepeat === 'none' && reminderDateTime(date, reminderTime) <= new Date()) { setError(t.reminderInPast); return; }
      setSaving(true);
      try {
        const state = await addReminder({ text: reminderText.trim(), date, time: reminderTime, repeat: reminderRepeat });
        const when = reminderSentence({ id: '', text: reminderText, date, time: reminderTime, repeat: reminderRepeat, notificationId: null, createdAt: '' }, today(), locale);
        if (state === 'granted') {
          onDone(t.toastReminderSet(when));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        } else {
          // Said before the card closes, so the alert is not lost behind a closing sheet.
          notify(t.notificationsNeeded, state === 'unsupported' ? t.remindersUnsupported : state === 'failed' ? t.reminderNotArmed : t.notificationsNeededBody);
          onDone(t.toastReminderSaved);
        }
      } catch (e) {
        setError(t.didntWork((e as Error).message));
      } finally {
        setSaving(false);
      }
      return;
    }
    if (amount == null || amount <= 0) { setError(t.enterAmount); return; }
    if (result.kind === 'plan') {
      // "set my groceries plan to 400": the category's plan, saved like on its own screen; nothing is logged.
      if (!category || category.kind !== 'expense') { setError(t.planNeedsCategory); return; }
      setSaving(true);
      try {
        await saveCategory({ ...category, monthlyLimit: amount });
        onDone(t.toastPlanSet(categoryName(category, t), money(amount, { compact: true })));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } catch (e) {
        setError(t.didntWork((e as Error).message));
      } finally {
        setSaving(false);
      }
      return;
    }
    // Paid in another currency: what is saved is what it came to; what was paid rides along.
    let saved = amount;
    if (foreign) {
      if (fx.homeAmount == null || fx.homeAmount <= 0) { setError(t.cameToMissing(fx.home)); return; }
      saved = fx.homeAmount;
    }
    const paid = foreign ? { origAmount: amount, origCurrency: foreign } : { origAmount: null, origCurrency: null };
    setSaving(true);
    try {
      if (result.kind === 'goal') {
        if (!goalName.trim()) { setError(t.giveGoalName); return; }
        if (goals.some((g) => !g.completed && g.name.trim().toLowerCase() === goalName.trim().toLowerCase())) { setError(t.goalExists); return; }
        await saveGoal({ id: newId(), name: goalName.trim(), kind: goalKind, targetAmount: amount, currentAmount: 0, targetDate, createdAt: nowIso(), completed: false });
        onDone(t.toastGoalSet(money(amount, { compact: true }), goalName.trim(), targetDate ? longDate(targetDate, today(), fmt) : null));
      } else if (result.kind === 'contribution' && goal) {
        await contributeToGoal(goal.id, amount, { logTransfer, occurredAt: date, rawInput: result.raw, accountId });
        onDone(t.toastAdded(money(amount, { compact: true }), goal.name), await personaLineForContribution(amount, goal.id));
      } else if (result.editOf) {
        // A spoken correction ("make that 14") changes the saved entry; what was first said stays its source.
        await updateTransaction({ ...result.editOf, ...paid, amount: saved, type, categoryId, note: note.trim() || null, occurredAt: date, accountId });
        onDone(t.toastUpdated(money(saved, { compact: true }), categoryName(category, t)));
      } else if (result.repeat && repeat) {
        // "netflix 15.99 every month" with the switch left on: a repeating entry, and the catch-up logs what is due now.
        await saveRule({ id: newId(), amount: saved, type, categoryId, frequency: result.repeat, nextOccurrence: date, note: note.trim() || null, active: true, accountId });
        if (categoryId && categoryId !== result.categoryId && result.raw) await learnCategory(result.raw, categoryId);
        onDone(t.toastRepeatingSet(money(saved, { compact: true }), t.frequency[result.repeat]));
      } else {
        await addTransaction({ ...paid, amount: saved, type, categoryId, note: note.trim() || null, rawInput: result.raw, occurredAt: date, accountId });
        if (categoryId && categoryId !== result.categoryId && result.raw) await learnCategory(result.raw, categoryId);
        onDone(t.toastLogged(money(saved, { compact: true }), type === 'income', categoryName(category, t)), await personaLineForTransaction({ amount: saved, type, categoryId, note: note.trim() || null, occurredAt: date }, t));
      }
      // The rate these two amounts imply fills in the next entry in that currency.
      if (foreign && result.kind !== 'goal' && result.kind !== 'contribution') rememberRate(foreign, saved / amount).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setError(t.didntWork((e as Error).message));
    } finally {
      setSaving(false);
    }
  };

  if (!result) return null;
  const title = result.editOf ? t.editEntry : result.kind === 'reminder' ? t.newReminder : result.kind === 'goal' ? t.newGoal : result.kind === 'plan' ? t.newPlan : result.kind === 'contribution' ? t.addTo(goal?.name ?? '') : type === 'income' ? t.moneyIn : t.moneyOut;
  const catLabel = category ? `${category.icon ?? ''} ${categoryName(category, t)}`.trim() : t.pickCategory;
  const accountName = accounts.find((a) => a.id === accountId)?.name ?? t.accountNone;
  const accountButton = accounts.length > 0 ? <Button tone="secondary" small title={accountName} accessibilityLabel={`${t.account}: ${accountName}`} onPress={() => setShowAccount(true)} /> : null;
  const accountSheet = <AccountPicker visible={showAccount} onClose={() => setShowAccount(false)} onPick={setAccountId} selectedId={accountId} accounts={accounts} none={t.accountNone} />;

  return (
    <Sheet visible={!!result} onClose={onCancel} tall scroll>
      <Row style={{ justifyContent: 'space-between', marginBottom: spacing.sm }}>
        <Text variant="heading">{title}</Text>
        <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel={t.cancel} hitSlop={12} style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="muted">{t.cancel}</Text></Pressable>
      </Row>
      {/* A card filled from a receipt or from a one-tap entry has no words to quote. */}
      {result.raw ? <Text variant="small" style={{ marginBottom: spacing.md }} numberOfLines={2}>"{result.raw}"</Text> : <View style={{ height: spacing.sm }} />}

      {result.hints.length > 0 ? (
        <View style={[styles.hint, { backgroundColor: colors.accentSoft }]}>
          {result.hints.map((h) => <Text key={h} variant="small" color={colors.text}>{hintText(h, t)}</Text>)}
        </View>
      ) : null}

      {result.kind !== 'reminder' ? <Field
        label={result.kind === 'goal' ? t.targetAmount : result.kind === 'plan' ? (payMode ? t.periodLimit : t.monthlyLimit) : foreign ? t.amountIn(foreign) : t.amount}
        value={amountText}
        onChangeText={setAmountText}
        keyboardType="decimal-pad"
        placeholder={locale.format.decimal === ',' ? '0,00' : '0.00'}
        autoFocus={result.amount == null}
        inputStyle={{ fontSize: 28, fontWeight: '700' }}
      /> : null}
      {foreign ? <CameToField home={fx.home} currency={foreign} rate={fx.rate} value={fx.homeText} onChangeText={(v) => { fx.cameToChanged(v, amount); setError(null); }} /> : null}

      {result.kind === 'reminder' ? (
        <>
          <Field label={t.reminderWhat} maxLength={200} value={reminderText} onChangeText={setReminderText} placeholder={t.reminderExample} autoFocus={!result.reminderText} />
          <Text variant="label" style={{ marginBottom: 6 }}>{t.date}</Text>
          <Row style={{ marginBottom: spacing.lg, flexWrap: 'wrap' }}>
            <Button tone="secondary" small title={friendlyDate(date, today(), fmt)} onPress={() => setShowDate(true)} />
            <Button tone="secondary" small title={clockLabel(reminderTime, fmt)} onPress={() => setShowTime(true)} />
          </Row>
          <Text variant="label" style={{ marginBottom: 6 }}>{t.repeat}</Text>
          <View style={{ marginBottom: spacing.lg }}>
            <Segmented value={reminderRepeat} onChange={setReminderRepeat} options={[{ value: 'none', label: t.repeatOnce }, { value: 'daily', label: t.repeatDaily }, { value: 'weekly', label: t.repeatWeekly }, { value: 'monthly', label: t.repeatMonthly }]} />
          </View>
          <DatePicker visible={showDate} onClose={() => setShowDate(false)} value={date} onPick={setDate} mode="reminder" />
          <TimePicker visible={showTime} onClose={() => setShowTime(false)} value={reminderTime} onPick={setReminderTime} />
        </>
      ) : result.kind === 'goal' ? (
        <>
          <View style={{ marginBottom: spacing.lg }}>
            <Segmented value={goalKind} onChange={setGoalKind} options={[{ value: 'saving', label: t.goalKindSaving }, { value: 'debt', label: t.goalKindDebt }]} />
          </View>
          <Field label={t.goalName} maxLength={80} value={goalName} onChangeText={setGoalName} placeholder={t.goalNamePlaceholder} />
          <Text variant="label" style={{ marginBottom: 6 }}>{t.targetDate}</Text>
          <Row style={{ marginBottom: spacing.lg }}>
            <Button tone="secondary" small title={targetDate ? longDate(targetDate, today(), fmt) : t.noDate} onPress={() => setShowTargetDate(true)} />
            {targetDate ? <Button tone="ghost" small title={t.clear} onPress={() => setTargetDate(null)} /> : null}
          </Row>
          {amount != null && amount > 0 ? (
            <View style={[styles.hint, { backgroundColor: colors.accentSoft }]}>
              <Text variant="small" color={colors.text}>{goalPlanSentence(amount, 0, targetDate, goalKind, currency, today(), locale)}</Text>
            </View>
          ) : null}
          <DatePicker visible={showTargetDate} onClose={() => setShowTargetDate(false)} value={targetDate ?? today()} onPick={setTargetDate} future />
        </>
      ) : result.kind === 'plan' ? (
        <>
          <Text variant="label" style={{ marginBottom: 6 }}>{t.category}</Text>
          <Row style={{ marginBottom: spacing.md, flexWrap: 'wrap' }}>
            <Button tone="secondary" small title={catLabel} onPress={() => setShowCat(true)} />
          </Row>
          {category?.monthlyLimit ? <Text variant="small" style={{ marginBottom: spacing.sm }}>{t.planNow(money(category.monthlyLimit, { compact: true }))}</Text> : null}
          <Text variant="small" style={{ marginBottom: spacing.lg }}>{t.limitHint}</Text>
          <CategoryPicker visible={showCat} onClose={() => setShowCat(false)} onPick={(c) => setCategoryId(c.id)} kind="expense" selectedId={categoryId} categories={categories} />
        </>
      ) : result.kind === 'contribution' && goal ? (
        <>
          <Text variant="muted" style={{ marginBottom: spacing.md }}>{t.goalSoFar(goal.name, money(goal.currentAmount, { compact: true }), money(goal.targetAmount, { compact: true }))}</Text>
          <Row style={{ justifyContent: 'space-between', marginBottom: spacing.lg }}>
            <Text variant="body" style={{ flex: 1 }}>{goal.kind === 'debt' ? t.alsoLogPayment : t.alsoLogTransfer}</Text>
            <Switch value={logTransfer} onValueChange={setLogTransfer} trackColor={{ true: colors.accent }} accessibilityLabel={goal.kind === 'debt' ? t.alsoLogPayment : t.alsoLogTransfer} />
          </Row>
          <Row style={{ marginBottom: spacing.lg, flexWrap: 'wrap' }}>
            <Button tone="secondary" small title={friendlyDate(date, today(), fmt)} onPress={() => setShowDate(true)} />
            {accountButton}
          </Row>
          <DatePicker visible={showDate} onClose={() => setShowDate(false)} value={date} onPick={setDate} />
          {accountSheet}
        </>
      ) : (
        <>
          <View style={{ marginBottom: spacing.lg }}>
            <Segmented value={type} onChange={changeType} options={[{ value: 'expense', label: t.moneyOut }, { value: 'income', label: t.moneyIn }]} />
          </View>
          <Text variant="label" style={{ marginBottom: 6 }}>{t.categoryDate}</Text>
          <Row style={{ marginBottom: spacing.lg, flexWrap: 'wrap' }}>
            <Button tone="secondary" small title={catLabel} onPress={() => setShowCat(true)} />
            <Button tone="secondary" small title={friendlyDate(date, today(), fmt)} onPress={() => setShowDate(true)} />
            {accountButton}
            {foreign || fxUsed ? <Button tone="secondary" small title={foreign ?? fx.home} accessibilityLabel={t.currencyButton(foreign ?? fx.home)} onPress={() => setShowCurrency(true)} /> : null}
          </Row>
          <Field label={t.note} maxLength={500} value={note} onChangeText={setNote} placeholder={t.optional} />
          {result.repeat && !result.editOf ? (
            <Row style={{ justifyContent: 'space-between', marginBottom: spacing.lg }}>
              <Text variant="body" style={{ flex: 1 }}>{t.makeRepeating(t.frequency[result.repeat])}</Text>
              <Switch value={repeat} onValueChange={setRepeat} trackColor={{ true: colors.accent }} accessibilityLabel={t.makeRepeating(t.frequency[result.repeat])} />
            </Row>
          ) : null}
          <CategoryPicker visible={showCat} onClose={() => setShowCat(false)} onPick={(c) => setCategoryId(c.id)} kind={type} selectedId={categoryId} categories={categories} />
          <DatePicker visible={showDate} onClose={() => setShowDate(false)} value={date} onPick={setDate} />
          {accountSheet}
          <CurrencyPicker visible={showCurrency} onClose={() => setShowCurrency(false)} selected={foreign} onPick={(code) => fx.start(code, amount)} />
        </>
      )}

      {error ? <Text variant="small" color={colors.danger} style={{ marginBottom: spacing.sm }}>{error}</Text> : null}
      <Button title={result.editOf ? t.saveChanges : result.kind === 'reminder' ? t.setReminder : result.kind === 'goal' ? t.setGoal : result.kind === 'plan' ? t.setPlan : t.save} onPress={save} loading={saving} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hint: { borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, gap: 2 },
});
