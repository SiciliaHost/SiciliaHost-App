import type { ImageURISource } from 'react-native';

export interface PhotoCreditData {
  author: string;
  /** Nome breve della licenza («CC BY-SA 4.0»). */
  license: string;
  licenseUrl: string;
  /** Pagina di origine della foto. */
  sourceUrl: string;
}

export interface GalleryPhoto {
  /** La foto della striscia, completa di eventuali intestazioni HTTP. */
  source: ImageURISource;
  /** Versione grande per il visore; senza, si usa `source`. */
  fullSource?: ImageURISource;
  credit?: PhotoCreditData;
}
