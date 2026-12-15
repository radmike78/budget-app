/**
 * Accounts said in a sentence: "lunch 12 with cash", "45 from checking", "ランチ1200円を現金で".
 * Pure. An account's name is the person's own words, so it is found with a plain search
 * (`findAccountInText`) and only the words around it are matched by a pattern from the pack.
 */
import { findAccountInText } from '@/lib/accounts';

export interface AccountPack {
  /** Words just before the name that say the money came out of it ("with", "from my", "paid with the"). Must end the text before the name; removed with it. */
  lead?: RegExp;
  /**
   * Words before the name that often introduce an account but not always ("in cash", yet also "put 50 in savings").
   * The account counts only when taking the name out changes nothing else about the entry.
   */
  loose?: RegExp;
  /** Words before the name that say money went into it ("to", "into"): the account counts only for money in. */
  toward?: RegExp;
  /** A word after the name that belongs to it ("card", "account", "カード"). Must start the text after the name; removed with it, never enough on its own. */
  noun?: RegExp;
  /** A particle after the name that says the same as a lead ("現金で", "현금으로", "现金支付"). Must start the text after the name; removed with it. */
  particle?: RegExp;
  /** A particle after the name that says the same as `toward` ("貯金に", "통장에"). */
  towardParticle?: RegExp;
  /** A particle left dangling before the name once it is gone ("ランチを現金で": "を"). Removed, never enough on its own. */
  joiner?: RegExp;
  /** "balance", "saldo", "残高": with an account named, its balance; with none, every account added up. */
  balance: RegExp;
  /** "how much is in", "what's in my": a balance question only when an account is named. */
  holds?: RegExp;
}

export interface NamedAccount { id: string; name: string }

/** An amount just before the name ("lunch 12 cash"): the name then needs no word to introduce it. */
const AFTER_AMOUNT = /(?:\d|[$€£¥₩]|円|원|元|块|塊|euros?|dollars?|bucks|pesos?|pounds?|d[oó]lares|libras?|dollari|sterline|dollar)\s*$/i;
const HAS_WORD = /[\p{L}\p{N}]/u;

/** How the sentence introduced the account: plainly, loosely (the caller checks nothing else changed), or as where money went. */
export type AccountSaidHow = 'lead' | 'loose' | 'toward';

/**
 * Takes a named account out of a sentence. The name counts only when the words say so: a lead before it,
 * a particle after it, or the name closing a sentence right after the amount. Otherwise the sentence is
 * left alone ("visa fee 20" is a fee, not an account). Answers the rest of the sentence and the account.
 */
export function accountSaid(raw: string, accounts: NamedAccount[], rules: AccountPack | undefined, wholeWords: boolean): { rest: string; accountId: string; how: AccountSaidHow } | null {
  // A name is found in the lower-cased text; when lower-casing changes a length the positions would not line up.
  if (!rules || !accounts.length || raw.toLowerCase().length !== raw.length) return null;
  const found = findAccountInText(raw, accounts, wholeWords);
  if (!found) return null;
  let before = raw.slice(0, found.start);
  let after = raw.slice(found.end);
  let how: AccountSaidHow | null = null;
  const cutBefore = (re: RegExp | undefined): boolean => {
    const m = re?.exec(before);
    if (!m || !m[0].trim()) return false;
    before = before.slice(0, m.index);
    return true;
  };
  const cutAfter = (re: RegExp | undefined): boolean => {
    const m = re?.exec(after);
    if (!m || m.index !== 0 || !m[0]) return false;
    after = after.slice(m[0].length);
    return true;
  };
  if (cutBefore(rules.toward)) how = 'toward';
  else if (cutBefore(rules.lead)) how = 'lead';
  else if (cutBefore(rules.loose)) how = 'loose';
  cutAfter(rules.noun);
  if (cutAfter(rules.particle)) { if (how !== 'toward') how = 'lead'; }
  else if (!how && cutAfter(rules.towardParticle)) how = 'toward';
  if (!how) {
    if (HAS_WORD.test(after) || !AFTER_AMOUNT.test(before)) return null;
    how = 'loose';
  }
  cutBefore(rules.joiner);
  const rest = `${before} ${after}`.replace(/\s+/g, ' ').trim();
  if (!HAS_WORD.test(rest)) return null;
  return { rest, accountId: found.account.id, how };
}

/**
 * Whether a sentence asks for a balance. `bare` says the sentence is otherwise nothing more than a plain
 * "what is left" question or no question at all, so "balance" with no account named means every account.
 */
export function balanceAsked(text: string, accounts: NamedAccount[], rules: AccountPack | undefined, wholeWords: boolean, bare: boolean): { accountId: string | null } | null {
  if (!rules || !accounts.length) return null;
  const named = findAccountInText(text, accounts, wholeWords);
  // An amount always makes an entry; a digit inside the account's own name ("Card 2") is not an amount.
  const outside = named ? `${text.slice(0, named.start)} ${text.slice(named.end)}` : text;
  if (/\d/.test(outside)) return null;
  const saysBalance = rules.balance.test(text);
  if (named) return saysBalance || !!rules.holds?.test(text) ? { accountId: named.account.id } : null;
  return saysBalance && bare ? { accountId: null } : null;
}
