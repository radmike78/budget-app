/**
 * Every language the voices speak. A language that is not here gets no line at all, and its screens do not
 * offer the voices (`personasAvailable`). Adding one means a `lines.<code>.ts` written natively, an entry in
 * `words.ts`, and a line here; `__tests__/personaLines.test.ts` holds the file to the rules.
 */
import type { Voice } from '@/types';
import { FLAVORS_EN, GREETINGS_EN, LEFT_SUFFIXES_EN, LINES_EN, type FlavorSet, type LineSet } from './lines.en';
import { FLAVORS_ES, GREETINGS_ES, LEFT_SUFFIXES_ES, LINES_ES } from './lines.es';
import { FLAVORS_FR, GREETINGS_FR, LEFT_SUFFIXES_FR, LINES_FR } from './lines.fr';
import { FLAVORS_DE, GREETINGS_DE, LEFT_SUFFIXES_DE, LINES_DE } from './lines.de';
import { FLAVORS_IT, GREETINGS_IT, LEFT_SUFFIXES_IT, LINES_IT } from './lines.it';
import { FLAVORS_JA, GREETINGS_JA, LEFT_SUFFIXES_JA, LINES_JA } from './lines.ja';
import { FLAVORS_KO, GREETINGS_KO, LEFT_SUFFIXES_KO, LINES_KO } from './lines.ko';
import { FLAVORS_ZH, GREETINGS_ZH, LEFT_SUFFIXES_ZH, LINES_ZH } from './lines.zh';

export interface PersonaPack {
  lines: Record<Exclude<Voice, 'plain'>, LineSet>;
  flavors: Record<Exclude<Voice, 'plain'>, FlavorSet>;
  /** Appended to a flavour line when the category has a plan. */
  leftSuffixes: string[];
  greetings: Record<Voice, string[]>;
}

export const PERSONA_PACKS: Record<string, PersonaPack> = {
  en: { lines: LINES_EN, flavors: FLAVORS_EN, leftSuffixes: LEFT_SUFFIXES_EN, greetings: GREETINGS_EN },
  es: { lines: LINES_ES, flavors: FLAVORS_ES, leftSuffixes: LEFT_SUFFIXES_ES, greetings: GREETINGS_ES },
  fr: { lines: LINES_FR, flavors: FLAVORS_FR, leftSuffixes: LEFT_SUFFIXES_FR, greetings: GREETINGS_FR },
  de: { lines: LINES_DE, flavors: FLAVORS_DE, leftSuffixes: LEFT_SUFFIXES_DE, greetings: GREETINGS_DE },
  it: { lines: LINES_IT, flavors: FLAVORS_IT, leftSuffixes: LEFT_SUFFIXES_IT, greetings: GREETINGS_IT },
  ja: { lines: LINES_JA, flavors: FLAVORS_JA, leftSuffixes: LEFT_SUFFIXES_JA, greetings: GREETINGS_JA },
  ko: { lines: LINES_KO, flavors: FLAVORS_KO, leftSuffixes: LEFT_SUFFIXES_KO, greetings: GREETINGS_KO },
  zh: { lines: LINES_ZH, flavors: FLAVORS_ZH, leftSuffixes: LEFT_SUFFIXES_ZH, greetings: GREETINGS_ZH },
};
