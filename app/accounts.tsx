import React, { useRef, useState } from 'react';
import { Platform, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Account } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { spacing, useTheme } from '@/theme';
import { friendlyDate, today } from '@/lib/dates';
import { MAX_ACCOUNT_NAME, totalBalance } from '@/lib/accounts';
import { moneyInputText, parseMoneyInput } from '@/lib/money';
import { confirmDialog, notify } from '@/lib/dialogs';
import { useDateFormat, useLocale, useMoney, useT } from '@/i18n';
import { DatePicker, Sheet } from '@/components/pickers';
import { TrialEnded, useAdding } from '@/components/TrialGate';
import { Button, Card, Chip, ChipRow, Field, Row, Screen, SectionTitle, Text } from '@/components/ui';

/** How many moves the list shows before "Show more". */
const MOVES_SHOWN = 8;
// The decimal pad has no minus sign on an iPhone, and a card can start below zero.
const SIGNED_PAD = Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default';

/** Optional accounts: where money sits, what is in each, and money moved between them. */
export default function AccountsScreen() {
  const t = useT();
  const { colors } = useTheme();
  const router = useRouter();
  const locale = useLocale();
  const money = useMoney();
  const fmt = useDateFormat();
  const adding = useAdding();
  const accounts = useAppStore((s) => s.accounts);
  const balances = useAppStore((s) => s.accountBalances);
  const moves = useAppStore((s) => s.accountMoves);
  const saveAccount = useAppStore((s) => s.saveAccount);
  const removeAccount = useAppStore((s) => s.removeAccount);
  const moveMoney = useAppStore((s) => s.moveMoney);
  const removeAccountMove = useAppStore((s) => s.removeAccountMove);
  const decimalComma = locale.format.decimal === ',';

  const [editing, setEditing] = useState<{ account: Account | null } | null>(null);
  const [name, setName] = useState('');
  const [balanceText, setBalanceText] = useState('');
  const [makeDefault, setMakeDefault] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadable, setUnreadable] = useState(false);
  const [saving, setSaving] = useState(false);
  // A state flag is set too late to stop a second tap in the same frame; a ref is not.
  const inFlight = useRef(false);

  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [moveText, setMoveText] = useState('');
  const [moveDate, setMoveDate] = useState(today());
  const [showDate, setShowDate] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [allMoves, setAllMoves] = useState(false);

  const open = (account: Account | null) => {
    setEditing({ account });
    setName(account?.name ?? '');
    setBalanceText(account ? moneyInputText(balances[account.id] ?? account.startingBalance, decimalComma) : '');
    setMakeDefault(account ? account.isDefault : accounts.length === 0);
    setError(null);
    setUnreadable(false);
  };

  const commit = async () => {
    if (!editing || inFlight.current) return;
    const typed = balanceText.trim() ? parseMoneyInput(balanceText, decimalComma) : 0;
    if (typed == null) { setUnreadable(true); return; }
    if (!name.trim()) { setError(t.accountNameTaken); return; }
    const existing = editing.account;
    // The field holds what is in the account now; what it started with is that less everything that has moved since.
    const startingBalance = existing ? typed - ((balances[existing.id] ?? existing.startingBalance) - existing.startingBalance) : typed;
    inFlight.current = true;
    setSaving(true);
    const outcome = await saveAccount({ id: existing?.id, name, startingBalance, isDefault: makeDefault })
      .catch((e: Error) => { notify(t.didntWork(e.message)); return null; })
      .finally(() => { inFlight.current = false; setSaving(false); });
    if (outcome === 'ok') setEditing(null);
    else if (outcome === 'name') setError(t.accountNameTaken);
    else if (outcome === 'full') setError(t.accountsFull);
  };

  const remove = async (account: Account) => {
    if (!(await confirmDialog(t.accountRemove, t.accountRemoveConfirm(account.name), { confirmText: t.remove, cancelText: t.keep, destructive: true }))) return;
    await removeAccount(account.id);
    if (from === account.id) setFrom(null);
    if (to === account.id) setTo(null);
    setEditing(null);
  };

  const move = async () => {
    if (inFlight.current) return;
    const amount = parseMoneyInput(moveText, decimalComma);
    if (!from || !to || from === to) { setMoveError(t.moveSame); return; }
    if (amount == null || amount <= 0) { setMoveError(moveText.trim() ? t.amountUnreadable : t.enterAmount); return; }
    inFlight.current = true;
    setSaving(true);
    const done = await moveMoney({ fromAccountId: from, toAccountId: to, amount, occurredAt: moveDate })
      .catch((e: Error) => { notify(t.didntWork(e.message)); return false; })
      .finally(() => { inFlight.current = false; setSaving(false); });
    if (done) { setMoveText(''); setMoveError(null); } else setMoveError(t.moveSame);
  };

  const nameOf = (id: string) => accounts.find((a) => a.id === id)?.name ?? t.accountNone;
  const shownMoves = allMoves ? moves : moves.slice(0, MOVES_SHOWN);

  return (
    <Screen keyboard>
      <Text variant="muted" style={{ marginTop: spacing.sm }}>{t.accountsIntro}</Text>

      {accounts.length > 1 ? (
        <Card tone="accent" style={{ marginTop: spacing.md }}>
          <Text variant="label">{t.accountsTotal}</Text>
          <Text variant="title" style={{ marginTop: 2 }}>{money(totalBalance(accounts, balances))}</Text>
        </Card>
      ) : null}

      {accounts.map((a) => (
        <Card key={a.id} style={{ marginTop: spacing.sm }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="heading" style={{ flex: 1 }}>{a.name}</Text>
            <Text variant="money">{money(balances[a.id] ?? a.startingBalance, { compact: true })}</Text>
          </Row>
          {a.isDefault && accounts.length > 1 ? <Text variant="small" style={{ marginTop: 2 }}>{t.accountDefaultShort}</Text> : null}
          <Row style={{ marginTop: spacing.sm, flexWrap: 'wrap' }}>
            <Button tone="ghost" small title={t.edit} onPress={() => open(a)} />
            <Button tone="ghost" small title={t.seeInHistory} onPress={() => router.push({ pathname: '/history', params: { acct: a.id } })} />
          </Row>
        </Card>
      ))}

      {adding ? (
        <Row style={{ marginTop: spacing.md, flexWrap: 'wrap' }}>
          <Button title={t.accountAdd} onPress={() => open(null)} />
        </Row>
      ) : <TrialEnded />}

      {accounts.length > 1 ? (
        <>
          <SectionTitle>{t.moveMoney}</SectionTitle>
          <Card>
            <Text variant="label" style={{ marginBottom: 6 }}>{t.moveFrom}</Text>
            <ChipRow style={{ marginBottom: spacing.md }}>
              {accounts.map((a) => <Chip key={a.id} label={a.name} selected={from === a.id} onPress={() => { setFrom(a.id); setMoveError(null); }} />)}
            </ChipRow>
            <Text variant="label" style={{ marginBottom: 6 }}>{t.moveTo}</Text>
            <ChipRow style={{ marginBottom: spacing.md }}>
              {accounts.map((a) => <Chip key={a.id} label={a.name} selected={to === a.id} onPress={() => { setTo(a.id); setMoveError(null); }} />)}
            </ChipRow>
            <Field label={t.amount} value={moveText} onChangeText={(v) => { setMoveText(v); setMoveError(null); }} keyboardType="decimal-pad" placeholder="0" maxLength={20} error={moveError} />
            <Row style={{ flexWrap: 'wrap' }}>
              <Button tone="secondary" small title={friendlyDate(moveDate, today(), fmt)} onPress={() => setShowDate(true)} />
              <Button small title={t.moveButton} onPress={move} loading={saving} />
            </Row>
            <Text variant="small" style={{ marginTop: spacing.sm }}>{t.moveHint}</Text>
          </Card>
        </>
      ) : null}

      {moves.length > 0 ? (
        <>
          <SectionTitle>{t.movesTitle}</SectionTitle>
          {shownMoves.map((m) => (
            <Card key={m.id} style={{ marginBottom: spacing.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="body" style={{ flex: 1 }}>{nameOf(m.fromAccountId)} → {nameOf(m.toAccountId)}</Text>
                <Text variant="money">{money(m.amount, { compact: true })}</Text>
              </Row>
              <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
                <Text variant="small">{friendlyDate(m.occurredAt, today(), fmt)}</Text>
                <Button tone="ghost" small title={t.moveTakeBack} onPress={() => removeAccountMove(m.id)} />
              </Row>
            </Card>
          ))}
          {moves.length > MOVES_SHOWN && !allMoves ? <Button tone="ghost" small title={t.showMore} onPress={() => setAllMoves(true)} /> : null}
        </>
      ) : null}
      <View style={{ height: spacing.xl }} />

      <DatePicker visible={showDate} onClose={() => setShowDate(false)} value={moveDate} onPick={setMoveDate} past />
      <Sheet visible={!!editing} onClose={() => setEditing(null)} title={editing?.account ? t.edit : t.accountAdd} tall scroll>
        <Field label={t.accountName} maxLength={MAX_ACCOUNT_NAME} value={name} onChangeText={(v) => { setName(v); setError(null); }} placeholder={t.accountNamePlaceholder} autoFocus={!editing?.account} error={error} />
        <Field label={t.accountBalanceNow} value={balanceText} onChangeText={(v) => { setBalanceText(v); setUnreadable(false); }} keyboardType={SIGNED_PAD} placeholder="0" maxLength={20} hint={t.accountBalanceHint} error={unreadable ? t.amountUnreadable : null} />
        {accounts.length > 0 && !editing?.account?.isDefault ? (
          <Row style={{ justifyContent: 'space-between', marginBottom: spacing.lg }}>
            <Text variant="body" style={{ flex: 1 }}>{t.accountDefault}</Text>
            <Switch value={makeDefault} onValueChange={setMakeDefault} trackColor={{ true: colors.accent }} accessibilityLabel={t.accountDefault} />
          </Row>
        ) : null}
        <Button title={t.save} onPress={commit} loading={saving} disabled={!name.trim()} />
        {editing?.account ? <Button tone="danger" title={t.accountRemove} style={{ marginTop: spacing.md }} onPress={() => editing.account && remove(editing.account)} /> : null}
      </Sheet>
    </Screen>
  );
}
