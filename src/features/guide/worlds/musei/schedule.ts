// Orari dei luoghi di cultura, in ora di Roma. Più ricchi di `WeeklyHours` della base, perché i
// luoghi di Palermo hanno stagioni, «ultimo ingresso», la prima domenica del mese, l'orario
// «domenica e festivi» e cinque giorni in cui il Comune dice di chiedere l'orario. Il risolutore
// trasforma la regola in fasce per UN giorno di calendario e da lì si ricava lo stato.
// Funzioni pure: `now` si passa da fuori.
import { formatMinutes, romeInstant, toMinutes } from '../../hours';
import { WEEKDAYS, type TimeRange, type Weekday } from '../../model';

import { addDays, inSeason, isFirstSunday, isPublicHoliday, monthDay, needsTimetableRequest, weekdayOf, type IsoDay } from './calendar';

/** Una fascia; `lastEntry` è l'ultimo ingresso se precede la chiusura. Se `to` è già l'ultimo ingresso (la fonte non dà la chiusura), `toIsLastEntry`. */
export interface Slot extends TimeRange {
  lastEntry?: string;
  toIsLastEntry?: boolean;
}

export type DaySlots = Partial<Record<Weekday, Slot[]>>;

export interface Period {
  /** `MM-GG`, estremi compresi. Senza stagione vale sempre (usare come ultimo periodo). */
  season?: { from: string; to: string };
  hours: DaySlots;
  /** La fonte dà un orario solo per questa stagione senza dire quale: «verifica». */
  unknown?: boolean;
}

export interface Schedule {
  periods: Period[];
  /** Nei festivi infrasettimanali valgono le fasce della domenica («domenica e festivi»). */
  festiviAsSunday?: boolean;
  /** Chiusure fisse `MM-GG` (es. 25 dicembre). */
  closedOn?: string[];
  /** Prima domenica del mese: ingresso gratuito, con fasce proprie solo se diverse dalla domenica. */
  firstSunday?: { slots?: Slot[]; needsBooking?: boolean };
  /** Sempre aperto (piazze, ponti). */
  always?: boolean;
}

export type ResolvedDay =
  | { kind: 'always' }
  | { kind: 'slots'; slots: Slot[]; firstSunday: boolean }
  | { kind: 'verify'; reason: 'holiday' | 'season' };

const sortSlots = (slots: Slot[]) => [...slots].sort((a, b) => toMinutes(a.from) - toMinutes(b.from));

export function resolveDay(schedule: Schedule, day: IsoDay): ResolvedDay {
  if (schedule.always) return { kind: 'always' };
  if (schedule.closedOn?.includes(monthDay(day))) return { kind: 'slots', slots: [], firstSunday: false };
  if (needsTimetableRequest(day)) return { kind: 'verify', reason: 'holiday' };
  const period = schedule.periods.find((p) => !p.season || inSeason(day, p.season.from, p.season.to));
  if (!period || period.unknown) return { kind: 'verify', reason: 'season' };
  let weekday = weekdayOf(day);
  const firstSunday = Boolean(schedule.firstSunday) && isFirstSunday(day);
  if (firstSunday && schedule.firstSunday?.slots) return { kind: 'slots', slots: sortSlots(schedule.firstSunday.slots), firstSunday };
  if (schedule.festiviAsSunday && weekday !== 'sun' && isPublicHoliday(day) && (period.hours.sun?.length ?? 0) > 0) weekday = 'sun';
  return { kind: 'slots', slots: sortSlots(period.hours[weekday] ?? []), firstSunday };
}

export interface NextSlot {
  /** 0 = oggi. */
  daysAhead: number;
  date: IsoDay;
  weekday: Weekday;
  /** «HH:MM»; null se quel giorno la fonte chiede di verificare l'orario. */
  time: string | null;
}

export type PlaceStatus =
  | { state: 'always' }
  | { state: 'open'; until: string; /** Ultimo ingresso, se prima di `until`. */ lastEntry?: string; /** `until` è l'ultimo ingresso, non la chiusura. */ untilIsLastEntry?: boolean }
  | { state: 'last-entry-passed'; closesAt: string }
  | { state: 'closed'; next: NextSlot | null }
  | { state: 'verify'; reason: 'holiday' | 'season' };

const LOOKAHEAD_DAYS = 14;

export function nextSlot(schedule: Schedule, day: IsoDay, minutes: number): NextSlot | null {
  for (let ahead = 0; ahead <= LOOKAHEAD_DAYS; ahead += 1) {
    const date = addDays(day, ahead);
    const resolved = resolveDay(schedule, date);
    if (resolved.kind === 'verify') return { daysAhead: ahead, date, weekday: weekdayOf(date), time: null };
    if (resolved.kind === 'always') return null;
    const start = resolved.slots.map((slot) => toMinutes(slot.from)).find((from) => ahead > 0 || from > minutes);
    if (start !== undefined) return { daysAhead: ahead, date, weekday: weekdayOf(date), time: formatMinutes(start) };
  }
  return null;
}

export function placeStatus(schedule: Schedule, now: Date): PlaceStatus {
  const { date, minutes } = romeInstant(now);
  const resolved = resolveDay(schedule, date);
  if (resolved.kind === 'always') return { state: 'always' };
  if (resolved.kind === 'verify') return { state: 'verify', reason: resolved.reason };
  for (const slot of resolved.slots) {
    if (minutes < toMinutes(slot.from) || minutes >= toMinutes(slot.to)) continue;
    if (slot.toIsLastEntry) return { state: 'open', until: slot.to, untilIsLastEntry: true };
    if (slot.lastEntry && minutes >= toMinutes(slot.lastEntry)) return { state: 'last-entry-passed', closesAt: slot.to };
    return slot.lastEntry ? { state: 'open', until: slot.to, lastEntry: slot.lastEntry } : { state: 'open', until: slot.to };
  }
  return { state: 'closed', next: nextSlot(schedule, date, minutes) };
}

/** Le fasce di un giorno come testo «9:00–13:00 · 14:00–17:00», o null se chiuso o da verificare. */
export function slotsLabel(slots: Slot[]): string | null {
  if (slots.length === 0) return null;
  return slots.map((slot) => `${slot.from}–${slot.to}`).join(' · ');
}

/** Le sette giornate tipo, per «orari della settimana» (la prima domenica e le feste si mostrano a parte). */
export function weekTable(schedule: Schedule, today: IsoDay): { weekday: Weekday; date: IsoDay; slots: Slot[] | null }[] {
  const monday = addDays(today, -WEEKDAYS.indexOf(weekdayOf(today)));
  return WEEKDAYS.map((weekday, index) => {
    const date = addDays(monday, index);
    const resolved = resolveDay(schedule, date);
    return { weekday, date, slots: resolved.kind === 'slots' ? resolved.slots : null };
  });
}
