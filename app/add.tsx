import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * `<scheme>://add` and `<scheme>://add?text=coffee 4`: opens Today with the cursor in the entry bar, or with
 * the words handed over. What may be done with words from a link is decided in `src/lib/entryLinks.ts`.
 */
export default function AddLink() {
  const p = useLocalSearchParams();
  const text = Array.isArray(p.text) ? p.text[0] : p.text;
  return <Redirect href={{ pathname: '/', params: { link: 'add', ...(typeof text === 'string' && text ? { text } : null), at: String(Date.now()) } }} />;
}
