import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Confirm before first Play upload: applicationId can never change afterwards.
  appId: 'com.phatass.usacommander',
  appName: 'War Commander: Tactical Strike 3D',
  webDir: 'dist',
  android: { allowMixedContent: false },
  server: { androidScheme: 'https' },
};

export default config;
