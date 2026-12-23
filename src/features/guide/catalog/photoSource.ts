// Da dove e come si chiede una foto di Wikimedia. Wikimedia rifiuta con 403 le richieste senza un
// nome riconoscibile (https://w.wiki/4wJS), e quelle di React Native su Android si presentano come
// «okhttp/…»: senza questa intestazione nessuna foto della Guida si vede. Nessun dato personale.
import Constants from 'expo-constants';
import type { ImageURISource } from 'react-native';

const version = Constants.expoConfig?.version ?? '1.0.0';

export const PHOTO_USER_AGENT = `SiciliaHost-App/${version} (+https://siciliahost.com)`;

export const photoSource = (uri: string): ImageURISource => ({ uri, cache: 'force-cache', headers: { 'User-Agent': PHOTO_USER_AGENT } });
