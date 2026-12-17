import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Transaction, TxType } from '@/types';
import { getDb } from '@/db/database';
import { getTransaction } from '@/db/repositories';
import { useAppStore } from '@/store/useAppStore';
import { spacing, useTheme } from '@/theme';
import { friendlyDate, today } from '@/lib/dates';
import { moneyInputText, parseMoneyInput } from '@/lib/money';
import { categoryName, useDateFormat, useLocale, useT } from '@/i18n';
import { AccountPicker, CategoryPicker, DatePicker } from '@/components/pickers';
import { Button, Field, Row, Screen, Segmented, Text } from '@/components/ui';
import { CameToField, CurrencyPicker, useCameTo, useOtherCurrencyUsed } from '@/components/OtherCurrency';
import { impliedRate, otherCurrency } from '@/lib/fx';

export default function EditEntry() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const t = useT();
  const locale = useLocale();
  const fmt = useDateFormat();
  const categories = useAppStore((s) => s.categories);
  const update = useAppStore((s) => s.updateTransaction);
  const remove = useAppStore((s) => s.deleteTransaction);
  const learn = useAppStore((s) => s.learnCategory);
  const [tx, setTx] = useState<Transaction | null>(null);
  const [amount, setAmountState] = useState('');
  // Paid in another currency: the amount field holds what was paid, `fx` what it came to (which is what is saved).
  const fx = useCameTo();
  const fxUsed = useOtherCurrencyUsed();
  const rememberRate = useAppStore((s) => s.rememberRate);
  const [showCurrency, setShowCurrency] = useState(false);
  const decimalComma = locale.format.decimal === ',';
  const setAmount = (text: string) => { setAmountState(text); fx.paidChanged(parseMoneyInput(text, decimalComma)); };
  const [type, setType] = useState<TxType>('expense');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const accounts = useAppStore((s) => s.accounts);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [showCat, setShowCat] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const db = await getDb();
      const found = await getTransaction(db, id);
      // Opened from a stale link there may be nothing to go back to.
      if (!found) { if (router.canGoBack()) router.back(); else router.replace('/'); return; }
      // An entry paid in another currency opens with what was paid, at its own rate.
      // (Not when the app's currency has since become that one: then the amount is simply the amount.)
      const paidCode = found.origAmount != null ? otherCurrency(found.origCurrency, useAppStore.getState().settings?.currency ?? 'USD') : null;
      const paid = paidCode ? found.origAmount ?? null : null;
      setTx(found); setAmountState(moneyInputText(paid ?? found.amount, locale.format.decimal === ',')); fx.start(paidCode, paid, impliedRate(paid, found.amount)); setType(found.type); setCategoryId(found.categoryId); setNote(found.note ?? ''); setDate(found.occurredAt); setAccountId(found.accountId ?? null);
    })();
  }, [id, router]);

  if (!tx) return <Screen><View /></Screen>;
  const category = categories.find((c) => c.id === categoryId);

  const changeType = (next: TxType) => {
    setType(next);
    if (category && category.kind !== next) setCategoryId(categories.find((c) => !c.archived && c.kind === next)?.id ?? null);
  };

  const save = async () => {
    const typed = parseMoneyInput(amount, locale.format.decimal === ',');
    if (typed == null || typed <= 0) { setError(t.enterAmount); return; }
    if (fx.currency && (fx.homeAmount == null || fx.homeAmount <= 0)) { setError(t.cameToMissing(fx.home)); return; }
    const a = fx.currency && fx.homeAmount != null ? fx.homeAmount : typed;
    if (busy) return;
    setBusy(true);
    try {
      await update({ ...tx, amount: a, origAmount: fx.currency ? typed : null, origCurrency: fx.currency, type, categoryId, note: note.trim() || null, occurredAt: date, accountId });
      if (fx.currency) rememberRate(fx.currency, a / typed).catch(() => {});
      if (categoryId && categoryId !== tx.categoryId && tx.rawInput) await learn(tx.rawInput, categoryId);
      if (router.canGoBack()) router.back(); else router.replace('/history');
    } catch (e) {
      setError(t.didntWork((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  // No "are you sure?": the entry goes at once and the Undo bar on the tabs puts it back.
  const removeEntry = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await remove(tx.id);
      if (router.canGoBack()) router.back(); else router.replace('/history');
    } catch (e) {
      setError(t.didntWork((e as Error).message));
      setBusy(false);
    }
  };

  return (
    <Screen keyboard>
      {tx.rawInput ? <Text variant="small" style={{ marginBottom: spacing.md }}>{t.originally(tx.rawInput)}</Text> : null}
      {tx.isRecurringInstance ? <Text variant="small" style={{ marginBottom: spacing.md }}>{t.recurringInstanceNote}</Text> : null}
      <Field label={fx.currency ? t.amountIn(fx.currency) : t.amount} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" inputStyle={{ fontSize: 28, fontWeight: '700' }} />
      {fx.currency ? <CameToField home={fx.home} currency={fx.currency} rate={fx.rate} value={fx.homeText} onChangeText={(v) => { fx.cameToChanged(v, parseMoneyInput(amount, decimalComma)); setError(null); }} /> : null}
      <View style={{ marginBottom: spacing.lg }}>
        <Segmented value={type} onChange={changeType} options={[{ value: 'expense', label: t.moneyOut }, { value: 'income', label: t.moneyIn }]} />
      </View>
      <Text variant="label" style={{ marginBottom: 6 }}>{t.categoryDate}</Text>
      <Row style={{ marginBottom: spacing.lg, flexWrap: 'wrap' }}>
        <Button tone="secondary" small title={category ? `${category.icon ?? ''} ${categoryName(category, t)}`.trim() : t.pickCategory} onPress={() => setShowCat(true)} />
        <Button tone="secondary" small title={friendlyDate(date, today(), fmt)} onPress={() => setShowDate(true)} />
        {accounts.length > 0 ? <Button tone="secondary" small title={accounts.find((a) => a.id === accountId)?.name ?? t.accountNone} accessibilityLabel={`${t.account}: ${accounts.find((a) => a.id === accountId)?.name ?? t.accountNone}`} onPress={() => setShowAccount(true)} /> : null}
        {fx.currency || fxUsed ? <Button tone="secondary" small title={fx.currency ?? fx.home} accessibilityLabel={t.currencyButton(fx.currency ?? fx.home)} onPress={() => setShowCurrency(true)} /> : null}
      </Row>
      <Field label={t.note} value={note} onChangeText={setNote} maxLength={500} placeholder={t.optional} />
      {error ? <Text variant="small" color={colors.danger} style={{ marginBottom: spacing.sm }}>{error}</Text> : null}
      <Button title={t.saveChanges} onPress={save} loading={busy} />
      <View style={{ marginTop: spacing.md }}><Button tone="danger" title={t.removeEntry} onPress={removeEntry} disabled={busy} /></View>
      <CategoryPicker visible={showCat} onClose={() => setShowCat(false)} onPick={(c) => setCategoryId(c.id)} kind={type} selectedId={categoryId} categories={categories} />
      <DatePicker visible={showDate} onClose={() => setShowDate(false)} value={date} onPick={setDate} />
      <CurrencyPicker visible={showCurrency} onClose={() => setShowCurrency(false)} selected={fx.currency} onPick={(code) => fx.start(code, parseMoneyInput(amount, decimalComma))} />
      <AccountPicker visible={showAccount} onClose={() => setShowAccount(false)} onPick={setAccountId} selectedId={accountId} accounts={accounts} none={t.accountNone} />
    </Screen>
  );
}
