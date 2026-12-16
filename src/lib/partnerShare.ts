/**
 * Sharing entries with someone else who uses the app: a file one person sends and the other adds. Pure.
 *
 * A share file is a backup file that carries only entries and the categories they use, marked so the
 * receiving phone only ever adds it and never offers to replace what is there. Goals, repeating entries,
 * reminders, debts, accounts, learned words and the sender's settings stay on the sender's phone, and an
 * entry loses its links to them, so adding a partner's entries can never move a goal, start a repeating
 * entry or change an account's balance on the other phone. The same file added twice adds nothing the
 * second time (`mergeBackup` skips entries already there), so sending again later is safe.
 */
import { buildBackup, type BackupPayload } from './export';
import type { Category, Settings, Transaction } from '@/types';

export interface ShareFile extends BackupPayload {
  /** What makes a backup file a share file. Read from the raw file before it is validated. */
  shared: true;
}

export function buildShareFile(data: { settings: Settings; categories: Category[]; transactions: Transaction[] }, exportedAt: string, opts: { since: string | null }): ShareFile {
  const transactions = data.transactions
    .filter((t) => !opts.since || t.occurredAt >= opts.since)
    .map((t) => ({ ...t, rawInput: null, recurringRuleId: null, importId: null, goalId: null, accountId: null }));
  const used = new Set(transactions.map((t) => t.categoryId));
  const categories = data.categories.filter((c) => used.has(c.id)).map((c) => ({ ...c, monthlyLimit: null, rollover: 'reset' as const, rolloverSince: null }));
  // The currency travels so the other phone can refuse a file in different money; nothing else of the settings is personal here.
  const settings: Settings = { ...data.settings, startingBalance: null, overallLimit: null, lastBackupAt: null };
  return { ...buildBackup({ settings, categories, transactions, recurringRules: [], goals: [], keywords: [] }, exportedAt), shared: true };
}

/**
 * What the receiving phone takes from a share file once it has been validated: entries and categories, with
 * every link cut again. A file that calls itself a share but carries goals, repeating entries or accounts
 * brings none of them in.
 */
export function shareContents<T extends { categories: Category[]; transactions: Transaction[] }>(data: T): T {
  return {
    ...data,
    transactions: data.transactions.map((t) => ({ ...t, rawInput: null, recurringRuleId: null, isRecurringInstance: false, importId: null, goalId: null, accountId: null })),
    recurringRules: [], goals: [], keywords: [], reminders: [], debts: [], imports: [], carryovers: [], accounts: [], accountMoves: [],
  };
}

/** Whether a file, as read and before validation, says it is a share file. */
export function isShareFile(raw: unknown): boolean {
  return !!raw && typeof raw === 'object' && (raw as { shared?: unknown }).shared === true;
}
