// Logica pura della «prossima partenza»: parsing, ordine, «tra X minuti», colore, arrotondamento.
import { createTranslator } from 'use-intl';

import { ApiError } from '@/api/errors';
import { appCatalogs, getMessages } from '@/i18n/messages';
import {
  contrastRatio,
  effectiveEpoch,
  feedUnusable,
  isPublishedStale,
  usableOptions,
  lineColor,
  minutesUntil,
  nearestStop,
  normalizeColor,
  parseCoordinate,
  parseRouteParams,
  relativeTime,
  roundCoordinate,
  roundPoint,
  shownOptions,
  textOn,
  upcomingDepartures,
  walkMinutes,
} from '@/features/transit/logic';
import { parseDeparturesResponse } from '@/features/transit/parse';
import { buildRouteMap, departureLabel, relativeText } from '@/features/transit/present';
import { googleMapsAppUrl, googleTransitUrl } from '@/features/transit/links';
import { colors } from '@/theme';

import { DESTINATION, NOW, minutes, parsedResponse, rawResponse } from './transit-fixtures';

describe('parseDeparturesResponse', () => {
  it('legge la risposta e scarta le opzioni malformate', () => {
    const response = parsedResponse();
    expect(response.feed).toEqual({ version: 'amat-2026-11-20', validFrom: '2026-11-20', validTo: '2027-06-30', expired: false, publishedAt: '2026-11-20', stale: false });
    expect(response.options).toHaveLength(2);
    expect(response.attribution).toBe('AMAT Palermo / Comune di Palermo');
  });

  it('ordina le partenze per ora e tiene toStop e percorso', () => {
    const [tram, bus] = parsedResponse().options;
    expect(tram.departures.map((d) => d.tripId)).toEqual(['tram-a', 'tram-b', 'tram-c']);
    expect(bus.departures.map((d) => d.tripId)).toEqual(['bus-passed', 'bus-a', 'bus-b']);
    expect(bus.toStop?.name).toBe('Teatro Massimo');
    expect(bus.path).toHaveLength(3);
  });

  it('scarta orari, fermate e punti non validi senza buttare via il resto', () => {
    const raw = rawResponse() as { options: Record<string, unknown>[] };
    raw.options[1].departures = [{ time: '25', epochMs: 1, tripId: 'x' }, { time: '14:05', epochMs: 'presto', tripId: 'y' }, { time: '14:05', epochMs: 5, tripId: 'ok' }];
    raw.options[1].path = [[38.1, 13.3], ['x', 1], [38.2, 13.4]];
    raw.options[1].toStop = { id: 'S8', name: 'Senza arrivo', lat: 38.1, lng: 13.3, walkMeters: 10 };
    const bus = parseDeparturesResponse(raw).options[1];
    expect(bus.departures.map((d) => d.tripId)).toEqual(['ok']);
    expect(bus.path).toEqual([[38.1, 13.3], [38.2, 13.4]]);
    expect(bus.toStop).toBeUndefined();
  });

  it('un percorso con meno di due punti non si disegna', () => {
    const raw = rawResponse() as { options: Record<string, unknown>[] };
    raw.options[0].path = [[38.1, 13.3]];
    expect(parseDeparturesResponse(raw).options[0].path).toEqual([]);
  });

  it('senza ossatura è un errore, non una schermata mezza vuota', () => {
    for (const bad of [null, 'x', {}, { feed: {}, options: 'no' }, { options: [] }]) {
      expect(() => parseDeparturesResponse(bad, NOW)).toThrow(ApiError);
    }
  });

  it('un feed senza «expired: false» esplicito non si considera valido', () => {
    expect(parseDeparturesResponse({ feed: {}, options: [] }).feed.expired).toBe(true);
    expect(parseDeparturesResponse({ feed: { expired: true }, options: [] }).feed.expired).toBe(true);
  });
});

