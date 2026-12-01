// Un evento può essere la copia di un altro: come sul sito, si va all'originale, ma solo se
// l'originale non si dice copia a sua volta (due copie che si rimandano farebbero un giro).
import { getEventDetail } from '@/api';
import type { PublicEventDetail } from '@/site/api';

export type EventLoad =
  | { kind: 'missing' }
  | { kind: 'redirect'; id: string }
  | { kind: 'event'; event: PublicEventDetail };

export async function loadEvent(
  id: string,
  get: (id: string) => Promise<PublicEventDetail | null> = getEventDetail
): Promise<EventLoad> {
  const event = await get(id);
  if (!event) return { kind: 'missing' };
  if (event.duplicateOf) {
    const original = await get(event.duplicateOf).catch(() => null);
    if (original && !original.duplicateOf) return { kind: 'redirect', id: original.id };
  }
  return { kind: 'event', event };
}
