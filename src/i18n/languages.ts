import type { AppLanguage } from '@/site/firebaseTypes';

export type { AppLanguage };

export const APP_LANGUAGES: readonly AppLanguage[] = ['it', 'en', 'fr', 'pl'];

export function isAppLanguage(value: unknown): value is AppLanguage {
  return typeof value === 'string' && (APP_LANGUAGES as readonly string[]).includes(value);
}

// La scelta fatta nel Profilo vince; poi la lingua del telefono se è fra le quattro; altrimenti
// l'inglese. (È un'altra cosa dal ripiego delle STRINGHE mancanti, che va sull'italiano.)
export function resolveLanguage(deviceTags: readonly string[], stored: string | null): AppLanguage {
  if (isAppLanguage(stored)) return stored;
  const primary = deviceTags[0]?.split(/[-_]/)[0]?.toLowerCase();
  return isAppLanguage(primary) ? primary : 'en';
}
