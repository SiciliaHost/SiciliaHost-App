// Orari di apertura in ora di Roma. Funzioni pure: `now` si passa sempre da fuori (i test non
// dipendono dall'orologio). Si usa solo `Intl.DateTimeFormat#format` (non `formatToParts`), come
// il resto dell'app, perché sul telefono (Hermes) Intl non è quello di Node.
import { WEEKDAYS, type TimeRange, type Weekday, type WeeklyHours } from './model';

export const GUIDE_TIME_ZONE = 'Europe/Rome';

export interface RomeInstant {
  weekday: Weekday;
  /** Minuti dalla mezzanotte di Roma. */
  minutes: number;
  /** Giorno di calendario a Roma, `AAAA-MM-GG`. */
  date: string;
}

export function romeInstant(now: Date): RomeInstant {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: GUIDE_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: GUIDE_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  const [h, m] = clock.split(':').map(Number);
  const sundayFirst = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = domenica
  return { weekday: WEEKDAYS[(sundayFirst + 6) % 7], minutes: ((h ?? 0) % 24) * 60 + (m ?? 0), date };
}

export function toMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return Number.NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatMinutes(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

/** Ogni giorno le stesse fasce. */
export function everyDay(ranges: TimeRange[]): WeeklyHours {
  return Object.fromEntries(WEEKDAYS.map((day) => [day, ranges])) as WeeklyHours;
}

/** Sempre aperto (24 ore su 24, tutti i giorni). */
export const ALWAYS_OPEN: WeeklyHours = everyDay([{ from: '00:00', to: '24:00' }]);

const nextDay = (day: Weekday): Weekday => WEEKDAYS[(WEEKDAYS.indexOf(day) + 1) % 7];
const previousDay = (day: Weekday): Weekday => WEEKDAYS[(WEEKDAYS.indexOf(day) + 6) % 7];

/** Fascia in minuti sulla linea del suo giorno: se passa la mezzanotte `end` supera 1440. */
function span(range: TimeRange): { start: number; end: number } | null {
  const start = toMinutes(range.from);
  const end = toMinutes(range.to);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return { start, end: end <= start ? end + 1440 : end };
}

const spansOf = (hours: WeeklyHours, day: Weekday) => (hours[day] ?? []).map(span).filter((s): s is { start: number; end: number } => s !== null);

/** Fine della fascia aperta che comprende `minutes` di `day` (in minuti da mezzanotte di `day`), o null se chiuso. */
function openUntil(hours: WeeklyHours, day: Weekday, minutes: number): number | null {
  for (const { start, end } of spansOf(hours, day)) if (minutes >= start && minutes < end) return end;
  // Una fascia di ieri che passa la mezzanotte: vale fino a `end - 1440` di oggi.
  for (const { end } of spansOf(hours, previousDay(day))) if (end > 1440 && minutes < end - 1440) return end - 1440;
  return null;
}

export function isOpenNow(hours: WeeklyHours, now: Date): boolean {
  const { weekday, minutes } = romeInstant(now);
  return openUntil(hours, weekday, minutes) !== null;
}

export interface NextOpening {
  /** 0 = oggi, 1 = domani… (7 = lo stesso giorno della settimana prossima). */
  daysAhead: number;
  weekday: Weekday;
  /** «HH:MM». */
  time: string;
}

/** La prossima apertura dopo `now`, o null se la settimana non ha nessuna fascia. */
export function nextOpening(hours: WeeklyHours, now: Date): NextOpening | null {
  const { weekday, minutes } = romeInstant(now);
  for (let ahead = 0; ahead <= 7; ahead += 1) {
    const day = WEEKDAYS[(WEEKDAYS.indexOf(weekday) + ahead) % 7];
    const starts = spansOf(hours, day)
      .map((s) => s.start)
      .filter((start) => ahead > 0 || start > minutes)
      .sort((a, b) => a - b);
    if (starts.length > 0) return { daysAhead: ahead, weekday: day, time: formatMinutes(starts[0]) };
  }
  return null;
}

export type OpenStatus =
  | { state: 'open'; /** «HH:MM» di chiusura; null se non chiude mai (24 ore su 24). */ until: string | null }
  | { state: 'closed'; next: NextOpening | null };

export function openStatus(hours: WeeklyHours, now: Date): OpenStatus {
  const { weekday, minutes } = romeInstant(now);
  let end = openUntil(hours, weekday, minutes);
  if (end === null) return { state: 'closed', next: nextOpening(hours, now) };
  // Una fascia che finisce a mezzanotte può continuare nel giorno dopo (24 ore su 24 = mai chiuso).
  let day = weekday;
  for (let step = 0; end === 1440; step += 1) {
    if (step === 7) return { state: 'open', until: null };
    day = nextDay(day);
    const continued = openUntil(hours, day, 0);
    if (continued === null) break;
    end = continued;
  }
  return { state: 'open', until: end === 1440 ? '24:00' : formatMinutes(end) };
}
