// I tipi di use-intl non conoscono le chiavi dei cataloghi: qui si tipizza una volta sola.
//   const t = useGuideT();                      // testi comuni: app.guide
//   const a = useGuideT('worlds.aeroporto');    // testi di un mondo: app.guide.worlds.aeroporto
import type { ReactNode } from 'react';
import { useTranslations } from 'use-intl';

export type GuideTranslate = ((key: string, values?: Record<string, string | number>) => string) & {
  raw(key: string): unknown;
  has(key: string): boolean;
  rich(key: string, values?: Record<string, string | number | ((chunks: ReactNode) => ReactNode)>): ReactNode;
};

export function useGuideT(path?: string): GuideTranslate {
  return useTranslations((path ? `app.guide.${path}` : 'app.guide') as never) as unknown as GuideTranslate;
}

/** Un catalogo del sito (per esempio `shuttle`), tipizzato come `useGuideT`. */
export const useSiteT = (namespace: string): GuideTranslate => useTranslations(namespace as never) as unknown as GuideTranslate;
