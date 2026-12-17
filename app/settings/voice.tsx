import React from 'react';
import { View } from 'react-native';
import { spacing } from '@/theme';
import { useLanguageCode, useT } from '@/i18n';
import { VoicePicker } from '@/components/VoicePicker';
import { personasAvailable } from '@/lib/personas';
import { Screen, Text } from '@/components/ui';

export default function VoiceSettings() {
  const t = useT();
  // The tip is about the talking voices, shown where they have lines.
  const english = personasAvailable(useLanguageCode());
  return (
    <Screen keyboard>
      {english ? <Text variant="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}>{t.voiceTip}</Text> : <View style={{ height: spacing.lg }} />}
      <VoicePicker />
    </Screen>
  );
}
