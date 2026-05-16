import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'YumePet',
  slug: 'yumepet',
  owner: 'yumepet',
  scheme: 'yumepet',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  splash: {
    backgroundColor: '#F8F9FB',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.yumepet.app',
  },
  plugins: [
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: true,
        },
      },
    ],
    [
      'expo-camera',
      {
        cameraPermission:
          'Permita o acesso à câmera para o YumePet detectar suas emoções.',
      },
    ],
  ],
  android: {
    permissions: ['android.permission.CAMERA', 'android.permission.RECORD_AUDIO'],
    package: 'com.yumepet.app',
  },
  extra: {
    eas: {
      projectId: 'c622e737-0f3b-4820-a661-4102aa60a9ca',
    },
  },
});
