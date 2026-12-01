// Funzioni pure per «attivo adesso»: guardia medica, guardia medica turistica, ZTL.
// `now` si passa sempre da fuori; tutto in ora di Roma.
import { openStatus, romeInstant, type NextOpening, type OpenStatus } from '../../hours';
import { isShuttleHoliday } from '@/site/shuttle';

import { ZTL_SUMMER, ZTL_WINTER } from './data';

const nextDate = (isoDay: string) => new Date(Date.parse(`${isoDay}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

export type GuardiaStatus = { state: 'active' } | { state: 'inactive'; from: '10:00' | '20:00' };

/**
 * Guardia medica (continuità assistenziale) secondo l'ASP di Palermo: nei feriali dalle 20:00 alle
 * 8:00 del giorno dopo; dal sabato (o prefestivo) alle 10:00 fino alle 8:00 del lunedì; nei festivi 24
 * ore su 24. «Festivo» = domenica e feste nazionali (`isShuttleHoliday`): i festivi locali (per
 * esempio il 15 luglio) non sono considerati.
 */
export function guardiaMedicaStatus(now: Date): GuardiaStatus {
  const { date, minutes } = romeInstant(now);
  if (isShuttleHoliday(date)) return { state: 'active' };
  if (minutes < 8 * 60) return { state: 'active' };
  const prefestivo = isShuttleHoliday(nextDate(date));
  const start = prefestivo ? 10 * 60 : 20 * 60;
  return minutes >= start ? { state: 'active' } : { state: 'inactive', from: prefestivo ? '10:00' : '20:00' };
}

/** La guardia medica turistica dell'ASP è attiva dal 16 giugno al 15 settembre. */
export function isTouristGuardSeason(now: Date): boolean {
  const { date } = romeInstant(now);
  const monthDay = date.slice(5);
  return monthDay >= '06-16' && monthDay <= '09-15';
}

/** Orario estivo della ZTL dal 1° maggio al 31 ottobre, invernale dal 1° novembre al 30 aprile. */
export function isZtlSummerSchedule(now: Date): boolean {
  const monthDay = romeInstant(now).date.slice(5);
  return monthDay >= '05-01' && monthDay <= '10-31';
}

export function ztlStatus(now: Date): OpenStatus {
  return openStatus(isZtlSummerSchedule(now) ? ZTL_SUMMER : ZTL_WINTER, now);
}

export type { NextOpening };
