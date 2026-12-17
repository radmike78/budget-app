import React, { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { Transaction } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { notify } from '@/lib/dialogs';
import { radius, spacing, useTheme } from '@/theme';
import { friendlyDate, today } from '@/lib/dates';
import { categoryName, useDateFormat, useLocale, useMoney, useT } from '@/i18n';
import { formatMoney } from '@/lib/money';
import { otherCurrency } from '@/lib/fx';
import { Icon, Text } from './ui';

export function TransactionRow({ tx, onPress, showDate = true }: { tx: Transaction; onPress?: () => void; showDate?: boolean }) {
  const { colors } = useTheme();
  const t = useT();
  const money = useMoney();
  const fmt = useDateFormat();
  const locale = useLocale();
  const home = useAppStore((s) => s.settings?.currency ?? 'USD');
  const category = useAppStore((s) => s.categories.find((c) => c.id === tx.categoryId));
  const remove = useAppStore((s) => s.deleteTransaction);
  const ref = useRef<SwipeableMethods>(null);
  const catName = category ? categoryName(category, t) : null;

  // Removal never asks: the entry goes at once and the Undo bar on the tabs puts it back.
  const confirmDelete = () => {
    ref.current?.close();
    remove(tx.id).catch((e: Error) => notify(t.didntWork(e.message)));
  };

  // Hidden from screen readers: they get Edit and Delete from the row's own actions menu instead, so the tab
  // order never reaches an invisible button before the row it belongs to.
  const renderRight = () => (
    <View style={styles.actions} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t.edit} onPress={() => { ref.current?.close(); onPress(); }} style={[styles.action, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name="pencil" size={20} color={colors.accent} />
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={t.delete} onPress={confirmDelete} style={[styles.action, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="trash-outline" size={20} color={colors.danger} />
      </Pressable>
    </View>
  );

  const title = tx.note || catName || (tx.type === 'income' ? t.moneyIn : t.moneyOut);
  // Paid in another currency: what was paid sits beside the day; the amount on the right is always the person's own money.
  const paidCode = tx.origAmount != null ? otherCurrency(tx.origCurrency, home) : null;
  const paid = paidCode && tx.origAmount != null ? formatMoney(tx.origAmount, paidCode, { format: locale.format }) : null;
  const subtitleParts = [catName, showDate ? friendlyDate(tx.occurredAt, today(), fmt) : null, paid, tx.isRecurringInstance ? t.repeats : null].filter(Boolean);
  const spokenParts = [catName, showDate ? friendlyDate(tx.occurredAt, today(), fmt) : null, paid ? t.paidAs(paid) : null, tx.isRecurringInstance ? t.repeats : null].filter(Boolean);

  return (
    <ReanimatedSwipeable ref={ref} renderRightActions={renderRight} overshootRight={false} friction={2} rightThreshold={40}>
      {/* No long-press delete: a slow tap while scrolling would remove an entry. Screen readers, which cannot
          swipe, get the same two actions from the actions menu. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${tx.type === 'income' ? '+' : '−'}${money(tx.amount)}${spokenParts.length ? `, ${spokenParts.join(', ')}` : ''}`}
        accessibilityActions={[...(onPress ? [{ name: 'edit', label: t.edit }] : []), { name: 'delete', label: t.delete }]}
        onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'delete') confirmDelete(); else if (e.nativeEvent.actionName === 'edit') onPress?.(); }}
        onPress={onPress}
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.cardAlt : colors.card, borderColor: colors.border }]}>
        <Icon glyph={category?.icon} size={22} />
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text variant="body" numberOfLines={1}>{title}</Text>
          <Text variant="small" numberOfLines={2}>{subtitleParts.join(' · ')}</Text>
        </View>
        <Text variant="money" color={tx.type === 'income' ? colors.income : colors.expense}>
          {tx.type === 'income' ? '+' : '−'}{money(tx.amount)}
        </Text>
      </Pressable>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: spacing.lg, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, marginBottom: spacing.sm },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.sm, marginBottom: spacing.sm },
  action: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
