import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import { useLanguageCode, useT } from '@/i18n';
import { feedbackMailto } from '@/lib/feedback';
import { SUPPORT_EMAIL } from '@/lib/links';
import { notify } from '@/lib/dialogs';

/**
 * Opens the mail app with a draft to the support address, or null when there is no address to write to.
 * The app sends nothing: the person sees the draft and decides. With no mail app, the address is shown instead.
 */
export function useFeedback(): (() => void) | null {
  const t = useT();
  const language = useLanguageCode();
  if (!SUPPORT_EMAIL) return null;
  return () => {
    const url = feedbackMailto(t.feedbackSubject, t.feedbackBody, { name: t.appName, version: Constants.expoConfig?.version ?? null, platform: Platform.OS, osVersion: Platform.OS === 'web' ? null : Platform.Version, language });
    Linking.openURL(url).catch(() => notify(t.feedback, t.feedbackNoMail(SUPPORT_EMAIL)));
  };
}