describe('«tra X minuti»', () => {
  it('scende dai minuti interi mancanti, calcolati da epochMs', () => {
    expect(minutesUntil(NOW + 5 * 60_000 + 40_000, NOW)).toBe(5);
    expect(minutesUntil(NOW + 59_000, NOW)).toBe(0);
  });

  it('«ora» sotto il minuto, «tra N min» fino a 90, poi solo l’orario', () => {
    expect(relativeTime(NOW + 30_000, NOW)).toEqual({ kind: 'now' });
    expect(relativeTime(minutes(1), NOW)).toEqual({ kind: 'in', minutes: 1 });
    expect(relativeTime(minutes(90), NOW)).toEqual({ kind: 'in', minutes: 90 });
    expect(relativeTime(minutes(91), NOW)).toBeNull();
  });

  it('si aggiorna col passare del tempo', () => {
    expect(relativeTime(minutes(5), NOW)).toEqual({ kind: 'in', minutes: 5 });
    expect(relativeTime(minutes(5), minutes(2))).toEqual({ kind: 'in', minutes: 3 });
    expect(relativeTime(minutes(5), minutes(5))).toEqual({ kind: 'now' });
  });
});

describe('ordine e partenze mostrate', () => {
  it('toglie le partenze passate e tiene le prime due', () => {
    const bus = parsedResponse().options[1];
    expect(upcomingDepartures(bus, NOW).map((entry) => entry.departure.tripId)).toEqual(['bus-a', 'bus-b']);
    expect(upcomingDepartures(bus, minutes(6)).map((entry) => entry.departure.tripId)).toEqual(['bus-b']);
  });

  it('segna le partenze che a piedi non si fanno in tempo', () => {
    const tram = parsedResponse().options[0];
    // 480 m = 6 min a piedi: la corsa fra 2 min è persa, quella fra 12 no.
    expect(upcomingDepartures(tram, NOW).map((entry) => [entry.departure.tripId, entry.reachable])).toEqual([
      ['tram-a', false],
      ['tram-b', true],
    ]);
  });

  it('prima la linea con una partenza che si fa in tempo, poi le altre', () => {
    const shown = shownOptions(parsedResponse().options, NOW);
    // Il bus (fra 5 min, 4 min a piedi) precede il tram (la cui prima corsa si perde).
    expect(shown.map((item) => item.option.route.shortName)).toEqual(['101', '1']);
  });

  it('a parità di partenza vince la fermata più vicina; senza partenze la linea esce', () => {
    const [tram, bus] = parsedResponse().options;
    const twin = { ...tram, stop: { ...tram.stop, id: 'far', walkMeters: 900 }, departures: bus.departures };
    const near = { ...bus, stop: { ...bus.stop, id: 'near', walkMeters: 100 } };
    expect(shownOptions([twin, near], NOW).map((item) => item.option.stop.id)).toEqual(['near', 'far']);
    expect(shownOptions([bus], minutes(60))).toEqual([]);
  });

  it('la camminata: 80 m al minuto, almeno uno', () => {
    expect(walkMinutes(320)).toBe(4);
    expect(walkMinutes(321)).toBe(5);
    expect(walkMinutes(10)).toBe(1);
  });
});

describe('posizione', () => {
  it('si arrotonda a 4 decimali', () => {
    expect(roundCoordinate(38.115823456)).toBe(38.1158);
    expect(roundPoint({ lat: 13.361459, lng: 38.12039 })).toEqual({ lat: 13.3615, lng: 38.1204 });
  });
});

