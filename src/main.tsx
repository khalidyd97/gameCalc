import React from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { unlockSpeechOnFirstTap } from './announce';
import { startPwa } from './pwa';

// Web version only (both do nothing inside the Android and iOS apps):
// offline support, install and update prompts, and unlocking speech on the first tap.
// Started before rendering so the browser's early install event isn't missed.
startPwa();
unlockSpeechOnFirstTap();

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
