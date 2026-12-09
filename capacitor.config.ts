import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.novix.studio',
  appName: 'NOVIX Studio',
  webDir: 'dist',
  backgroundColor: '#0B100E',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0B100E',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B100E',
    },
  },
};

export default config;