describe('colore della linea', () => {
  it('il GTFS dà l’esadecimale senza «#»: si normalizza e si valida', () => {
    expect(normalizeColor('E2001A')).toBe('#e2001a');
    expect(normalizeColor('#FFD200')).toBe('#ffd200');
    for (const bad of ['', 'red', '#12', '12345g', undefined, null, 'url(x)', '#ffd200;}</style>']) expect(normalizeColor(bad as string)).toBeNull();
  });

  it('colore mancante, bianco o nero: ripiega su Cielo', () => {
    expect(lineColor(undefined)).toBe(colors.cielo);
    expect(lineColor('FFFFFF')).toBe(colors.cielo);
    expect(lineColor('000000')).toBe(colors.cielo);
    expect(lineColor('00A651')).toBe('#00a651');
  });

  it('il testo sul badge passa sempre 4,5:1 se il colore lo permette', () => {
    for (const hex of ['#e2001a', '#ffd200', '#00a651', '#1c63c4', '#f58220', '#6a1b9a']) {
      expect(contrastRatio(textOn(hex), hex)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('parametri della rotta', () => {
  it('legge meta e, se c’è, la casa', () => {
    expect(parseRouteParams({ name: ' Teatro Massimo ', lat: '38.1203', lng: '13.3573', fromName: 'Casa', fromLat: '38.12', fromLng: '13.36' })).toEqual({
      destination: { name: 'Teatro Massimo', lat: 38.1203, lng: 13.3573 },
      home: { name: 'Casa', lat: 38.12, lng: 13.36 },
    });
  });

  it('senza coordinate valide non c’è meta', () => {
    expect(parseRouteParams({ name: 'x' }).destination).toBeNull();
    expect(parseRouteParams({ lat: 'abc', lng: '13' }).destination).toBeNull();
    expect(parseCoordinate('95', '13')).toBeNull();
    expect(parseCoordinate(['38.1', 'x'], '13.3')).toEqual({ lat: 38.1, lng: 13.3 });
  });
});

describe('ripiego Google Maps', () => {
  it('link universale con i mezzi pubblici; l’origine c’è solo se l’utente ha dato la posizione', () => {
    expect(googleTransitUrl(DESTINATION)).toBe('https://www.google.com/maps/dir/?api=1&destination=38.1203,13.3573&travelmode=transit');
    expect(googleTransitUrl(DESTINATION, { lat: 38.1155, lng: 13.3612 })).toBe(
      'https://www.google.com/maps/dir/?api=1&origin=38.1155,13.3612&destination=38.1203,13.3573&travelmode=transit'
    );
  });

  it('su iOS prima l’app Google Maps (mai Apple Maps)', () => {
    expect(googleMapsAppUrl(DESTINATION)).toBe('comgooglemaps://?daddr=38.1203,13.3573&directionsmode=transit');
    expect(googleMapsAppUrl(DESTINATION, { lat: 38.1155, lng: 13.3612 })).toBe('comgooglemaps://?daddr=38.1203,13.3573&saddr=38.1155,13.3612&directionsmode=transit');
    expect(googleMapsAppUrl(DESTINATION)).not.toContain('apple');
  });
});

describe('orari vecchi di due mesi', () => {
  // 1 dicembre 2026, 14:00 a Roma.
  it('più vecchio di due mesi di calendario (ora di Roma) è stale; esattamente due mesi no', () => {
    expect(isPublishedStale('2026-10-01', NOW)).toBe(false);
    expect(isPublishedStale('2026-09-30', NOW)).toBe(true);
    expect(isPublishedStale('2026-11-20', NOW)).toBe(false);
    expect(isPublishedStale('2026-12-01', NOW)).toBe(false);
  });

  it('i mesi corti: il 30 aprile meno due mesi è il 28 febbraio', () => {
    const april30 = Date.UTC(2027, 3, 30, 10);
    expect(isPublishedStale('2027-02-28', april30)).toBe(false);
    expect(isPublishedStale('2027-02-27', april30)).toBe(true);
    // Passaggio d'anno: il 15 gennaio meno due mesi è il 15 novembre.
    const jan15 = Date.UTC(2027, 0, 15, 10);
    expect(isPublishedStale('2026-11-15', jan15)).toBe(false);
    expect(isPublishedStale('2026-11-14', jan15)).toBe(true);
  });

  it('conta il giorno di Roma, non quello UTC: l’1 dicembre alle 00:30 a Roma è ancora 30 novembre in UTC', () => {
    const justAfterMidnightRome = Date.UTC(2026, 10, 30, 23, 30);
    expect(isPublishedStale('2026-10-01', justAfterMidnightRome)).toBe(false);
    expect(isPublishedStale('2026-09-30', justAfterMidnightRome)).toBe(true);
    // Mezz'ora dopo, a Roma è già il 2 dicembre: il limite diventa il 2 ottobre e l'1 ottobre è vecchio.
    expect(isPublishedStale('2026-10-01', Date.UTC(2026, 11, 1, 23, 30))).toBe(true);
  });

  it('data mancante o non valida: non è stale', () => {
    expect(isPublishedStale(undefined, NOW)).toBe(false);
    expect(isPublishedStale('boh', NOW)).toBe(false);
  });

  it('se il backend non manda `stale`, lo si calcola da publishedAt; senza data è falso', () => {
    const feedOf = (feed: object) => parseDeparturesResponse({ feed: { expired: false, ...feed }, options: [] }, NOW).feed;
    expect(feedOf({ publishedAt: '2026-08-01' }).stale).toBe(true);
    expect(feedOf({ publishedAt: '2026-11-01' }).stale).toBe(false);
    expect(feedOf({}).stale).toBe(false);
    // Se lo manda, ci si fida del backend.
    expect(feedOf({ publishedAt: '2026-08-01', stale: false }).stale).toBe(false);
    expect(feedOf({ publishedAt: '2026-11-01', stale: true }).stale).toBe(true);
  });

  it('un feed non è utilizzabile se scaduto, stale o con data troppo vecchia (anche se «stale» non è stato calcolato)', () => {
    const feed = { version: '', validFrom: '', validTo: '', expired: false, stale: false };
    expect(feedUnusable(feed, NOW)).toBe(false);
    expect(feedUnusable({ ...feed, expired: true }, NOW)).toBe(true);
    expect(feedUnusable({ ...feed, stale: true }, NOW)).toBe(true);
    expect(feedUnusable({ ...feed, publishedAt: '2026-01-01' }, NOW)).toBe(true);
  });
});

describe('più fonti e tempo reale', () => {
  const train = (extra: object = {}) => ({
    source: 'trenitalia',
    stop: { id: 'TR1', name: 'Palermo Centrale', lat: 38.1103, lng: 13.3665, walkMeters: 900 },
    route: { id: 'R', shortName: 'R', longName: 'Regionale', type: 'train', color: '' },
    headsign: 'Cefalù',
    departures: [{ time: '14:10', epochMs: minutes(10), tripId: 't1', realtime: true, delayMin: 4 }, { time: '14:40', epochMs: minutes(40), tripId: 't2', realtime: true, delayMin: 0 }],
    path: [],
    ...extra,
  });
  const withTrain = (feeds?: object) => {
    const raw = rawResponse() as Record<string, unknown>;
    return parseDeparturesResponse({ ...raw, feeds, options: [...(raw.options as unknown[]), train()], attribution: 'AMAT Palermo / Comune di Palermo · Trenitalia' }, NOW);
  };

  it('legge treno, fonte, ritardo e tempo reale; senza fonte l’opzione è AMAT', () => {
    const response = withTrain();
    expect(response.options.map((o) => o.source)).toEqual(['amat', 'amat', 'trenitalia']);
    const [first] = response.options[2].departures;
    expect(response.options[2].route.type).toBe('train');
    expect(first).toMatchObject({ realtime: true, delayMin: 4 });
    expect(response.attribution).toBe('AMAT Palermo / Comune di Palermo · Trenitalia');
  });

  it('il ritardo vale solo con `realtime`; altrimenti l’orario è solo programmato', () => {
    const [bare] = parseDeparturesResponse({ ...(rawResponse() as object), options: [{ ...train(), departures: [{ time: '14:10', epochMs: minutes(10), tripId: 'x', delayMin: 9 }] }] }, NOW).options[0].departures;
    expect(bare).toEqual({ time: '14:10', epochMs: minutes(10), tripId: 'x' });
    expect(effectiveEpoch(bare)).toBe(minutes(10));
  });

  it('«tra X minuti» si calcola sull’orario effettivo, e il treno in ritardo si ordina di conseguenza', () => {
    const response = withTrain();
    const trainOption = response.options[2];
    const [late, onTime] = upcomingDepartures(trainOption, NOW);
    // Programmato fra 10 min, ritardo 4: parte fra 14.
    expect(effectiveEpoch(late.departure)).toBe(minutes(14));
    expect(late.relative).toEqual({ kind: 'in', minutes: 14 });
    expect(late.delay).toEqual({ kind: 'late', minutes: 4 });
    expect(onTime.delay).toEqual({ kind: 'onTime' });
    // Con ritardo ha già lasciato la fermata a 14:14 reale: a 14:15 non c'è più, benché fosse programmato alle 14:10.
    expect(upcomingDepartures(trainOption, minutes(15)).map((d) => d.departure.tripId)).toEqual(['t2']);
    // Lo scarto di 4 min cambia l'ordine delle linee: il treno (14') viene dopo il bus (5') e dopo il tram (12').
    expect(shownOptions(response.options, NOW).map((s) => s.option.source + s.option.route.shortName)).toEqual(['amat101', 'amat1', 'trenitalia' + 'R']);
  });

  it('la regola dei due mesi vale per fonte: si tengono le fonti valide', () => {
    const stale = { version: '', validFrom: '', validTo: '', expired: false, publishedAt: '2026-01-01', stale: true };
    const fresh = { ...stale, publishedAt: '2026-11-25', stale: false };
    // AMAT vecchio, treno valido: restano solo i treni.
    const onlyTrain = withTrain({ amat: stale, trenitalia: fresh });
    expect(usableOptions(onlyTrain, NOW).map((o) => o.source)).toEqual(['trenitalia']);
    // Treno scaduto, AMAT valido: restano gli AMAT.
    const onlyAmat = withTrain({ amat: fresh, trenitalia: { ...fresh, expired: true } });
    expect(usableOptions(onlyAmat, NOW).map((o) => o.source)).toEqual(['amat', 'amat']);
    // Nessuna valida: nessuna opzione, si ripiega su Google Maps.
    expect(usableOptions(withTrain({ amat: stale, trenitalia: { ...fresh, expired: true } }), NOW)).toEqual([]);
  });

  it('senza `feeds` valgono `feed` per AMAT e, per il treno, nessun motivo di scartarlo', () => {
    expect(usableOptions(withTrain(), NOW).map((o) => o.source)).toEqual(['amat', 'amat', 'trenitalia']);
    const expiredAmat = withTrain();
    expiredAmat.feed.expired = true;
    expect(usableOptions(expiredAmat, NOW).map((o) => o.source)).toEqual(['trenitalia']);
  });

  it('HERE sostituisce AMAT scaduto: le sue opzioni restano, quelle AMAT no', () => {
    const raw = rawResponse() as Record<string, unknown>;
    const expired = { version: 'amat-old', validFrom: '', validTo: '', expired: true, stale: false };
    const here = { version: 'here', validFrom: '2026-12-04', validTo: '2026-12-04', expired: false, stale: false, publishedAt: '2026-12-04' };
    const bus = { ...train(), source: 'here', route: { id: 'h-101', shortName: '101', longName: 'Stazione Centrale - Stadio', type: 'bus', color: 'E30613' }, departures: [{ time: '14:05', epochMs: minutes(5), tripId: 'h1' }] };
    const response = parseDeparturesResponse({ ...raw, feed: expired, feeds: { amat: expired, here }, options: [...(raw.options as unknown[]), bus], attribution: 'AMAT Palermo / Comune di Palermo · HERE' }, NOW);
    expect(response.feeds?.here?.version).toBe('here');
    expect(usableOptions(response, NOW).map((o) => o.source + o.route.shortName)).toEqual(['here101']);
    // Senza `feeds.here` non c'è motivo di scartarla; una fonte sconosciuta invece vale AMAT.
    const bare = parseDeparturesResponse({ ...raw, feed: expired, options: [bus, { ...bus, source: 'moovit' }] }, NOW);
    expect(bare.options.map((o) => o.source)).toEqual(['here', 'amat']);
    expect(usableOptions(bare, NOW).map((o) => o.source)).toEqual(['here']);
  });

  it('legge gli orari stimati e gli avvisi dell’operatore (link solo https)', () => {
    const raw = rawResponse() as Record<string, unknown>;
    const option = {
      ...train(),
      source: 'here',
      departures: [{ time: '14:05', epochMs: minutes(5), tripId: 'h1', estimated: true }, { time: '14:20', epochMs: minutes(20), tripId: 'h2', estimated: 'sì' }],
      attributions: [{ text: 'Trenitalia', href: 'https://www.trenitalia.com' }, { text: 'Altro', href: 'javascript:alert(1)' }, { href: 'https://x.it' }, 'testo'],
    };
    const [parsed] = parseDeparturesResponse({ ...raw, options: [option] }, NOW).options;
    expect(parsed.departures.map((d) => d.estimated)).toEqual([true, undefined]);
    expect(parsed.attributions).toEqual([{ text: 'Trenitalia', href: 'https://www.trenitalia.com' }, { text: 'Altro' }]);
    expect(parseDeparturesResponse({ ...raw, options: [{ ...option, attributions: [] }] }, NOW).options[0].attributions).toBeUndefined();
  });

  it('`feeds.amat` basta anche senza `feed`', () => {
    const raw = rawResponse() as Record<string, unknown>;
    const { feed } = raw as { feed: object };
    delete raw.feed;
    expect(parseDeparturesResponse({ ...raw, feeds: { amat: feed } }, NOW).feed.version).toBe('amat-2026-11-20');
  });
});

describe('testi', () => {
  const t = (language: 'it' | 'en' | 'fr' | 'pl', path = '') =>
    createTranslator({ locale: language, messages: getMessages(language) as never, namespace: `app.transit${path}` as never }) as unknown as (key: string, values?: Record<string, string | number>) => string;

  it('«tra X minuti» ha il plurale della lingua (polacco: 1, 2, 5, 22)', () => {
    expect(t('it')('time.inLong', { minutes: 1 })).toBe('tra 1 minuto');
    expect(t('it')('time.inLong', { minutes: 5 })).toBe('tra 5 minuti');
    expect(t('en')('time.inLong', { minutes: 1 })).toBe('in 1 minute');
    expect(t('fr')('time.inLong', { minutes: 2 })).toBe('dans 2 minutes');
    const pl = t('pl');
    expect([1, 2, 5, 22].map((n) => pl('time.inLong', { minutes: n }))).toEqual(['za 1 minutę', 'za 2 minuty', 'za 5 minut', 'za 22 minuty']);
  });

  it('l’etichetta di un orario dice linea, direzione, ora e minuti', () => {
    const bus = parsedResponse().options[1];
    const label = departureLabel(bus, bus.departures[1], { kind: 'in', minutes: 5 }, t('it'));
    expect(label).toBe('Bus 101 verso Mondello, parte alle 14:05, tra 5 minuti. Mostra la fermata sulla mappa.');
    expect(relativeText({ kind: 'now' }, t('it'))).toBe('ora');
    expect(relativeText({ kind: 'in', minutes: 5 }, t('it'))).toBe('tra 5 min');
    expect(relativeText(null, t('it'))).toBe('');
  });

  it('transit è tradotto per intero nelle quattro lingue, con gli stessi segnaposto', () => {
    const flat = (value: unknown, prefix = ''): Record<string, string> =>
      Object.entries(value as Record<string, unknown>).reduce<Record<string, string>>(
        (out, [key, child]) => Object.assign(out, typeof child === 'string' ? { [`${prefix}${key}`]: child } : flat(child, `${prefix}${key}.`)),
        {}
      );
    const names = (text: string) => [...text.matchAll(/\{(\w+)\s*[,}]/g)].map((match) => match[1]).sort();
    const italian = flat(appCatalogs.transit.it);
    for (const language of ['en', 'fr', 'pl'] as const) {
      const other = flat(appCatalogs.transit[language]);
      expect(Object.keys(other).sort()).toEqual(Object.keys(italian).sort());
      for (const [key, text] of Object.entries(italian)) expect({ key, names: names(other[key]) }).toEqual({ key, names: names(text) });
    }
  });
});

describe('nearestStop', () => {
  it('sceglie la fermata meno distante e raccoglie le sue linee senza doppioni', () => {
    const { options } = parsedResponse();
    const near = options.find((option) => option.stop.id === 'S1')!;
    const other = { ...near, route: { ...near.route, id: 'B102', shortName: '102' } };
    const back = { ...near, headsign: 'Stazione' };
    const found = nearestStop(shownOptions([...options, other, back], NOW))!;
    expect(found.option.stop.id).toBe('S1');
    expect(found.walkMinutes).toBe(4);
    expect(found.lines.map((option) => option.route.shortName).sort()).toEqual(['101', '102']);
  });

  it('senza linee non c’è', () => expect(nearestStop([])).toBeNull());
});

describe('buildRouteMap', () => {
  it('passa alla mappa fermata, linea, camminate e meta', () => {
    const bus = parsedResponse().options[1];
    const route = buildRouteMap({
      option: bus,
      origin: { kind: 'gps', point: { lat: 38.1215, lng: 13.3582 } },
      originLabel: 'Tu',
      destination: DESTINATION,
      animate: true,
      attribution: 'AMAT Palermo / Comune di Palermo',
    });
    expect(route).toEqual({
      origin: { lat: 38.1215, lng: 13.3582 },
      originLabel: 'Tu',
      stop: { name: 'Piazza Ruggero Settimo', lat: 38.1218, lng: 13.3578 },
      toStop: { name: 'Teatro Massimo', lat: 38.1205, lng: 13.3575 },
      destination: DESTINATION,
      path: bus.path,
      color: '#ffd200',
      rail: false,
      animate: true,
      attribution: 'AMAT Palermo / Comune di Palermo',
    });
  });
});
