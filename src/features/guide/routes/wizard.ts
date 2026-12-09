// «La tua giornata»: dalle risposte (interessi, ritmo, orario, durata, pranzo) compone un percorso
// ordinato per vicinanza e per orari di apertura. Funzioni pure: i luoghi e l'ora arrivano da fuori.
// Regole, tutte dichiarate: i luoghi con orari verificati entrano solo se sono aperti per tutta la
// sosta; quelli senza orari verificati (piazze, chiese senza fonte) entrano «da verificare»; i
// mercati del mattino non entrano dopo le 13:30; il pranzo di cibo di strada è una sola tappa,
// tra le 12:00 e le 14:30. Nessun dato esce dal telefono.
import { distanceKm, PALERMO_CENTER } from '../geo';
import { romeInstant } from '../hours';
import type { LatLng } from '../model';
import { isOpenAt } from '../catalog/logic';
import type { CatalogPlace } from '../catalog/types';
import { walkMinutes } from '../catalog/walking';

import type { GuideRoute, RouteStop } from './model';

export const WIZARD_INTERESTS = ['arabNorman', 'baroque', 'liberty', 'churches', 'museums', 'history', 'gardens', 'panorama', 'markets'] as const;
export type WizardInterest = (typeof WIZARD_INTERESTS)[number];

export const WIZARD_PACES = ['relaxed', 'balanced', 'intense'] as const;
export type WizardPace = (typeof WIZARD_PACES)[number];

export const WIZARD_STARTS = [9 * 60, 10 * 60, 14 * 60, 17 * 60] as const;
export const WIZARD_DURATIONS = [180, 300, 480] as const;

export interface WizardAnswers {
  interests: WizardInterest[];
  pace: WizardPace;
  /** Minuti da mezzanotte (ora di Roma). */
  startMinutes: number;
  durationMinutes: number;
  lunch: boolean;
  /** Il giorno della visita, `AAAA-MM-GG`: serve agli orari di apertura. */
  day: string;
  /** Da dove si parte; predefinito il centro. */
  from?: LatLng;
}

const matchers: Record<WizardInterest, (place: CatalogPlace) => boolean> = {
  arabNorman: (p) => p.tags.includes('arabNorman'),
  baroque: (p) => p.tags.includes('baroque'),
  liberty: (p) => p.tags.includes('liberty'),
  churches: (p) => p.category === 'church',
  museums: (p) => p.category === 'museum' || p.tags.includes('art') || p.tags.includes('archaeology'),
  history: (p) => p.category === 'monument' || p.category === 'district' || p.tags.includes('history'),
  gardens: (p) => p.category === 'garden' || p.tags.includes('nature'),
  panorama: (p) => p.tags.includes('panorama') || p.tags.includes('seafront'),
  markets: (p) => p.category === 'market',
};

export const matchesInterest = (place: CatalogPlace, interest: WizardInterest): boolean => matchers[interest](place);

interface PaceRules {
  stayFactor: number;
  maxStops: number;
  /** Tratta massima fra due tappe, in minuti a piedi stimati. */
  maxLeg: number;
}
const PACE: Record<WizardPace, PaceRules> = {
  relaxed: { stayFactor: 1.25, maxStops: 4, maxLeg: 20 },
  balanced: { stayFactor: 1, maxStops: 6, maxLeg: 25 },
  intense: { stayFactor: 0.8, maxStops: 9, maxLeg: 30 },
};

export const LUNCH_FROM = 12 * 60;
export const LUNCH_UNTIL = 14 * 60 + 30;
const LUNCH_STAY = 60;
const MORNING_ONLY_UNTIL = 13 * 60 + 30;
/** Fuori da questo raggio dal centro entrano solo i luoghi «di mare» (Mondello), mai a pezzi dentro una giornata a piedi. */
export const CITY_RADIUS_KM = 6;

/** L'istante (Date) di un giorno e di una ora di Roma. */
export function atRome(day: string, minutes: number): Date {
  const [y, m, d] = day.split('-').map(Number);
  let guess = new Date(Date.UTC(y, m - 1, d, 0, 0) + minutes * 60_000);
  for (let i = 0; i < 2; i += 1) {
    const rome = romeInstant(guess);
    const wantedDay = Date.UTC(y, m - 1, d) / 86_400_000;
    const gotDay = Date.parse(`${rome.date}T00:00:00Z`) / 86_400_000;
    const diff = (wantedDay - gotDay) * 1440 + (minutes - rome.minutes);
    if (diff === 0) break;
    guess = new Date(guess.getTime() + diff * 60_000);
  }
  return guess;
}

