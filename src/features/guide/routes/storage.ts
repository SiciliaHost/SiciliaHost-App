// «La tua giornata» resta SOLO sul telefono (AsyncStorage): niente backend, niente account, nessun
// dato di ospiti. Si salvano le risposte e il percorso composto; un salvataggio rovinato o di
// un'altra versione si ignora (e si ricompone).
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { GuideRoute } from './model';
import { WIZARD_DURATIONS, WIZARD_INTERESTS, WIZARD_PACES, WIZARD_STARTS, type WizardAnswers } from './wizard';

export const MY_DAY_KEY = 'guide.myDay.v1';

export interface SavedDay {
  answers: WizardAnswers;
  route: GuideRoute;
  savedAt: string;
}

const isText = (value: unknown): value is string => typeof value === 'string';

export function parseSavedDay(raw: string | null): SavedDay | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SavedDay> | null;
    const a = data?.answers;
    const r = data?.route;
    if (!a || !r || r.kind !== 'custom' || !Array.isArray(r.stops) || !isText(data?.savedAt)) return null;
    const interests = (Array.isArray(a.interests) ? a.interests : []).filter((i) => (WIZARD_INTERESTS as readonly string[]).includes(i));
    if (!(WIZARD_PACES as readonly string[]).includes(a.pace as string)) return null;
    if (typeof a.startMinutes !== 'number' || typeof a.durationMinutes !== 'number' || !isText(a.day)) return null;
    if (!(WIZARD_STARTS as readonly number[]).includes(a.startMinutes) || !(WIZARD_DURATIONS as readonly number[]).includes(a.durationMinutes)) return null;
    if (!r.stops.every((stop) => isText(stop?.placeId))) return null;
    return { answers: { ...a, interests }, route: r, savedAt: data.savedAt };
  } catch {
    return null;
  }
}

export async function loadSavedDay(): Promise<SavedDay | null> {
  try {
    return parseSavedDay(await AsyncStorage.getItem(MY_DAY_KEY));
  } catch {
    return null;
  }
}

export async function saveDay(day: SavedDay): Promise<void> {
  try {
    await AsyncStorage.setItem(MY_DAY_KEY, JSON.stringify(day));
  } catch {
    // Il percorso si vede lo stesso; solo non resta al prossimo avvio.
  }
}

export async function clearSavedDay(): Promise<void> {
  try {
    await AsyncStorage.removeItem(MY_DAY_KEY);
  } catch {
    // niente da fare: la prossima lettura ricomporrà
  }
}
