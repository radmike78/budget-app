/** The store's own "rate this app" sheet. The phone decides whether it really appears; nothing is returned. */
import * as StoreReview from 'expo-store-review';

export async function askForReview(): Promise<void> {
  try {
    if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
  } catch {
    // The sheet is a courtesy: when the store will not show it, nothing else happens.
  }
}
