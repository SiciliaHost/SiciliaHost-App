# Area A — Esplora e scheda casa: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> Come per la fase 1: decisioni, file, interfacce, casi di test e comandi per intero; il codice sta nei file del repo.

**Goal:** Sostituire i quattro segnaposto di Esplora (`(tabs)/index`, `search`, `zona/[slug]`, `casa/[id]`) con le schermate vere, con le stesse funzioni di siciliahost.com.

**Architecture:** Rotte sottili in `src/app/`. In `src/features/explore/`: logica pura (parametri, link, filtri, pin, calendario, dati della scheda, zone), hook di caricamento sopra `@/api`, componenti di sezione indipendenti dal guscio, schermate che li montano con `Header`, `Hub` e `HubTile` di `@/ui` (in arrivo da `main`).

**Tech Stack:** Expo SDK 58, Expo Router, use-intl, `@/ui`, `@/api`, `@/site/*`. Nessuna dipendenza nuova.

**Spec:** `docs/superpowers/specs/2026-12-01-app-ospiti-design.md` (§5, §6, §7, §8). Regole: `CLAUDE.md`.

## Global Constraints

- Si toccano solo: le quattro rotte, `src/features/explore/`, `src/i18n/app/explore.<it|en|fr|pl>.json`, test nuovi in `__tests__/explore-*.test.ts(x)`, questo piano.
- Testi: prima il catalogo del sito, poi `app.explore` (ogni chiave esiste in `it`, e traduco in en/fr/pl).
- `testID="route:<file>"` sul contenitore in **ogni** stato (caricamento, vuoto, errore, non trovato, sezione aperta).
- Un solo pulsante corallo per schermata. Nel calendario i giorni scelti sono Ombra (il corallo è di «Cerca» o «Prenota»).
- Scheda casa: solo `MapView mode="area"` con `publicArea` + `areaRadiusM`. Senza `publicArea` niente mappa: **mai** `coordinates` come ripiego.
- Hermes: niente `Intl.ListFormat`, `RelativeTimeFormat`, `format.list`, `format.relativeTime`; `Intl.DisplayNames` solo dietro un controllo con ripiego.
- Contratti: `/prenota/<id>?checkIn&checkOut&guests` (solo ciò che l'utente ha scelto) e `/messaggi/nuovo?casa=<id>`.
- **Verifica nel worktree:** `npm run verify` esegue zero test (percorso con `.claude`). Ogni verifica è la coppia:
  `npm run verify` e `npx jest --ci --testMatch "**/__tests__/**/*.test.[jt]s?(x)"`.
- Commit piccoli in italiano, ultima riga `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Mai push, build, `expo start`.

## Decisioni prese

1. **Pin della ricerca solo su `publicArea`** (il sito usa `coordinates ?? publicArea`): il backend pubblica i due campi in modo indipendente e in app un pin sul punto esatto prima della prenotazione contraddice «mai il pin esatto». Chi non ha `publicArea` resta in elenco, con l'avviso «N case non sono mostrate sulla mappa».
2. **Testi delle zone:** il namespace `zones` del sito è escluso e `src/site/` non si tocca: si usano i testi generici del sito (titolo e introduzione con il nome del luogo) copiati in `app.explore.zones`. Domanda all'orchestratore aperta.
3. **Date a metà:** a `/prenota` le date vanno solo in coppia. `guests` va solo se scelto dall'utente (ricerca, link o contatore).
4. **«Oggi»** è il giorno di Roma (`todayInRome`), come per il server.
5. **Camere e letti** è un riquadro del menu in più rispetto all'incarico (il sito ha la scheda).
6. **Banner navetta** sempre, come sul sito (in fondo al menu, una riga che si apre).
7. **Corallo:** `DESIGN.md` assegna al corallo anche i giorni scelti del calendario e il prezzo in promozione; l'unico *pulsante* corallo resta uno per schermata («Cerca» nella ricerca, «Prenota» nella scheda). Per questo il calendario usa il corallo e non l'Ombra.
8. **Ricerca per zona:** il server filtra per nome esatto (`property.zone === zone`): il foglio di ricerca propone le zone che hanno case, scritte come le scrive l'host.
9. **Interfaccia (skill impeccable, senza intervista per delega):** superficie «Operate», solo codice, nessuna immagine di prova; mondo e struttura fissati da `PRODUCT.md`, `DESIGN.md`, `docs/interfaccia.md`. Foto senza nulla sopra (contatore sotto), scheda casa = `Hub` con testa (galleria, titolo, zona, fatti, anteprima prezzo con «Prenota»), ricerca e filtri come fogli di sistema, nessuna stella/valutazione/cuore. Non verificata a vista: nessun emulatore, nessuna build.
10. **Link del sito con una ricerca** (`/it?zone=…`): la home passa i parametri a `/search` una volta e si ripulisce.
11. **Date cercate** portate nella scheda e lasciate cadere, con un avviso, se la disponibilità mostra una notte occupata; `guests` limitato a `maxGuests`.

## File

```
src/features/explore/
  params.ts          parametri di rotta -> ricerca valida
  links.ts           bookingHref, messageHostHref, searchHref, casaHref, zonaHref
  results.ts         card, filtri, pin
  calendar.ts        stato dei giorni, mesi, scelta, riconciliazione con le notti occupate
  house.ts           sezioni, dati in breve, regole, camere, dintorni, anteprima prezzo
  zonePages.ts       zona per slug, nome, zone collegate
  useLoad.ts         carica / riprova / scarta le risposte superate
  data.ts            useHomeData, useSearchResults, useZoneData, useHouse, useAvailability
  i18n.ts            traduttori tipizzati sul posto
  components/        icone, schede casa, calendario, ricerca, filtri, galleria, pannelli
  screens/           HomeScreen, SearchScreen, ZoneScreen, HouseScreen
__tests__/explore-logic.test.ts, explore-calendar.test.ts, explore-house.test.ts,
__tests__/explore-data.test.tsx, explore-panels.test.tsx, explore-screens.test.tsx
```

---

### Task 1: Parametri e link

**Files:** `params.ts`, `links.ts`, test `__tests__/explore-logic.test.ts`

**Produces:**
```ts
interface Stay { checkIn?: string; checkOut?: string; guests?: number }
interface SearchQuery extends Stay { zone?: string }
type RawParams = Record<string, string | string[] | undefined>;
firstParam(value: string | string[] | undefined): string | undefined
isIsoDate(value: string | undefined): value is string       // YYYY-MM-DD e data esistente
parseSearchQuery(raw: RawParams, today: string): SearchQuery
hasSearch(query: SearchQuery): boolean
bookingHref(id: string, stay: Stay): string
messageHostHref(id: string): string
searchHref(query: SearchQuery): string
casaHref(id: string, stay?: Stay): string
zonaHref(slug: string): string
siteHouseUrl(id: string, language: string): string          // per «Condividi»
```

**Casi di test:** date passate, malformate o inesistenti (`2027-02-30`) scartate; `checkOut` ≤ `checkIn` scartato; `checkOut` senza `checkIn` scartato; `guests` fuori 1–50 scartati (`parseGuests` del sito); parametri ripetuti (array) → il primo; `zone` vuota o di soli spazi scartata; `bookingHref` senza scelte = `/prenota/abc`, con tutto = `/prenota/abc?checkIn=…&checkOut=…&guests=3`, con una sola data non porta date; id con caratteri speciali codificati; `messageHostHref('abc')` = `/messaggi/nuovo?casa=abc`.

- [ ] Test che falliscono → codice → verdi → commit `feat(esplora): parametri di ricerca e collegamenti`.

### Task 2: Risultati, filtri e pin

**Files:** `results.ts`, stesso test

**Produces:**
```ts
priceDate(query: Stay, today: string): string                                   // checkIn || today
filterProperties(list: PublicProperty[], filters: StayFilters, guests: number | undefined, onDate: string): PublicProperty[]
buildPins(list, options: { language, guests?, onDate, priceLabel(price: number): string }): MapPin[]
```

**Casi di test:** la fascia di prezzo usa il prezzo di scheda (extra ospiti e promozioni); filtro camere e servizi; pin solo da `publicArea` (casa con sole `coordinates` esclusa; con entrambe vince `publicArea`); etichetta `€N`, etichetta accessibile con titolo e prezzo.

- [ ] Test → codice → verdi → commit.

### Task 3: Calendario

**Files:** `calendar.ts`, test `__tests__/explore-calendar.test.ts`

Porta di `dayState` di `site/src/components/property/AvailabilityCalendar.tsx`; la scelta di un giorno è `pickRangeDate`.

**Produces:**
```ts
const MONTHS_AHEAD = 12
monthOf(index: number): { year: number; month: number }      // inverso di monthIndex
lastSelectableDate(today: string): string                    // ultimo giorno del 12° mese
dayState(date, ctx: { today; checkIn; checkOut; blocked: BlockedNights[] }):
  { past; taken; disabled; selected: 'start' | 'end' | null; inRange; checkOutOnly }
nightlyPrice(date, house: Pick<PropertyDetail,'basePricePerNight'|'seasonalRates'|'guestSurcharges'|'promotions'>, guests?): number
reconcileDates(stay: Stay, blocked: BlockedNights[]): Stay    // toglie date in conflitto
```

**Casi di test:** passato e occupato disabilitati; durante la scelta della partenza il primo giorno occupato dopo l'arrivo è scegliibile (`checkOutOnly`, non «occupato»), i successivi no; prima dell'arrivo un giorno libero resta scegliibile; intervallo e estremi; oltre l'ultimo mese disabilitato; prezzo con tariffa stagionale + extra + promozione; `reconcileDates` lascia le date libere (check-out la mattina di un arrivo altrui) e toglie quelle in conflitto.

- [ ] Test → codice → verdi → commit.

### Task 4: Dati della scheda casa e delle zone

**Files:** `house.ts`, `zonePages.ts`, test `__tests__/explore-house.test.ts`

Porta di `page.tsx` (quali schede), `QuickFacts`, `RulesPanel`, `SleepingArrangements`, `NearbyList`: le funzioni restituiscono **chiavi del catalogo del sito + valori**, non testo.

**Produces:**
```ts
type HouseSection = 'overview'|'sleeping'|'services'|'availability'|'rules'|'nearby'|'host'|'location'
houseSections(p: PropertyDetail): HouseSection[]
interface Message { key: string; values?: Record<string, string | number> }
quickFacts(p): { icon: HouseIconName; message: Message }[]              // namespace propertyPage.facts
ruleGroups(p, language): RuleGroup[]                                    // namespace propertyPage.rules
sleepingPlan(p): { rooms; cribs; summary: Message[] }                   // namespace propertyPage.sleeping
capGuests(guests: number | undefined, max?: number): number | undefined
languageNames(codes: string[], locale: string): string
stayPreview(p, stay: Stay): StayPreview | null                          // previewStayPrice, solo con due date
findZone(properties, slug): { zone: Zone; zones: Zone[]; properties } | null
relatedZones(zones, current: Zone): Zone[]                              // stessa città prima, senza la corrente
zoneName(zone: Zone): string                                            // zonePlace
```

**Casi di test:** casa scarna → `overview, availability, rules, host`; `location` solo con `publicArea` (non con sole `coordinates`); `nearby` con soli trasporti; `services` con soli `amenities`; fatti in breve omessi se mancano; regole: i quattro gruppi, ore di silenzio spezzate, piano terra; culla fuori dalle camere; `languageNames` senza `Intl.DisplayNames` → codici maiuscoli; zone: slug inesistente → null, città prima, quartieri.

- [ ] Test → codice → verdi → commit.

### Task 5: Hook dei dati

**Files:** `useLoad.ts`, `data.ts`, test `__tests__/explore-data.test.tsx` (`@/api` finto)

**Produces:**
```ts
type Load<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: unknown }
useLoad<T>(key: string, loader: () => Promise<T>): Load<T> & { retry(): void }
useSearchResults(query: SearchQuery)      // searchProperties(query)
useCatalogue()                            // searchProperties({}) per home e zone
useHouse(id: string)                      // PropertyDetail | null
useAvailability(id: string)               // BlockedNights[]
```

**Casi di test:** caricamento → pronto; errore → `retry` ricarica; al cambio di chiave la risposta vecchia, anche se arriva dopo, è ignorata; dopo lo smontaggio nessun aggiornamento; `useHouse` con id sconosciuto → `data: null`.

- [ ] Test → codice → verdi → commit.

### Task 6: Testi e componenti indipendenti dal guscio

**Files:** `explore.{it,en,fr,pl}.json`, `i18n.ts`, `components/*`, test `__tests__/explore-panels.test.tsx`

Componenti: `HouseIcon` (SVG), `PropertyCard`, `RangeCalendar` (condiviso fra ricerca e disponibilità), `GuestStepper`, `SearchPill` + `SearchSheet`, `FilterSheet`, `Gallery` (+ visore), `ShuttleBanner`, `BookingSummary` (anteprima + «Prenota»), `ZoneLinks`, pannelli `Overview`, `Sleeping`, `Services`, `Availability`, `Rules`, `Nearby`, `Host`, `Location`.

**Casi di test:** scheda casa accessibile come pulsante e senza fatti mancanti; calendario: due tocchi scelgono arrivo e partenza, giorno occupato disabilitato, etichette con data e stato; pannello posizione con `mode="area"` (la configurazione nell'HTML non contiene `coordinates`); `BookingSummary`: senza date «Da €N a notte», con date il totale stimato e l'avviso che è indicativo.

- [ ] Prima di scrivere le viste: `impeccable:impeccable` (registro nativo) quando `PRODUCT.md`/`DESIGN.md` sono nel ramo; la logica e i test non aspettano.
- [ ] Test → codice → verdi → commit.

### Task 7: Guscio di navigazione

- [ ] Quando `git log main` mostra il commit del guscio (o avvisa l'orchestratore): `git merge main`; leggere `Header`, `Screen`, `Hub`, `HubTile`, `PRODUCT.md`, `DESIGN.md`.
- [ ] `impeccable:impeccable` dalla radice del worktree, una volta per schermata, senza domande al titolare.
- [ ] Verifica doppia verde.

### Task 8: Le quattro schermate

**Files:** `screens/*`, le quattro rotte, test `__tests__/explore-screens.test.tsx` con `renderRouter`.

- **Home** (scheda, senza intestazione): ricerca a pillola → foglio zona/date/ospiti → `searchHref`; griglia; «Case per zona»; «Perché prenotare». Se la home riceve parametri di ricerca (link del sito `/it?zone=…`), li passa a `search` una volta sola.
- **search**: intestazione compatta; pillola modificabile; conteggio; filtri del sito; Elenco / Mappa (`mode="pins"`, tocco sul pin → scheda sotto la mappa); vuoto della ricerca e vuoto dei filtri.
- **zona/[slug]**: titolo e introduzione, case, «Altre zone»; zona senza case → non trovata.
- **casa/[id]**: galleria, titolo, zona (apre la zona), CIN, fatti in breve, `BookingSummary`, «Scrivi all'host», navetta, menu `Hub`. Sezione aperta a tutta pagina: freccia, tasto Indietro di Android e swipe di iOS la chiudono senza uscire dalla scheda. `?guests=` letto e limitato a `maxGuests`; date della ricerca portate nella scheda e tolte se in conflitto.

**Casi di test:** home mostra case e zone e naviga a `casaHref`; ricerca dalla pillola arriva a `/search` con i parametri; filtro senza risultati → «Azzera i filtri»; zona sconosciuta; scheda: «Prenota» porta a `/prenota/<id>` con i parametri scelti, «Scrivi all'host» a `/messaggi/nuovo?casa=<id>`; apro e chiudo una sezione restando su `route:casa/[id]`; non trovata ed errore con «Riprova»; un solo pulsante `primary` per stato.

- [ ] Test → codice → verdi → commit per schermata.

### Task 9: Revisione finale

- [ ] Verifica doppia; ricontrollo: testi grezzi, altezze fisse sul testo, `fontWeight`, etichette mancanti, `coordinates` mai letto in `features/explore`, nessun segnaposto nelle quattro rotte.
- [ ] Revisione del diff, correzioni, commit, resoconto all'orchestratore.
