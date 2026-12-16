import React, { useRef, useState } from 'react';
import { Platform, Switch, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { getDb } from '@/db/database';
import { allTransactions } from '@/db/repositories';
import { useAppStore } from '@/store/useAppStore';
import { spacing, useTheme } from '@/theme';
import { addDays, friendlyDate, localDay, longDate, nowIso, today } from '@/lib/dates';
import { buildShareFile, isShareFile, shareContents } from '@/lib/partnerShare';
import { buildBackup, summaryText, transactionsToCsv } from '@/lib/export';
import { BackupValidationError, MAX_BACKUP_BYTES, MIN_PASSPHRASE_LENGTH, validateBackup } from '@/lib/validate';
import { decryptBackup, encryptBackup, isEncryptedBackupFile } from '@/lib/backupCrypto';
import { pickTextFile, shareTextFile, timestampForFilename } from '@/lib/files';
import { categoryName, useLocale, useDateFormat, useT } from '@/i18n';
import { confirmDialog } from '@/lib/dialogs';
import { Sheet } from '@/components/pickers';
import { Button, Card, Field, Row, Screen, SectionTitle, Segmented, Text } from '@/components/ui';

export default function Backup() {
  const { colors } = useTheme();
  const t = useT();
  const fmt = useDateFormat();
  const locale = useLocale();
  const settings = useAppStore((s) => s.settings);
  const categories = useAppStore((s) => s.categories);
  const goals = useAppStore((s) => s.goals);
  const rules = useAppStore((s) => s.rules);
  const keywords = useAppStore((s) => s.keywords);
  const reminders = useAppStore((s) => s.reminders);
  const debts = useAppStore((s) => s.debts);
  const carryovers = useAppStore((s) => s.carryovers);
  const imports = useAppStore((s) => s.imports);
  const accounts = useAppStore((s) => s.accounts);
  const accountMoves = useAppStore((s) => s.accountMoves);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const restoreAll = useAppStore((s) => s.restoreAll);
  const mergeRestore = useAppStore((s) => s.mergeRestore);
  const lifetime = useAppStore((s) => s.lifetime);
  const phoneBackup = useAppStore((s) => s.phoneBackup);
  const setPhoneBackup = useAppStore((s) => s.setPhoneBackup);
  const restorePhoneBackup = useAppStore((s) => s.restorePhoneBackup);
  const [askRestore, setAskRestore] = useState<{ tx: number; goals: number } | null>(null);
  const chooseRestore = useRef<((choice: 'add' | 'replace' | null) => void) | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [askPass, setAskPass] = useState<null | { mode: 'encrypt' } | { mode: 'decrypt'; file: unknown }>(null);
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [askShare, setAskShare] = useState(false);
  const [shareSpan, setShareSpan] = useState<'month' | '90d' | 'all'>('month');
  const [sharePass, setSharePass] = useState('');
  if (!settings) return null;

  const nameOf = (c: Parameters<typeof categoryName>[0]) => categoryName(c, t);

  const run = async (label: string, fn: () => Promise<string>) => {
    setBusy(label);
    setStatus(null);
    try {
      const text = await fn();
      setStatus(text ? { text, error: false } : null); // '' is a share sheet dismissed: nothing to report
    } catch (e) {
      const code = (e as Error).message;
      const msg = code === 'SHARING_UNAVAILABLE' ? t.sharingUnavailable : code === 'MERGE_TOO_MANY' ? t.mergeTooMany : t.didntWork(code);
      setStatus({ text: msg, error: true });
    } finally {
      setBusy(null);
    }
  };

  const snapshot = async () => {
    const db = await getDb();
    const transactions = await allTransactions(db);
    return buildBackup({ settings, categories, transactions, recurringRules: rules, goals, keywords, reminders, debts, imports, carryovers, accounts, accountMoves }, nowIso());
  };

  const exportCsv = () => run('csv', async () => {
    const db = await getDb();
    const tx = await allTransactions(db);
    await shareTextFile(`onlybudget-entries-${timestampForFilename()}.csv`, transactionsToCsv(tx, categories, nameOf, accounts));
    return t.csvReady;
  });

  const exportSummary = () => run('summary', async () => {
    const db = await getDb();
    const tx = await allTransactions(db);
    await shareTextFile(`onlybudget-summary-${timestampForFilename()}.txt`, summaryText(tx, categories, goals, settings.currency, nowIso(), locale, nameOf));
    return t.summaryReady;
  });

  const exportBackup = () => run('backup', async () => {
    const payload = await snapshot();
    const shared = await shareTextFile(`onlybudget-backup-${timestampForFilename()}.json`, JSON.stringify(payload, null, 2));
    if (!shared) return '';
    await updateSettings({ lastBackupAt: nowIso() });
    return t.backupReady;
  });

  const exportEncrypted = () => run('encrypted', async () => {
    if (pass.length < MIN_PASSPHRASE_LENGTH) throw new Error(t.passphraseShort);
    if (pass !== pass2) throw new Error(t.passphraseMismatch);
    const payload = await snapshot();
    const file = await encryptBackup(JSON.stringify(payload), pass, (n) => Crypto.getRandomBytes(n));
    const shared = await shareTextFile(`onlybudget-backup-${timestampForFilename()}.onlybudget.json`, JSON.stringify(file));
    setAskPass(null); setPass(''); setPass2('');
    if (!shared) return '';
    await updateSettings({ lastBackupAt: nowIso() });
    return t.encryptedReady;
  });

  /** A file for someone else who uses the app: entries and their categories only, with a passphrase if one was typed. */
  const sendShare = () => run('share', async () => {
    if (sharePass && sharePass.length < MIN_PASSPHRASE_LENGTH) throw new Error(t.passphraseShort);
    const db = await getDb();
    const since = shareSpan === 'month' ? `${today().slice(0, 8)}01` : shareSpan === '90d' ? addDays(today(), -89) : null;
    const file = buildShareFile({ settings, categories, transactions: await allTransactions(db) }, nowIso(), { since });
    if (!file.transactions.length) return t.shareNothing;
    const text = sharePass ? JSON.stringify(await encryptBackup(JSON.stringify(file), sharePass, (n) => Crypto.getRandomBytes(n))) : JSON.stringify(file);
    const shared = await shareTextFile(`onlybudget-share-${timestampForFilename()}${sharePass ? '.onlybudget' : ''}.json`, text);
    setAskShare(false); setSharePass('');
    return shared ? t.shareReady(file.transactions.length) : '';
  });

  /** Returns the message to show; a declined confirmation is a normal outcome, not an error. */
  const applyRestore = async (payload: unknown): Promise<string> => {
    let data: ReturnType<typeof validateBackup>;
    try {
      data = validateBackup(payload, nowIso());
    } catch (e) {
      if (e instanceof BackupValidationError) throw new Error(t.notBackupFile);
      throw e;
    }
    // A share file from someone else is only ever added: it never offers to replace what is here.
    if (isShareFile(payload)) {
      if (data.settings.currency !== settings.currency) throw new Error(t.shareCurrencyDiffers(data.settings.currency));
      if (!(await confirmDialog(t.shareAddQ, t.shareAddBody(data.transactions.length), { confirmText: t.restoreAdd, cancelText: t.cancel }))) return t.cancelled;
      const { added } = await mergeRestore(shareContents(data));
      return added ? t.merged(added) : t.mergedNothing;
    }
    // With nothing here yet there is nothing to keep; otherwise the person picks between adding and replacing.
    const empty = lifetime.income === 0 && lifetime.expenses === 0 && goals.length === 0;
    let choice: 'add' | 'replace' | null = 'replace';
    if (empty) {
      const ok = await confirmDialog(t.replaceEverythingQ, t.replaceEverythingBody(data.transactions.length, data.goals.length), { confirmText: t.restore, cancelText: t.cancel, destructive: true });
      if (!ok) return t.cancelled;
    } else {
      choice = await new Promise<'add' | 'replace' | null>((resolve) => { chooseRestore.current = resolve; setAskRestore({ tx: data.transactions.length, goals: data.goals.length }); });
      chooseRestore.current = null;
      setAskRestore(null);
      if (!choice) return t.cancelled;
      if (choice === 'replace') {
        await new Promise((r) => setTimeout(r, 400)); // the choice sheet is closing
        const ok = await confirmDialog(t.replaceEverythingQ, t.replaceEverythingBody(data.transactions.length, data.goals.length), { confirmText: t.restore, cancelText: t.cancel, destructive: true });
        if (!ok) return t.cancelled;
      }
    }
    if (choice === 'add') {
      const { added, other } = await mergeRestore(data);
      if (added && other) return `${t.merged(added)} ${t.mergedOther(other)}`;
      if (added) return t.merged(added);
      return other ? t.mergedOther(other) : t.mergedNothing;
    }
    // The switches a file may not set keep whatever this phone already has (the daily reminder stays scheduled or not as it is).
    // The file just restored is itself a backup of everything now on the phone, made when it was exported.
    const exportedAt = (payload as { exportedAt?: unknown }).exportedAt;
    const lastBackupAt = typeof exportedAt === 'string' && !Number.isNaN(Date.parse(exportedAt)) && Date.parse(exportedAt) <= Date.now() ? new Date(exportedAt).toISOString() : data.settings.lastBackupAt;
    await restoreAll({ ...data, settings: { ...data.settings, lastBackupAt, smartParseEnabled: settings.smartParseEnabled, appLockEnabled: settings.appLockEnabled, reminderEnabled: settings.reminderEnabled } });
    return t.restored(data.transactions.length);
  };

  /** The passphrase never outlives the sheet it was typed into. */
  const closePassphrase = () => { setAskPass(null); setPass(''); setPass2(''); };

  const parseFile = (text: string): unknown => {
    if (text.length > MAX_BACKUP_BYTES) throw new Error(t.notBackupFile);
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(t.notBackupFile);
    }
  };

  const restore = () => run('restore', async () => {
    const picked = await pickTextFile(MAX_BACKUP_BYTES);
    if (!picked) return t.noFileChosen;
    const parsed = parseFile(picked.text);
    if (isEncryptedBackupFile(parsed)) {
      setAskPass({ mode: 'decrypt', file: parsed });
      return t.enterPassphraseToContinue;
    }
    return applyRestore(parsed);
  });

  const decryptAndRestore = () => run('restore', async () => {
    if (!askPass || askPass.mode !== 'decrypt') return '';
    let json: string;
    try {
      json = await decryptBackup(askPass.file as Parameters<typeof decryptBackup>[0], pass);
    } catch {
      setPass('');
      throw new Error(t.wrongPassphrase);
    }
    setAskPass(null); setPass('');
    // The passphrase sheet is a Modal: an alert shown while it is still closing can be swallowed on iOS.
    await new Promise((r) => setTimeout(r, 400));
    return applyRestore(parseFile(json));
  });

  const when = (iso: string) => friendlyDate(localDay(iso), today(), fmt);
  // The automatic copy counts as a backup: the line at the top names whichever is newer.
  const automatic = phoneBackup.enabled ? phoneBackup.writtenAt : null;
  const lastCopy = settings.lastBackupAt && automatic ? (settings.lastBackupAt > automatic ? settings.lastBackupAt : automatic) : settings.lastBackupAt ?? automatic;
  const togglePhoneBackup = (on: boolean) => run('phone', async () => {
    // A copy that came back with the phone and was never used would be written over.
    if (on && phoneBackup.found) {
      const ok = await confirmDialog(t.phoneBackupReplaceQ, t.phoneBackupReplaceBody(when(phoneBackup.found.writtenAt)), { confirmText: t.phoneBackupSwitch, cancelText: t.cancel, destructive: true });
      if (!ok) return '';
    }
    await setPhoneBackup(on);
    return '';
  });
  const bringBack = () => run('phoneRestore', async () => {
    const found = phoneBackup.found;
    if (!found) return '';
    const empty = lifetime.income === 0 && lifetime.expenses === 0 && goals.length === 0;
    // With entries already here, bringing the copy back replaces them: the person is asked first.
    if (!empty && !(await confirmDialog(t.replaceEverythingQ, t.replaceEverythingBody(found.entries, found.goals), { confirmText: t.restore, cancelText: t.cancel, destructive: true }))) return t.cancelled;
    try {
      return t.phoneBackupRestored(await restorePhoneBackup());
    } catch {
      throw new Error(t.phoneBackupUnreadable);
    }
  });

  return (
    <Screen>
      <Text variant="muted" style={{ marginTop: spacing.sm }}>{t.backupIntro(lastCopy ? longDate(localDay(lastCopy), today(), fmt) : null)}</Text>

      {phoneBackup.supported || Platform.OS === 'ios' ? <SectionTitle>{t.autoBackupSection}</SectionTitle> : null}
      {phoneBackup.supported ? (
        <Card style={{ gap: spacing.sm }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center', gap: spacing.md }}>
            <Text variant="body" style={{ flex: 1 }}>{t.phoneBackupSwitch}</Text>
            <Switch accessibilityLabel={t.phoneBackupSwitch} value={phoneBackup.enabled} disabled={busy === 'phone'} onValueChange={togglePhoneBackup} trackColor={{ true: colors.accent }} />
          </Row>
          <Text variant="small">{t.phoneBackupBody}</Text>
          {phoneBackup.enabled ? <Text variant="small">{phoneBackup.writtenAt ? t.phoneBackupLast(when(phoneBackup.writtenAt)) : t.phoneBackupNone}</Text> : null}
          {phoneBackup.found ? (
            <>
              <Text variant="body">{t.phoneBackupFound(when(phoneBackup.found.writtenAt), phoneBackup.found.entries)}</Text>
              <Button tone="secondary" title={t.phoneBackupBringBack} onPress={bringBack} loading={busy === 'phoneRestore'} />
            </>
          ) : null}
        </Card>
      ) : Platform.OS === 'ios' ? (
        <Card><Text variant="small">{t.phoneBackupIos}</Text></Card>
      ) : null}

      <SectionTitle>{t.exportSection}</SectionTitle>
      <Card style={{ gap: spacing.sm }}>
        <Button title={t.exportCsv} tone="secondary" onPress={exportCsv} loading={busy === 'csv'} />
        <Button title={t.exportSummary} tone="secondary" onPress={exportSummary} loading={busy === 'summary'} />
      </Card>

      <SectionTitle>{t.backupSection}</SectionTitle>
      <Card style={{ gap: spacing.sm }}>
        <Button title={t.encryptedBackup} onPress={() => { setPass(''); setPass2(''); setAskPass({ mode: 'encrypt' }); }} loading={busy === 'encrypted'} />
        <Button tone="secondary" title={t.fullBackup} onPress={exportBackup} loading={busy === 'backup'} />
        <Text variant="small">{t.encryptedHint}</Text>
      </Card>

      <SectionTitle>{t.restoreSection}</SectionTitle>
      <Card style={{ gap: spacing.sm }}>
        <Button title={t.restoreButton} tone="secondary" onPress={restore} loading={busy === 'restore'} />
        <Text variant="small">{t.restoreHint}</Text>
      </Card>

      <SectionTitle>{t.shareSection}</SectionTitle>
      <Card style={{ gap: spacing.sm }}>
        <Text variant="small">{t.shareIntro}</Text>
        <Button title={t.shareSend} tone="secondary" onPress={() => { setSharePass(''); setStatus(null); setAskShare(true); }} loading={busy === 'share'} />
        <Button title={t.shareReceive} tone="secondary" onPress={restore} loading={busy === 'restore'} />
      </Card>

      {status ? <Text variant="body" color={status.error ? colors.danger : colors.text} style={{ marginTop: spacing.lg }}>{status.text}</Text> : null}

      <Sheet visible={!!askRestore} onClose={() => chooseRestore.current?.(null)} title={t.restoreChoiceTitle}>
        <Text variant="muted">{askRestore ? t.restoreChoiceBody(askRestore.tx, askRestore.goals) : ''}</Text>
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          <Button title={t.restoreAdd} onPress={() => chooseRestore.current?.('add')} />
          <Button tone="secondary" title={t.restoreReplace} onPress={() => chooseRestore.current?.('replace')} />
          <Button tone="ghost" title={t.cancel} onPress={() => chooseRestore.current?.(null)} />
        </View>
      </Sheet>
      <Sheet visible={askShare} onClose={() => { setAskShare(false); setSharePass(''); }} title={t.shareSend} scroll>
        <Text variant="label" style={{ marginBottom: 6 }}>{t.shareWhich}</Text>
        <Segmented value={shareSpan} onChange={setShareSpan} options={[{ value: 'month', label: t.rangeThisMonth }, { value: '90d', label: t.range90d }, { value: 'all', label: t.rangeAll }]} />
        <Text variant="small" style={{ marginVertical: spacing.md }}>{t.shareWhat}</Text>
        <Field label={t.sharePassphrase} value={sharePass} onChangeText={setSharePass} secureTextEntry autoCapitalize="none" maxLength={200} hint={t.sharePassphraseHint} />
        <View>
          <Button title={t.shareSend} onPress={sendShare} loading={busy === 'share'} />
        </View>
        {status && askShare ? <Text variant="small" color={status.error ? colors.danger : colors.text} style={{ marginTop: spacing.sm }}>{status.text}</Text> : null}
      </Sheet>
      <Sheet visible={!!askPass} onClose={closePassphrase} title={askPass?.mode === 'encrypt' ? t.choosePassphrase : t.enterPassphrase} scroll>
        <Field label={t.passphrase} value={pass} onChangeText={setPass} secureTextEntry autoCapitalize="none" autoFocus />
        {askPass?.mode === 'encrypt' ? <Field label={t.repeatPassphrase} value={pass2} onChangeText={setPass2} secureTextEntry autoCapitalize="none" /> : null}
        <View>
          <Button title={askPass?.mode === 'encrypt' ? t.createEncrypted : t.unlockRestore} onPress={askPass?.mode === 'encrypt' ? exportEncrypted : decryptAndRestore} loading={busy != null} />
        </View>
        {status && askPass ? <Text variant="small" color={status.error ? colors.danger : colors.text} style={{ marginTop: spacing.sm }}>{status.text}</Text> : null}
      </Sheet>
    </Screen>
  );
}
