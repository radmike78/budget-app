/**
 * The automatic backup: a copy of everything, kept in the one directory the phone's own backup carries.
 *
 * On Android the app's files are left out of the phone's backup and of a move to a new phone, except this
 * directory (`plugins/withBackupRules.js`): Android saves it to the person's Google account, encrypted with the
 * screen lock, and puts it back when the app is installed again. The copy exists only while the person has the
 * setting on. Pure: what the file holds, when it is rewritten, and when a copy that came back is offered.
 * The file itself is read and written by `src/lib/phoneBackupFile.ts`.
 */
import type { BackupPayload } from './export';
import { MAX_BACKUP_BYTES, validateBackup, type ValidBackupData } from './validate';

/** Under the app's files directory. The backup rules name this path, so the two must agree (a test checks). */
export const PHONE_BACKUP_DIR = 'phone-backup';
export const PHONE_BACKUP_FILE = 'onlybudget-phone-backup.json';
export const PHONE_BACKUP_KIND = 'onlybudget-phone-backup';
/** With nothing changed, the copy is still rewritten this often, so its date says the app was looked at. */
export const REFRESH_AFTER_HOURS = 24;
/** A change is written at most this often while the app is in use; leaving the app always writes. */
export const MIN_MINUTES_BETWEEN_WRITES = 10;

export interface PhoneBackupFile {
  kind: typeof PHONE_BACKUP_KIND;
  version: 1;
  writtenAt: string;
  /** The first day of the free month, so reinstalling does not start another one. */
  trialFirstSeen: string | null;
  backup: BackupPayload;
}

export function wrapPhoneBackup(backup: BackupPayload, writtenAt: string, trialFirstSeen: string | null): PhoneBackupFile {
  return { kind: PHONE_BACKUP_KIND, version: 1, writtenAt, trialFirstSeen: isDay(trialFirstSeen) ? trialFirstSeen : null, backup };
}

export interface PhoneBackupRead {
  writtenAt: string;
  trialFirstSeen: string | null;
  data: ValidBackupData;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function isDay(x: unknown): x is string {
  return typeof x === 'string' && DAY_RE.test(x) && !Number.isNaN(Date.parse(`${x}T12:00:00Z`));
}

/**
 * Reads the file's text. The file came back through the phone's backup, so it is checked like any imported
 * file: size, shape, and every value through `validateBackup`. Anything that does not read answers null.
 */
export function readPhoneBackup(text: string, now: string): PhoneBackupRead | null {
  if (typeof text !== 'string' || !text || text.length > MAX_BACKUP_BYTES) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const o = parsed as Record<string, unknown>;
  if (o.kind !== PHONE_BACKUP_KIND || o.version !== 1) return null;
  const at = typeof o.writtenAt === 'string' ? Date.parse(o.writtenAt) : NaN;
  if (Number.isNaN(at)) return null;
  let data: ValidBackupData;
  try { data = validateBackup(o.backup, now); } catch { return null; }
  // A date from a clock that was ahead is shown as now, never as a day that has not come.
  const writtenAt = new Date(Math.min(at, Date.parse(now) || at)).toISOString();
  // A first day that has not come yet is a clock that was wrong: it is not carried.
  const trialFirstSeen = isDay(o.trialFirstSeen) && o.trialFirstSeen <= now.slice(0, 10) ? o.trialFirstSeen : null;
  return { writtenAt, trialFirstSeen, data };
}

export interface WriteInput {
  enabled: boolean;
  /** When the copy was last written, or null. */
  lastWrittenAt: string | null;
  /** Whether anything was saved, changed or removed since then. */
  changed: boolean;
  /** The app is going to the background: a change is written now, however recent the last copy. */
  leaving: boolean;
  now: string;
}

export function shouldWritePhoneBackup({ enabled, lastWrittenAt, changed, leaving, now }: WriteInput): boolean {
  if (!enabled) return false;
  const last = lastWrittenAt ? Date.parse(lastWrittenAt) : NaN;
  if (Number.isNaN(last)) return true;
  const minutes = (Date.parse(now) - last) / 60_000;
  // A clock set back makes the last copy look like the future: write, so the date is right again.
  if (minutes < 0) return true;
  if (changed) return leaving || minutes >= MIN_MINUTES_BETWEEN_WRITES;
  return minutes >= REFRESH_AFTER_HOURS * 60;
}

export interface OfferInput {
  /** A readable copy is on the phone. */
  found: boolean;
  /** The setting is on: the file is this phone's own copy, not one that came back. */
  enabled: boolean;
  /** Entries and goals on the phone now. */
  entries: number;
  goals: number;
  /** The person already said "start fresh". */
  dismissed: boolean;
}

/** A copy that came back is offered once, on a phone with nothing on it yet. */
export function offersPhoneRestore({ found, enabled, entries, goals, dismissed }: OfferInput): boolean {
  return found && !enabled && !dismissed && entries === 0 && goals === 0;
}
