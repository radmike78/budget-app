import { Platform } from 'react-native';
import { personasAvailable } from '@/lib/personas';
import React from 'react';
import Constants from 'expo-constants';
import { spacing } from '@/theme';
import { useLanguageCode, useT } from '@/i18n';
import { Card, Screen, Text } from '@/components/ui';

/** Plain instructions for every part of the app, in the user's language. */
/** Topics about rows the web build does not have (daily reminder, app lock), the free month it never has, and the home screen it is not on. Same order in every locale. */
const WEB_HIDDEN_TOPICS = new Set([16, 17, 19, 20]);
/** The talking voices' topic is shown only in a language they have lines for, like the choice itself. */
const VOICE_TOPICS = new Set([13]);

export default function Help() {
  const t = useT();
  const voices = personasAvailable(useLanguageCode());
  // The topic about links names the app's own scheme, whatever the app is called.
  const scheme = String((Array.isArray(Constants.expoConfig?.scheme) ? Constants.expoConfig?.scheme[0] : Constants.expoConfig?.scheme) ?? 'onlybudget');
  return (
    <Screen>
      <Text variant="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>{t.helpIntro}</Text>
      {t.helpTopics.filter((_topic, i) => (Platform.OS !== 'web' || !WEB_HIDDEN_TOPICS.has(i)) && (voices || !VOICE_TOPICS.has(i))).map(([title, body]) => (
        <Card key={title} style={{ marginBottom: spacing.sm }}>
          <Text variant="heading">{title}</Text>
          <Text variant="muted" style={{ marginTop: spacing.xs }}>{body.split('{scheme}').join(scheme)}</Text>
        </Card>
      ))}
    </Screen>
  );
}
