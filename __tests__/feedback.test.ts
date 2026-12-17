/**
 * "Tell us what went wrong": a draft in the person's own mail app. The app sends nothing, and the draft
 * carries nothing from the database.
 */
import fs from 'fs';
import path from 'path';
import { appDetailsLine, feedbackMailto } from '@/lib/feedback';
import { SUPPORT_EMAIL } from '@/lib/links';

const ROOT = path.join(__dirname, '..');
const details = { name: 'OnlyBudget', version: '1.0.0', platform: 'android', osVersion: 35, language: 'es' };

describe('the feedback draft', () => {
  it('is addressed to the support address, with the subject, the prompts and one line about the app', () => {
    const url = feedbackMailto('OnlyBudget feedback', 'What happened:\n\nWhat I expected:', details);
    expect(url.startsWith(`mailto:${SUPPORT_EMAIL}?subject=`)).toBe(true);
    const query = new URLSearchParams(url.slice(url.indexOf('?') + 1));
    expect(query.get('subject')).toBe('OnlyBudget feedback');
    expect(query.get('body')).toBe('What happened:\n\nWhat I expected:\n\nOnlyBudget 1.0.0 · android 35 · es');
  });

  it('says the version, the kind of phone and the language, and nothing that names a person or a phone', () => {
    expect(appDetailsLine(details)).toBe('OnlyBudget 1.0.0 · android 35 · es');
    expect(appDetailsLine({ name: 'OnlyBudget', version: null, platform: 'web', osVersion: null, language: 'en' })).toBe('OnlyBudget · web · en');
    // Whatever is handed in is cut down to plain words and numbers: no line break can add a header to the mail.
    const odd = appDetailsLine({ name: 'App\r\nBcc: x@y.z', version: '1.0\n&cc=a@b.c', platform: 'ios?to=z', osVersion: '17.5\n', language: 'ja' });
    expect(odd).not.toMatch(/[\r\n@&?=:]/);
  });

  it('survives every language\'s words, line breaks and punctuation', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const locales = ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh'].map((l) => require(`@/i18n/locales/${l}`)[l] as { s: { feedback: string; feedbackSub: string; feedbackSubject: string; feedbackBody: string; feedbackNoMail: (a: string) => string } });
    for (const { s } of locales) {
      const url = feedbackMailto(s.feedbackSubject, s.feedbackBody, details);
      const query = new URLSearchParams(url.slice(url.indexOf('?') + 1));
      expect(query.get('subject')).toBe(s.feedbackSubject);
      expect(query.get('body')!.startsWith(s.feedbackBody)).toBe(true);
      expect([...query.keys()].sort()).toEqual(['body', 'subject']);
      expect(s.feedbackBody.split('\n\n').length).toBe(3);
      expect(s.feedbackNoMail(SUPPORT_EMAIL)).toContain(SUPPORT_EMAIL);
      expect(s.feedback.length).toBeGreaterThan(3);
      expect(s.feedbackSub.length).toBeGreaterThan(10);
    }
  });

  it('is built from nothing but the address: the module cannot reach the database or the store', () => {
    const source = fs.readFileSync(path.join(ROOT, 'src/lib/feedback.ts'), 'utf8');
    const imports = [...source.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    expect(imports).toEqual(['./links']);
  });

  it('the address is only ever handed to the mail app, by the one hook that opens the draft', () => {
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));
    const users = walk(path.join(ROOT, 'src')).concat(walk(path.join(ROOT, 'app'))).filter((f) => fs.readFileSync(f, 'utf8').includes('SUPPORT_EMAIL')).map((f) => path.relative(ROOT, f)).sort();
    expect(users).toEqual(['src/components/useFeedback.ts', 'src/lib/feedback.ts', 'src/lib/links.ts']);
    const hook = fs.readFileSync(path.join(ROOT, 'src/components/useFeedback.ts'), 'utf8');
    expect(hook).toMatch(/Linking\.openURL\(url\)/);
    expect(hook).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|useAppStore|getDb/);
    expect(fs.readFileSync(path.join(ROOT, 'docs/SUPPORT.md'), 'utf8')).toContain(SUPPORT_EMAIL);
  });
});
