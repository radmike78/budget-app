/**
 * The voices' lines in every language but English (which `personas.test.ts` covers): the same shape as the
 * English file, only the placeholders each kind of line may use, short enough for the toast, and no grammar
 * hung on a placeholder that would break when the place is a thing, a shop or a name of any gender or ending.
 * `LINES_LANG=es npx jest __tests__/personaLines.test.ts` checks one language on its own.
 */
import { PERSONA_WORDS } from '@/lib/personas/words';

type Sets = Record<string, Record<string, Record<string, string[]>>>;
const ALL = ['es', 'fr', 'de', 'it', 'ja', 'ko', 'zh'];
const LANGS = process.env.LINES_LANG ? [process.env.LINES_LANG] : ALL;
const VOICES = ['friend', 'coach', 'roaster'];
const SITUATIONS = ['income', 'contribution', 'spend_free', 'spend_under', 'spend_close'];
const FLAVORS = ['coffee', 'restaurant', 'delivery', 'shopping', 'subscriptions', 'entertainment'];
const ATTITUDES = ['nice', 'playful', 'spicy'];
const ALLOWED: Record<string, string[]> = {
  income: ['amount'],
  contribution: ['amount', 'goal', 'pct', 'current', 'target'],
  spend_free: ['amount', 'place', 'category'],
  spend_under: ['amount', 'place', 'category', 'left', 'plan'],
  spend_close: ['amount', 'place', 'category', 'left', 'plan'],
  flavor: ['amount', 'place', 'category'],
  suffix: ['left', 'category'],
};
const CJK = new Set(['ja', 'ko', 'zh']);
const length = (s: string) => [...s].length;
const holders = (s: string) => [...s.matchAll(/\{([a-z]+)\}/g)].map((m) => m[1]);

