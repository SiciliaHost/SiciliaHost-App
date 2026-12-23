// La scelta della curiosità da raccontare mentre si cammina. Funzioni pure: il tempo arriva da fuori.
import { distanceKm } from '@/features/guide/geo';
import type { LatLng } from '@/features/guide/model';

import type { Story, StoryMemory } from './types';

/** Pausa minima fra una curiosità e la successiva. */
export const STORY_GAP_MS = 3 * 60 * 1000;
/** Sotto questa distanza dalla prossima svolta si tace: l'indicazione ha la precedenza. */
export const TURN_QUIET_M = 40;
/** Due storie più vicine fra loro di così sono «nello stesso punto»: decide il catalogo. */
export const SAME_SPOT_M = 5;

export interface PickOptions {
  at: LatLng;
  now: number;
  memory: StoryMemory;
  nextTurnInM: number | null;
}

/**
 * La storia più vicina entro il suo raggio, fra quelle non ancora raccontate. A parità di punto passa
 * prima quella di un luogo che non ha già una scheda nel catalogo.
 */
export function pickFrom(stories: readonly Story[], { at, now, memory, nextTurnInM }: PickOptions): Story | null {
  if (nextTurnInM !== null && nextTurnInM < TURN_QUIET_M) return null;
  if (memory.lastAt !== null && now - memory.lastAt < STORY_GAP_MS) return null;

  const inRange = stories
    .filter((story) => !memory.told.includes(story.id))
    .map((story) => ({ story, meters: distanceKm(at, story) * 1000 }))
    .filter(({ story, meters }) => meters <= story.radiusM)
    .sort((a, b) => a.meters - b.meters);

  const nearest = inRange[0];
  if (!nearest) return null;
  const sameSpot = inRange.filter(({ story }) => distanceKm(story, nearest.story) * 1000 <= SAME_SPOT_M);
  return (sameSpot.find(({ story }) => !story.placeId) ?? nearest).story;
}
