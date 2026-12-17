/**
 * The pieces every place that takes an amount in another currency shares: the sheet that picks the currency,
 * the "what it came to" field under the amount, and the state that ties the two amounts together.
 *
 * Nobody types a rate. The person types what was paid and what it came to in their own currency; the rate
 * those two imply is shown, kept on the phone after the save (`rememberRate`) and used to fill in the next
 * entry in that currency. Nothing here fetches anything.
 */
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { spacing } from '@/theme';
import { CURRENCIES, moneyInputText, parseMoneyInput } from '@/lib/money';
import { convert, impliedRate, otherCurrency, rateText, rateWords } from '@/lib/fx';
import { useLocale, useT } from '@/i18n';
import { Sheet } from './pickers';
import { Field, ListItem, Text } from './ui';

/** Whether the person has ever used another currency: only then do the cards offer the currency button unasked. */
export function useOtherCurrencyUsed(): boolean {
  return useAppStore((s) => s.fx.away != null || Object.keys(s.fx.rates).length > 0);
}

export function CurrencyPicker({ visible, onClose, onPick, selected, title }: { visible: boolean; onClose: () => void; onPick: (code: string | null) => void; selected: string | null; title?: string }) {
  const t = useT();
  const home = useAppStore((s) => s.settings?.currency ?? 'USD');
  const rates = useAppStore((s) => s.fx.rates);
  // The ones used before come first, newest first; then the rest in their usual order.
  const used = Object.keys(rates).reverse();
  const rest = CURRENCIES.map((c) => c.code).filter((c) => c !== home && !used.includes(c));
  const name = (code: string) => CURRENCIES.find((c) => c.code === code)?.name ?? code;
  return (
    <Sheet visible={visible} onClose={onClose} title={title ?? t.currencyPick} tall scroll>
      <ListItem title={t.awayOwn(home)} subtitle={name(home)} right={selected == null ? <Text variant="body">✓</Text> : null} onPress={() => { onPick(null); onClose(); }} />
      {[...used, ...rest].map((code) => (
        <ListItem key={code} title={code} subtitle={name(code)} right={code === selected ? <Text variant="body">✓</Text> : null} onPress={() => { onPick(code); onClose(); }} />
      ))}
    </Sheet>
  );
}

/** "1 EUR = 1.082 USD", said with the number at one or above. The same in every language. */
export function rateLine(code: string, home: string, rate: number, decimalComma: boolean): string {
  const w = rateWords(code, home, rate);
  return `1 ${w.one} = ${rateText(w.value, decimalComma)} ${w.other}`;
}

/** The field under the amount: what it came to in the person's own currency, with the rate that implies. */
export function CameToField({ home, value, onChangeText, currency, rate, style }: { home: string; value: string; onChangeText: (text: string) => void; currency: string; rate: number | null; style?: React.ComponentProps<typeof Field>['style'] }) {
  const t = useT();
  const locale = useLocale();
  const decimalComma = locale.format.decimal === ',';
  return (
    <View style={[{ marginBottom: spacing.lg }, style]}>
      <Field label={t.cameToIn(home)} value={value} onChangeText={onChangeText} keyboardType="decimal-pad" maxLength={20} placeholder={decimalComma ? '0,00' : '0.00'} style={{ marginBottom: spacing.xs }} />
      <Text variant="small">{rate != null ? rateLine(currency, home, rate, decimalComma) : t.cameToHint(home)}</Text>
    </View>
  );
}

/**
 * One amount in another currency and what it comes to. `currency` null is the app's own, and then nothing
 * else here matters. The caller keeps the paid amount; it tells this when that amount changes, and reads
 * `homeAmount` when saving.
 */
export function useCameTo() {
  const locale = useLocale();
  const decimalComma = locale.format.decimal === ',';
  const home = useAppStore((s) => s.settings?.currency ?? 'USD');
  const [currency, setCurrencyState] = useState<string | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const [homeText, setHomeText] = useState('');

  const fill = useCallback((paid: number | null, r: number | null) => {
    const value = convert(paid, r, home);
    setHomeText(value != null ? moneyInputText(value, decimalComma) : '');
  }, [home, decimalComma]);

  /** Starts over: for a new card, or when the person picks another currency. `ownRate` is a saved entry's own. */
  const start = useCallback((code: string | null | undefined, paid: number | null, ownRate?: number | null) => {
    const next = otherCurrency(code, home);
    const r = next ? ownRate ?? useAppStore.getState().fx.rates[next] ?? null : null;
    setCurrencyState(next);
    setRate(r);
    fill(next ? paid : null, r);
  }, [home, fill]);

  /** The paid amount changed: what it comes to follows, at the rate in use. */
  const paidChanged = useCallback((paid: number | null) => {
    if (currency && rate != null) fill(paid, rate);
  }, [currency, rate, fill]);

  /** The person typed what it came to: that is the truth, and the rate follows from it. */
  const cameToChanged = useCallback((text: string, paid: number | null) => {
    setHomeText(text);
    const r = impliedRate(paid, parseMoneyInput(text, decimalComma));
    if (r != null) setRate(r);
  }, [decimalComma]);

  const homeAmount = currency ? parseMoneyInput(homeText, decimalComma) : null;
  return { home, currency, rate, homeText, homeAmount, start, paidChanged, cameToChanged };
}
