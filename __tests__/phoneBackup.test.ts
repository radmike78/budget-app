import { buildBackup } from '../src/lib/export';
import { MIN_MINUTES_BETWEEN_WRITES, PHONE_BACKUP_KIND, REFRESH_AFTER_HOURS, offersPhoneRestore, readPhoneBackup, shouldWritePhoneBackup, wrapPhoneBackup } from '../src/lib/phoneBackup';
import { DEFAULT_CATEGORIES } from '../src/lib/defaultCategories';
import type { Category, Settings, Transaction } from '../src/types';

const NOW = '2026-12-15T10:00:00.000Z';
const settings: Settings = { currency: 'USD', theme: 'system', lastBackupAt: null, startingBalance: null, onboardingDone: true, reminderEnabled: false, reminderHour: 20, smartParseEnabled: false, language: 'system', appLockEnabled: false, answerMode: 'auto', budgetPeriod: 'month', overallLimit: null, voice: 'plain', attitude: 'playful', voiceGender: 'female', accent: 'sage' };
const categories = DEFAULT_CATEGORIES as unknown as Category[];
const tx = (id: string, amount: number): Transaction => ({ id, amount, type: 'expense', categoryId: 'groceries', note: 'Groceries', rawInput: null, occurredAt: '2026-12-14', createdAt: '2026-12-14T09:00:00.000Z', isRecurringInstance: false, recurringRuleId: null, fingerprint: null, importId: null } as unknown as Transaction);
const payload = () => buildBackup({ settings, categories, transactions: [tx('a1', 12), tx('a2', 30)], recurringRules: [], goals: [], keywords: [] }, NOW);
const fileText = (over: Record<string, unknown> = {}) => JSON.stringify({ ...wrapPhoneBackup(payload(), NOW, '2026-11-20'), ...over });

describe('the automatic backup file', () => {
  it('round-trips: what was written reads back, checked like any imported backup', () => {
    const read = readPhoneBackup(fileText(), NOW);
    expect(read).not.toBeNull();
    expect(read!.writtenAt).toBe(NOW);
    expect(read!.trialFirstSeen).toBe('2026-11-20');
    expect(read!.data.transactions.map((t) => t.id)).toEqual(['a1', 'a2']);
    expect(read!.data.settings.currency).toBe('USD');
  });
  it('answers null for anything that is not its own file', () => {
    expect(readPhoneBackup('', NOW)).toBeNull();
    expect(readPhoneBackup('not json', NOW)).toBeNull();
    expect(readPhoneBackup('[]', NOW)).toBeNull();
    expect(readPhoneBackup(JSON.stringify(payload()), NOW)).toBeNull(); // a plain backup, not the wrapper
    expect(readPhoneBackup(fileText({ kind: 'something-else' }), NOW)).toBeNull();
    expect(readPhoneBackup(fileText({ version: 2 }), NOW)).toBeNull();
    expect(readPhoneBackup(fileText({ writtenAt: 'yesterday' }), NOW)).toBeNull();
    expect(readPhoneBackup(fileText({ backup: { app: 'other' } }), NOW)).toBeNull();
    expect(readPhoneBackup(fileText({ backup: null }), NOW)).toBeNull();
  });
  it('runs every value through the backup validator: a bad row is dropped or the file refused, never trusted', () => {
    const bad = payload();
    (bad.transactions[0] as unknown as { amount: unknown }).amount = 'DROP TABLE';
    const read = readPhoneBackup(JSON.stringify({ ...wrapPhoneBackup(bad, NOW, null) }), NOW);
    if (read) expect(read.data.transactions.every((t) => typeof t.amount === 'number' && Number.isFinite(t.amount))).toBe(true);
    const proto = fileText().replace('"a1"', '"__proto__"');
    const r2 = readPhoneBackup(proto, NOW);
    if (r2) expect(r2.data.transactions.some((t) => t.id === '__proto__')).toBe(false);
  });
  it('never shows a date that has not come, and never carries a first day from the future', () => {
    const ahead = readPhoneBackup(fileText({ writtenAt: '2027-03-01T00:00:00.000Z', trialFirstSeen: '2027-02-01' }), NOW);
    expect(ahead!.writtenAt).toBe(NOW);
    expect(ahead!.trialFirstSeen).toBeNull();
    expect(readPhoneBackup(fileText({ trialFirstSeen: 'soon' }), NOW)!.trialFirstSeen).toBeNull();
    expect(readPhoneBackup(fileText({ trialFirstSeen: 20261120 }), NOW)!.trialFirstSeen).toBeNull();
  });
  it('the wrapper keeps only a real day as the first day', () => {
    expect(wrapPhoneBackup(payload(), NOW, 'x').trialFirstSeen).toBeNull();
    expect(wrapPhoneBackup(payload(), NOW, null).trialFirstSeen).toBeNull();
    expect(wrapPhoneBackup(payload(), NOW, '2026-11-20')).toMatchObject({ kind: PHONE_BACKUP_KIND, version: 1, writtenAt: NOW, trialFirstSeen: '2026-11-20' });
  });
});

describe('when the copy is rewritten', () => {
  const at = (minutesAgo: number) => new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
  const ask = (over: Partial<Parameters<typeof shouldWritePhoneBackup>[0]>) => shouldWritePhoneBackup({ enabled: true, lastWrittenAt: at(5), changed: false, leaving: false, now: NOW, ...over });
  it('never with the setting off', () => {
    expect(ask({ enabled: false, lastWrittenAt: null, changed: true, leaving: true })).toBe(false);
  });
  it('at once when there is no copy yet', () => {
    expect(ask({ lastWrittenAt: null })).toBe(true);
    expect(ask({ lastWrittenAt: 'garbage' })).toBe(true);
  });
  it('a change is written on leaving the app, however recent the last copy', () => {
    expect(ask({ changed: true, leaving: true, lastWrittenAt: at(1) })).toBe(true);
  });
  it('a change while the app is open waits a little, so a burst of entries is one write', () => {
    expect(ask({ changed: true, lastWrittenAt: at(MIN_MINUTES_BETWEEN_WRITES - 1) })).toBe(false);
    expect(ask({ changed: true, lastWrittenAt: at(MIN_MINUTES_BETWEEN_WRITES) })).toBe(true);
  });
  it('with nothing changed it is refreshed once a day, and not on leaving', () => {
    expect(ask({ lastWrittenAt: at(REFRESH_AFTER_HOURS * 60 - 1) })).toBe(false);
    expect(ask({ lastWrittenAt: at(REFRESH_AFTER_HOURS * 60 - 1), leaving: true })).toBe(false);
    expect(ask({ lastWrittenAt: at(REFRESH_AFTER_HOURS * 60) })).toBe(true);
  });
  it('a clock set back rewrites, so the copy is not dated in the future', () => {
    expect(ask({ lastWrittenAt: at(-120) })).toBe(true);
  });
});

describe('when a copy that came back is offered', () => {
  const base = { found: true, enabled: false, entries: 0, goals: 0, dismissed: false };
  it('once, on a phone with nothing on it', () => {
    expect(offersPhoneRestore(base)).toBe(true);
  });
  it('not when there is no copy, when the copy is this phone\'s own, when declined, or when anything is here already', () => {
    expect(offersPhoneRestore({ ...base, found: false })).toBe(false);
    expect(offersPhoneRestore({ ...base, enabled: true })).toBe(false);
    expect(offersPhoneRestore({ ...base, dismissed: true })).toBe(false);
    expect(offersPhoneRestore({ ...base, entries: 1 })).toBe(false);
    expect(offersPhoneRestore({ ...base, goals: 1 })).toBe(false);
  });
});
