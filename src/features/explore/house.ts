// I dati della scheda casa: quali sezioni esistono e cosa contengono. Porta di
// site/src/app/[locale]/(main)/property/[id]/page.tsx e dei pannelli in components/property:
// qui si restituiscono chiavi del catalogo del sito con i loro valori, mai testo.
import type { PropertyDetail } from '@/api';
import { DEPOSIT_PERCENT, FREE_CANCELLATION_DAYS } from '@/site/bookingPolicy';
import { localizedText } from '@/site/localizedText';
import { previewStayPrice, type StayPreview } from '@/site/pricePreview';
import type { BedType, MultilingualText, RoomKind } from '@/site/types';

import type { Stay } from './params';

export type HouseSection = 'overview' | 'sleeping' | 'services' | 'availability' | 'rules' | 'nearby' | 'host' | 'location';

/** Una sezione c'è solo se ha qualcosa dentro: le case vere sono spesso incomplete. */
export function houseSections(property: PropertyDetail): HouseSection[] {
  const present: Record<HouseSection, boolean> = {
    overview: true,
    sleeping: !!(property.sleepingArrangements?.length || property.bedrooms || property.beds),
    services: !!(property.services?.length || property.amenities.length),
    availability: true,
    rules: true,
    nearby: !!(property.nearby?.length || property.transportNote),
    // Sempre: la chat interna funziona per ogni casa online.
    host: true,
    // Solo l'area pubblica: le coordinate esatte non diventano mai una mappa.
    location: !!property.publicArea,
  };
  return (Object.keys(present) as HouseSection[]).filter((section) => present[section]);
}

export type HouseIconName =
  | 'guests' | 'bedrooms' | 'beds' | 'bathrooms' | 'size' | 'pets' | 'car' | 'clock' | 'shield' | 'card' | 'calendar'
  | 'smoking' | 'party' | 'child' | 'moon' | 'id' | 'coins' | 'stairs' | 'elevator' | 'walk' | 'key' | 'sea' | 'building'
  | 'cart' | 'plane' | 'cross' | 'fork' | 'bus' | 'pin' | 'house' | 'list' | 'van'
  | BedType;

export interface Message {
  key: string;
  values?: Record<string, string | number>;
}

export interface Fact {
  icon: HouseIconName;
  /** Namespace `propertyPage.facts`. */
  message: Message;
}

/** La casa in breve: un dato che manca non si mostra (mai «0 bagni»). */
export function quickFacts(property: PropertyDetail): Fact[] {
  const counted = (icon: HouseIconName, key: string, count?: number): Fact[] =>
    count ? [{ icon, message: { key, values: { count } } }] : [];
  return [
    ...counted('guests', 'guests', property.maxGuests),
    ...counted('bedrooms', 'bedrooms', property.bedrooms),
    ...counted('beds', 'beds', property.beds),
    ...counted('bathrooms', 'bathrooms', property.bathrooms),
    ...(property.sizeSqm ? [{ icon: 'size' as const, message: { key: 'size', values: { size: property.sizeSqm } } }] : []),
    ...(property.rules?.pets === 'allowed' ? [{ icon: 'pets' as const, message: { key: 'petsAllowed' } }] : []),
    ...(property.access?.parking === 'private' ? [{ icon: 'car' as const, message: { key: 'privateParking' } }] : []),
  ];
}

export interface RuleItem {
  id: string;
  icon: HouseIconName;
  /** Tutti i messaggi sono del namespace `propertyPage.rules`. */
  title: Message;
  body: Message[];
  /** Precisazioni sotto il testo (tassa di soggiorno). */
  extra?: Message[];
  /** Testo scritto dall'host, già nella lingua giusta. */
  note?: string;
}

export interface RuleGroup {
  id: 'terms' | 'house' | 'fees' | 'access';
  title: Message;
  items: RuleItem[];
  footnote?: string;
}

