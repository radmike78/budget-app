import { accountBalances, accountNameTaken, defaultAccount, findAccountInText, totalBalance, MAX_ACCOUNTS } from '../src/lib/accounts';
import { buildBackup, transactionsToCsv } from '../src/lib/export';
import { validateBackup } from '../src/lib/validate';
import { mergeBackup, type MergeSource } from '../src/lib/mergeBackup';
import { DEFAULT_CATEGORIES } from '../src/lib/defaultCategories';
import type { Account, AccountMove, Category, RecurringRule, Settings, Transaction } from '../src/types';

const NOW = '2026-12-15T10:00:00.000Z';
const acc = (id: string, name: string, startingBalance = 0, isDefault = false, sortOrder = 0): Account => ({ id, name, startingBalance, isDefault, sortOrder, createdAt: NOW });
const move = (id: string, from: string, to: string, amount: number): AccountMove => ({ id, fromAccountId: from, toAccountId: to, amount, occurredAt: '2026-12-10', note: null, createdAt: NOW });
const tx = (id: string, amount: number, accountId: string | null = null, type: 'income' | 'expense' = 'expense'): Transaction => ({ id, amount, type, categoryId: 'groceries', note: 'x', rawInput: null, occurredAt: '2026-12-14', createdAt: NOW, isRecurringInstance: false, recurringRuleId: null, fingerprint: null, importId: null, goalId: null, accountId });
const settings: Settings = { currency: 'USD', theme: 'system', lastBackupAt: null, startingBalance: null, onboardingDone: true, reminderEnabled: false, reminderHour: 20, smartParseEnabled: false, language: 'system', appLockEnabled: false, answerMode: 'auto', budgetPeriod: 'month', overallLimit: null, voice: 'plain', attitude: 'playful', voiceGender: 'female', accent: 'sage' };
const categories = DEFAULT_CATEGORIES as unknown as Category[];

describe('account balances', () => {
  const accounts = [acc('cash', 'Cash', 40, true), acc('chk', 'Checking', 1200), acc('card', 'Visa', -300)];
  it('start from what was typed, moved by entries in the account and by money moved between accounts', () => {
    const b = accountBalances(accounts, [{ accountId: 'chk', type: 'income', total: 2000 }, { accountId: 'chk', type: 'expense', total: 450.25 }, { accountId: 'cash', type: 'expense', total: 12 }, { accountId: 'card', type: 'expense', total: 80 }], [move('m1', 'chk', 'cash', 100), move('m2', 'chk', 'card', 300)]);
    expect(b).toEqual({ cash: 128, chk: 2349.75, card: -80 });
    expect(totalBalance(accounts, b)).toBe(2397.75);
  });
  it('entries in no account, or in one that is gone, change nothing', () => {
    expect(accountBalances(accounts, [{ accountId: 'gone', type: 'expense', total: 999 }], [move('m', 'gone', 'cash', 5), move('n', 'cash', 'cash', 5), move('o', 'cash', 'chk', -5)])).toEqual({ cash: 45, chk: 1200, card: -300 });
  });
  it('cents never drift, and an id named like an object key is just an id', () => {
    const odd = [acc('__proto__', 'A', 0.1), acc('constructor', 'B', 0.2)];
    const b = accountBalances(odd, [{ accountId: '__proto__', type: 'income', total: 0.2 }], []);
    expect(b['__proto__']).toBe(0.3);
    expect(b['constructor']).toBe(0.2);
    expect(totalBalance(odd, b)).toBe(0.5);
  });
  it('new entries go to the account marked default, else the first; none with no accounts', () => {
    expect(defaultAccount(accounts)?.id).toBe('cash');
    expect(defaultAccount([acc('a', 'A'), acc('b', 'B')])?.id).toBe('a');
    expect(defaultAccount([])).toBeNull();
  });
  it('a name is taken whatever its case or spacing, except by the account itself', () => {
    expect(accountNameTaken(accounts, ' checking ')).toBe(true);
    expect(accountNameTaken(accounts, 'CHECKING', 'chk')).toBe(false);
    expect(accountNameTaken(accounts, 'Savings')).toBe(false);
    expect(accountNameTaken(accounts, '   ')).toBe(false);
  });
});

