// Unisce i cataloghi del sito (src/site/messages, copiati) e quelli solo dell'app
// (src/i18n/app/<area>.<lingua>.json, montati sotto `app.<area>`). Ciò che manca in una lingua
// ripiega sull'italiano, come sul sito.
//
//   useTranslations('searchBar')    -> catalogo del sito
//   useTranslations('app.explore')  -> src/i18n/app/explore.<lingua>.json
import type { AbstractIntlMessages } from 'use-intl';

import siteEn from '@/site/messages/en.json';
import siteFr from '@/site/messages/fr.json';
import siteIt from '@/site/messages/it.json';
import sitePl from '@/site/messages/pl.json';

import accountEn from './app/account.en.json';
import accountFr from './app/account.fr.json';
import accountIt from './app/account.it.json';
import accountPl from './app/account.pl.json';
import bookingEn from './app/booking.en.json';
import bookingFr from './app/booking.fr.json';
import bookingIt from './app/booking.it.json';
import bookingPl from './app/booking.pl.json';
import coreEn from './app/core.en.json';
import coreFr from './app/core.fr.json';
import coreIt from './app/core.it.json';
import corePl from './app/core.pl.json';
import eventsEn from './app/events.en.json';
import eventsFr from './app/events.fr.json';
import eventsIt from './app/events.it.json';
import eventsPl from './app/events.pl.json';
import { guideCatalogs } from './app/guide';
import mapEn from './app/map.en.json';
import mapFr from './app/map.fr.json';
import mapIt from './app/map.it.json';
import mapPl from './app/map.pl.json';
import transitEn from './app/transit.en.json';
import transitFr from './app/transit.fr.json';
import transitIt from './app/transit.it.json';
import transitPl from './app/transit.pl.json';
import walkEn from './app/walk.en.json';
import walkFr from './app/walk.fr.json';
import walkIt from './app/walk.it.json';
import walkPl from './app/walk.pl.json';
import exploreEn from './app/explore.en.json';
import exploreFr from './app/explore.fr.json';
import exploreIt from './app/explore.it.json';
import explorePl from './app/explore.pl.json';

import type { AppLanguage } from './languages';

export const APP_AREAS = ['core', 'explore', 'booking', 'account', 'events', 'guide', 'map', 'transit', 'walk'] as const;
export type AppArea = (typeof APP_AREAS)[number];

export const appCatalogs: Record<AppArea, Record<AppLanguage, object>> = {
  core: { it: coreIt, en: coreEn, fr: coreFr, pl: corePl },
  explore: { it: exploreIt, en: exploreEn, fr: exploreFr, pl: explorePl },
  booking: { it: bookingIt, en: bookingEn, fr: bookingFr, pl: bookingPl },
  account: { it: accountIt, en: accountEn, fr: accountFr, pl: accountPl },
  events: { it: eventsIt, en: eventsEn, fr: eventsFr, pl: eventsPl },
  guide: guideCatalogs,
  map: { it: mapIt, en: mapEn, fr: mapFr, pl: mapPl },
  transit: { it: transitIt, en: transitEn, fr: transitFr, pl: transitPl },
  walk: { it: walkIt, en: walkEn, fr: walkFr, pl: walkPl },
};

const siteCatalogs: Record<AppLanguage, object> = { it: siteIt, en: siteEn, fr: siteFr, pl: sitePl };

type Tree = Record<string, unknown>;
const isTree = (value: unknown): value is Tree => typeof value === 'object' && value !== null && !Array.isArray(value);

export function mergeMessages(base: object, override: object): Tree {
  const out: Tree = { ...(base as Tree) };
  for (const [key, value] of Object.entries(override)) {
    const current = out[key];
    if (isTree(current) && isTree(value)) out[key] = mergeMessages(current, value);
    else if (value !== '' && value !== null && value !== undefined) out[key] = value;
  }
  return out;
}

const cache = new Map<AppLanguage, AbstractIntlMessages>();

export function getMessages(language: AppLanguage): AbstractIntlMessages {
  const cached = cache.get(language);
  if (cached) return cached;
  const site = mergeMessages(siteCatalogs.it, siteCatalogs[language]);
  const app = Object.fromEntries(
    APP_AREAS.map((area) => [area, mergeMessages(appCatalogs[area].it, appCatalogs[area][language])])
  );
  const messages = { ...site, app } as AbstractIntlMessages;
  cache.set(language, messages);
  return messages;
}
