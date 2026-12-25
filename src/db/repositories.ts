import type { Accent, Account, AccountMove, Attitude, CarryDecision, Category, CategoryTotal, Debt, DebtType, Goal, ImportRecord, KeywordMapping, MonthStats, Period, RecurringRule, Reminder, ReminderRepeat, Rollover, Settings, Tier, Transaction, TxType, Voice } from '@/types';
import { TIERS } from '@/lib/tiers';
import type { DB } from './database';
import { isValidDateString, monthKey, monthRange } from '@/lib/dates';

// ---------- row mappers ----------

/** What an entry paid in another currency keeps, as the two columns: both, or two nulls. */
const origOf = (t: Pick<Transaction, 'origAmount' | 'origCurrency'>): [number | null, string | null] => (t.origAmount != null && t.origAmount > 0 && t.origCurrency ? [t.origAmount, t.origCurrency] : [null, null]);

type TxRow = {
  id: string; amount: number; type: TxType; category_id: string | null; note: string | null; raw_input: string | null;
  occurred_at: string; created_at: string; is_recurring_instance: number; recurring_rule_id: string | null;
  fingerprint?: string | null; import_id?: string | null; goal_id?: string | null; account_id?: string | null;
  orig_amount?: number | null; orig_currency?: string | null;
};
const toTx = (r: TxRow): Transaction => ({
  id: r.id, amount: r.amount, type: r.type, categoryId: r.category_id, note: r.note, rawInput: r.raw_input,
  occurredAt: r.occurred_at, createdAt: r.created_at, isRecurringInstance: r.is_recurring_instance === 1, recurringRuleId: r.recurring_rule_id,
  fingerprint: r.fingerprint ?? null, importId: r.import_id ?? null, goalId: r.goal_id ?? null, accountId: r.account_id ?? null,
  // Both or neither: half a pair says nothing.
  origAmount: r.orig_amount != null && r.orig_currency ? r.orig_amount : null, origCurrency: r.orig_amount != null && r.orig_currency ? r.orig_currency : null,
});

type CatRow = { id: string; name: string; icon: string | null; kind: TxType; monthly_limit: number | null; is_default: number; archived: number; sort_order: number; rollover?: string | null; rollover_since?: string | null; tier?: string | null };
const ROLLOVERS: Rollover[] = ['reset', 'carry', 'ask'];
const toRollover = (v: unknown): Rollover => ((ROLLOVERS as unknown[]).includes(v) ? (v as Rollover) : 'reset');
const toCat = (r: CatRow): Category => ({
  id: r.id, name: r.name, icon: r.icon, kind: r.kind, monthlyLimit: r.monthly_limit, isDefault: r.is_default === 1, archived: r.archived === 1, sortOrder: r.sort_order,
  rollover: toRollover(r.rollover), rolloverSince: r.rollover_since && isValidDateString(r.rollover_since) ? r.rollover_since : null,
  tier: TIERS.includes(r.tier as Tier) ? (r.tier as Tier) : null,
});

type RuleRow = { id: string; amount: number; type: TxType; category_id: string | null; frequency: RecurringRule['frequency']; next_occurrence: string; note: string | null; active: number; anchor_day: number | null; account_id?: string | null };
const toRule = (r: RuleRow): RecurringRule => ({
  id: r.id, amount: r.amount, type: r.type, categoryId: r.category_id, frequency: r.frequency, nextOccurrence: r.next_occurrence, note: r.note, active: r.active === 1, anchorDay: r.anchor_day ?? null, accountId: r.account_id ?? null,
});

type GoalRow = { id: string; name: string; kind: string | null; target_amount: number; current_amount: number; target_date: string | null; created_at: string; completed: number; starting_amount?: number | null };
const toGoal = (r: GoalRow): Goal => ({
  id: r.id, name: r.name, kind: r.kind === 'debt' ? 'debt' : 'saving', targetAmount: r.target_amount, currentAmount: r.current_amount, targetDate: r.target_date, createdAt: r.created_at, completed: r.completed === 1,
  startingAmount: typeof r.starting_amount === 'number' ? r.starting_amount : null,
});

type SettingsRow = { currency: string; theme: Settings['theme']; last_backup_at: string | null; starting_balance: number | null; onboarding_done: number; reminder_enabled: number; reminder_hour: number; smart_parse_enabled: number; language: string | null; app_lock: number | null; answer_mode: string | null; budget_period?: string | null; overall_limit?: number | null; voice?: string | null; attitude?: string | null; voice_gender?: string | null; accent?: string | null };
const ACCENTS: Accent[] = ['sage', 'ocean', 'plum', 'clay'];
export const toAccent = (v: unknown): Accent => ((ACCENTS as unknown[]).includes(v) ? (v as Accent) : 'sage');
const VOICES: Voice[] = ['plain', 'friend', 'coach', 'roaster'];
const ATTITUDES: Attitude[] = ['nice', 'playful', 'spicy'];
export const toVoice = (v: unknown): Voice => ((VOICES as unknown[]).includes(v) ? (v as Voice) : 'plain');
export const toAttitude = (v: unknown): Attitude => ((ATTITUDES as unknown[]).includes(v) ? (v as Attitude) : 'playful');
const toSettings = (r: SettingsRow): Settings => ({
  currency: r.currency, theme: r.theme, lastBackupAt: r.last_backup_at, startingBalance: r.starting_balance, onboardingDone: r.onboarding_done === 1,
  reminderEnabled: r.reminder_enabled === 1, reminderHour: r.reminder_hour, smartParseEnabled: r.smart_parse_enabled === 1, language: r.language ?? 'system', appLockEnabled: r.app_lock === 1, answerMode: r.answer_mode === 'text' || r.answer_mode === 'speak' ? r.answer_mode : 'auto',
  budgetPeriod: r.budget_period === 'pay' ? 'pay' : 'month', overallLimit: typeof r.overall_limit === 'number' && r.overall_limit > 0 ? r.overall_limit : null,
  voice: toVoice(r.voice), attitude: toAttitude(r.attitude), voiceGender: r.voice_gender === 'male' ? 'male' : 'female', accent: toAccent(r.accent),
});

