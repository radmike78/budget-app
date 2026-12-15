/**
 * Adds a backup to what is already on the phone instead of replacing it: the first step toward a second
 * device or a partner's phone, and a restore that can never lose what was entered since the file was made.
 * Pure: it works out what is new and hands back only that; `addData` writes it.
 *
 * Rules: a row whose id is already here is left alone (the phone's copy wins). A category with the same
 * name and kind as one already here is the same category, and everything that pointed at it is pointed at
 * the one here. An entry whose fingerprint is already here (the same statement line imported on both
 * phones) is not added twice. The settings are never touched. An account with the same name as one here is
 * the same account; an account that comes in new never takes the default from the phone's own.
 */
import { MAX_ACCOUNTS } from './accounts';
import type { Account, AccountMove, CarryDecision, Category, Debt, Goal, ImportRecord, KeywordMapping, RecurringRule, Reminder, Transaction } from '@/types';

export interface MergeSource {
  categories: Category[];
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  goals: Goal[];
  keywords: KeywordMapping[];
  reminders: Reminder[];
  debts: Debt[];
  imports: ImportRecord[];
  carryovers: CarryDecision[];
  /** Missing in files, and on phones, from before accounts existed. */
  accounts?: Account[];
  accountMoves?: AccountMove[];
}

export interface MergePlan extends MergeSource {
  accounts: Account[];
  accountMoves: AccountMove[];
  /** Incoming category id → the id it becomes on this phone (only where they differ). */
  categoryMap: Record<string, string>;
  /** Entries left out because they were already here, by id or by fingerprint. */
  skippedTransactions: number;
}

const nameKey = (c: Category) => `${c.kind}|${c.name.toLowerCase().replace(/\s+/g, ' ').trim()}`;

