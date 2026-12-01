// Finti comuni a tutti i test: moduli nativi che in Node non esistono.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native-webview', () => {
  const { createElement } = require('react');
  const { View } = require('react-native');
  const WebView = (props: Record<string, unknown>) => createElement(View, { testID: 'webview', ...props });
  return { __esModule: true, WebView, default: WebView };
});

// expo-constants con la configurazione vera dell'app (jest-expo non legge app.config.ts).
jest.mock('expo-constants', () => {
  const actual = jest.requireActual('expo-constants');
  const appConfig = require('./app.config').default;
  const constants = actual.default ?? actual;
  const merged = Object.create(constants, { expoConfig: { value: appConfig, enumerable: true } });
  return { ...actual, __esModule: true, default: merged };
});

// Animazioni, aptica e sfocatura: moduli nativi, nei test si usano i finti.
jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light' },
  AndroidHaptics: { Context_Click: 'context-click', Segment_Tick: 'segment-tick' },
  impactAsync: jest.fn(async () => undefined),
  selectionAsync: jest.fn(async () => undefined),
  performAndroidHapticsAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-blur', () => {
  const { createElement } = require('react');
  const { View } = require('react-native');
  return { BlurView: (props: Record<string, unknown>) => createElement(View, { testID: 'blur', ...props }) };
});

// Il meteo di Palermo (MET Norway): nei test non si chiama mai la rete vera. La promessa non si
// risolve, come il resto del backend finto; i test del meteo la sostituiscono con un loro `jest.mock`.
jest.mock('@/features/explore/weather/source', () => ({ weather: { get: () => new Promise(() => undefined) } }));
