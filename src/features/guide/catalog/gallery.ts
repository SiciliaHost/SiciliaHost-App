// Le foto del catalogo nella forma che vuole `PhotoGallery`: senza doppioni, con il nostro
// User-Agent (senza, Wikimedia risponde 403) e il credito di ciascuna.
import type { GalleryPhoto } from '@/ui';

import { photoSource } from './photoSource';
import type { PlacePhoto } from './types';

export function galleryPhotos(photos: readonly (PlacePhoto | null)[]): GalleryPhoto[] {
  const byFile = new Map<string, PlacePhoto>();
  for (const photo of photos) if (photo && !byFile.has(photo.file)) byFile.set(photo.file, photo);
  return [...byFile.values()].map(({ url, author, license, licenseUrl, sourceUrl }) => ({
    source: photoSource(url),
    fullSource: photoSource(url),
    credit: { author, license, licenseUrl, sourceUrl },
  }));
}