// ---------- transactions ----------

export async function insertTransaction(db: DB, t: Transaction): Promise<void> {
  await db.runAsync(
    `INSERT INTO transactions (id, amount, type, category_id, note, raw_input, occurred_at, created_at, is_recurring_instance, recurring_rule_id, fingerprint, import_id, goal_id, account_id, orig_amount, orig_currency)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [t.id, t.amount, t.type, t.categoryId, t.note, t.rawInput, t.occurredAt, t.createdAt, t.isRecurringInstance ? 1 : 0, t.recurringRuleId, t.fingerprint ?? null, t.importId ?? null, t.goalId ?? null, t.accountId ?? null, ...origOf(t)],
  );
}

/** Every fingerprint of an imported line, so a re-imported statement adds nothing twice. */
export async function allFingerprints(db: DB): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ fingerprint: string }>('SELECT fingerprint FROM transactions WHERE fingerprint IS NOT NULL');
  return new Set(rows.map((r) => r.fingerprint));
}

// ---------- imports & debts ----------

type ImportRow = { id: string; kind: string; file_name: string; period_start: string | null; period_end: string | null; count: number; imported_at: string };
const toImport = (r: ImportRow): ImportRecord => ({ id: r.id, kind: r.kind === 'card' || r.kind === 'credit_report' ? r.kind : 'bank', fileName: r.file_name, periodStart: r.period_start, periodEnd: r.period_end, count: r.count, importedAt: r.imported_at });

export async function allImports(db: DB): Promise<ImportRecord[]> {
  const rows = await db.getAllAsync<ImportRow>('SELECT * FROM imports ORDER BY imported_at DESC');
  return rows.map(toImport);
}

/** Takes a statement import back: every entry it added and its record. Returns how many entries went. */
export async function removeImport(db: DB, id: string): Promise<number> {
  let removed = 0;
  await db.withTransactionAsync(async () => {
    const result = await db.runAsync('DELETE FROM transactions WHERE import_id = ?', [id]);
    removed = result.changes;
    await db.runAsync('DELETE FROM imports WHERE id = ?', [id]);
  });
  return removed;
}

export async function insertImport(db: DB, r: ImportRecord): Promise<void> {
  await db.runAsync('INSERT INTO imports (id, kind, file_name, period_start, period_end, count, imported_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [r.id, r.kind, r.fileName, r.periodStart, r.periodEnd, r.count, r.importedAt]);
}

const DEBT_TYPES: DebtType[] = ['credit_card', 'personal_loan', 'student_loan', 'auto_loan', 'mortgage', 'line_of_credit', 'other'];
type DebtRow = { id: string; creditor: string; type: string; balance: number; monthly_payment: number | null; credit_limit: number | null; apr: number | null; source: string; updated_at: string };
const toDebt = (r: DebtRow): Debt => ({
  id: r.id, creditor: r.creditor, type: (DEBT_TYPES as string[]).includes(r.type) ? (r.type as DebtType) : 'other', balance: r.balance, monthlyPayment: r.monthly_payment, creditLimit: r.credit_limit, apr: r.apr,
  source: r.source === 'credit_report' || r.source === 'card_statement' ? r.source : 'manual', updatedAt: r.updated_at,
});

export async function allDebts(db: DB): Promise<Debt[]> {
  const rows = await db.getAllAsync<DebtRow>('SELECT * FROM debts ORDER BY balance DESC');
  return rows.map(toDebt);
}

export async function upsertDebt(db: DB, d: Debt): Promise<void> {
  await db.runAsync(
    `INSERT INTO debts (id, creditor, type, balance, monthly_payment, credit_limit, apr, source, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET creditor = excluded.creditor, type = excluded.type, balance = excluded.balance, monthly_payment = excluded.monthly_payment, credit_limit = excluded.credit_limit, apr = excluded.apr, source = excluded.source, updated_at = excluded.updated_at`,
    [d.id, d.creditor, d.type, d.balance, d.monthlyPayment, d.creditLimit, d.apr, d.source, d.updatedAt],
  );
}

export async function deleteDebt(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM debts WHERE id = ?', [id]);
}

export async function updateTransaction(db: DB, t: Transaction): Promise<void> {
  await db.runAsync(
    `UPDATE transactions SET amount = ?, type = ?, category_id = ?, note = ?, occurred_at = ?, account_id = ?, orig_amount = ?, orig_currency = ? WHERE id = ?`,
    [t.amount, t.type, t.categoryId, t.note, t.occurredAt, t.accountId ?? null, ...origOf(t), t.id],
  );
}

export async function deleteTransaction(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

export async function getTransaction(db: DB, id: string): Promise<Transaction | null> {
  const row = await db.getFirstAsync<TxRow>('SELECT * FROM transactions WHERE id = ?', [id]);
  return row ? toTx(row) : null;
}

/** When the first entry was saved (not the date it is for), or null on a new phone. */
export async function firstSavedAt(db: DB): Promise<string | null> {
  const row = await db.getFirstAsync<{ first: string | null }>('SELECT MIN(created_at) AS first FROM transactions');
  return row?.first ?? null;
}

/**
 * The entry the person saved most recently (by when it was saved, not the date it is for), for "make that 14"
 * after a restart. Entries a repeating rule or a statement import logged are not something they just said.
 */
export async function latestSavedTransaction(db: DB): Promise<Transaction | null> {
  const row = await db.getFirstAsync<TxRow>('SELECT * FROM transactions WHERE is_recurring_instance = 0 AND import_id IS NULL ORDER BY created_at DESC LIMIT 1');
  return row ? toTx(row) : null;
}

/** The entry a rule logged last, so a spoken correction after "netflix 15.99 every month" reaches the instance just logged. */
export async function latestInstanceOf(db: DB, ruleId: string): Promise<Transaction | null> {
  const row = await db.getFirstAsync<TxRow>('SELECT * FROM transactions WHERE recurring_rule_id = ? ORDER BY created_at DESC, occurred_at DESC LIMIT 1', [ruleId]);
  return row ? toTx(row) : null;
}

export async function recentTransactions(db: DB, limit = 10): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TxRow>('SELECT * FROM transactions ORDER BY occurred_at DESC, created_at DESC LIMIT ?', [limit]);
  return rows.map(toTx);
}

/** The entries saved most recently, whatever day they are dated: what "that uber" is most likely to mean. */
export async function recentlySavedTransactions(db: DB, limit = 500): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TxRow>('SELECT * FROM transactions ORDER BY created_at DESC LIMIT ?', [limit]);
  return rows.map(toTx);
}

export async function allTransactions(db: DB): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TxRow>('SELECT * FROM transactions ORDER BY occurred_at DESC, created_at DESC');
  return rows.map(toTx);
}

export interface TransactionQuery {
  search?: string;
  type?: TxType | null;
  categoryId?: string | null;
  /** Only entries in this account. */
  accountId?: string | null;
  from?: string | null;
  to?: string | null;
  limit?: number;
  offset?: number;
  /** The order of the list: by date (the default), by type (money out and money in apart) or by amount. */
  sort?: TransactionSort;
  /** `desc` is newest, money out or biggest first; `asc` the other way round. */
  direction?: 'asc' | 'desc';
}

export type TransactionSort = 'date' | 'type' | 'amount';

/** ORDER BY clauses built only from these literals: the sort and direction never reach SQL as text. */
const ORDER_BY: Record<TransactionSort, Record<'asc' | 'desc', string>> = {
  date: { desc: 'occurred_at DESC, created_at DESC', asc: 'occurred_at ASC, created_at ASC' },
  type: { desc: 'type ASC, occurred_at DESC, created_at DESC', asc: 'type DESC, occurred_at DESC, created_at DESC' },
  amount: { desc: 'amount DESC, occurred_at DESC, created_at DESC', asc: 'amount ASC, occurred_at DESC, created_at DESC' },
};

/** `%` and `_` typed in a search box are letters to the person typing, not wildcards. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** The WHERE clause shared by the list and its totals, so both always describe the same rows. */
function filterTransactions(q: TransactionQuery): { where: string; params: (string | number)[] } {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (q.search && q.search.trim()) {
    const like = `%${escapeLike(q.search.trim().toLowerCase())}%`;
    // LIKE already ignores the case of a to z, which is all that LOWER() changed (SQLite lower-cases only those
    // letters), and a missing note matches nothing either way: the plain column is the same test, done faster.
    // An amount is found by its digits ("12.5" finds 12.50). Words with no digit in them cannot match one,
    // so the two amount tests are left out and every row is read half as often.
    if (/\d/.test(q.search)) {
      // What was paid in another currency is found the same way ("20" finds the entry paid as 20 euros).
      where.push("(note LIKE ? ESCAPE '\\' OR raw_input LIKE ? ESCAPE '\\' OR CAST(amount AS TEXT) LIKE ? ESCAPE '\\' OR printf('%.2f', amount) LIKE ? ESCAPE '\\' OR (orig_amount IS NOT NULL AND printf('%.2f', orig_amount) LIKE ? ESCAPE '\\'))");
      params.push(like, like, like, like, like);
    } else {
      where.push("(note LIKE ? ESCAPE '\\' OR raw_input LIKE ? ESCAPE '\\')");
      params.push(like, like);
    }
  }
  if (q.type) { where.push('type = ?'); params.push(q.type); }
  if (q.categoryId) { where.push('category_id = ?'); params.push(q.categoryId); }
  if (q.accountId) { where.push('account_id = ?'); params.push(q.accountId); }
  if (q.from) { where.push('occurred_at >= ?'); params.push(q.from); }
  if (q.to) { where.push('occurred_at <= ?'); params.push(q.to); }
  return { where: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

export async function queryTransactions(db: DB, q: TransactionQuery): Promise<Transaction[]> {
  const { where, params } = filterTransactions(q);
  const order = ORDER_BY[q.sort ?? 'date'][q.direction ?? 'desc'];
  const sql = `SELECT * FROM transactions ${where} ORDER BY ${order} LIMIT ? OFFSET ?`;
  const rows = await db.getAllAsync<TxRow>(sql, [...params, q.limit ?? 200, q.offset ?? 0]);
  return rows.map(toTx);
}

/**
 * How many entries match a query and what they add up to, counted in SQL over
 * every match. The History screen shows these, so its one line stays true however
 * many rows the list itself has loaded.
 */
export async function queryTransactionTotals(db: DB, q: TransactionQuery): Promise<{ count: number; income: number; expenses: number }> {
  const { where, params } = filterTransactions(q);
  const sql = `SELECT type, SUM(amount) AS total, COUNT(*) AS n FROM transactions ${where} GROUP BY type`;
  const rows = await db.getAllAsync<{ type: TxType; total: number; n: number }>(sql, params);
  return {
    count: rows.reduce((s, r) => s + r.n, 0),
    income: rows.find((r) => r.type === 'income')?.total ?? 0,
    expenses: rows.find((r) => r.type === 'expense')?.total ?? 0,
  };
}

export async function monthStats(db: DB, month: string): Promise<MonthStats> {
  const { start, end } = monthRange(month);
  return periodStats(db, { start, end });
}

/** Income, spending and spending per category inside one budget period. */
export async function periodStats(db: DB, period: Period): Promise<MonthStats> {
  const { start, end } = period;
  const totals = await db.getAllAsync<{ type: TxType; total: number }>(
    'SELECT type, SUM(amount) AS total FROM transactions WHERE occurred_at BETWEEN ? AND ? GROUP BY type',
    [start, end],
  );
  const byCategoryRows = await db.getAllAsync<{ category_id: string | null; total: number; count: number }>(
    'SELECT category_id, SUM(amount) AS total, COUNT(*) AS count FROM transactions WHERE occurred_at BETWEEN ? AND ? AND type = \'expense\' GROUP BY category_id',
    [start, end],
  );
  // Sums of cents in floating point can come back as 100.00000000000001; a plan of 100 must read as met, not past.
  const byCategory: CategoryTotal[] = byCategoryRows.map((r) => ({ categoryId: r.category_id, total: cents(r.total), count: r.count }));
  return {
    month: monthKey(start),
    period: { start, end },
    income: cents(totals.find((t) => t.type === 'income')?.total ?? 0),
    expenses: cents(totals.find((t) => t.type === 'expense')?.total ?? 0),
    byCategory,
  };
}

/** Spending per category and day in a range, for working out carry-overs across past periods. */
export async function expenseTotalsByDay(db: DB, from: string, to: string): Promise<{ categoryId: string | null; occurredAt: string; total: number }[]> {
  const rows = await db.getAllAsync<{ category_id: string | null; occurred_at: string; total: number }>(
    "SELECT category_id, occurred_at, SUM(amount) AS total FROM transactions WHERE type = 'expense' AND occurred_at BETWEEN ? AND ? GROUP BY category_id, occurred_at",
    [from, to],
  );
  return rows.map((r) => ({ categoryId: r.category_id, occurredAt: r.occurred_at, total: cents(r.total) }));
}

const cents = (n: number) => Math.round(n * 100) / 100;

// ---------- carry-over answers ----------

export async function allCarryovers(db: DB): Promise<CarryDecision[]> {
  return db.getAllAsync<CarryDecision>('SELECT category_id AS categoryId, period, amount FROM carryovers');
}

export async function upsertCarryover(db: DB, d: CarryDecision): Promise<void> {
  await db.runAsync('INSERT INTO carryovers (category_id, period, amount) VALUES (?, ?, ?) ON CONFLICT(category_id, period) DO UPDATE SET amount = excluded.amount', [d.categoryId, d.period, d.amount]);
}

export interface FrequentEntry { note: string | null; categoryId: string | null; amount: number; count: number }

/** The expenses typed most often in the last while (same words, category and amount, at least twice): one tap logs them again. */
export async function frequentEntries(db: DB, since: string, limit = 4): Promise<FrequentEntry[]> {
  return db.getAllAsync<FrequentEntry>(
    "SELECT t.note, t.category_id AS categoryId, t.amount, COUNT(*) AS count FROM transactions t LEFT JOIN categories c ON c.id = t.category_id WHERE t.type = 'expense' AND t.occurred_at >= ? AND t.is_recurring_instance = 0 AND t.import_id IS NULL AND t.goal_id IS NULL AND (c.archived IS NULL OR c.archived = 0) GROUP BY lower(coalesce(t.note, '')), t.category_id, t.amount HAVING COUNT(*) >= 2 ORDER BY count DESC, MAX(t.occurred_at) DESC LIMIT ?",
    [since, limit],
  );
}

export async function lifetimeTotals(db: DB): Promise<{ income: number; expenses: number }> {
  const totals = await db.getAllAsync<{ type: TxType; total: number }>('SELECT type, SUM(amount) AS total FROM transactions GROUP BY type');
  return {
    income: totals.find((t) => t.type === 'income')?.total ?? 0,
    expenses: totals.find((t) => t.type === 'expense')?.total ?? 0,
  };
}

/** How many entries the person logged themselves (not imported, not logged by a repeating rule), and the earliest day. */
export async function ownEntryStats(db: DB): Promise<{ entries: number; firstDay: string | null }> {
  const row = await db.getFirstAsync<{ n: number; first: string | null }>('SELECT COUNT(*) AS n, MIN(occurred_at) AS first FROM transactions WHERE import_id IS NULL AND is_recurring_instance = 0');
  return { entries: row?.n ?? 0, firstDay: row?.first ?? null };
}

/** Money per day, category and direction in a range, for the view across periods. */
export async function dayTotals(db: DB, from: string, to: string): Promise<{ day: string; categoryId: string | null; type: TxType; total: number }[]> {
  const rows = await db.getAllAsync<{ category_id: string | null; occurred_at: string; type: TxType; total: number }>(
    'SELECT category_id, occurred_at, type, SUM(amount) AS total FROM transactions WHERE occurred_at BETWEEN ? AND ? GROUP BY category_id, occurred_at, type',
    [from, to],
  );
  return rows.map((r) => ({ day: r.occurred_at, categoryId: r.category_id, type: r.type, total: cents(r.total) }));
}

// ---------- accounts ----------

type AccountRow = { id: string; name: string; starting_balance: number; is_default: number; sort_order: number; created_at: string };
const toAccount = (r: AccountRow): Account => ({ id: r.id, name: r.name, startingBalance: r.starting_balance, isDefault: r.is_default === 1, sortOrder: r.sort_order, createdAt: r.created_at });
type MoveRow = { id: string; from_account: string; to_account: string; amount: number; occurred_at: string; note: string | null; created_at: string };
const toMove = (r: MoveRow): AccountMove => ({ id: r.id, fromAccountId: r.from_account, toAccountId: r.to_account, amount: r.amount, occurredAt: r.occurred_at, note: r.note, createdAt: r.created_at });

export async function allAccounts(db: DB): Promise<Account[]> {
  return (await db.getAllAsync<AccountRow>('SELECT * FROM accounts ORDER BY sort_order ASC, created_at ASC')).map(toAccount);
}

/** Saves an account. Making it the default takes the flag from every other account in the same step. */
export async function upsertAccount(db: DB, a: Account): Promise<void> {
  await db.withTransactionAsync(async () => {
    if (a.isDefault) await db.runAsync('UPDATE accounts SET is_default = 0 WHERE id <> ?', [a.id]);
    await db.runAsync(
      `INSERT INTO accounts (id, name, starting_balance, is_default, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, starting_balance = excluded.starting_balance, is_default = excluded.is_default, sort_order = excluded.sort_order`,
      [a.id, a.name, a.startingBalance, a.isDefault ? 1 : 0, a.sortOrder, a.createdAt],
    );
  });
}

/**
 * Removes an account. Its entries and repeating rules stay and simply belong to no account; money moved
 * to or from it goes with it, since a move with one end missing says nothing. If it was the default,
 * the oldest account left becomes the default.
 */
export async function deleteAccount(db: DB, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE transactions SET account_id = NULL WHERE account_id = ?', [id]);
    await db.runAsync('UPDATE recurring_rules SET account_id = NULL WHERE account_id = ?', [id]);
    await db.runAsync('DELETE FROM account_moves WHERE from_account = ? OR to_account = ?', [id, id]);
    await db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
    const left = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM accounts WHERE is_default = 1');
    if ((left?.n ?? 0) === 0) await db.runAsync('UPDATE accounts SET is_default = 1 WHERE id = (SELECT id FROM accounts ORDER BY sort_order ASC, created_at ASC LIMIT 1)');
  });
}

export async function allAccountMoves(db: DB): Promise<AccountMove[]> {
  return (await db.getAllAsync<MoveRow>('SELECT * FROM account_moves ORDER BY occurred_at DESC, created_at DESC')).map(toMove);
}

export async function insertAccountMove(db: DB, m: AccountMove): Promise<void> {
  await db.runAsync('INSERT INTO account_moves (id, from_account, to_account, amount, occurred_at, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [m.id, m.fromAccountId, m.toAccountId, m.amount, m.occurredAt, m.note, m.createdAt]);
}

export async function deleteAccountMove(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM account_moves WHERE id = ?', [id]);
}

/** What came in and went out of each account, over every entry that belongs to one. */
export async function accountTotals(db: DB): Promise<{ accountId: string; type: TxType; total: number }[]> {
  const rows = await db.getAllAsync<{ account_id: string; type: TxType; total: number }>('SELECT account_id, type, SUM(amount) AS total FROM transactions WHERE account_id IS NOT NULL GROUP BY account_id, type');
  return rows.map((r) => ({ accountId: r.account_id, type: r.type, total: cents(r.total) }));
}

// ---------- categories ----------

export async function allCategories(db: DB): Promise<Category[]> {
  const rows = await db.getAllAsync<CatRow>('SELECT * FROM categories ORDER BY sort_order ASC, name ASC');
  return rows.map(toCat);
}

export async function upsertCategory(db: DB, c: Category): Promise<void> {
  await db.runAsync(
    `INSERT INTO categories (id, name, icon, kind, monthly_limit, is_default, archived, sort_order, rollover, rollover_since, tier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, icon = excluded.icon, kind = excluded.kind, monthly_limit = excluded.monthly_limit, is_default = excluded.is_default, archived = excluded.archived, sort_order = excluded.sort_order, rollover = excluded.rollover, rollover_since = excluded.rollover_since, tier = excluded.tier`,
    [c.id, c.name, c.icon, c.kind, c.monthlyLimit, c.isDefault ? 1 : 0, c.archived ? 1 : 0, c.sortOrder, c.rollover ?? 'reset', c.rolloverSince ?? null, c.tier ?? null],
  );
}

export async function deleteCategory(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
}

export async function countTransactionsInCategory(db: DB, id: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM transactions WHERE category_id = ?', [id]);
  return row?.n ?? 0;
}

// ---------- recurring rules ----------

export async function allRules(db: DB): Promise<RecurringRule[]> {
  const rows = await db.getAllAsync<RuleRow>('SELECT * FROM recurring_rules ORDER BY next_occurrence ASC');
  return rows.map(toRule);
}

export async function upsertRule(db: DB, r: RecurringRule): Promise<void> {
  await db.runAsync(
    `INSERT INTO recurring_rules (id, amount, type, category_id, frequency, next_occurrence, note, active, anchor_day, account_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET amount = excluded.amount, type = excluded.type, category_id = excluded.category_id, frequency = excluded.frequency, next_occurrence = excluded.next_occurrence, note = excluded.note, active = excluded.active, anchor_day = excluded.anchor_day, account_id = excluded.account_id`,
    [r.id, r.amount, r.type, r.categoryId, r.frequency, r.nextOccurrence, r.note, r.active ? 1 : 0, r.anchorDay ?? null, r.accountId ?? null],
  );
}

export async function deleteRule(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM recurring_rules WHERE id = ?', [id]);
}

// ---------- goals ----------

export async function allGoals(db: DB): Promise<Goal[]> {
  const rows = await db.getAllAsync<GoalRow>('SELECT * FROM goals ORDER BY completed ASC, created_at DESC');
  return rows.map(toGoal);
}

export async function upsertGoal(db: DB, g: Goal): Promise<void> {
  await db.runAsync(
    // A new goal remembers what it started with; later saves never change that.
    `INSERT INTO goals (id, name, kind, target_amount, current_amount, target_date, created_at, completed, starting_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, kind = excluded.kind, target_amount = excluded.target_amount, current_amount = excluded.current_amount, target_date = excluded.target_date, completed = excluded.completed`,
    [g.id, g.name, g.kind ?? 'saving', g.targetAmount, g.currentAmount, g.targetDate, g.createdAt, g.completed ? 1 : 0, g.startingAmount ?? g.currentAmount],
  );
}

export async function deleteGoal(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM goals WHERE id = ?', [id]);
}

// ---------- reminders ----------

type ReminderRow = { id: string; text: string; due_at: string; repeat: string; notification_id: string | null; created_at: string };
const REPEATS: ReminderRepeat[] = ['none', 'daily', 'weekly', 'monthly'];
const toReminder = (r: ReminderRow): Reminder => ({
  id: r.id, text: r.text, date: r.due_at.slice(0, 10), time: r.due_at.slice(11, 16) || '09:00',
  repeat: (REPEATS as string[]).includes(r.repeat) ? (r.repeat as ReminderRepeat) : 'none', notificationId: r.notification_id, createdAt: r.created_at,
});

export async function allReminders(db: DB): Promise<Reminder[]> {
  const rows = await db.getAllAsync<ReminderRow>('SELECT * FROM reminders ORDER BY due_at ASC');
  return rows.map(toReminder);
}

export async function upsertReminder(db: DB, r: Reminder): Promise<void> {
  await db.runAsync(
    `INSERT INTO reminders (id, text, due_at, repeat, notification_id, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET text = excluded.text, due_at = excluded.due_at, repeat = excluded.repeat, notification_id = excluded.notification_id`,
    [r.id, r.text, `${r.date}T${r.time}`, r.repeat, r.notificationId, r.createdAt],
  );
}

export async function deleteReminder(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM reminders WHERE id = ?', [id]);
}

// ---------- settings ----------

export async function getSettings(db: DB): Promise<Settings> {
  const row = await db.getFirstAsync<SettingsRow>('SELECT * FROM settings WHERE id = 1');
  if (!row) throw new Error('settings row missing');
  return toSettings(row);
}

export async function saveSettings(db: DB, s: Settings): Promise<void> {
  await db.runAsync(
    `UPDATE settings SET currency = ?, theme = ?, last_backup_at = ?, starting_balance = ?, onboarding_done = ?, reminder_enabled = ?, reminder_hour = ?, smart_parse_enabled = ?, language = ?, app_lock = ?, answer_mode = ?, budget_period = ?, overall_limit = ?, voice = ?, attitude = ?, voice_gender = ?, accent = ? WHERE id = 1`,
    [s.currency, s.theme, s.lastBackupAt, s.startingBalance, s.onboardingDone ? 1 : 0, s.reminderEnabled ? 1 : 0, s.reminderHour, s.smartParseEnabled ? 1 : 0, s.language ?? 'system', s.appLockEnabled ? 1 : 0, s.answerMode ?? 'auto', s.budgetPeriod === 'pay' ? 'pay' : 'month', s.overallLimit ?? null, toVoice(s.voice), toAttitude(s.attitude), s.voiceGender === 'male' ? 'male' : 'female', toAccent(s.accent)],
  );
}

// ---------- learned keywords ----------

export async function allKeywords(db: DB): Promise<KeywordMapping[]> {
  return db.getAllAsync<KeywordMapping>('SELECT word, category_id AS categoryId FROM keyword_mappings');
}

export async function upsertKeyword(db: DB, word: string, categoryId: string): Promise<void> {
  await db.runAsync('INSERT INTO keyword_mappings (word, category_id) VALUES (?, ?) ON CONFLICT(word) DO UPDATE SET category_id = excluded.category_id', [word, categoryId]);
}

export async function deleteKeyword(db: DB, word: string): Promise<void> {
  await db.runAsync('DELETE FROM keyword_mappings WHERE word = ?', [word]);
}

// ---------- small app state (not user data, not backed up) ----------

export async function getAppState(db: DB, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_state WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setAppState(db: DB, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
}

// ---------- backup / restore ----------

/** Adds the rows a merge picked (`mergeBackup`), leaving everything already here untouched. */
export async function addData(
  db: DB,
  data: { categories: Category[]; transactions: Transaction[]; recurringRules: RecurringRule[]; goals: Goal[]; keywords: KeywordMapping[]; reminders: Reminder[]; debts: Debt[]; imports: ImportRecord[]; carryovers: CarryDecision[]; accounts?: Account[]; accountMoves?: AccountMove[] },
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const a of data.accounts ?? []) {
      await db.runAsync('INSERT OR IGNORE INTO accounts (id, name, starting_balance, is_default, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)', [a.id, a.name, a.startingBalance, a.isDefault ? 1 : 0, a.sortOrder, a.createdAt]);
    }
    for (const m of data.accountMoves ?? []) {
      await db.runAsync('INSERT OR IGNORE INTO account_moves (id, from_account, to_account, amount, occurred_at, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [m.id, m.fromAccountId, m.toAccountId, m.amount, m.occurredAt, m.note, m.createdAt]);
    }
    for (const c of data.categories) {
      await db.runAsync('INSERT OR IGNORE INTO categories (id, name, icon, kind, monthly_limit, is_default, archived, sort_order, rollover, rollover_since, tier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [c.id, c.name, c.icon, c.kind, c.monthlyLimit, c.isDefault ? 1 : 0, c.archived ? 1 : 0, c.sortOrder, c.rollover ?? 'reset', c.rolloverSince ?? null, c.tier ?? null]);
    }
    for (const d of data.carryovers) await db.runAsync('INSERT OR IGNORE INTO carryovers (category_id, period, amount) VALUES (?, ?, ?)', [d.categoryId, d.period, d.amount]);
    for (const r of data.recurringRules) {
      await db.runAsync('INSERT OR IGNORE INTO recurring_rules (id, amount, type, category_id, frequency, next_occurrence, note, active, anchor_day, account_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [r.id, r.amount, r.type, r.categoryId, r.frequency, r.nextOccurrence, r.note, r.active ? 1 : 0, r.anchorDay ?? null, r.accountId ?? null]);
    }
    for (const r of data.imports) {
      await db.runAsync('INSERT OR IGNORE INTO imports (id, kind, file_name, period_start, period_end, count, imported_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [r.id, r.kind, r.fileName, r.periodStart, r.periodEnd, r.count, r.importedAt]);
    }
    for (const t of data.transactions) {
      await db.runAsync('INSERT OR IGNORE INTO transactions (id, amount, type, category_id, note, raw_input, occurred_at, created_at, is_recurring_instance, recurring_rule_id, fingerprint, import_id, goal_id, account_id, orig_amount, orig_currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [t.id, t.amount, t.type, t.categoryId, t.note, t.rawInput, t.occurredAt, t.createdAt, t.isRecurringInstance ? 1 : 0, t.recurringRuleId, t.fingerprint ?? null, t.importId ?? null, t.goalId ?? null, t.accountId ?? null, ...origOf(t)]);
    }
    for (const g of data.goals) {
      await db.runAsync('INSERT OR IGNORE INTO goals (id, name, kind, target_amount, current_amount, target_date, created_at, completed, starting_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [g.id, g.name, g.kind === 'debt' ? 'debt' : 'saving', g.targetAmount, g.currentAmount, g.targetDate, g.createdAt, g.completed ? 1 : 0, g.startingAmount ?? null]);
    }
    for (const k of data.keywords) await db.runAsync('INSERT OR IGNORE INTO keyword_mappings (word, category_id) VALUES (?, ?)', [k.word, k.categoryId]);
    for (const r of data.reminders) {
      await db.runAsync('INSERT OR IGNORE INTO reminders (id, text, due_at, repeat, notification_id, created_at) VALUES (?, ?, ?, ?, NULL, ?)', [r.id, r.text, `${r.date}T${r.time}`, r.repeat, r.createdAt]);
    }
    for (const d of data.debts) {
      await db.runAsync('INSERT OR IGNORE INTO debts (id, creditor, type, balance, monthly_payment, credit_limit, apr, source, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [d.id, d.creditor, d.type, d.balance, d.monthlyPayment, d.creditLimit, d.apr, d.source, d.updatedAt]);
    }
  });
}

export async function replaceAllData(
  db: DB,
  data: { settings: Settings; categories: Category[]; transactions: Transaction[]; recurringRules: RecurringRule[]; goals: Goal[]; keywords: KeywordMapping[]; reminders?: Reminder[]; debts?: Debt[]; imports?: ImportRecord[]; carryovers?: CarryDecision[]; accounts?: Account[]; accountMoves?: AccountMove[] },
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM transactions; DELETE FROM recurring_rules; DELETE FROM goals; DELETE FROM keyword_mappings; DELETE FROM categories; DELETE FROM reminders; DELETE FROM imports; DELETE FROM debts; DELETE FROM carryovers; DELETE FROM accounts; DELETE FROM account_moves;');
    for (const a of data.accounts ?? []) {
      await db.runAsync('INSERT OR IGNORE INTO accounts (id, name, starting_balance, is_default, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)', [a.id, a.name, a.startingBalance, a.isDefault ? 1 : 0, a.sortOrder, a.createdAt]);
    }
    for (const m of data.accountMoves ?? []) {
      await db.runAsync('INSERT OR IGNORE INTO account_moves (id, from_account, to_account, amount, occurred_at, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [m.id, m.fromAccountId, m.toAccountId, m.amount, m.occurredAt, m.note, m.createdAt]);
    }
    for (const c of data.categories) {
      await db.runAsync('INSERT INTO categories (id, name, icon, kind, monthly_limit, is_default, archived, sort_order, rollover, rollover_since, tier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [c.id, c.name, c.icon, c.kind, c.monthlyLimit, c.isDefault ? 1 : 0, c.archived ? 1 : 0, c.sortOrder, c.rollover ?? 'reset', c.rolloverSince ?? null, c.tier ?? null]);
    }
    for (const d of data.carryovers ?? []) {
      await db.runAsync('INSERT OR REPLACE INTO carryovers (category_id, period, amount) VALUES (?, ?, ?)', [d.categoryId, d.period, d.amount]);
    }
    for (const r of data.recurringRules) {
      await db.runAsync('INSERT INTO recurring_rules (id, amount, type, category_id, frequency, next_occurrence, note, active, anchor_day, account_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [r.id, r.amount, r.type, r.categoryId, r.frequency, r.nextOccurrence, r.note, r.active ? 1 : 0, r.anchorDay ?? null, r.accountId ?? null]);
    }
    for (const r of data.imports ?? []) {
      await db.runAsync('INSERT INTO imports (id, kind, file_name, period_start, period_end, count, imported_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [r.id, r.kind, r.fileName, r.periodStart, r.periodEnd, r.count, r.importedAt]);
    }
    for (const t of data.transactions) {
      await db.runAsync('INSERT INTO transactions (id, amount, type, category_id, note, raw_input, occurred_at, created_at, is_recurring_instance, recurring_rule_id, fingerprint, import_id, goal_id, account_id, orig_amount, orig_currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [t.id, t.amount, t.type, t.categoryId, t.note, t.rawInput, t.occurredAt, t.createdAt, t.isRecurringInstance ? 1 : 0, t.recurringRuleId, t.fingerprint ?? null, t.importId ?? null, t.goalId ?? null, t.accountId ?? null, ...origOf(t)]);
    }
    for (const g of data.goals) {
      await db.runAsync('INSERT INTO goals (id, name, kind, target_amount, current_amount, target_date, created_at, completed, starting_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [g.id, g.name, g.kind === 'debt' ? 'debt' : 'saving', g.targetAmount, g.currentAmount, g.targetDate, g.createdAt, g.completed ? 1 : 0, g.startingAmount ?? null]);
    }
    for (const k of data.keywords) {
      await db.runAsync('INSERT OR IGNORE INTO keyword_mappings (word, category_id) VALUES (?, ?)', [k.word, k.categoryId]);
    }
    for (const r of data.reminders ?? []) {
      // Notification ids are never restored: the store re-arms every reminder afterwards.
      await db.runAsync('INSERT INTO reminders (id, text, due_at, repeat, notification_id, created_at) VALUES (?, ?, ?, ?, NULL, ?)',
        [r.id, r.text, `${r.date}T${r.time}`, r.repeat, r.createdAt]);
    }
    for (const d of data.debts ?? []) {
      await db.runAsync('INSERT INTO debts (id, creditor, type, balance, monthly_payment, credit_limit, apr, source, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [d.id, d.creditor, d.type, d.balance, d.monthlyPayment, d.creditLimit, d.apr, d.source, d.updatedAt]);
    }
    const s = data.settings;
    await db.runAsync(
      'UPDATE settings SET currency = ?, theme = ?, last_backup_at = ?, starting_balance = ?, onboarding_done = 1, reminder_enabled = ?, reminder_hour = ?, smart_parse_enabled = ?, language = ?, app_lock = ?, answer_mode = ?, budget_period = ?, overall_limit = ?, voice = ?, attitude = ?, voice_gender = ?, accent = ? WHERE id = 1',
      [s.currency, s.theme, s.lastBackupAt, s.startingBalance, s.reminderEnabled ? 1 : 0, s.reminderHour, s.smartParseEnabled ? 1 : 0, s.language ?? 'system', s.appLockEnabled ? 1 : 0, s.answerMode ?? 'auto', s.budgetPeriod === 'pay' ? 'pay' : 'month', s.overallLimit ?? null, toVoice(s.voice), toAttitude(s.attitude), s.voiceGender === 'male' ? 'male' : 'female', toAccent(s.accent)],
    );
  });
}
