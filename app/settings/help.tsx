import React from 'react';
import { Platform, View } from 'react-native';
import { personasAvailable } from '@/lib/personas';
import { useFeedback } from '@/components/useFeedback';
import Constants from 'expo-constants';
import { spacing } from '@/theme';
import { useLanguageCode, useT } from '@/i18n';
import { Button, Card, Screen, Text } from '@/components/ui';

/** Plain instructions for every part of the app, in the user's language. */
/** Topics about rows the web build does not have (daily reminder, app lock), the free month it never has, and the home screen it is not on. Same order in every locale. */
const WEB_HIDDEN_TOPICS = new Set([16, 17, 19, 20]);
/** The talking voices' topic is shown only in a language they have lines for, like the choice itself. */
const VOICE_TOPICS = new Set([13]);

export default function Help() {
  const t = useT();
  const voices = personasAvailable(useLanguageCode());
  const sendFeedback = useFeedback();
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
      {/* Something Help did not answer, or something the app got wrong: a draft in the person's own mail app. */}
      {sendFeedback ? (
        <View style={{ marginTop: spacing.md }}>
          <Button tone="secondary" title={t.feedback} onPress={sendFeedback} />
          <Text variant="small" style={{ marginTop: spacing.sm }}>{t.feedbackSub}</Text>
        </View>
      ) : null}
    </Screen>
  );
}
