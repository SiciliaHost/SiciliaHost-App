import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { IntlProvider } from 'use-intl';

import { resolveLanguage, type AppLanguage } from './languages';
import { getMessages } from './messages';

export const LANGUAGE_STORAGE_KEY = 'sh.language';
export const TIME_ZONE = 'Europe/Rome';

export interface LanguageContextValue {
  language: AppLanguage;
  /** Scelta dal Profilo: vale subito ed è ricordata sul telefono. */
  setLanguage(language: AppLanguage): Promise<void>;
  /** La scelta salvata è stata letta. */
  ready: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

interface Props {
  children: ReactNode;
  /** Solo per i test: lingue del telefono simulate. */
  deviceTags?: string[];
}

export function I18nProvider({ children, deviceTags }: Props) {
  const locales = useLocales();
  const [stored, setStored] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((value) => setStored((current) => current ?? value))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const language = resolveLanguage(deviceTags ?? locales.map((locale) => locale.languageTag), stored);

  const setLanguage = useCallback(async (next: AppLanguage) => {
    setStored(next);
    // La lingua vale comunque per questa sessione anche se il telefono non riesce a salvarla.
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const value = useMemo(() => ({ language, setLanguage, ready }), [language, setLanguage, ready]);

  return (
    <LanguageContext.Provider value={value}>
      <IntlProvider
        locale={language}
        messages={getMessages(language)}
        timeZone={TIME_ZONE}
        onError={(error) => {
          if (__DEV__) console.warn(error.message);
        }}
      >
        {children}
      </IntlProvider>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage richiede <I18nProvider>');
  return value;
}
