// I testi delle zone nella lingua dell'app: del sito se ci sono, altrimenti i generici.
// `useTranslations()` senza namespace: `has` non segnala errori se il namespace manca.
import { useTranslations } from 'use-intl';

import { useT } from './i18n';
import { zoneCopy, zoneLabel, zoneText, type ZoneCatalog, type ZoneCopy } from './zonePages';
import type { Zone } from '@/site/zones';

export interface ZoneTexts {
  copy(zone: Zone): ZoneCopy;
  label(zone: Zone): string;
  /** `browseTitle`, `browseIntro`, `housesHeading`, `otherZones`. */
  text(key: 'browseTitle' | 'browseIntro' | 'housesHeading' | 'otherZones'): string;
}

export function useZoneTexts(): ZoneTexts {
  const root = useTranslations() as unknown as ((key: string) => string) & { has(key: string): boolean };
  const app = useT('app.explore.zones');
  const site: ZoneCatalog = { has: (key) => root.has(key), text: (key) => root(key) };
  return {
    copy: (zone) =>
      zoneCopy(zone, site, {
        title: (place) => app('fallbackTitle', { place }),
        intro: (place) => app('fallbackIntro', { place }),
      }),
    label: (zone) => zoneLabel(zone, site),
    text: (key) => zoneText(site, key, () => app(key)),
  };
}
