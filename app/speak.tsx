import React from 'react';
import { Redirect } from 'expo-router';

/** `<scheme>://speak`: opens Today and starts listening, as if the mic had been tapped. */
export default function SpeakLink() {
  return <Redirect href={{ pathname: '/', params: { link: 'speak', at: String(Date.now()) } }} />;
}
