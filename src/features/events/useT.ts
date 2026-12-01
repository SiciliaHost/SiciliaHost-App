// I tipi di use-intl non conoscono le chiavi dei cataloghi: qui si tipizza una volta sola.
//   const t = useT('guestHub');        // catalogo del sito
//   const a = useT('app.events.hub');  // testi dell'app
import { useTranslations } from 'use-intl';

export type Translate = ((key: string, values?: Record<string, string | number>) => string) & {
  raw(key: string): unknown;
};

export const useT = (namespace?: string) => useTranslations(namespace as never) as unknown as Translate;
