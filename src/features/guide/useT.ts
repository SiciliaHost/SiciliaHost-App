// I tipi di use-intl non conoscono le chiavi dei cataloghi: qui si tipizza una volta sola.
//   const t = useGuideT();                      // testi comuni: app.guide
//   const a = useGuideT('worlds.aeroporto');    // testi di un mondo: app.guide.worlds.aeroporto
import { useTranslations } from 'use-intl';

export type GuideTranslate = ((key: string, values?: Record<string, string | number>) => string) & { raw(key: string): unknown; has(key: string): boolean };

export function useGuideT(path?: string): GuideTranslate {
  return useTranslations((path ? `app.guide.${path}` : 'app.guide') as never) as unknown as GuideTranslate;
}
