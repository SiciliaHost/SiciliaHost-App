// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/checkoutCountdown.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/checkoutCountdown.ts

// checkOutIso is Booking.checkOut, a plain ISO date ("2026-08-13") with no time component --
// both it and `now` are compared as local calendar days, matching how the guest hub already
// displays checkIn/checkOut as plain dates rather than instants.
export function daysUntilCheckout(checkOutIso: string, now: Date = new Date()): number {
  const checkOut = new Date(`${checkOutIso}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = checkOut.getTime() - today.getTime();
  return Math.round(diffMs / (24 * 60 * 60 * 1000));
}
