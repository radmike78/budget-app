/**
 * The app ships empty. Sample data exists only in the screenshot tooling under
 * scripts/, and it only ever enters a browser session through the backup
 * restore screen. These checks keep it that way.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_CATEGORIES } from '@/lib/defaultCategories';

const ROOT = path.resolve(__dirname, '..');
function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(rel));
    else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}
const APP_SOURCES = [...sourceFiles('src'), ...sourceFiles('app')];
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('no seeded information in the app', () => {
  it('app code never imports the screenshot or scenario scripts', () => {
    for (const f of APP_SOURCES) expect(read(f)).not.toMatch(/from\s+['"][^'"]*scripts\//);
  });
  it('app code carries none of the scenario markers', () => {
    for (const f of APP_SOURCES) {
      const src = read(f);
      expect(src).not.toMatch(/seed-\d|rule-pay|ui-scenario-shots|lib\/shots/);
    }
  });
  it('the database migrations create tables and default categories only, never entries', () => {
    const db = read('src/db/database.ts');
    const inserts = db.match(/INSERT[^;]*/gi) ?? [];
    for (const ins of inserts) expect(ins).toMatch(/INTO (categories|settings)\b/);
    expect(db).not.toMatch(/INTO (transactions|goals|recurring_rules|reminders|debts|imports|carryovers)\b/i);
  });
  it('default categories have no limits, roll-over or spending baked in', () => {
    for (const c of DEFAULT_CATEGORIES) {
      expect(c.monthlyLimit).toBeNull();
      expect(c.rollover ?? 'reset').toBe('reset');
      expect(c.rolloverSince ?? null).toBeNull();
    }
  });
  it('the shipped build steps do not run the UI tooling', () => {
    const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
    for (const name of ['build:web', 'postinstall', 'android', 'ios', 'start']) {
      expect(pkg.scripts[name]).not.toMatch(/ui-(screenshots|walkthrough|scenario-shots|persona-shots|sweep-shots)|scripts\/lib\/shots/);
    }
  });
});

describe('release switches', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { SMART_ASSIST } = require('@/lib/features') as typeof import('@/lib/features');
  it('1.0 ships with Smart parsing held back, so no network feature is reachable and the privacy forms say nothing is collected', () => {
    expect(SMART_ASSIST).toBe(false);
    // The only call into the assist module, the Settings row and the About section all sit behind the flag.
    expect(read('src/components/useEntryFlow.ts')).toMatch(/if \(SMART_ASSIST && result\.needsReview && settings\?\.smartParseEnabled\)/);
    expect(read('app/(tabs)/settings.tsx')).toMatch(/\{SMART_ASSIST \? <ListItem title=\{t\.smartParse\}/);
    expect(read('app/settings/about.tsx')).toMatch(/\{SMART_ASSIST \? \(\s*<>\s*<SectionTitle>\{t\.smartSection\}/);
    expect(read('app/settings/smart.tsx')).toMatch(/if \(!SMART_ASSIST\) \{/);
    // The listing and the policy match the flag.
    expect(read('store/listing.md')).toMatch(/\*\*Data Not Collected\.\*\*/);
    expect(read('store/listing.md')).toMatch(/collect or share user data\? \*\*No\.\*\*/);
    expect(read('docs/PRIVACY.md')).toMatch(/switched off in the code\s+for this release/);
    expect(read('docs/PRIVACY.md')).not.toMatch(/api\.anthropic\.com/);
  });
  it('the app fetches no code after it is installed: no update server is configured and the update library is not a dependency', () => {
    // Without an update address the native side is built with updates switched off (checked in the release
    // APK: `expo.modules.updates.ENABLED` is false), so what the stores reviewed is what runs.
    const app = JSON.parse(read('app.json')).expo;
    expect(app.updates?.url).toBeUndefined();
    expect(app.updates?.enabled ?? false).toBe(false);
    expect(app.runtimeVersion).toBeUndefined();
    const pkg = JSON.parse(read('package.json'));
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })).not.toContain('expo-updates');
  });
  it('with Smart parsing off, the bundler leaves its model SDK out of the app', () => {
    const metro = read('metro.config.js');
    expect(metro).toContain("moduleName === '@anthropic-ai/sdk'");
    expect(metro).toContain("return { type: 'empty' }");
    // Only the one module that would call the model may import the SDK.
    for (const f of ['src/components/useEntryFlow.ts', 'app/settings/smart.tsx', 'src/store/useAppStore.ts']) expect(read(f)).not.toContain('@anthropic-ai/sdk');
  });
  it('no build profile turns on the browser preview of the phone backup', () => {
    expect(read('eas.json')).not.toContain('EXPO_PUBLIC_PREVIEW_PHONE_BACKUP');
    expect(read('package.json')).not.toContain('EXPO_PUBLIC_PREVIEW_PHONE_BACKUP');
    expect(read('Containerfile')).not.toContain('EXPO_PUBLIC_PREVIEW_PHONE_BACKUP');
  });
  it('the usage strings in assets/locales are scoped to iOS, so Android lint never sees a translation with no default', () => {
    // Expo writes every top-level key of these files into Android's values-b+<lang>/strings.xml as well; the iOS
    // Info.plist keys there have no default value, and the release build's fatal lint check (ExtraTranslation) fails.
    for (const l of ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh']) {
      const json = JSON.parse(read(`assets/locales/${l}.json`)) as Record<string, unknown>;
      expect(Object.keys(json)).toEqual(['ios']);
      const ios = json.ios as Record<string, string>;
      for (const key of ['NSMicrophoneUsageDescription', 'NSSpeechRecognitionUsageDescription', 'NSFaceIDUsageDescription', 'CFBundleDisplayName']) expect(typeof ios[key]).toBe('string');
    }
  });

  it('the locales no longer promise the Smart parsing exception in the About commitments', () => {
    for (const l of ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh']) {
      const src = read(`src/i18n/locales/${l}.ts`);
      const commitments = src.slice(src.indexOf('commitments: ['), src.indexOf('],', src.indexOf('commitments: [')));
      expect(commitments).not.toMatch(/Anthropic/);
    }
  });
});

