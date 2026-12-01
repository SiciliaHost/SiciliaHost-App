// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/stay.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/stay.ts

// "Today" for a stay is the calendar day in Rome, wherever the visitor's browser is: check-in
// and check-out dates are plain ISO dates in the property's own timezone. en-CA formats as
// YYYY-MM-DD.
export function todayInRome(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

interface StayLike {
  status: string;
  checkIn: string;
  checkOut: string;
}

// Check-out day included: the guest is still in the house that morning. ISO dates compare
// correctly as strings.
export function isCurrentlyStaying(booking: StayLike, today: string): boolean {
  return booking.status === 'confirmed' && booking.checkIn <= today && today <= booking.checkOut;
}

export function currentStays<T extends StayLike>(bookings: T[], today: string): T[] {
  return bookings.filter((booking) => isCurrentlyStaying(booking, today));
}

// UTC on both ends so the calendar day never shifts with the viewer's timezone.
export function formatStayDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`)
  );
}
