# Area D — Eventi, Guest Hub e pagine informative: piano di lavoro

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (esecuzione in linea nella
> stessa sessione che ha scritto il piano: il codice completo sta nei commit, qui stanno interfacce,
> regole e casi di prova).

**Goal:** sostituire i dodici segnaposto dell'area D con schermate vere, con la logica testata.

**Architecture:** rotte sottili in `src/app/` che montano le schermate di `src/features/events/`.
La logica è in moduli puri (testati senza React), i dati arrivano da `@/api` tramite un unico hook
`useAsync` con annullamento e «riprova». Il Guest Hub è un solo insieme di componenti per due rotte.

**Tech Stack:** Expo SDK 58, Expo Router, use-intl, `@/ui`, `@/theme`, moduli copiati in `@/site`,
jest-expo + RNTL.

## Vincoli globali
- Si toccano solo rotte, cartella e testi dell'area D. `src/ui`, `src/api`, `src/theme`, layout:
  solo piccole aggiunte, citate nel resoconto. Mai `core.*.json`, `routes.test.tsx`, `src/site/`.
- `testID="route:<file>"` sul contenitore in ogni stato. Un solo pulsante corallo per schermata.
- Testi: prima il catalogo del sito, poi `app.events` (stesse chiavi in it/en/fr/pl).
- Nessun dato del Guest Hub sul telefono (niente AsyncStorage, niente log di codici o dati).
- Nei test solo dati inventati.
- Nel worktree jest va lanciato con `--testMatch "**/__tests__/**/*.test.[jt]s?(x)"` (vedi note
  condivise): `npm run verify` da solo non esegue test.

Verifica (da far passare prima di ogni commit):

```powershell
npm run typecheck; npm run lint; npx jest --ci --testMatch "**/__tests__/**/*.test.[jt]s?(x)"; npm run sync:check
```

## Decisioni prese
1. Lingua del Guest Hub = lingua dell'app (non quella della prenotazione, che usa il sito dove
   non c'è altra scelta).
2. Riquadri del Guest Hub senza dati: nascosti. `departureChecklist` sta in «Arrivo e partenza»,
   `managerContact` in «Contatti host», la descrizione sotto la griglia, gli eventi del soggiorno
   in un riquadro in più.
3. La sezione aperta del Guest Hub è uno stato della schermata (niente rotte annidate);
   `usePreventRemove` fa tornare al menu con tasto Indietro e scorrimento.
4. Eventi: un solo `listEvents()`, filtri sul telefono con `filterEvents`/`splitRunning` del sito
   (genere, quando preimpostato, ricerca). Niente intervallo libero di date né vista mappa.
5. Proposta evento senza locandina (campo facoltativo; un selettore di immagini sarebbe una
   dipendenza nativa nuova). Data e ora in campi numerici con maschera.
6. Assistenza: il sorgente del sito non è committato e non si legge; limiti presi da
   `validateHostMessage` (nome ≤ 80, messaggio 10–2000), con messaggio generico di ripiego.
7. «Diventa host» senza badge degli store (App Review 2.3.10: niente nomi di altre piattaforme).

## Struttura dei file (`src/features/events/`)

| File | Responsabilità |
|---|---|
| `useAsync.ts` | caricamento/errore/dati, `reload`, `refresh`, risultati superati ignorati |
| `links.ts` | filtro dei link (`tel:`, `wa.me`, `http(s)`), apertura, URL delle mappe |
| `hub/hubModel.ts` | sezioni del Guest Hub con anteprime, contatti, date del soggiorno |
| `hub/useGuestHub.ts` | `useGuestHub(code)`, `useMyGuestHub(bookingId, uid)` |
| `hub/GuestHubScreen.tsx`, `hub/HubMenu.tsx`, `hub/HubSections.tsx` | vista unica del Guest Hub |
| `list/eventsModel.ts` | filtri e raggruppamento dell'elenco, testi della scheda |
| `list/EventsScreen.tsx`, `list/EventCard.tsx`, `list/FilterChip.tsx` | elenco |
| `detail/loadEvent.ts`, `detail/detailModel.ts`, `detail/EventDetailScreen.tsx` | dettaglio |
| `forms/proposal.ts`, `forms/support.ts` | maschere, convalida, codici d'errore del server |
| `forms/ProposeEventScreen.tsx`, `forms/SupportScreen.tsx` | moduli |
| `info/LegalScreen.tsx`, `info/ExperiencesScreen.tsx`, `info/BecomeHostScreen.tsx` | informative |

