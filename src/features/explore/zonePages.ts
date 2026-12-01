// Pagine di zona, costruite dalle zone delle case pubblicate (come sul sito).
import type { PublicProperty } from '@/api';
import { buildZones, type Zone } from '@/site/zones';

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