function item(id: string, icon: HouseIconName, title: string, body: Message | Message[], rest: Partial<RuleItem> = {}): RuleItem {
  return { id, icon, title: { key: title }, body: Array.isArray(body) ? body : [body], ...rest };
}

export function ruleGroups(property: PropertyDetail, language: keyof MultilingualText): RuleGroup[] {
  const text = (value?: MultilingualText) => (value ? localizedText(value, language) : undefined);

  const terms: RuleItem[] = [];
  const times: Message[] = [
    ...(property.checkInTime ? [{ key: 'checkInFrom', values: { time: property.checkInTime } }] : []),
    ...(property.checkOutTime ? [{ key: 'checkOutBy', values: { time: property.checkOutTime } }] : []),
  ];
  if (times.length) terms.push(item('times', 'clock', 'timesTitle', times));
  if (property.maxGuests) {
    terms.push(item('guests', 'guests', 'guestsTitle', { key: 'guestsBody', values: { count: property.maxGuests } }));
  }
  // Condizioni uguali per tutte le case (@/site/bookingPolicy).
  terms.push(
    item('cancellation', 'shield', 'cancellationTitle', { key: 'cancellationBody', values: { days: FREE_CANCELLATION_DAYS } }),
    item('payment', 'card', 'paymentTitle', { key: 'paymentDeposit', values: { percent: DEPOSIT_PERCENT } }),
    item('confirmation', 'calendar', 'confirmationTitle', {
      key: property.requiresManualConfirmation ? 'confirmationManual' : 'confirmationInstant',
    })
  );

  const house: RuleItem[] = [];
  const rules = property.rules;
  if (rules) {
    const icons = { pets: 'pets', smoking: 'smoking', parties: 'party', children: 'child' } as const;
    for (const key of ['pets', 'smoking', 'parties', 'children'] as const) {
      const value = rules[key];
      if (value) house.push(item(key, icons[key], `house.${key}.title`, { key: `house.value.${value}` }));
    }
    if (rules.quietHours) {
      const [from, to = ''] = rules.quietHours.split('-');
      house.push(item('quietHours', 'moon', 'house.quietHours.title', { key: 'house.quietHours.body', values: { from, to } }));
    }
    if (rules.minAge) {
      house.push(item('minAge', 'id', 'house.minAge.title', { key: 'house.minAge.body', values: { age: rules.minAge } }));
    }
  }

  const fees: RuleItem[] = [];
  const tax = property.fees?.touristTax;
  if (tax) {
    const extra: Message[] = [
      ...(tax.maxNights ? [{ key: 'fees.touristTaxMaxNights', values: { nights: tax.maxNights } }] : []),
      ...(tax.exemptUnderAge !== undefined ? [{ key: 'fees.touristTaxExempt', values: { age: tax.exemptUnderAge } }] : []),
    ];
    fees.push(
      item('touristTax', 'coins', 'fees.touristTaxTitle', { key: 'fees.touristTaxBody', values: { amount: tax.perPersonPerNight } }, extra.length ? { extra } : {})
    );
  }
  if (property.cleaningFee > 0) {
    fees.push(item('cleaning', 'card', 'fees.cleaningTitle', { key: 'fees.cleaningBody', values: { amount: property.cleaningFee } }));
  }

  const access: RuleItem[] = [];
  const a = property.access;
  if (a) {
    const yesNo = (value: boolean) => ({ key: value ? 'access.yes' : 'access.no' });
    if (a.floor !== undefined) {
      access.push(item('floor', 'stairs', 'access.floorTitle', a.floor === 0 ? { key: 'access.floorGround' } : { key: 'access.floorN', values: { floor: a.floor } }));
    }
    if (a.elevator !== undefined) access.push(item('elevator', 'elevator', 'access.elevatorTitle', yesNo(a.elevator)));
    if (a.stepFree !== undefined) access.push(item('stepFree', 'walk', 'access.stepFreeTitle', yesNo(a.stepFree)));
    if (a.parking) {
      access.push(item('parking', 'car', 'access.parkingTitle', { key: `access.parking.${a.parking}` }, { note: text(a.parkingNote) }));
    }
    if (a.checkInType) {
      access.push(item('checkInType', 'key', 'access.checkInTitle', { key: `access.checkIn.${a.checkInType}` }, { note: text(a.checkInNote) }));
    }
  }

  const groups: RuleGroup[] = [
    { id: 'terms', title: { key: 'groups.terms' }, items: terms },
    { id: 'house', title: { key: 'groups.house' }, items: house, footnote: text(rules?.note) },
    { id: 'fees', title: { key: 'groups.fees' }, items: fees },
    { id: 'access', title: { key: 'groups.access' }, items: access },
  ];
  return groups.filter((group) => group.items.length > 0 || !!group.footnote);
}

