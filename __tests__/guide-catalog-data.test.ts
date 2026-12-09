import { CATALOG, CATALOG_BY_ID, catalogPlace, placeHref } from '@/features/guide/catalog';
import { CATALOG_CATEGORIES, CATALOG_TAGS, PHOTO_LICENSE_KINDS } from '@/features/guide/catalog/types';
import { MARKET_BY_ID } from '@/features/guide/worlds/cibo/data';
import { MUSEUM_BY_ID } from '@/features/guide/worlds/musei/data';
import { ROUTES } from '@/features/guide/routes/data';

const LANGS = ['it', 'en', 'fr', 'pl'] as const;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** Palermo e dintorni (Monreale, Monte Pellegrino): fuori da qui un punto è sbagliato. */
const BOX = { south: 38.0, north: 38.25, west: 13.2, east: 13.45 };

describe('catalogo della guida: integrità dei dati', () => {
  it('ha un numero credibile di luoghi e nessun id doppio', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(60);
    expect(new Set(CATALOG.map((p) => p.id)).size).toBe(CATALOG.length);
  });

  it('usa solo categorie ed etichette note, e ogni categoria principale è coperta', () => {
    for (const place of CATALOG) {
      expect(CATALOG_CATEGORIES).toContain(place.category);
      for (const tag of place.tags) expect(CATALOG_TAGS).toContain(tag);
      expect(place.visitMinutes).toBeGreaterThan(0);
      expect(place.name.trim()).not.toBe('');
      expect(place.zone.trim()).not.toBe('');
    }
    for (const category of ['monument', 'church', 'palace', 'museum', 'market', 'district', 'garden', 'landmark'] as const) {
      expect(CATALOG.filter((p) => p.category === category).length).toBeGreaterThan(0);
    }
  });

  it('ogni luogo ha coordinate dentro Palermo e la fonte delle coordinate', () => {
    for (const place of CATALOG) {
      const { lat, lng } = place.coordinates;
      expect(lat).toBeGreaterThan(BOX.south);
      expect(lat).toBeLessThan(BOX.north);
      expect(lng).toBeGreaterThan(BOX.west);
      expect(lng).toBeLessThan(BOX.east);
      expect(place.coordinatesSource).toMatch(/^https:\/\//);
    }
  });

  it('ha fonte https e data di verifica ISO per ogni luogo', () => {
    for (const place of CATALOG) {
      expect(place.source).toMatch(/^https:\/\//);
      expect(place.verifiedAt).toMatch(ISO_DAY);
      expect(place.wikipedia).toMatch(/^https:\/\/it\.wikipedia\.org\/wiki\//);
      expect(place.wikidata).toMatch(/^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/);
      if (place.officialUrl) expect(place.officialUrl).toMatch(/^https:\/\//);
    }
  });

  it('ha un riassunto in tutte e quattro le lingue, una frase senza segnaposto', () => {
    for (const place of CATALOG) {
      for (const language of LANGS) {
        const text = place.summary[language];
        expect(typeof text).toBe('string');
        expect(text.trim().length).toBeGreaterThan(15);
        expect(text.length).toBeLessThan(220);
        expect(text).not.toMatch(/[{}<>]|TODO|undefined/);
      }
    }
  });

  it('non inventa orari: solo dove c’è un dato verificato di un mondo della guida', () => {
    for (const place of CATALOG) {
      if (place.hours || place.schedule) expect(place.ref).toBeDefined();
      if (place.ref === 'musei') expect(place.schedule).toBeDefined();
    }
  });

  it('per i luoghi dei mondi, coordinate e fonte sono quelle del mondo (un dato, una casa)', () => {
    for (const place of CATALOG) {
      if (place.ref === 'musei') expect(place.coordinates).toEqual(MUSEUM_BY_ID[place.id].coordinates);
      if (place.ref === 'cibo') expect(place.coordinates).toEqual(MARKET_BY_ID[place.id].coordinates);
    }
  });

  it('cerca per id e dà la rotta della scheda', () => {
    expect(catalogPlace('quattro-canti')?.id).toBe('quattro-canti');
    expect(catalogPlace('non-esiste')).toBeUndefined();
    expect(CATALOG_BY_ID['kalsa']).toBeDefined();
    expect(placeHref('kalsa')).toEqual({ pathname: '/guida/luogo/[id]', params: { id: 'kalsa' } });
  });
});

describe('catalogo della guida: foto di Wikimedia Commons', () => {
  const withPhoto = CATALOG.filter((p) => p.photo);

  it('quasi tutti i luoghi hanno una foto, gli altri mostrano il segnaposto', () => {
    expect(withPhoto.length / CATALOG.length).toBeGreaterThan(0.85);
  });

  it('ogni foto ha licenza ammessa (pubblico dominio, CC0, CC BY, CC BY-SA), mai NC né ND', () => {
    for (const { id, photo } of withPhoto.map((p) => ({ id: p.id, photo: p.photo! }))) {
      expect(PHOTO_LICENSE_KINDS).toContain(photo.licenseKind);
      expect(`${photo.license}`).not.toMatch(/\b(NC|ND)\b|non[- ]?commercial|no[- ]?deriv/i);
      expect(photo.license.trim()).not.toBe('');
      expect(photo.checkedAt).toMatch(ISO_DAY);
      if (photo.licenseUrl) expect(photo.licenseUrl).toMatch(/^https:\/\/(creativecommons\.org|commons\.wikimedia\.org)\//);
      expect(id).toBeTruthy();
    }
  });

  it('ogni foto ha autore (obbligatorio per CC BY e CC BY-SA), pagina del file e miniature sui server di Wikimedia', () => {
    for (const place of withPhoto) {
      const photo = place.photo!;
      if (photo.licenseKind === 'by' || photo.licenseKind === 'by-sa') {
        expect(`${place.id}: ${photo.author.trim()}`).not.toBe(`${place.id}: `);
        expect(photo.licenseUrl).toMatch(/^https:\/\//);
      }
      expect(photo.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(photo.thumbUrl).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
      expect(photo.url).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
      expect(photo.thumbUrl).toMatch(/\/500px-/);
      expect(photo.url).toMatch(/\/960px-/);
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);
    }
  });

  it('nessun autore o testo di licenza contiene markup grezzo', () => {
    for (const place of withPhoto) {
      expect(place.photo!.author).not.toMatch(/<[a-z]/i);
      expect(place.photo!.license).not.toMatch(/<[a-z]/i);
    }
  });
});

describe('percorsi suggeriti: le tappe esistono nel catalogo', () => {
  it('ogni tappa di ogni percorso è un luogo del catalogo, senza doppioni', () => {
    for (const route of ROUTES) {
      const ids = route.stops.map((s) => s.placeId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(`${route.id}:${id}:${catalogPlace(id) ? 'ok' : 'manca'}`).toBe(`${route.id}:${id}:ok`);
      expect(catalogPlace(route.coverId)).toBeDefined();
    }
  });
});
