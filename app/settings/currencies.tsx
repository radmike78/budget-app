import React, { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { spacing } from '@/theme';
import { currencyInfo } from '@/lib/money';
import { useLocale, useT } from '@/i18n';
import { Button, Card, ListItem, Screen, SectionTitle, Text } from '@/components/ui';
import { CurrencyPicker, rateLine } from '@/components/OtherCurrency';

/**
 * Settings → Other currencies. Two things: the currency new entries are in for a while (a trip), and the rates
 * the person's own entries have implied, which can be forgotten. No rate is typed here and none is fetched:
 * a rate changes when an entry says what it came to.
 */
export default function OtherCurrencies() {
  const t = useT();
  const locale = useLocale();
  const home = useAppStore((s) => s.settings?.currency ?? 'USD');
  const fx = useAppStore((s) => s.fx);
  const setAway = useAppStore((s) => s.setAwayCurrency);
  const forget = useAppStore((s) => s.forgetRate);
  const [picking, setPicking] = useState(false);
  const codes = Object.keys(fx.rates).reverse();
  return (
    <Screen>
      <Text variant="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}>{t.awayIntro}</Text>
      <ListItem title={t.awayLabel} subtitle={fx.away ? `${currencyInfo(fx.away).name} (${fx.away})` : t.awayOwn(home)} onPress={() => setPicking(true)} />
      <SectionTitle>{t.ratesHeading}</SectionTitle>
      {codes.length === 0 ? <Card><Text variant="muted">{t.ratesEmpty}</Text></Card> : null}
      {codes.map((code) => (
        <ListItem
          key={code}
          title={rateLine(code, home, fx.rates[code], locale.format.decimal === ',')}
          subtitle={currencyInfo(code).name}
          right={<Button tone="ghost" small title={t.forget} accessibilityLabel={t.forgetRate(code)} onPress={() => { forget(code).catch(() => {}); }} />}
        />
      ))}
      <Text variant="small" style={{ marginTop: spacing.lg }}>{t.ratesNote}</Text>
      <CurrencyPicker visible={picking} onClose={() => setPicking(false)} selected={fx.away} onPick={(code) => { setAway(code).catch(() => {}); }} title={t.awayLabel} />
    </Screen>
  );
}
