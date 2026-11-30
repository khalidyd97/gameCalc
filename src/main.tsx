import { Capacitor } from '@capacitor/core';
import React from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { unlockSpeechOnFirstTap } from './announce';

unlockSpeechOnFirstTap();

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Offline support and "add to home screen" for the web version only;
// the Android and iOS apps already ship their files inside the app.
if (!Capacitor.isNativePlatform() && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