/** Grammar that depends on what fills the placeholder: an article or a contraction before it, a particle that changes with its last sound after it. */
const BEFORE: Record<string, RegExp> = {
  es: /(?<![\p{L}])(?:el|la|los|las|un|una|al|del)\s+\{(?:place|category|goal)\}/iu,
  fr: /(?<![\p{L}])(?:le|la|les|un|une|au|aux|du|des|chez)\s+\{(?:place|category|goal)\}|(?:l'|l’|d'|d’)\{(?:place|category|goal)\}/iu,
  de: /(?<![\p{L}])(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|beim|vom|zum|zur|im|am|ins)\s+\{(?:place|category|goal)\}/iu,
  it: /(?<![\p{L}])(?:il|lo|la|i|gli|le|un|uno|una|al|allo|alla|ai|dal|dallo|dalla|del|dello|della|nel|nello|nella|sul|sullo|sulla)\s+\{(?:place|category|goal)\}|(?:l'|l’|all'|all’|dell'|dell’|nell'|nell’|un'|un’)\{(?:place|category|goal)\}/iu,
};
const AFTER: Record<string, RegExp> = {
  // 은/는, 이/가, 을/를, 으로/로, 와/과, 이야/야, 이랑/랑 change with the last sound of the word before them.
  ko: /\{(?:place|category|goal|amount|left|plan|current|target)\}(?:은|는|이(?![에])|가|을|를|으로|로(?!그)|와|과|이야|야|이랑|랑|이네|네요?|입니다|이에요|예요)/u,
};

describe.each(LANGS)('voice lines: %s', (code) => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require(`@/lib/personas/lines.${code}`) as Record<string, unknown>;
  const up = code.toUpperCase();
  const lines = mod[`LINES_${up}`] as Sets;
  const flavors = mod[`FLAVORS_${up}`] as Sets;
  const suffixes = mod[`LEFT_SUFFIXES_${up}`] as string[];
  const greetings = mod[`GREETINGS_${up}`] as Record<string, string[]>;
  const words = PERSONA_WORDS[code];
  const max = CJK.has(code) ? 50 : 95;
  const maxFlavor = CJK.has(code) ? 38 : 78;
  const problems: string[] = [];
  const check = (where: string, line: string, kind: string, limit: number) => {
    if (typeof line !== 'string' || !line.trim()) { problems.push(`${where}: empty`); return; }
    for (const h of holders(line)) if (!ALLOWED[kind].includes(h)) problems.push(`${where}: {${h}} is not allowed here: ${line}`);
    if (/[{}]/.test(line.replace(/\{[a-z]+\}/g, ''))) problems.push(`${where}: stray brace: ${line}`);
    if (length(line) > limit) problems.push(`${where}: ${length(line)} characters, over ${limit}: ${line}`);
    if (BEFORE[code]?.test(line)) problems.push(`${where}: an article or contraction before a placeholder: ${line}`);
    if (AFTER[code]?.test(line)) problems.push(`${where}: a particle that depends on the word before it: ${line}`);
    if (/\bat \{place\}/.test(line)) problems.push(`${where}: "at {place}" is the English form: ${line}`);
  };

  it('has the English file\'s shape, with enough lines everywhere', () => {
    expect(Object.keys(lines).sort()).toEqual([...VOICES].sort());
    expect(Object.keys(flavors).sort()).toEqual([...VOICES].sort());
    for (const v of VOICES) {
      expect(Object.keys(lines[v]).sort()).toEqual([...SITUATIONS].sort());
      expect(Object.keys(flavors[v]).sort()).toEqual([...FLAVORS].sort());
      for (const s of SITUATIONS) for (const a of ATTITUDES) expect([v, s, a, lines[v][s][a]?.length >= 8]).toEqual([v, s, a, true]);
      for (const f of FLAVORS) for (const a of ATTITUDES) expect([v, f, a, flavors[v][f][a]?.length >= 3]).toEqual([v, f, a, true]);
    }
    expect(suffixes).toHaveLength(3);
    expect(Object.keys(greetings).sort()).toEqual(['coach', 'friend', 'plain', 'roaster']);
    expect(greetings.plain.length).toBeGreaterThanOrEqual(3);
    for (const v of VOICES) expect(greetings[v].length).toBeGreaterThanOrEqual(4);
  });

  it('every line uses only its placeholders, fits the toast and hangs no grammar on a placeholder', () => {
    for (const v of VOICES) {
      for (const s of SITUATIONS) for (const a of ATTITUDES) lines[v][s][a].forEach((l, i) => check(`${v}.${s}.${a}[${i}]`, l, s, max));
      for (const f of FLAVORS) for (const a of ATTITUDES) flavors[v][f][a].forEach((l, i) => check(`${v}.${f}.${a}[${i}]`, l, 'flavor', maxFlavor));
    }
    suffixes.forEach((l, i) => { check(`suffix[${i}]`, l, 'suffix', CJK.has(code) ? 16 : 30); if (!l.includes('{left}')) problems.push(`suffix[${i}] must say {left}`); if (!/^\s/.test(l) && !CJK.has(code)) problems.push(`suffix[${i}] must start with a space`); });
    for (const [v, list] of Object.entries(greetings)) list.forEach((l, i) => { if (holders(l).length) problems.push(`greeting ${v}[${i}] has a placeholder`); if (length(l) > (CJK.has(code) ? 60 : 110)) problems.push(`greeting ${v}[${i}] is too long`); });
    expect(problems).toEqual([]);
  });

  it('says what is left near a plan, names the goal, and never repeats itself', () => {
    const bad: string[] = [];
    const seen = new Map<string, string>();
    for (const v of VOICES) {
      for (const s of SITUATIONS) for (const a of ATTITUDES) lines[v][s][a].forEach((l, i) => {
        const where = `${v}.${s}.${a}[${i}]`;
        if (seen.has(l)) bad.push(`${where} repeats ${seen.get(l)}: ${l}`); else seen.set(l, where);
        if (s === 'income' && !l.includes('{amount}')) bad.push(`${where}: an income line says the amount`);
        if (s === 'spend_close' && !l.includes('{left}')) bad.push(`${where}: a line near the plan says what is left`);
        if (s === 'contribution' && !l.includes('{goal}')) bad.push(`${where}: a contribution line names the goal`);
      });
      for (const f of FLAVORS) for (const a of ATTITUDES) flavors[v][f][a].forEach((l, i) => {
        const where = `${v}.${f}.${a}[${i}]`;
        if (seen.has(l)) bad.push(`${where} repeats ${seen.get(l)}: ${l}`); else seen.set(l, where);
        if (!l.includes('{amount}') && !l.includes('{place}')) bad.push(`${where}: a flavour line says the amount or the place`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('talks about coffee only when coffee was bought', () => {
    const bad: string[] = [];
    for (const v of VOICES) {
      for (const s of SITUATIONS) for (const a of ATTITUDES) lines[v][s][a].forEach((l) => { if (words.coffeeTalk.test(l)) bad.push(`${v}.${s}.${a}: ${l}`); });
      for (const f of FLAVORS) if (f !== 'coffee') for (const a of ATTITUDES) flavors[v][f][a].forEach((l) => { if (words.coffeeTalk.test(l)) bad.push(`${v}.${f}.${a}: ${l}`); });
    }
    expect(bad).toEqual([]);
  });
});
