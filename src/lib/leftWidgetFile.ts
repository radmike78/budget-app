/**
 * The file the Android "what's left" widget reads (`leftWidget.ts` says what is in it). Android only: it sits in
 * the app's own files, in a directory Android's backup never carries (`plugins/withBackupRules.js` names the one
 * directory that travels, and this is not it). Everywhere else these do nothing.
 */
import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { LEFT_WIDGET_DIR, LEFT_WIDGET_FILE } from './leftWidget';

export const leftWidgetSupported = Platform.OS === 'android';

const dir = () => new Directory(Paths.document, LEFT_WIDGET_DIR);
const file = () => new File(dir(), LEFT_WIDGET_FILE);
const partial = () => new File(dir(), `${LEFT_WIDGET_FILE}.part`);

/** Written whole: to a second file first, which then takes the name, so the widget never reads half a file. */
export async function writeLeftWidgetFile(text: string): Promise<void> {
  if (!leftWidgetSupported) return;
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  const part = partial();
  if (part.exists) part.delete();
  part.write(text);
  const target = file();
  if (target.exists) target.delete();
  part.moveSync(target);
}

/** Removes the file but keeps its directory: the native side watches the directory for the next write. */
export async function deleteLeftWidgetFile(): Promise<void> {
  if (!leftWidgetSupported) return;
  try {
    for (const f of [file(), partial()]) if (f.exists) f.delete();
  } catch {
    // best effort: a missing file is the goal
  }
}
