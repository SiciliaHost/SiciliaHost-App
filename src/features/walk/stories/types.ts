import type { GuideText, Sourced } from '@/features/guide/model';

/** Una curiosità legata a un punto della città. `name` è il nome proprio: fa da titolo alla notifica. */
export interface Story extends Sourced {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** Entro quanti metri si racconta. */
  radiusM: number;
  /** Se il luogo ha già una scheda nel catalogo. */
  placeId?: string;
  text: GuideText;
}

/** Cosa si è già raccontato in questa passeggiata, e quando l'ultima volta (epoch ms). */
export interface StoryMemory {
  told: string[];
  lastAt: number | null;
}