describe('an account named in a sentence', () => {
  const accounts = [acc('cash', 'Cash'), acc('chase', 'Chase'), acc('chs', 'Chase savings'), acc('dot', 'a.b (c)')];
  it('is found by its whole name as whole words, the longest name first', () => {
    expect(findAccountInText('lunch 12 with cash', accounts, true)?.account.id).toBe('cash');
    expect(findAccountInText('200 from chase savings', accounts, true)?.account.id).toBe('chs');
    expect(findAccountInText('200 from Chase', accounts, true)?.account.id).toBe('chase');
    const m = findAccountInText('lunch 12 with cash', accounts, true)!;
    expect('lunch 12 with cash'.slice(m.start, m.end)).toBe('cash');
  });
  it('is not found inside another word', () => {
    expect(findAccountInText('cashew nuts 6', accounts, true)).toBeNull();
    expect(findAccountInText('purchase 30', accounts, true)).toBeNull();
    expect(findAccountInText('cashback 5 then cash 3', accounts, true)?.start).toBe('cashback 5 then '.length);
  });
  it('a name with punctuation is plain text, never a pattern', () => {
    expect(findAccountInText('paid 5 from a.b (c)', accounts, true)?.account.id).toBe('dot');
    expect(findAccountInText('paid 5 from axb (c)', accounts, true)).toBeNull();
    expect(findAccountInText('x', [acc('re', '.*'), acc('re2', '(a+)+$')], true)).toBeNull();
  });
  it('in languages written without spaces it is found anywhere', () => {
    expect(findAccountInText('午饭30现金', [acc('c', '现金')], false)?.account.id).toBe('c');
    expect(findAccountInText('ランチ1200円を現金で', [acc('c', '現金')], false)?.account.id).toBe('c');
  });
});

describe('accounts in a backup file', () => {
  const accounts = [acc('cash', 'Cash', 40), acc('chk', 'Checking', 1200, true, 1)];
  const rule: RecurringRule = { id: 'r1', amount: 15.99, type: 'expense', categoryId: 'subscriptions', frequency: 'monthly', nextOccurrence: '2027-01-05', note: 'Netflix', active: true, accountId: 'chk' };
  const payload = () => buildBackup({ settings, categories, transactions: [tx('t1', 12, 'cash'), tx('t2', 30, 'chk'), tx('t3', 5, null)], recurringRules: [rule], goals: [], keywords: [], accounts, accountMoves: [move('m1', 'chk', 'cash', 100)] }, NOW);
  it('round-trips accounts, moves and the account of each entry and rule', () => {
    const v = validateBackup(JSON.parse(JSON.stringify(payload())), NOW);
    expect(v.accounts.map((a) => [a.id, a.name, a.startingBalance, a.isDefault])).toEqual([['cash', 'Cash', 40, false], ['chk', 'Checking', 1200, true]]);
    expect(v.accountMoves).toHaveLength(1);
    expect(v.transactions.map((t) => t.accountId)).toEqual(['cash', 'chk', null]);
    expect(v.recurringRules[0].accountId).toBe('chk');
  });
  it('a file from before accounts reads as having none', () => {
    const old = JSON.parse(JSON.stringify(payload()));
    delete old.accounts; delete old.accountMoves; old.version = 6;
    const v = validateBackup(old, NOW);
    expect(v.accounts).toEqual([]);
    expect(v.accountMoves).toEqual([]);
    expect(v.transactions.every((t) => t.accountId === null)).toBe(true);
    expect(v.recurringRules[0].accountId).toBeNull();
  });
  it('an entry, rule or move naming an account that is not in the file loses the link, not the row', () => {
    const p = JSON.parse(JSON.stringify(payload()));
    p.transactions[0].accountId = 'nowhere';
    p.recurringRules[0].accountId = 'nowhere';
    p.accountMoves.push({ ...move('m2', 'chk', 'nowhere', 5) }, { ...move('m3', 'chk', 'chk', 5) }, { ...move('m4', 'chk', 'cash', 0) });
    const v = validateBackup(p, NOW);
    expect(v.transactions[0].accountId).toBeNull();
    expect(v.recurringRules[0].accountId).toBeNull();
    expect(v.accountMoves.map((m) => m.id)).toEqual(['m1']);
  });
  it('exactly one account is the default, whatever the file says', () => {
    const both = JSON.parse(JSON.stringify(payload()));
    both.accounts[0].isDefault = true; both.accounts[1].isDefault = true;
    expect(validateBackup(both, NOW).accounts.map((a) => a.isDefault)).toEqual([true, false]);
    const none = JSON.parse(JSON.stringify(payload()));
    none.accounts[1].isDefault = false;
    expect(validateBackup(none, NOW).accounts.map((a) => a.isDefault)).toEqual([true, false]);
  });
  it('refuses a file with too many accounts, a repeated id or name, or a balance that is not a number', () => {
    const bad = (change: (p: ReturnType<typeof payload>) => void) => { const p = JSON.parse(JSON.stringify(payload())); change(p); return () => validateBackup(p, NOW); };
    expect(bad((p) => { p.accounts = Array.from({ length: MAX_ACCOUNTS + 1 }, (_, i) => acc(`a${i}`, `A${i}`)); })).toThrow();
    expect(bad((p) => { p.accounts[1].id = 'cash'; })).toThrow();
    expect(bad((p) => { p.accounts[1].name = ' cash '; })).toThrow();
    expect(bad((p) => { (p.accounts[0] as unknown as { startingBalance: unknown }).startingBalance = 'lots'; })).toThrow();
    expect(bad((p) => { p.accounts[0].startingBalance = 1e15; })).toThrow();
    expect(bad((p) => { p.accounts[0].id = '__proto__'; })).toThrow();
    expect(bad((p) => { p.accounts[0].name = ''; })).toThrow();
  });
  it('a card account may start below zero', () => {
    const p = JSON.parse(JSON.stringify(payload()));
    p.accounts[0].startingBalance = -250.5;
    expect(validateBackup(p, NOW).accounts[0].startingBalance).toBe(-250.5);
  });
  it('the CSV gains an account column only for people who keep accounts', () => {
    const plain = transactionsToCsv([tx('t1', 12, 'cash')], categories);
    expect(plain.split('\n')[0]).toBe('date,type,amount,category,note,recurring,original_input,id');
    const withAccounts = transactionsToCsv([tx('t1', 12, 'cash'), tx('t2', 3, null)], categories, undefined, accounts);
    expect(withAccounts.split('\n')[0]).toBe('date,type,amount,category,note,recurring,original_input,id,account');
    expect(withAccounts).toContain(',t1,Cash');
    expect(withAccounts.split('\n').find((l) => l.includes(',t2,'))!.endsWith(',t2,')).toBe(true);
  });
});