Test: `__tests__/events-links.test.ts`, `events-hub-model.test.ts`, `events-hooks.test.tsx`,
`events-list-model.test.ts`, `events-detail-model.test.ts`, `events-forms.test.ts`,
`events-i18n.test.ts`, `events-hub-screen.test.tsx`, `events-screens.test.tsx`.

---

### Task 1: link e hook di caricamento
- [ ] Test `events-links.test.ts`: `safePhoneUrl('tel:+390000000000')` passa; `'https://male.example'`,
  `'javascript:alert(1)'`, `null` → `null`. `safeWhatsappUrl` passa solo `https://wa.me/<cifre>`.
  `telUrlFromNumber('+39 000 000 0000')` → `'tel:+390000000000'`; meno di 5 cifre → `null`.
  `safeWebUrl` solo `http:`/`https:`. `nativeMapUrl('ios', {coordinates,address})` →
  `https://maps.apple.com/?q=38.1,13.3`; `'android'` → `geo:38.1,13.3?q=38.1,13.3`; senza
  coordinate usa l'indirizzo codificato. `openMaps` ripiega su `mapsUrl` se la prima apertura fallisce.
- [ ] Implementare `links.ts`:
  `safePhoneUrl(u): string | null`, `safeWhatsappUrl(u): string | null`,
  `telUrlFromNumber(n): string | null`, `safeWebUrl(u): string | null`,
  `nativeMapUrl(os, place): string`, `openUrl(url): Promise<boolean>` (non lancia),
  `openMaps(place, os?): Promise<boolean>`; `place = { coordinates?: {lat,lng}; address?: string }`.
- [ ] Test `events-hooks.test.tsx`: `useAsync` va da loading a ready; da errore a ready dopo
  `reload()`; il risultato di una chiave superata è ignorato; `refresh()` che fallisce tiene i dati.
- [ ] Implementare `useAsync<T>(load, key): { state, reload, refresh, refreshing }` con
  `state: {status:'loading'} | {status:'error', error} | {status:'ready', data}`.
- [ ] Verifica e commit `feat(eventi): link sicuri e hook di caricamento`.

### Task 2: modello e hook del Guest Hub
- [ ] Test `events-hub-model.test.ts`: con dati completi le sezioni sono, in ordine,
  `wifi, arrival, address, rules, tips, contacts, events`; con dati non confermati e senza eventi
  resta solo `arrival`; l'anteprima del Wi-Fi contiene la rete e **non** la password;
  `hubContacts` scarta URL non sicuri e non duplica il numero del gestore uguale a quello dell'host;
  `stayDateAtNoon('2026-12-04')` → `2026-12-04T12:00:00Z`; `checkoutState` → `none|today|tomorrow|days`.
- [ ] Implementare `hub/hubModel.ts`: `HubSectionKey`, `visibleSections(data): HubSectionKey[]`,
  `hubContacts(data): HubContact[]` (`{ name, phone, callUrl, whatsappUrl }`),
  `checkoutState(checkOut, now)`, `stayDateAtNoon(iso)`, `excerpt(text, max)`.
- [ ] Implementare `hub/useGuestHub.ts`: `useGuestHub(code)` (usa `loadGuestHub`; codice vuoto →
  `GuestHubNotFoundError`), `useMyGuestHub(bookingId, uid)` (`getMyGuestHubData`). Test in
  `events-hooks.test.tsx` con `@/api` finto.
- [ ] Verifica e commit `feat(eventi): modello e hook del Guest Hub`.

### Task 3: elenco e dettaglio, logica
- [ ] Test `events-list-model.test.ts`: `buildEventList(events, filters, ctx)` toglie i finiti,
  filtra per genere, separa «in corso» dagli «in arrivo»; `genresOf(events)` dà solo i generi
  presenti, nell'ordine di `EVENT_GENRES`.
