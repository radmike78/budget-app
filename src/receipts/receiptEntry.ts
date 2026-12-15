/**
 * A receipt's text as one entry for the confirmation card: the total as the amount, the shop as the note,
 * the receipt's day as the date. Pure. Nothing of the receipt but these three is kept: the card's "as said"
 * line and the saved entry's raw input stay empty, so item lines, addresses and card digits go nowhere.
 */
import { HINT, baseResult, detectCategory, type ParseContext, type ParseResult } from '@/parser';
import { lookupMerchant } from '@/statements/merchants';
import { FALLBACK_EXPENSE_CATEGORY_ID } from '@/lib/defaultCategories';
import { MAX_AMOUNT } from '@/lib/money';
import { cleanReceipt, cleanText, redactSensitive, stripCardNumbers } from '@/lib/validate';
import { looksLikeReceipt, readReceipt } from './readReceipt';

/** The entry a receipt makes, or null when the text is not a receipt or shows no amount that reads. */
export function receiptEntry(input: string, ctx: ParseContext): ParseResult | null {
  const text = stripCardNumbers(cleanReceipt(input));
  if (!looksLikeReceipt(text)) return null;
  const reading = readReceipt(text, { language: ctx.language ?? 'en', today: ctx.today });
  if (reading.total == null || reading.total <= 0 || reading.total > MAX_AMOUNT) return null;
  const merchant = reading.merchant ? redactSensitive(cleanText(reading.merchant, 80)) || null : null;
  const usable = (id: string | null | undefined) => (id && ctx.categories.some((c) => c.id === id && !c.archived && c.kind === 'expense') ? id : null);
  // The shop's name decides the category: the person's own words and the language's dictionary first, then the shops statements know.
  const lower = (merchant ?? '').toLowerCase();
  const said = merchant ? detectCategory(lower, ctx) : null;
  const known = usable(said?.kind === 'expense' ? said.categoryId : null) ?? usable(merchant ? lookupMerchant(lower)?.categoryId : null);
  const hints: string[] = [];
  if (!reading.totalNamed) hints.push(HINT.multipleNumbers);
  if (!known) hints.push(HINT.unsureCategory);
  return {
    ...baseResult('', ctx.today),
    kind: 'transaction',
    amount: reading.total,
    type: 'expense',
    typeConfidence: 0.9,
    categoryId: known ?? usable(FALLBACK_EXPENSE_CATEGORY_ID),
    categoryConfidence: known ? 0.8 : 0.35,
    note: merchant,
    occurredAt: reading.date ?? ctx.today,
    dateExplicit: reading.date != null,
    confidence: reading.totalNamed ? 0.8 : 0.5,
    needsReview: !reading.totalNamed || !known,
    hints,
  };
}
