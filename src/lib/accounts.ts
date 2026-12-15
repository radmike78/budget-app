/**
 * Accounts: cash, a bank account, a card. Optional, and nothing else in the app depends on them.
 *
 * An account's balance is what was in it when it was added, moved by every entry that belongs to it and by
 * money moved between accounts. Entries logged before any account existed belong to none, so adding an
 * account never rewrites the past: the balance starts from the number the person types. Pure.
 */
import type { Account, AccountMove, TxType } from '@/types';

export const MAX_ACCOUNTS = 20;
export const MAX_ACCOUNT_NAME = 40;
/** Moves kept in a backup file. */
export const MAX_ACCOUNT_MOVES = 5000;

const cents = (n: number) => Math.round(n * 100) / 100;

/** The balance of every account, by id. */
export function accountBalances(accounts: Account[], totals: { accountId: string; type: TxType; total: number }[], moves: AccountMove[]): Record<string, number> {
  const out: Record<string, number> = Object.create(null);
  for (const a of accounts) out[a.id] = cents(a.startingBalance);
  const has = (id: string) => Object.prototype.hasOwnProperty.call(out, id) || id in out;
  for (const t of totals) {
    if (!has(t.accountId) || !Number.isFinite(t.total)) continue;
    out[t.accountId] = cents(out[t.accountId] + (t.type === 'income' ? t.total : -t.total));
  }
  for (const m of moves) {
    if (!Number.isFinite(m.amount) || m.amount <= 0 || m.fromAccountId === m.toAccountId) continue;
    if (has(m.fromAccountId)) out[m.fromAccountId] = cents(out[m.fromAccountId] - m.amount);
    if (has(m.toAccountId)) out[m.toAccountId] = cents(out[m.toAccountId] + m.amount);
  }
  return out;
}

/** Everything in every account, added up. */
export function totalBalance(accounts: Account[], balances: Record<string, number>): number {
  return cents(accounts.reduce((sum, a) => sum + (balances[a.id] ?? 0), 0));
}

/** The account new entries go to: the one marked, else the first. Null with no accounts. */
export function defaultAccount(accounts: Account[]): Account | null {
  return accounts.find((a) => a.isDefault) ?? accounts[0] ?? null;
}

const key = (name: string) => name.toLowerCase().replace(/\s+/g, ' ').trim();

/** Whether another account already has this name (case and spacing aside). */
export function accountNameTaken(accounts: Account[], name: string, exceptId: string | null = null): boolean {
  const k = key(name);
  return !!k && accounts.some((a) => a.id !== exceptId && key(a.name) === k);
}

const WORD_CHAR = /[\p{L}\p{N}]/u;

export interface AccountMatch<A extends { name: string } = Account> {
  account: A;
  /** Where the name sits in the text handed in. */
  start: number;
  end: number;
}

/**
 * Finds an account named in a sentence: its whole name, as whole words (in languages written without
 * spaces, anywhere). The longest name wins, so "Chase savings" is not read as "Chase". The names are the
 * person's own words, so this is a plain search and never a pattern built from them.
 */
export function findAccountInText<A extends { name: string }>(text: string, accounts: A[], wholeWords: boolean): AccountMatch<A> | null {
  const hay = text.toLowerCase();
  let best: AccountMatch<A> | null = null;
  for (const account of accounts) {
    const needle = key(account.name);
    if (!needle || needle.length > hay.length) continue;
    let from = 0;
    while (from <= hay.length - needle.length) {
      const at = hay.indexOf(needle, from);
      if (at < 0) break;
      const end = at + needle.length;
      const before = at > 0 ? hay[at - 1] : '';
      const after = end < hay.length ? hay[end] : '';
      const bounded = !wholeWords || ((!before || !WORD_CHAR.test(before)) && (!after || !WORD_CHAR.test(after)));
      if (bounded) {
        if (!best || needle.length > best.end - best.start) best = { account, start: at, end };
        break;
      }
      from = at + 1;
    }
  }
  return best;
}
