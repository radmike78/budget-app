/**
 * The web build has no phone backup: these answer "not supported" and "no file".
 *
 * One exception, for checking the screens in a browser: a build made with EXPO_PUBLIC_PREVIEW_PHONE_BACKUP=1
 * keeps the file in the page's own storage, so turning the setting on, the copy coming back and the offer on
 * the first page can all be walked through. No release profile sets it (`release.test.ts` checks eas.json).
 */
import { MAX_BACKUP_BYTES } from './validate';
import { PHONE_BACKUP_FILE } from './phoneBackup';

export const phoneBackupSupported = process.env.EXPO_PUBLIC_PREVIEW_PHONE_BACKUP === '1';

const KEY = `preview:${PHONE_BACKUP_FILE}`;

export async function writePhoneBackupFile(text: string): Promise<void> {
  if (!phoneBackupSupported) return;
  window.localStorage.setItem(KEY, text);
}

export async function readPhoneBackupFile(): Promise<string | null> {
  if (!phoneBackupSupported) return null;
  try {
    const text = window.localStorage.getItem(KEY);
    return text && text.length <= MAX_BACKUP_BYTES ? text : null;
  } catch {
    return null;
  }
}

export async function deletePhoneBackupFile(): Promise<void> {
  if (!phoneBackupSupported) return;
  try { window.localStorage.removeItem(KEY); } catch { /* nothing to remove */ }
}
