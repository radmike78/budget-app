/**
 * Checks the store copy against the stores' own length limits: the English source in
 * `store/listing.md` and every translation in `store/listings/<lang>.md`.
 *
 *   node scripts/check-listings.mjs
 *
 * A subtitle may be 30 characters, a short description 80 and the keywords 100 (commas
 * included), counted as Unicode code points, the way the stores count them. A translation must
 * also carry every heading below, in this order. Prints one "ok" line per file, or says which
 * file broke which limit and exits 1.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const store = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../store');

/** The headings a translated listing holds, in order. `max` is the store's limit for the text under it. */
const HEADINGS = [
  { title: '## Name' },
  { title: '## Subtitle (App Store, 30 chars)', label: 'Subtitle', max: 30 },
  { title: '## Short description (Play, 80 chars)', label: 'Short description', max: 80 },
  { title: '## Description' },
  { title: '## Keywords (App Store, 100 chars)', label: 'Keywords', max: 100 },
  { title: "## What's new (1.0)" },
  { title: '## App Store listing text about the trial' },
];

const count = (text) => [...text].length;

/** The text under each heading of a Markdown file, keyed by the heading line, with the line it starts on. */
function sections(text) {
  const found = new Map();
  let current = null;
  text.split(/\r?\n/).forEach((line, i) => {
    if (/^#{1,6} /.test(line)) {
      current = { line: i + 1, body: [] };
      if (!found.has(line.trim())) found.set(line.trim(), current);
    } else if (current) current.body.push(line);
  });
  for (const s of found.values()) s.text = s.body.join('\n').trim();
  return found;
}

/** Everything wrong with one file. `translated` also asks for every heading, in order, with something under it. */
function problems(file, translated) {
  const found = sections(fs.readFileSync(file, 'utf8'));
  const out = [];
  let last = 0;
  for (const h of HEADINGS) {
    const s = found.get(h.title);
    if (!s) {
      // The English source keeps its trial text under a longer heading; only the three limits apply to it.
      if (translated || h.max) out.push(`heading missing: "${h.title}"`);
      continue;
    }
    if (translated) {
      if (s.line < last) out.push(`heading out of order: "${h.title}"`);
      last = s.line;
      if (!s.text) out.push(`nothing under "${h.title}"`);
    }
    if (h.max) {
      if (!s.text) { if (!translated) out.push(`nothing under "${h.title}"`); continue; }
      const n = count(s.text);
      if (n > h.max) out.push(`${h.label} is ${n} characters, the limit is ${h.max}: "${s.text}"`);
    }
  }
  return out;
}

const dir = path.join(store, 'listings');
const files = [
  { file: path.join(store, 'listing.md'), translated: false },
  ...(fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => ({ file: path.join(dir, f), translated: true })) : []),
];

let failed = false;
for (const { file, translated } of files) {
  const name = path.relative(path.dirname(store), file);
  const wrong = problems(file, translated);
  if (wrong.length) {
    failed = true;
    for (const w of wrong) console.error(`FAIL ${name}: ${w}`);
  } else {
    const found = sections(fs.readFileSync(file, 'utf8'));
    const sizes = HEADINGS.filter((h) => h.max).map((h) => `${h.label.toLowerCase()} ${count(found.get(h.title).text)}/${h.max}`).join(', ');
    console.log(`ok   ${name}: ${sizes}`);
  }
}
if (files.length < 2) console.error(`note: no translations found in ${path.relative(process.cwd(), dir) || dir}`);
process.exit(failed ? 1 : 0);
