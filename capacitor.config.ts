import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.baloot.score',
  appName: 'حاسبة بلوت',
  webDir: 'dist',
  backgroundColor: '#2b1814',
  plugins: {
    // shrink the app above the keyboard so the floating سجّل button sits right on top of it
    Keyboard: {
      resize: 'native',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
