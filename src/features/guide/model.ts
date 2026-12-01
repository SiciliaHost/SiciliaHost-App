// Modello dati della Guida di Palermo: un luogo (`GuidePlace`) e i testi che servono in quattro
// lingue. Ogni dato che arriva da una fonte porta `source` e `verifiedAt`: niente cifre, orari o
// numeri senza fonte (se manca, si scrive «sul sito ufficiale» e si dà il link).
import type { AppLanguage } from '@/i18n';

export interface LatLng {
  lat: number;
  lng: number;
}

/** Un testo in tutte e quattro le lingue (il tipo le pretende tutte; un test le controlla non vuote). */
export type GuideText = Record<AppLanguage, string>;

/** Da dove viene un dato e quando è stato controllato. `verifiedAt` è un giorno `AAAA-MM-GG`. */
export interface Sourced {
  /** Indirizzo della fonte ufficiale (https://…). */
  source: string;
  verifiedAt: string;
}

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** Fascia oraria nell'ora di Roma, «HH:MM». `to` può essere «24:00»; se `to` <= `from` la fascia passa la mezzanotte. */
export interface TimeRange {
  from: string;
  to: string;
}

/** Giorni senza voce, o con elenco vuoto, sono chiuso. */
export type WeeklyHours = Partial<Record<Weekday, TimeRange[]>>;

export interface GuidePlace extends Sourced {
  id: string;
  /** Nome proprio: non si traduce. */
  name: string;
  /** Quartiere o località (nome proprio). */
  zone: string;
  coordinates: LatLng;
  address?: string;
  hours?: WeeklyHours;
  /** Quando gli orari sono stagionali o non certi: «controlla sul sito ufficiale». */
  hoursNote?: GuideText;
  /** Prezzo o indicazioni d'ingresso: solo se la fonte lo dice. */
  price?: GuideText;
  directions?: GuideText;
  /** Numero da chiamare (cifre e «+»). */
  phone?: string;
  officialUrl?: string;
}

/** Da dove si misura la distanza: il centro di Palermo, o la casa (solo dal Guest Hub di una prenotazione confermata). */
export type GuideOrigin = { kind: 'center' | 'home'; coordinates: LatLng };

export const isoDay = /^\d{4}-\d{2}-\d{2}$/;
