import { entryLinkFrom, mayRunFromLink } from '../src/lib/entryLinks';
import { MAX_ENTRY_LENGTH } from '../src/lib/validate';
import { parseOne } from './phrasings/harness';

describe('links that open the entry bar', () => {
  it('reads speak, add, and add with words', () => {
    expect(entryLinkFrom({ link: 'speak' })).toEqual({ action: 'speak' });
    expect(entryLinkFrom({ link: 'add' })).toEqual({ action: 'add', text: '' });
    expect(entryLinkFrom({ link: 'add', text: 'coffee 4' })).toEqual({ action: 'add', text: 'coffee 4' });
    expect(entryLinkFrom({ link: ['add', 'speak'], text: ['lunch 12', 'x'] })).toEqual({ action: 'add', text: 'lunch 12' });
  });
  it('is not a link without a known action', () => {
    expect(entryLinkFrom({})).toBeNull();
    expect(entryLinkFrom({ link: 'erase' })).toBeNull();
    expect(entryLinkFrom({ text: 'coffee 4' })).toBeNull();
    expect(entryLinkFrom({ link: 7 })).toBeNull();
  });
  it('cleans the words like typed text: no control characters, capped length, strings only', () => {
    expect(entryLinkFrom({ link: 'add', text: '  coffee\u0000 4‮ ' })).toEqual({ action: 'add', text: 'coffee 4' });
    const long = entryLinkFrom({ link: 'add', text: 'a'.repeat(MAX_ENTRY_LENGTH + 500) });
    expect(long && long.action === 'add' && long.text.length).toBe(MAX_ENTRY_LENGTH);
    expect(entryLinkFrom({ link: 'add', text: { toString: () => 'x' } })).toEqual({ action: 'add', text: '' });
  });
});

describe('what a link may submit', () => {
  const kinds = (text: string) => parseOne(text, 'en').map((r) => r.kind as string);
  it('entries, goals, reminders, plans and questions: each ends on a card to confirm, or only answers', () => {
    for (const text of ['coffee 4', 'got paid 2400', 'save 500 for a trip by december', 'remind me to pay rent on the 1st at 9am', 'set my groceries plan to 400', 'how much did I spend this week', 'lunch 12 and coffee 4']) {
      expect([text, mayRunFromLink(kinds(text))]).toEqual([text, true]);
    }
  });
  it('never a sentence that acts at once: removing or changing an entry, or a command', () => {
    for (const text of ['delete that', 'cancel', 'actually it was 14', 'forget the spotify one', 'switch to spanish', 'change currency to euros', 'dark mode', 'pause netflix', 'delete the spotify subscription', 'mark the trip goal done', 'same again', 'what can I say']) {
      expect([text, mayRunFromLink(kinds(text))]).toEqual([text, false]);
    }
  });
  it('nothing parsed is nothing to run', () => {
    expect(mayRunFromLink([])).toBe(false);
  });
});
