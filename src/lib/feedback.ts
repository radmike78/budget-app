/**
 * The draft a person sends when something went wrong. Pure.
 *
 * The app never sends anything itself: it hands a `mailto:` address to the phone, the mail app opens with a
 * draft, and the person reads it, changes it and sends it, or does not. The draft holds only the two
 * prompts and one line about the app (its version, the kind of phone, the language). Nothing from the
 * database goes into it: no entries, no amounts, no names. This file imports nothing that could reach them.
 */
import { SUPPORT_EMAIL } from './links';

export interface AppDetails {
  name: string;
  version: string | null;
  /** 'ios', 'android' or 'web'. */
  platform: string;
  osVersion: string | number | null;
  language: string;
}

const clean = (v: unknown, max: number) => String(v ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, max);

/** "OnlyBudget 1.0.0 · android 15 · es": enough to reproduce a problem, nothing that identifies a person or a phone. */
export function appDetailsLine(d: AppDetails): string {
  const os = [clean(d.platform, 12), clean(d.osVersion, 12)].filter(Boolean).join(' ');
  return [[clean(d.name, 40), clean(d.version, 16)].filter(Boolean).join(' '), os, clean(d.language, 8)].filter(Boolean).join(' · ');
}

/** The `mailto:` address for the draft. Subject and body are the locale's own words, never the person's data. */
export function feedbackMailto(subject: string, body: string, details: AppDetails): string {
  const text = `${body}\n\n${appDetailsLine(details)}`;
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}
