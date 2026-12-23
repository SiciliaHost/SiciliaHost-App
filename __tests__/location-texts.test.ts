// I testi sulla posizione devono restare veri e uguali dappertutto: avviso della guida, permesso
// di iOS (con il testo di riserva) e spiegazione delle partenze.
import type { ExpoConfig } from 'expo/config';

import appConfig from '../app.config';
import en from '../locales/en.json';
import fr from '../locales/fr.json';
import italian from '../locales/it.json';
import pl from '../locales/pl.json';
import { appCatalogs } from '@/i18n/messages';

const LANGUAGES = ['it', 'en', 'fr', 'pl'] as const;
const PERMISSION = { it: italian, en, fr, pl };

type WalkTexts = { start: { notice: Record<'title' | 'body' | 'yes' | 'no' | 'continue', string> }; screen: { end: string } };
type TransitTexts = { permission: { body: string } };

it.each(LANGUAGES)('%s: l’avviso è completo e nomina il pulsante che ferma la guida', (language) => {
  const { start, screen } = appCatalogs.walk[language] as unknown as WalkTexts;
  expect(Object.keys(start.notice).sort()).toEqual(['body', 'continue', 'no', 'title', 'yes']);
  expect(start.notice.body).toContain(screen.end);
  expect(start.notice.body).toContain('OpenStreetMap');
});

it('il testo di riserva del permesso iOS è quello inglese', () => {
  const plugins = (appConfig as ExpoConfig).plugins ?? [];
  const [, options] = plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-location') as [string, Record<string, unknown>];
  expect(options.locationWhenInUsePermission).toBe(en.ios.NSLocationWhenInUseUsageDescription);
});

it.each([
  ['it', /server/, /solo mentre l.app è aperta/],
  ['en', /server/, /only while the app is open/],
  ['fr', /serveur/, /uniquement lorsque l.application est ouverte/],
  ['pl', /serwer/, /tylko wtedy, gdy aplikacja jest otwarta/],
] as const)('%s: il permesso cita l’invio al server, le partenze non promettono più per tutta l’app', (language, server, old) => {
  expect(PERMISSION[language].ios.NSLocationWhenInUseUsageDescription).toMatch(server);
  expect((appCatalogs.transit[language] as unknown as TransitTexts).permission.body).not.toMatch(old);
});
