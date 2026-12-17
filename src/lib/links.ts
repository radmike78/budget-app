/**
 * Addresses outside the app. There are two: the privacy policy, empty until the
 * policy is hosted (an empty string hides the button rather than shipping a link
 * that goes nowhere), and the address feedback is written to. Neither is ever
 * fetched: each is only handed to the phone, which opens the browser or the mail app.
 *
 * The policy itself is `docs/PRIVACY.md`, rendered to `docs/privacy.html` by
 * `npm run build:privacy`. See docs/RELEASE.md for hosting it.
 */
export const PRIVACY_URL = '';

/** Where "Tell us what went wrong" addresses its draft. The same address as docs/SUPPORT.md. Empty hides the row. */
export const SUPPORT_EMAIL = 'support@mradsoftware.com';