- [ ] Test `events-detail-model.test.ts`: `loadEvent(id, get)` → `missing` per `null`,
  `redirect` per un duplicato con originale valido, `event` se l'originale è a sua volta un
  duplicato o non si legge; `safeSources` solo https; `directionsUrl` con e senza coordinate;
  `calendarFileUrl(id)`; `eventPageUrl(event, lingua)` = `https://siciliahost.com/<l>` + `eventPath`.
- [ ] Implementare `list/eventsModel.ts`, `detail/loadEvent.ts`, `detail/detailModel.ts`.
- [ ] Verifica e commit `feat(eventi): filtri dell'elenco e logica del dettaglio`.

### Task 4: moduli, logica e testi
- [ ] Test `events-forms.test.ts`: `maskDate('04122026')` → `04/12/2026`, `maskDate('04')` → `04`,
  `maskTime('2100')` → `21:00`; `validateProposal` rispetta i limiti di `validateSubmission`
  (titolo 3–120, descrizione 20–2000, luogo 2–120, indirizzo 3–200, nome 2–100, email, 1–3
  generi, data esistente, futura, entro 366 giorni, link http(s), prezzo ≤ 80, consenso);
  `toProposalPayload` dà `date` `YYYY-MM-DD`, `website: ''`; `serverErrorField('date_past')` →
  `date`. `validateSupport` (nome 1–80, email, messaggio 10–2000), `toSupportPayload` con
  `website: ''` e testi ripuliti, `supportErrorKey(codice)`.
- [ ] Implementare `forms/proposal.ts` e `forms/support.ts`.
- [ ] Scrivere `src/i18n/app/events.{it,en,fr,pl}.json` (`hub`, `list`, `propose`, `support`,
  `host`, `common`) e il test `events-i18n.test.ts` (stesse chiavi nelle quattro lingue, stessi
  segnaposto ICU).
- [ ] Verifica e commit `feat(eventi): convalida dei moduli e testi in quattro lingue`.

### Task 5: unire il guscio di `main`
- [ ] Quando `git log main` mostra il commit del guscio: `git merge main`, leggere `Hub`/`HubTile`,
  `Header`, `PRODUCT.md`, `DESIGN.md`; verifica.

### Task 6: Guest Hub (skill impeccable)
- [ ] `GuestHubScreen` con tutti gli stati: caricamento, codice inesistente (`guestHub.notFound*`),
  errore con riprova, non connesso (invito ad `/accedi`), email non verificata (riprova →
  `refreshUser()`), pronto. Menu con `Hub`/`HubTile`; sezione a tutta pagina; Indietro al menu.
- [ ] Wi-Fi: copia password (corallo) e nome rete con `expo-clipboard`. Indirizzo:
  `MapView mode="exact"` + «Apri in Maps». Contatti: `tel:` e `wa.me`.
- [ ] Rotte `hub/[bookingId]` e `guest/[code]`; test `events-hub-screen.test.tsx`.
- [ ] Verifica e commit.

### Task 7: schermate eventi (skill impeccable)
- [ ] `(tabs)/eventi`: senza intestazione; ricerca, chip genere e «quando», sezioni «In corso» e
  «In arrivo», tirare per aggiornare, vuoto/«azzera filtri», link «Proponilo qui».
- [ ] `eventi/[id]`: come la pagina del sito (in breve, articolo, mappa `exact`, FAQ, fonti,
  eventi collegati, biglietti, calendario, condividi); evento finito; evento inesistente.
- [ ] `eventi/proponi`: modulo e schermata di ringraziamento.
- [ ] Test `events-screens.test.tsx`. Verifica e commit.

### Task 8: pagine informative e assistenza (skill impeccable)
- [ ] `privacy`, `termini`, `cookie` con `t.raw('sections')`; `esperienze` come sul sito;
  `diventa-host` informativa con link al sito; `assistenza` con modulo e precompilazione.
- [ ] Test in `events-screens.test.tsx`. Verifica e commit.

### Task 9: chiusura
- [ ] Nessun segnaposto nelle rotte dell'area D (`Placeholder.tsx` resta finché lo usano le altre).
- [ ] Aggiornare `src/features/events/README.md`; verifica completa; commit; resoconto.
