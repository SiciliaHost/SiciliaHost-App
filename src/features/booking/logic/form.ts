// I campi del modulo e la richiesta per createDirectBooking. I controlli ripetono quelli del
// server (validateCreateBookingInput): così l'ospite vede dov'è l'errore, non un rifiuto generico.
import type { AppLanguage, CreateBookingInput } from '@/site/firebaseTypes';
import type { ShuttleDirection } from '@/site/shuttle';

import { invalidTimes, shuttleTripsFromState, type ShuttleFormState } from './shuttle';
import type { DateRange } from './stay';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface BookingValues {
  range: DateRange;
  guests: number;
  name: string;
  email: string;
  promo: string;
  shuttle: ShuttleFormState;
  consent: boolean;
}

export interface DetailErrors {
  name?: 'nameRequired';
  email?: 'emailInvalid';
  times: ShuttleDirection[];
}

export function validateDetails({ name, email, shuttle }: Pick<BookingValues, 'name' | 'email' | 'shuttle'>): DetailErrors {
  return {
    ...(name.trim() ? {} : { name: 'nameRequired' as const }),
    ...(EMAIL.test(email.trim()) ? {} : { email: 'emailInvalid' as const }),
    times: invalidTimes(shuttle),
  };
}

export const hasErrors = (errors: DetailErrors) => !!errors.name || !!errors.email || errors.times.length > 0;

export function buildBookingInput(propertyId: string, values: BookingValues, language: AppLanguage): CreateBookingInput {
  return {
    propertyId,
    checkIn: values.range.checkIn,
    checkOut: values.range.checkOut,
    guestName: values.name.trim(),
    guestEmail: values.email.trim(),
    language,
    guests: values.guests,
    // Il server confronta il codice così com'è: niente maiuscole forzate.
    promotionCode: values.promo.trim() || undefined,
    shuttle: shuttleTripsFromState(values.shuttle),
  };
}
