// Pagine di zona, costruite dalle zone delle case pubblicate (come sul sito).
import type { PublicProperty } from '@/api';
import { buildZones, zonePlace, type Zone } from '@/site/zones';

export interface ZonePageData {
  zone: Zone;
  zones: Zone[];
  properties: PublicProperty[];
}

export function findZone(all: PublicProperty[], slug: string): ZonePageData | null {
  const zones = buildZones(all);
  const zone = zones.find((candidate) => candidate.slug === slug);
  if (!zone) return null;
  return { zone, zones, properties: all.filter((property) => zone.propertyIds.includes(property.id)) };
}

/** Le altre zone: prima quelle della stessa città. */
export function relatedZones(zones: Zone[], current: Zone): Zone[] {
  const sameCity = (zone: Zone) => Number(zone.parts[0] === current.parts[0]);
  return zones.filter((zone) => zone.slug !== current.slug).sort((a, b) => sameCity(b) - sameCity(a));
}

// --- Testi delle zone ---------------------------------------------------------------------------
// Sul sito vivono nel namespace `zones`: `zones.texts.<chiave>.{name,title,intro,description}`, con
// la chiave data da `zoneTextKey` (kalsa, mondello…), e i titoli `zones.{browseTitle,browseIntro,
// housesHeading,otherZones}`. L'app non li ha finché il namespace non è nel sync: allora si usano
// i testi generici di `app.explore.zones`. La scelta sta qui, pura, per poterla provare.
export interface ZoneCatalog {
  has(key: string): boolean;
  text(key: string): string;
}

export interface ZoneCopy {
  name: string;
  title: string;
  intro: string;
}

export interface GenericZoneCopy {
  title(place: string): string;
  intro(place: string): string;
}

export function zoneCopy(zone: Zone, site: ZoneCatalog, generic: GenericZoneCopy): ZoneCopy {
  const place = zonePlace(zone.parts);
  const base = zone.textKey ? `zones.texts.${zone.textKey}` : null;
  // Titolo e introduzione vanno insieme: un testo a metà non si mescola col generico.
  if (base && site.has(`${base}.title`) && site.has(`${base}.intro`)) {
    return {
      name: site.has(`${base}.name`) ? site.text(`${base}.name`) : place,
      title: site.text(`${base}.title`),
      intro: site.text(`${base}.intro`),
    };
  }
  return { name: place, title: generic.title(place), intro: generic.intro(place) };
}

/** Il nome breve per un link o un'intestazione: «Kalsa», o «Kalsa, Palermo» senza testo scritto. */
export function zoneLabel(zone: Zone, site: ZoneCatalog): string {
  const key = zone.textKey ? `zones.texts.${zone.textKey}.name` : null;
  return key && site.has(key) ? site.text(key) : zonePlace(zone.parts);
}

/** Un titolo di sezione: `zones.<key>` del sito se c'è, altrimenti quello dell'app. */
export function zoneText(site: ZoneCatalog, key: string, fallback: () => string): string {
  return site.has(`zones.${key}`) ? site.text(`zones.${key}`) : fallback();
}
