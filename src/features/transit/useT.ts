// I tipi di use-intl non conoscono le chiavi dei cataloghi: qui si tipizza una volta sola.
//   const t = useTransitT();            // app.transit
//   const m = useTransitT('map');       // app.transit.map
import { useTranslations } from 'use-intl';

export type TransitTranslate = (key: string, values?: Record<string, string | number>) => string;

export function useTransitT(path?: string): TransitTranslate {
  return useTranslations((path ? `app.transit.${path}` : 'app.transit') as never) as unknown as TransitTranslate;
}