/** Il luogo può essere visitato da `from` per `stay` minuti: aperto per tutta la sosta, se gli orari sono verificati. */
export function canVisit(place: CatalogPlace, day: string, from: number, stay: number): boolean {
  if (place.tags.includes('morning') && place.category === 'market' && from >= MORNING_ONLY_UNTIL) return false;
  const start = isOpenAt(place, atRome(day, from));
  const end = isOpenAt(place, atRome(day, Math.max(from, from + stay - 5)));
  return start !== false && end !== false;
}

export const hasVerifiedHours = (place: CatalogPlace): boolean => Boolean(place.schedule || place.hours);

export interface WizardResult {
  route: GuideRoute;
  /** Perché la giornata è corta o vuota. */
  warnings: ('fewStops' | 'noMatches' | 'noLunch')[];
}

export function composeDay(answers: WizardAnswers, catalog: readonly CatalogPlace[], id = 'la-tua-giornata'): WizardResult {
  const rules = PACE[answers.pace];
  const end = answers.startMinutes + answers.durationMinutes;
  const origin = answers.from ?? PALERMO_CENTER.coordinates;
  const warnings: WizardResult['warnings'] = [];
  const wantsSea = answers.interests.includes('panorama');

  const eligible = catalog.filter((place) => {
    if (place.category === 'food') return false;
    if (place.category === 'market' && !answers.interests.includes('markets')) return false;
    if (distanceKm(PALERMO_CENTER.coordinates, place.coordinates) > CITY_RADIUS_KM && !(wantsSea && place.tags.includes('sea'))) return false;
    return answers.interests.some((interest) => matchers[interest](place));
  });
  const score = (place: CatalogPlace) => answers.interests.filter((interest) => matchers[interest](place)).length;
  const lunchOptions = catalog.filter((place) => place.category === 'food' || place.category === 'market' || place.tags.includes('streetfood'));

  const stops: RouteStop[] = [];
  const used = new Set<string>();
  let clock = answers.startMinutes;
  let here: LatLng = origin;
  let lunchDone = !answers.lunch;

  const stayOf = (place: CatalogPlace) => Math.max(10, Math.round((place.visitMinutes * rules.stayFactor) / 5) * 5);

  while (stops.length < rules.maxStops + (answers.lunch ? 1 : 0)) {
    // Il pranzo: la prima volta che l'orologio entra nella finestra, o se la prossima tappa lo supererebbe.
    if (!lunchDone && clock >= LUNCH_FROM - 15) {
      const choice = lunchOptions
        .filter((place) => !used.has(place.id))
        .filter((place) => {
          const arrive = clock + walkMinutes(here, place.coordinates);
          return arrive >= LUNCH_FROM - 15 && arrive + LUNCH_STAY <= Math.max(end, LUNCH_UNTIL + 30) && canVisit(place, answers.day, arrive, LUNCH_STAY);
        })
        .sort((a, b) => walkMinutes(here, a.coordinates) - walkMinutes(here, b.coordinates))[0];
      lunchDone = true;
      if (choice && clock + walkMinutes(here, choice.coordinates) <= LUNCH_UNTIL) {
        clock += walkMinutes(here, choice.coordinates) + LUNCH_STAY;
        here = choice.coordinates;
        used.add(choice.id);
        stops.push({ placeId: choice.id, stayMinutes: LUNCH_STAY, lunch: true });
        continue;
      }
    }

    const next = eligible
      .filter((place) => !used.has(place.id))
      .map((place) => {
        const walk = walkMinutes(here, place.coordinates);
        const stay = stayOf(place);
        return { place, walk, stay, arrive: clock + walk };
      })
      .filter((c) => (stops.length === 0 || c.walk <= rules.maxLeg) && c.arrive + c.stay <= end && canVisit(c.place, answers.day, c.arrive, c.stay))
      // Più vicino conta di più; un luogo che soddisfa più interessi vale 6 minuti di cammino.
      .sort((a, b) => a.walk - 6 * (score(a.place) - 1) - (b.walk - 6 * (score(b.place) - 1)) || a.place.name.localeCompare(b.place.name, 'it'))[0];
    if (!next) break;
    used.add(next.place.id);
    clock = next.arrive + next.stay;
    here = next.place.coordinates;
    stops.push({ placeId: next.place.id, stayMinutes: next.stay });
  }

  if (answers.lunch && !stops.some((stop) => stop.lunch)) warnings.push('noLunch');
  if (answers.interests.length === 0 || eligible.length === 0) warnings.push('noMatches');
  else if (stops.length < 2) warnings.push('fewStops');

  return {
    route: {
      id,
      kind: 'custom',
      title: { it: 'La tua giornata', en: 'Your day', fr: 'Votre journée', pl: 'Twój dzień' },
      lead: { it: '', en: '', fr: '', pl: '' },
      coverId: stops[0]?.placeId ?? 'quattro-canti',
      stops,
      startMinutes: answers.startMinutes,
      day: answers.day,
    },
    warnings,
  };
}