describe('adding a backup that has accounts', () => {
  const base = (over: Partial<MergeSource> = {}): MergeSource => ({ categories, transactions: [], recurringRules: [], goals: [], keywords: [], reminders: [], debts: [], imports: [], carryovers: [], ...over });
  it('an account with the same name is the same account, and its entries follow it', () => {
    const here = base({ accounts: [acc('mine', 'Checking', 500, true)] });
    const file = base({ accounts: [acc('theirs', 'checking', 900, true), acc('cash2', 'Cash', 20)], transactions: [tx('a', 10, 'theirs'), tx('b', 5, 'cash2')], accountMoves: [move('m1', 'theirs', 'cash2', 40)] });
    const plan = mergeBackup(here, file);
    expect(plan.accounts.map((a) => [a.id, a.isDefault])).toEqual([['cash2', false]]);
    expect(plan.transactions.map((t) => t.accountId)).toEqual(['mine', 'cash2']);
    expect(plan.accountMoves).toEqual([expect.objectContaining({ id: 'm1', fromAccountId: 'mine', toAccountId: 'cash2' })]);
  });
  it('the phone keeps its own default; with no account here the file\'s default stays', () => {
    const file = base({ accounts: [acc('a', 'A'), acc('b', 'B', 0, true)] });
    expect(mergeBackup(base(), file).accounts.map((a) => a.isDefault)).toEqual([false, true]);
    expect(mergeBackup(base({ accounts: [acc('x', 'X', 0, true)] }), file).accounts.every((a) => !a.isDefault)).toBe(true);
  });
  it('never more accounts than the cap; an entry whose account did not fit keeps no account', () => {
    const here = base({ accounts: Array.from({ length: MAX_ACCOUNTS }, (_, i) => acc(`h${i}`, `Here ${i}`, 0, i === 0)) });
    const plan = mergeBackup(here, base({ accounts: [acc('extra', 'Extra')], transactions: [tx('t', 1, 'extra')] }));
    expect(plan.accounts).toEqual([]);
    expect(plan.transactions[0].accountId).toBeNull();
  });
  it('a phone or a file from before accounts merges as before', () => {
    const plan = mergeBackup(base(), base({ transactions: [tx('t', 1, null)] }));
    expect(plan.accounts).toEqual([]);
    expect(plan.accountMoves).toEqual([]);
    expect(plan.transactions).toHaveLength(1);
  });
});
