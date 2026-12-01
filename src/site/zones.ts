// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/zones.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// Zone landing pages (/{locale}/case-vacanza/{slug}), built from the zones of the published houses.
// Hosts write a zone as "Palermo — Kalsa" (city, then district) or just "Mondello": every prefix
// becomes a page, so "Palermo — Kalsa" feeds both /case-vacanza/palermo and
// /case-vacanza/palermo-kalsa. A page exists only while at least one published house is in it.
// Hand-written texts (messages: zones.texts.{key}) are matched on the zone's most specific part;
// a zone without one is still browsable but kept out of search engines (thin page).

export const ZONE_BASE_PATH = '/case-vacanza';

export function splitZone(zone: string): string[] {
  return zone
    .split(/\s+[—–-]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Keys of zones with a written text, and the spellings hosts may use for them. */
const ZONE_TEXT_ALIASES: Record<string, string[]> = {
  palermo: [],
  'centro-storico': ['centro', 'quattro-canti'],
  kalsa: ['la-kalsa'],
  vucciria: ['la-vucciria'],
  ballaro: ['albergheria'],
  capo: ['il-capo', 'seralcadio'],
  politeama: ['liberta', 'via-liberta', 'politeama-liberta'],
  mondello: [],
  sferracavallo: [],
  'isola-delle-femmine': [],
  terrasini: [],
  cefalu: [],
  monreale: [],
  bagheria: [],
};

export const ZONE_TEXT_KEYS = Object.keys(ZONE_TEXT_ALIASES);

const ALIAS_TO_KEY = new Map<string, string>(
  Object.entries(ZONE_TEXT_ALIASES).flatMap(([key, aliases]) => [key, ...aliases].map((a) => [a, key] as const))
);

/** Text key for a zone given as its parts, matched on the most specific part. */
export function zoneTextKey(parts: string[]): string | undefined {
  const last = parts[parts.length - 1];
  return last ? ALIAS_TO_KEY.get(slugify(last)) : undefined;
}

export interface Zone {
  slug: string;
  /** Host spelling, city first: ["Palermo", "Kalsa"]. */
  parts: string[];
  textKey?: string;
  propertyIds: string[];
}

function prefixes(zone: string): string[][] {
  const parts = splitZone(zone);
  return parts.map((_, i) => parts.slice(0, i + 1));
}

/** Every zone with at least one house, cities before their districts, then by name. */
export function buildZones(properties: { id: string; zone: string }[]): Zone[] {
  const bySlug = new Map<string, Zone>();
  for (const p of properties) {
    for (const parts of prefixes(p.zone)) {
      const slug = parts.map(slugify).filter(Boolean).join('-');
      if (!slug) continue;
      const z = bySlug.get(slug) ?? { slug, parts, textKey: zoneTextKey(parts), propertyIds: [] };
      if (!z.propertyIds.includes(p.id)) z.propertyIds.push(p.id);
      bySlug.set(slug, z);
    }
  }
  return [...bySlug.values()].sort(
    (a, b) => a.parts[0].localeCompare(b.parts[0], 'it') || a.parts.length - b.parts.length || a.slug.localeCompare(b.slug)
  );
}

/** The most specific zone page a house belongs to. */
export function zoneSlugOf(zone: string): string | undefined {
  const slug = splitZone(zone).map(slugify).filter(Boolean).join('-');
  return slug || undefined;
}

/** "Kalsa, Palermo" for a district, "Mondello" for a single place. */
export function zonePlace(parts: string[]): string {
  return parts.length < 2 ? (parts[0] ?? '') : [...parts.slice(1), parts[0]].join(', ');
}

export function zonePath(slug: string): string {
  return `${ZONE_BASE_PATH}/${slug}`;
}

/** A page worth indexing: a written text and at least one house. */
export function isIndexableZone(zone: Zone): boolean {
  return !!zone.textKey && zone.propertyIds.length > 0;
}