export interface SleepingPlan {
  /** `name` nel namespace `propertyPage.sleeping`. */
  rooms: { kind: RoomKind; name: Message; beds: { type: BedType; count: number }[] }[];
  cribs: number;
  /** Solo quando non c'è la disposizione stanza per stanza. */
  summary: Message[];
}

// Una stanza per cartolina. Le camere da letto sono sempre numerate, il resto solo se ce n'è più
// d'una; la culla non è un posto letto e diventa un extra «su richiesta».
export function sleepingPlan(property: PropertyDetail): SleepingPlan {
  let cribs = 0;
  const kept = (property.sleepingArrangements ?? [])
    .map((room) => {
      for (const bed of room.beds) if (bed.type === 'crib') cribs += bed.count;
      return { ...room, beds: room.beds.filter((bed) => bed.type !== 'crib') };
    })
    .filter((room) => room.beds.length > 0);

  const totals: Partial<Record<RoomKind, number>> = {};
  for (const room of kept) totals[room.kind] = (totals[room.kind] ?? 0) + 1;
  const seen: Partial<Record<RoomKind, number>> = {};
  const rooms = kept.map((room) => {
    const n = (seen[room.kind] = (seen[room.kind] ?? 0) + 1);
    const numbered = room.kind === 'bedroom' || (totals[room.kind] ?? 0) > 1;
    const name: Message = numbered ? { key: `room.${room.kind}Numbered`, values: { n } } : { key: `room.${room.kind}` };
    return { kind: room.kind, name, beds: room.beds };
  });

  const counted = (key: string, count?: number): Message[] => (count ? [{ key, values: { count } }] : []);
  const summary = rooms.length
    ? []
    : [
        ...counted('summaryBedrooms', property.bedrooms),
        ...counted('summaryBeds', property.beds),
        ...counted('summaryGuests', property.maxGuests),
      ];
  return { rooms, cribs, summary };
}

export function capGuests(guests: number | undefined, maxGuests?: number): number | undefined {
  return guests && maxGuests ? Math.min(guests, maxGuests) : guests;
}

// Intl.DisplayNames non è verificato sul motore del telefono: se manca (o rifiuta un codice) si
// mostrano i codici.
export function languageNames(codes: string[], locale: string): string {
  const DisplayNames = typeof Intl.DisplayNames === 'function' ? Intl.DisplayNames : undefined;
  return codes
    .map((code) => {
      try {
        const name = DisplayNames ? new DisplayNames([locale], { type: 'language' }).of(code) : undefined;
        return name ?? code.toUpperCase();
      } catch {
        return code.toUpperCase();
      }
    })
    .join(', ');
}

/** Anteprima indicativa del prezzo: solo con arrivo e partenza. Vale l'importo del server. */
export function stayPreview(property: PropertyDetail, { checkIn, checkOut, guests }: Stay): StayPreview | null {
  if (!checkIn || !checkOut || checkOut <= checkIn) return null;
  return previewStayPrice(checkIn, checkOut, property.basePricePerNight, property.cleaningFee, property.seasonalRates, {
    guests,
    guestSurcharges: property.guestSurcharges,
    promotions: property.promotions,
  });
}
