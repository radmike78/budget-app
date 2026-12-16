/**
 * Sharing entries with a partner: the file carries entries and their categories only, is only ever added,
 * and adding it twice adds nothing the second time.
 */
import { buildShareFile, isShareFile, shareContents } from '../src/lib/partnerShare';
import { validateBackup } from '../src/lib/validate';
import { mergeBackup, type MergeSource } from '../src/lib/mergeBackup';
import { DEFAULT_CATEGORIES } from '../src/lib/defaultCategories';
import type { Category, Settings, Transaction } from '../src/types';

const NOW = '2026-12-15T10:00:00.000Z';
const tx = (id: string, amount: number, accountId: string | null = null, type: 'income' | 'expense' = 'expense'): Transaction => ({ id, amount, type, categoryId: 'groceries', note: 'x', rawInput: null, occurredAt: '2026-12-14', createdAt: NOW, isRecurringInstance: false, recurringRuleId: null, fingerprint: null, importId: null, goalId: null, accountId });
const settings: Settings = { currency: 'USD', theme: 'system', lastBackupAt: null, startingBalance: null, onboardingDone: true, reminderEnabled: false, reminderHour: 20, smartParseEnabled: false, language: 'system', appLockEnabled: false, answerMode: 'auto', budgetPeriod: 'month', overallLimit: null, voice: 'plain', attitude: 'playful', voiceGender: 'female', accent: 'sage' };
const categories = [...(DEFAULT_CATEGORIES as unknown as Category[]), { id: 'c-pets', name: 'Pets', kind: 'expense', icon: '🐶', monthlyLimit: 80, archived: false, sortOrder: 99, isDefault: false } as unknown as Category];
const mine: Transaction[] = [
  { ...tx('a1', 12), occurredAt: '2026-12-14', note: 'Lunch', rawInput: 'lunch 12 with cash', accountId: 'cash', goalId: 'g1', recurringRuleId: 'r1', isRecurringInstance: true, importId: 'i1' },
  { ...tx('a2', 30), occurredAt: '2026-11-20', categoryId: 'c-pets', note: 'Vet' },
  { ...tx('a3', 2000, null, 'income'), occurredAt: '2026-10-01', categoryId: 'salary', note: 'Pay' },
];
const empty = (over: Partial<MergeSource> = {}): MergeSource => ({ categories: DEFAULT_CATEGORIES as unknown as Category[], transactions: [], recurringRules: [], goals: [], keywords: [], reminders: [], debts: [], imports: [], carryovers: [], accounts: [], accountMoves: [], ...over });

describe('a share file', () => {
  const file = buildShareFile({ settings: { ...settings, startingBalance: 500, overallLimit: 1200 }, categories, transactions: mine }, NOW, { since: null });

  it('carries entries and only the categories they use, with every link and the words as said cut', () => {
    expect(isShareFile(file)).toBe(true);
    expect(file.transactions.map((t) => t.id)).toEqual(['a1', 'a2', 'a3']);
    for (const t of file.transactions) expect([t.rawInput, t.accountId, t.goalId, t.recurringRuleId, t.importId]).toEqual([null, null, null, null, null]);
    expect(file.categories.map((c) => c.id).sort()).toEqual(['c-pets', 'groceries', 'salary']);
    expect(file.categories.every((c) => c.monthlyLimit === null)).toBe(true);
    expect([file.recurringRules, file.goals, file.keywords, file.reminders, file.debts, file.imports, file.carryovers, file.accounts, file.accountMoves].every((x) => x.length === 0)).toBe(true);
    expect([file.settings.startingBalance, file.settings.overallLimit, file.settings.currency]).toEqual([null, null, 'USD']);
  });

  it('takes only the span asked for', () => {
    expect(buildShareFile({ settings, categories, transactions: mine }, NOW, { since: '2026-12-01' }).transactions.map((t) => t.id)).toEqual(['a1']);
    expect(buildShareFile({ settings, categories, transactions: mine }, NOW, { since: '2026-11-01' }).transactions.map((t) => t.id)).toEqual(['a1', 'a2']);
    expect(buildShareFile({ settings, categories, transactions: mine }, NOW, { since: '2027-01-01' }).transactions).toEqual([]);
  });

  it('passes the same validation as a backup, and still says it is a share once it has been a string', () => {
    const raw = JSON.parse(JSON.stringify(file));
    expect(isShareFile(raw)).toBe(true);
    const v = validateBackup(raw, NOW);
    expect(v.transactions).toHaveLength(3);
    expect(isShareFile(JSON.parse(JSON.stringify({ ...file, shared: 'yes' })))).toBe(false);
    expect(isShareFile(null)).toBe(false);
  });

  it('adds to the other phone once: a second time brings nothing', () => {
    const incoming = shareContents(validateBackup(JSON.parse(JSON.stringify(file)), NOW));
    const theirs = empty({ transactions: [{ ...tx('b1', 9), note: 'Their coffee' }] });
    const first = mergeBackup(theirs, incoming);
    expect(first.transactions.map((t) => t.id)).toEqual(['a1', 'a2', 'a3']);
    // The custom category comes in; one with the same name already there would be reused instead.
    expect(first.categories.map((c) => c.name)).toEqual(['Pets']);
    const after = empty({ categories: [...theirs.categories, ...first.categories], transactions: [...theirs.transactions, ...first.transactions] });
    const second = mergeBackup(after, incoming);
    expect(second.transactions).toEqual([]);
    expect(second.skippedTransactions).toBe(3);
  });

  it('a file that only calls itself a share brings in no goals, repeating entries, reminders or accounts', () => {
    const forged = JSON.parse(JSON.stringify(file));
    forged.goals = [{ id: 'g9', name: 'Sneaky', kind: 'saving', targetAmount: 10, currentAmount: 0, targetDate: null, createdAt: NOW, completed: false }];
    forged.recurringRules = [{ id: 'r9', amount: 999, type: 'expense', categoryId: 'groceries', frequency: 'weekly', nextOccurrence: '2026-12-01', note: 'Sneaky', active: true }];
    forged.accounts = [{ id: 'acc9', name: 'Sneaky', startingBalance: 1, isDefault: true, sortOrder: 1, createdAt: NOW }];
    forged.transactions[0].accountId = 'acc9';
    forged.transactions[0].goalId = 'g9';
    forged.transactions[0].recurringRuleId = 'r9';
    const incoming = shareContents(validateBackup(forged, NOW));
    const plan = mergeBackup(empty(), incoming);
    expect([plan.goals, plan.recurringRules, plan.accounts, plan.reminders].every((x) => x.length === 0)).toBe(true);
    expect(plan.transactions.map((t) => [t.accountId, t.goalId, t.recurringRuleId, t.isRecurringInstance])).toEqual([[null, null, null, false], [null, null, null, false], [null, null, null, false]]);
  });
});
