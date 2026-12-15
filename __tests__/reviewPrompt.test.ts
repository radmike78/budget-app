import { REVIEW_AFTER_DAYS, REVIEW_AFTER_ENTRIES, shouldAskForReview } from '../src/lib/reviewPrompt';

const base = { entries: REVIEW_AFTER_ENTRIES, firstEntryDay: '2026-11-01', askedOn: null, today: '2026-11-15', trialEnded: false };

describe('asking for a rating', () => {
  it('asks once the app has been used for a while', () => {
    expect(REVIEW_AFTER_DAYS).toBe(14);
    expect(shouldAskForReview(base)).toBe(true);
  });
  it('never asks twice', () => {
    expect(shouldAskForReview({ ...base, askedOn: '2026-11-15' })).toBe(false);
    expect(shouldAskForReview({ ...base, askedOn: '2025-01-01', entries: 5000 })).toBe(false);
  });
  it('waits for enough entries and enough days', () => {
    expect(shouldAskForReview({ ...base, entries: REVIEW_AFTER_ENTRIES - 1 })).toBe(false);
    expect(shouldAskForReview({ ...base, today: '2026-11-14' })).toBe(false);
    expect(shouldAskForReview({ ...base, firstEntryDay: null })).toBe(false);
  });
  it('does not ask someone whose free month has ended', () => {
    expect(shouldAskForReview({ ...base, trialEnded: true })).toBe(false);
  });
  it('a first entry dated ahead of today is no time at all', () => {
    expect(shouldAskForReview({ ...base, firstEntryDay: '2027-01-01' })).toBe(false);
  });
});