describe('the free month and the purchase', () => {
  const walkTs = (dir: string): string[] => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walkTs(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));
  it('only the purchase module talks to the store, and the web build is never gated', () => {
    const importers = [...walkTs('src'), ...walkTs('app')].filter((f) => /from 'expo-iap'/.test(read(f)));
    expect(importers).toEqual(['src/lib/purchases.ts']);
    expect(read('src/lib/purchases.web.ts')).toMatch(/unlocked: true/);
  });
  it('erasing everything keeps the trial dates and the unlock', () => {
    expect(read('src/db/database.ts')).toMatch(/DELETE FROM app_state WHERE key NOT IN \('trial\.firstSeen', 'trial\.latestSeen', 'license\.unlocked', 'trial\.noticeSeen', 'backup\.nudgeSeen', 'trial\.profile', 'review\.askedOn'\)/);
  });
  it('after the month only adding is gated: the bar, new goals, new repeating entries, imports and new debts', () => {
    for (const f of ['app/(tabs)/index.tsx', 'app/goal/[id].tsx', 'app/recurring/[id].tsx', 'app/import/index.tsx', 'app/debts/index.tsx']) expect(read(f)).toMatch(/useAdding\(\)/);
    // Editing an entry, history, backups and the budget never ask.
    for (const f of ['app/entry/[id].tsx', 'app/(tabs)/history.tsx', 'app/settings/backup.tsx', 'app/(tabs)/budget.tsx']) expect(read(f)).not.toMatch(/useAdding|TrialEnded/);
  });
  it('the terms are stated before the trial is a day old, and the listing matches', () => {
    expect(read('app/onboarding.tsx')).toMatch(/t\.trialTerms/);
    expect(read('store/listing.md')).toMatch(/Free to install, with a 30-day trial/);
    expect(read('docs/PRIVACY.md')).toMatch(/### 2\. The purchase, through your store/);
  });
});

describe('help topics on the web build', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const LOCALES = Object.fromEntries(['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh'].map((l) => [l, require(`@/i18n/locales/${l}`)[l]])) as Record<string, { s: { helpTopics: [string, string][] } }>;
  it('hide the same three phone-only topics in every language', () => {
    const en = LOCALES.en.s.helpTopics;
    expect(en[16][0]).toBe('Daily reminder');
    expect(en[17][0]).toBe('Locking the app');
    expect(en[19][0]).toBe('The free month and the purchase');
    for (const l of Object.values(LOCALES)) expect(l.s.helpTopics).toHaveLength(en.length);
    expect(read('app/settings/help.tsx')).toMatch(/WEB_HIDDEN_TOPICS = new Set\(\[16, 17, 19, 20\]\)/);
    // The home-screen topic names the app's links by a placeholder, never a literal scheme, in every language.
    expect(en[20][0]).toBe('From the home screen');
    for (const l of Object.values(LOCALES)) {
      expect(l.s.helpTopics[20][1]).toContain('{scheme}://speak');
      expect(l.s.helpTopics[20][1]).not.toMatch(/onlybudget:\/\//i);
    }
    // The talking voices' topic is shown only where the voices have lines.
    expect(en[13][0]).toBe('A voice that talks back');
    expect(read('app/settings/help.tsx')).toMatch(/VOICE_TOPICS = new Set\(\[13\]\)/);
  });
});
