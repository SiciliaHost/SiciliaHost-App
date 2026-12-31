// Configurazione unica dell'app: le cartelle native (ios/, android/) le rigenera `expo prebuild`
// e non si committano. Tutto ciò che è nativo si dichiara qui o in plugins/.
import type { ExpoConfig } from 'expo/config';

// --- Firebase: valori WEB PUBBLICI (gli stessi che siciliahost.com serve a ogni visitatore nel
// proprio JavaScript). Non sono segreti. Sovrascrivibili da variabile d'ambiente.
const firebase = {
  apiKey: process.env.FIREBASE_API_KEY ?? 'AIzaSyC6lDGBPbJoZcXkpvtOR1hphzcAasOUcYM',
  authDomain: process.env.FIREBASE_AUTH_DOMAIN ?? 'siciliahostmanager.firebaseapp.com',
  projectId: process.env.FIREBASE_PROJECT_ID ?? 'siciliahostmanager',
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET ?? 'siciliahostmanager.firebasestorage.app',
};
const functionsBaseUrl =
  process.env.FUNCTIONS_BASE_URL ?? 'https://us-central1-siciliahostmanager.cloudfunctions.net';

// --- Interruttori di Google e Apple (specifica §9). Finché mancano gli id, i pulsanti sono
// NASCOSTI (src/config.ts, authProviders) e i plugin che richiedono quegli id non si attivano.
// Per accenderli il titolare scrive qui i valori (o li passa come variabili d'ambiente).
const googleWebClientId = process.env.GOOGLE_WEB_CLIENT_ID ?? '';
const googleIosClientId = process.env.GOOGLE_IOS_CLIENT_ID ?? '';
// Richiede la capability «Sign in with Apple» sull'App ID e il provider Apple in Firebase Auth.
const appleSignIn = process.env.APPLE_SIGN_IN === '1';

// 123-abc.apps.googleusercontent.com -> com.googleusercontent.apps.123-abc
const reversedClientId = (clientId: string) => clientId.split('.').reverse().join('.');

// --- Link universali / App Links (specifica §6) ----------------------------------------------
const SITE_HOSTS = ['siciliahost.com', 'www.siciliahost.com'];
const SITE_LOCALES = ['it', 'en', 'fr', 'pl'];
const SITE_PATH_PREFIXES = [
  '/guest/',
  ...SITE_LOCALES.flatMap((locale) => [`/${locale}/property/`, `/${locale}/eventi`, `/${locale}/pagamento/`]),
];

const CALCE = '#FBF5E9';

const plugins: NonNullable<ExpoConfig['plugins']> = [
  // Per primo: agisce dopo tutti gli altri.
  ['./plugins/withIosDeclarations', { appleSignIn }],
  'expo-router',
  'expo-font',
  'expo-status-bar',
  'expo-localization',
  'expo-web-browser',
  // Posizione: con l'app aperta e, SOLO durante una passeggiata guidata avviata dall'utente, a schermo
  // spento. Su Android è un servizio in primo piano con notifica fissa, avviato ad app aperta: il
  // permesso «Consenti sempre» non serve e non si chiede. Su iOS basta «Mentre usi l'app» più la
  // modalità in background. Il testo di iOS sta in `locales/`; questo è quello di riserva.
  [
    'expo-location',
    {
      locationWhenInUsePermission:
        'SiciliaHost uses your location to show where you are, to find nearby departures (it is sent rounded to our server) and to guide you on foot, even with the screen off, until you stop the guide.',
      locationAlwaysAndWhenInUsePermission: false,
      locationAlwaysPermission: false,
      motionUsagePermission: false,
      locationFullAccuracyPermission: false,
      isIosBackgroundLocationEnabled: true,
      isAndroidBackgroundLocationEnabled: false,
      isAndroidForegroundServiceEnabled: true,
    },
  ],
  // Solo notifiche locali (svolte, arrivo, curiosità): nessun server, nessun token push.
  [
    'expo-notifications',
    {
      icon: './assets/images/notification-icon.png',
      largeIcon: './assets/images/notification-large.png',
      color: '#2F7A47',
      enableRemoteNotifications: false,
    },
  ],
  [
    'expo-splash-screen',
    { backgroundColor: CALCE, image: './assets/images/splash-icon.png', imageWidth: 160 },
  ],
  // L'APK di debug include il bundle JavaScript: il titolare lo prova sul telefono senza Metro.
  './plugins/withBundledDebug',
  './plugins/withReleaseSigning',
  // Windows: senza percorsi corti la compilazione C++ supera i 260 caratteri.
  './plugins/withShortCmakePaths',
];
if (googleIosClientId) {
  plugins.push([
    '@react-native-google-signin/google-signin',
    { iosUrlScheme: reversedClientId(googleIosClientId) },
  ]);
}
if (appleSignIn) plugins.push('expo-apple-authentication');

const config: ExpoConfig = {
  name: 'SiciliaHost',
  slug: 'siciliahost',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'siciliahost',
  userInterfaceStyle: 'light',
  // Testi dei permessi nelle quattro lingue (solo iOS: Android non ha un testo del permesso).
  locales: { it: './locales/it.json', en: './locales/en.json', fr: './locales/fr.json', pl: './locales/pl.json' },
  icon: './assets/images/icon.png',
  ios: {
    bundleIdentifier: 'com.siciliahost.app',
    appleTeamId: '4D6QBBJVG5',
    // Lo dà la CI (ios.yml, modo testflight): App Store Connect rifiuta un numero già usato.
    buildNumber: process.env.IOS_BUILD_NUMBER ?? '1',
    supportsTablet: false,
    usesAppleSignIn: appleSignIn,
    associatedDomains: SITE_HOSTS.map((host) => `applinks:${host}`),
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: 'com.siciliahost.app',
    // Da alzare a ogni caricamento su Play Console (un numero già usato viene rifiutato).
    versionCode: 3,
    // Dal modello di Expo: serve solo agli strumenti di sviluppo (la variante debug lo dichiara da sé).
    blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
    adaptiveIcon: {
      backgroundColor: '#1C63C4',
      backgroundImage: './assets/images/adaptive-background.png',
      foregroundImage: './assets/images/adaptive-foreground.png',
    },
    predictiveBackGestureEnabled: false,
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: SITE_HOSTS.flatMap((host) =>
          SITE_PATH_PREFIXES.map((pathPrefix) => ({ scheme: 'https', host, pathPrefix }))
        ),
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  plugins,
  experiments: { typedRoutes: false },
  extra: {
    firebase,
    functionsBaseUrl,
    auth: { googleWebClientId, googleIosClientId, appleSignIn },
  },
};

export default config;
