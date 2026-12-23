import { ALL_PLACES, CATALOG, OUTSIDE_PLACES } from '@/features/guide/catalog/data';
import { PHOTO_LICENSE_KINDS, type PlacePhoto } from '@/features/guide/catalog/types';
import { DISHES } from '@/features/guide/worlds/cibo/data';
import { DISH_MEDIA } from '@/features/guide/worlds/cibo/dishMedia';
import { BEACHES } from '@/features/guide/worlds/spiagge/data';

const LANGS = ['it', 'en', 'fr', 'pl'] as const;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Le stesse regole per ogni foto mostrata: licenza ammessa, credito completo, miniature di Wikimedia. */
function checkPhoto(owner: string, photo: PlacePhoto) {
  expect(PHOTO_LICENSE_KINDS).toContain(photo.licenseKind);
  expect(photo.license).not.toMatch(/\b(NC|ND)\b|non[- ]?commercial|no[- ]?deriv|<[a-z]/i);
  expect(photo.license.trim()).not.toBe('');
  expect(photo.author).not.toMatch(/<[a-z]/i);
  // Il credito è un nome: niente note, contatti o frasi di servizio di Commons.
  expect(photo.author).not.toMatch(/machine-readable|taken by|\(at\)|@|User:|uploader/i);
  if (photo.licenseKind === 'by' || photo.licenseKind === 'by-sa') {
    expect(`${owner}: ${photo.author.trim()}`).not.toBe(`${owner}: `);
    expect(photo.licenseUrl).toMatch(/^https:\/\//);
  }
  expect(photo.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  expect(photo.thumbUrl).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\/.*\/500px-/);
  expect(photo.url).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\/.*\/960px-/);
  expect(photo.checkedAt).toMatch(ISO_DAY);
}

const files = (photos: readonly (PlacePhoto | null)[]) => photos.flatMap((p) => (p ? [p.file] : []));

describe('gallerie delle schede', () => {
  it('al massimo 5 foto oltre la copertina, ognuna con licenza e credito', () => {
    for (const place of ALL_PLACES) {
      const gallery = place.gallery ?? [];
      expect(gallery.length).toBeLessThanOrEqual(5);
      for (const photo of gallery) checkPhoto(place.id, photo);
    }
  });

  it('nessun doppione fra copertina e galleria', () => {
    for (const place of ALL_PLACES) {
      const all = files([place.photo, ...(place.gallery ?? [])]);
      expect(`${place.id}: ${new Set(all).size}`).toBe(`${place.id}: ${all.length}`);
    }
  });

  it('per le Catacombe dei Cappuccini nessuna immagine', () => {
    const place = CATALOG.find((p) => p.id === 'catacombe-cappuccini')!;
    expect([place.photo, ...(place.gallery ?? [])].filter(Boolean)).toEqual([]);
  });
});

describe('schede fuori città', () => {
  it('id unici anche insieme al catalogo', () => {
    expect(new Set(ALL_PLACES.map((p) => p.id)).size).toBe(ALL_PLACES.length);
  });

  it('complete: coordinate, fonte, copertina, galleria e quattro lingue', () => {
    expect(OUTSIDE_PLACES).toHaveLength(12);
    for (const place of OUTSIDE_PLACES) {
      // Sicilia occidentale.
      expect(place.coordinates.lat).toBeGreaterThan(37.5);
      expect(place.coordinates.lat).toBeLessThan(38.3);
      expect(place.coordinates.lng).toBeGreaterThan(12.3);
      expect(place.coordinates.lng).toBeLessThan(14.2);
      expect(place.coordinatesSource).toMatch(/^https:\/\//);
      expect(place.source).toMatch(/^https:\/\//);
      expect(place.verifiedAt).toMatch(ISO_DAY);
      checkPhoto(place.id, place.photo!);
      expect(place.gallery!.length).toBeGreaterThan(0);
      for (const language of LANGS) {
        expect(place.summary[language].trim().length).toBeGreaterThan(15);
        expect(place.summary[language].length).toBeLessThan(220);
      }
    }
  });

  it('le spiagge usano il punto del mondo «spiagge»', () => {
    for (const place of OUTSIDE_PLACES.filter((p) => p.ref === 'spiagge')) {
      expect(place.coordinates).toEqual(BEACHES.find((b) => b.id === place.id)!.coordinates);
    }
  });
});

describe('schede dei piatti', () => {
  it('ogni piatto ha testo in quattro lingue, fonte e data', () => {
    expect(Object.keys(DISH_MEDIA).sort()).toEqual(DISHES.map((d) => d.id).sort());
    for (const media of Object.values(DISH_MEDIA)) {
      for (const language of LANGS) expect(media.summary[language].trim().length).toBeGreaterThan(15);
      expect(media.source).toMatch(/^https:\/\/it\.wikipedia\.org\/wiki\//);
      expect(media.verifiedAt).toMatch(ISO_DAY);
    }
  });

  it('da 1 a 4 foto per piatto, tranne la quarume che su Commons non ne ha', () => {
    for (const [id, media] of Object.entries(DISH_MEDIA)) {
      expect(media.photos.length).toBeLessThanOrEqual(4);
      if (id !== 'quarume') expect(media.photos.length).toBeGreaterThan(0);
      expect(new Set(files(media.photos)).size).toBe(media.photos.length);
      for (const photo of media.photos) checkPhoto(id, photo);
    }
  });
});
