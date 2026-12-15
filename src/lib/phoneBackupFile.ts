/**
 * The automatic backup's file, on the phone. Android only: it lives in the one directory the backup rules let
 * Android carry (`plugins/withBackupRules.js`). Everywhere else these do nothing and answer "no file".
 */
import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { MAX_BACKUP_BYTES } from './validate';
import { PHONE_BACKUP_DIR, PHONE_BACKUP_FILE } from './phoneBackup';

export const phoneBackupSupported = Platform.OS === 'android';

const dir = () => new Directory(Paths.document, PHONE_BACKUP_DIR);
const file = () => new File(dir(), PHONE_BACKUP_FILE);
const partial = () => new File(dir(), `${PHONE_BACKUP_FILE}.part`);

/** Writes the copy whole: to a second file first, which then takes the name, so a crash never leaves half a copy. */
export async function writePhoneBackupFile(text: string): Promise<void> {
  if (!phoneBackupSupported) return;
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  const part = partial();
  if (part.exists) part.delete();
  part.write(text);
  const target = file();
  if (target.exists) target.delete();
  part.moveSync(target);
}

/** The copy's text, or null when there is none or it is larger than any backup the app would read. */
export async function readPhoneBackupFile(): Promise<string | null> {
  if (!phoneBackupSupported) return null;
  try {
    // The finished file, else one whose rename never happened (it was written whole before the rename).
    for (const f of [file(), partial()]) {
      if (!f.exists) continue;
      if (f.size > MAX_BACKUP_BYTES) continue;
      return await f.text();
    }
  } catch {
    // unreadable: treated as no copy
  }
  return null;
}

/** Removes the copy and its directory, so the phone's backup has nothing of the app's to carry. */
export async function deletePhoneBackupFile(): Promise<void> {
  if (!phoneBackupSupported) return;
  try {
    const d = dir();
    if (d.exists) d.delete();
  } catch {
    // best effort: an empty or missing directory is the goal
  }
}