export function mergeBackup(here: MergeSource, incoming: MergeSource): MergePlan {
  const categoryMap: Record<string, string> = {};
  const hereIds = new Set(here.categories.map((c) => c.id));
  const hereByName = new Map<string, Category>();
  for (const c of here.categories) if (!c.archived) hereByName.set(nameKey(c), c);
  let sortOrder = here.categories.reduce((m, c) => Math.max(m, c.sortOrder), 0);
  const categories: Category[] = [];
  for (const c of incoming.categories) {
    if (hereIds.has(c.id)) continue;
    const same = hereByName.get(nameKey(c));
    if (same) { categoryMap[c.id] = same.id; continue; }
    sortOrder += 1;
    categories.push({ ...c, sortOrder });
    hereIds.add(c.id);
    hereByName.set(nameKey(c), c);
  }
  const cat = (id: string | null): string | null => (id == null ? null : hereIds.has(categoryMap[id] ?? id) ? (categoryMap[id] ?? id) : null);

  // Accounts: the same id or the same name is the same account; the rest come in, up to the cap.
  const hereAccounts = here.accounts ?? [];
  const accountMap: Record<string, string> = {};
  const accountIds = new Set(hereAccounts.map((a) => a.id));
  const accountKey = (a: Account) => a.name.toLowerCase().replace(/\s+/g, ' ').trim();
  const accountByName = new Map(hereAccounts.map((a) => [accountKey(a), a.id]));
  let accountOrder = hereAccounts.reduce((m, a) => Math.max(m, a.sortOrder), 0);
  const accounts: Account[] = [];
  for (const a of incoming.accounts ?? []) {
    if (accountIds.has(a.id)) continue;
    const same = accountByName.get(accountKey(a));
    if (same) { accountMap[a.id] = same; continue; }
    if (accountIds.size >= MAX_ACCOUNTS) continue;
    accountOrder += 1;
    // The phone keeps its own default; with no account here yet, the file's default stays the default.
    accounts.push({ ...a, sortOrder: accountOrder, isDefault: hereAccounts.length === 0 && a.isDefault && !accounts.some((x) => x.isDefault) });
    accountIds.add(a.id);
    accountByName.set(accountKey(a), a.id);
  }
  if (hereAccounts.length === 0 && accounts.length > 0 && !accounts.some((a) => a.isDefault)) accounts[0].isDefault = true;
  const acct = (id: string | null | undefined): string | null => (id == null ? null : accountIds.has(accountMap[id] ?? id) ? (accountMap[id] ?? id) : null);
  const moveIds = new Set((here.accountMoves ?? []).map((m) => m.id));
  const accountMoves: AccountMove[] = [];
  for (const m of incoming.accountMoves ?? []) {
    if (moveIds.has(m.id)) continue;
    const from = acct(m.fromAccountId);
    const to = acct(m.toAccountId);
    if (!from || !to || from === to) continue;
    moveIds.add(m.id);
    accountMoves.push({ ...m, fromAccountId: from, toAccountId: to });
  }

  const ruleIds = new Set(here.recurringRules.map((r) => r.id));
  const recurringRules = incoming.recurringRules.filter((r) => !ruleIds.has(r.id)).map((r) => ({ ...r, categoryId: cat(r.categoryId), accountId: acct(r.accountId) }));
  for (const r of recurringRules) ruleIds.add(r.id);

  const goalIds = new Set(here.goals.map((g) => g.id));
  const goals = incoming.goals.filter((g) => !goalIds.has(g.id));
  const addedGoals = new Set(goals.map((g) => g.id));
  for (const g of goals) goalIds.add(g.id);
  // A transfer keeps its goal only when that goal came in with it, or the goal here is plainly the same one
  // (same id, name and kind); a file must never move a goal of this phone that happens to share an id.
  const hereGoal = new Map(here.goals.map((g) => [g.id, g]));
  const fileGoal = new Map(incoming.goals.map((g) => [g.id, g]));
  const goalLinkOk = (id: string) => addedGoals.has(id) || (hereGoal.has(id) && fileGoal.has(id) && hereGoal.get(id)!.kind === fileGoal.get(id)!.kind && hereGoal.get(id)!.name.trim().toLowerCase() === fileGoal.get(id)!.name.trim().toLowerCase());

  const importIds = new Set(here.imports.map((i) => i.id));
  const imports = incoming.imports.filter((i) => !importIds.has(i.id));
  for (const i of imports) importIds.add(i.id);

  const txIds = new Set(here.transactions.map((t) => t.id));
  const fingerprints = new Set(here.transactions.map((t) => t.fingerprint).filter((f): f is string => !!f));
  // Each phone logs a repeating rule's instances with its own ids: the same rule on the same day is the same entry.
  const instances = new Set(here.transactions.filter((t) => t.isRecurringInstance && t.recurringRuleId).map((t) => `${t.recurringRuleId}|${t.occurredAt}`));
  const transactions: Transaction[] = [];
  let skippedTransactions = 0;
  for (const t of incoming.transactions) {
    const instanceKey = t.isRecurringInstance && t.recurringRuleId ? `${t.recurringRuleId}|${t.occurredAt}` : null;
    if (txIds.has(t.id) || (t.fingerprint && fingerprints.has(t.fingerprint)) || (instanceKey && instances.has(instanceKey))) { skippedTransactions += 1; continue; }
    txIds.add(t.id);
    if (t.fingerprint) fingerprints.add(t.fingerprint);
    if (instanceKey) instances.add(instanceKey);
    transactions.push({
      ...t,
      categoryId: cat(t.categoryId),
      recurringRuleId: t.recurringRuleId && ruleIds.has(t.recurringRuleId) ? t.recurringRuleId : null,
      isRecurringInstance: !!(t.recurringRuleId && ruleIds.has(t.recurringRuleId)) && t.isRecurringInstance,
      importId: t.importId && importIds.has(t.importId) ? t.importId : null,
      goalId: t.goalId && goalLinkOk(t.goalId) ? t.goalId : null,
      accountId: acct(t.accountId),
    });
  }

  const words = new Set(here.keywords.map((k) => k.word));
  const keywords = incoming.keywords.filter((k) => !words.has(k.word)).map((k) => ({ ...k, categoryId: cat(k.categoryId) })).filter((k): k is KeywordMapping => !!k.categoryId);

  const reminderIds = new Set(here.reminders.map((r) => r.id));
  const reminders = incoming.reminders.filter((r) => !reminderIds.has(r.id)).map((r) => ({ ...r, notificationId: null }));

  const debtIds = new Set(here.debts.map((d) => d.id));
  const debts = incoming.debts.filter((d) => !debtIds.has(d.id));

  const carryKeys = new Set(here.carryovers.map((c) => `${c.categoryId}|${c.period}`));
  const carryovers: CarryDecision[] = [];
  for (const c of incoming.carryovers) {
    const id = cat(c.categoryId);
    if (!id || carryKeys.has(`${id}|${c.period}`)) continue;
    carryKeys.add(`${id}|${c.period}`);
    carryovers.push({ ...c, categoryId: id });
  }

  return { categories, transactions, recurringRules, goals, keywords, reminders, debts, imports, carryovers, accounts, accountMoves, categoryMap, skippedTransactions };
}
