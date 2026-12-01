# Area B — Prenotazione e caparra: piano di lavoro

> **Per chi esegue:** si esegue inline nella sessione dell'area B (`superpowers:executing-plans`),
> un compito per volta, con test prima del codice dove c'è logica. Per ogni schermata si usa la
> skill `impeccable:impeccable` (frontend nativo).

**Obiettivo:** sostituire i tre segnaposto `prenota/[id]`, `prenotazione-inviata` e
`pagamento/[bookingId]` con schermate vere, che seguono la logica di `BookingWidget`,
`booking-requested` e `DepositPayment` del sito.

**Architettura:** tutta la logica è in moduli puri sotto `src/features/booking/logic/` (provati con
jest), i dati in tre hook sotto `hooks/`, le viste in `components/` e `screens/`. Le rotte in
`src/app/` sono di due righe. Si riusano i moduli del sito (`src/site/`: anteprima prezzo,
disponibilità, navetta, politica) e il client `@/api`.

**Tecnologie:** Expo SDK 58, Expo Router, use-intl, expo-clipboard, jest-expo +
@testing-library/react-native.

## Vincoli (validi per ogni compito)

- Solo file propri: `src/app/prenota/[id].tsx`, `src/app/prenotazione-inviata.tsx`,
  `src/app/pagamento/[bookingId].tsx`, `src/features/booking/**`, `src/i18n/app/booking.*.json`,
  `__tests__/booking-*.test.ts(x)`. Altrove solo modifiche piccole e additive, da elencare.
- Nessuna dipendenza nuova (niente selettore di date nativo: calendario proprio sui moduli del sito).
- Nessun pagamento in app. Nessun dato salvato sul telefono. Il token `t` non si scrive nei log.
- `testID="route:<file>"` sul contenitore in ogni stato; caricamento, vuoto, errore con «Riprova».
- Un solo pulsante corallo per schermata; JetBrains Mono solo per prezzi e date; niente
  `fontWeight`; testi senza altezze fisse; etichette accessibili.
- Date: `todayInRome()` di `@/site/stay`; date di soggiorno con `formatStayDate`; formati `Intl`
  solo con opzioni già provate su Hermes (niente `dateStyle`/`timeStyle`/`formatRange`).
- Solo dati inventati nei test (IBAN finto `IT00X0000000000000000000000`).
- **Nel worktree `npm run verify` non esegue i test** (vedi nota condivisa). I test si lanciano con
  `npx jest --ci --testMatch "**/__tests__/**/*.test.[jt]s?(x)"` (il filtro dei file va prima di
  `--testMatch`).
- Commit piccoli, in italiano, con `[skip ios]`.

## Regole del server replicate nel client (da `functions/src/booking` a `origin/master`)

`createDirectBooking`: al massimo 90 notti; check-in non oltre 550 giorni (nell'app 549, per lo
scarto UTC/Roma); email `^[^\s@]+@[^\s@]+\.[^\s@]+$`; nome non vuoto; ospiti ≤ `maxGuests`; codice
promo confrontato con `==` (si manda com'è, solo senza spazi ai lati); navetta con al massimo due
corse, direzioni diverse, orario `HH:MM` o assente. Errori: `not-found`, motivo `payment-details`,
`Dates not available`, `Promotion code is not valid or has expired`, `Too many guests for this
property`, `resource-exhausted`.

## Mappa dei file

| File | Responsabilità |
|---|---|
| `features/booking/logic/params.ts` | parametri di rotta → date e ospiti validi |
| `features/booking/logic/stay.ts` | regole delle date e del calendario |
| `features/booking/logic/quote.ts` | anteprima indicativa (righe, pulizie, totale, caparra) |
| `features/booking/logic/shuttle.ts` | stato del modulo navetta, orario, corse da inviare |
| `features/booking/logic/form.ts` | controllo dei campi e richiesta per `createDirectBooking` |
| `features/booking/logic/submit.ts` | errore di invio → dove e cosa mostrare; destinazione dopo l'invio |
| `features/booking/logic/deposit.ts` | stato della pagina caparra, valori da copiare, link sicuro |
| `features/booking/hooks/useBookingProperty.ts` | casa + notti occupate |
| `features/booking/hooks/useDepositPayment.ts` | istruzioni per la caparra |
| `features/booking/hooks/useSubmitBooking.ts` | invio con protezione dal doppio tocco |
| `features/booking/components/*` | calendario, campo date, ospiti, anteprima, navetta, casella, riga copiabile |
| `features/booking/screens/*` | `BookScreen`, `RequestSentScreen`, `DepositScreen` |

## Compito 1 — Parametri, date e calendario

**File:** `logic/params.ts`, `logic/stay.ts`; test `__tests__/booking-stay.test.ts`.

**Interfacce:**
```ts
parseBookingParams(raw: { checkIn?; checkOut?; guests? /* string | string[] */ }, today: string): { range: DateRange; guests: number }
clampGuests(guests: number, maxGuests: number | undefined): number
firstParam(value: string | string[] | undefined): string
MAX_NIGHTS = 90; MAX_DAYS_AHEAD = 549
isIsoDate(value: string): boolean
isCompleteRange(range: DateRange): boolean
canStartOn(date, blocked, today): boolean
canEndOn(date, range, blocked): boolean
pickStayDay(range, date, blocked, today): DateRange
stayProblem(range, blocked, today): 'past' | 'tooFar' | 'tooLong' | 'taken' | null
```

- [ ] Test che falliscono: date non reali (`2027-02-30`), check-in passato, check-out non
  successivo (si scartano entrambe); ospiti `'abc'`, `'0'`, array; `clampGuests(9, 4) = 4`,
  senza `maxGuests` invariato; il giorno in cui inizia un blocco è un check-out valido ma non un
  check-in; oltre il blocco il tocco ricomincia da lì; 91ª notte non è un check-out; giorno passato
  ignorato; `stayProblem` per ogni caso.
- [ ] Codice minimo, test verdi, commit.

## Compito 2 — Anteprima, navetta, modulo e richiesta

**File:** `logic/quote.ts`, `logic/shuttle.ts`, `logic/form.ts`; test `__tests__/booking-form.test.ts`.

**Interfacce:**
```ts
quoteStay(property: PropertyDetail, range: DateRange, guests: number):
  { lines: { nights; rate; originalRate?; amount }[]; cleaningFee; total; deposit } | null
type TripChoice = { airport: ShuttleAirport | 'none'; time: string }
type ShuttleFormState = { on: boolean; arrival: TripChoice; departure: TripChoice }
initialShuttleState; formatTimeInput(raw): string; isValidTime(value): boolean
invalidTimes(state): ShuttleDirection[]
shuttleTripsFromState(state): { trips: ShuttleTripInput[] } | undefined
tripQuote(direction, choice, range): { price; estimated } | null
type BookingValues = { range; guests; name; email; promo; shuttle; consent }
validateDetails(values): { name?: 'nameRequired'; email?: 'emailInvalid'; times: ShuttleDirection[] }
hasErrors(errors): boolean
buildBookingInput(propertyId, values, language): CreateBookingInput
```

- [ ] Test: caparra = `round(total*30)/100`; riga barrata con promozione; orario `0930 → 09:30`,
  `930 → 09:30`, `25` non valido; corse assenti se la navetta è spenta o tutto «non mi serve»;
  orario vuoto → `time: null`; `guests` sempre presente; promo vuota → assente e non
  maiuscolata; nome ed email senza spazi ai lati; email senza punto rifiutata.
- [ ] Codice, test verdi, commit.

## Compito 3 — Errori d'invio, destinazione, caparra, testi

**File:** `logic/submit.ts`, `logic/deposit.ts`, `i18n/app/booking.{it,en,fr,pl}.json`; test
`__tests__/booking-submit.test.ts`.

**Interfacce:**
```ts
type SubmitTarget = 'dates' | 'promo' | 'guests' | 'unbookable' | 'gone' | 'form'
submitProblem(error: unknown): { target: SubmitTarget; messageKey: string; maybeSent: boolean }
destinationAfterBooking(result: CreateBookingResult): Href
type DepositView = { kind: 'instructions'; instructions: DepositInstructions } | { kind: 'confirmed' | 'awaitingHost' | 'closed' }
depositView(data: DepositPaymentData): DepositView
ibanForCopy(iban); ibanForDisplay(iban); amountForCopy(amount); safePaymentUrl(url): string | null
```

- [ ] Test: ogni chiave di `ApiError` va nel punto giusto; `maybeSent` solo per `network` e
  `timeout`; `pending_payment` con token → `pagamento` con `params`, senza token →
  `prenotazione-inviata` con `email=1`; `confirmed`, `awaiting_confirmation`, `cancelled`,
  `conflict`, `pending_payment` senza istruzioni; PayPal solo `https://`.
- [ ] Testi dell'app nelle quattro lingue (solo ciò che il catalogo del sito non ha).
- [ ] Codice, test verdi, commit.

## Compito 4 — Hook dei dati

**File:** `hooks/useBookingProperty.ts`, `hooks/useDepositPayment.ts`, `hooks/useSubmitBooking.ts`;
test `__tests__/booking-hooks.test.tsx` (con `@/api` finto).

- `useBookingProperty(id)` → `{ state: loading | notFound | error | ready{property, blocked, availabilityFailed}, retry(), reloadAvailability() }`.
  Se fallisce solo la disponibilità la casa si mostra lo stesso (il server ricontrolla all'invio).
- `useDepositPayment(bookingId, token)` → `{ state: loading | invalid | error | ready{data, refreshing, refreshFailed}, retry(), refresh() }`.
  Senza token `invalid` senza chiamare il backend; `not-found` → `invalid`.
- `useSubmitBooking(onDone)` → `{ submitting, problem, submit(input), clearProblem() }`.
  Un secondo `submit` mentre il primo è in volo non fa nulla; dopo il successo resta `submitting`.

- [ ] Test, codice, verdi, commit.

## Compito 5 — Unire il guscio da `main`

- [ ] Quando `git log main` mostra il commit del guscio (o avvisa l'orchestratore):
  `git merge main`, `npm ci` se cambia `package-lock.json`, poi leggere `PRODUCT.md`,
  `DESIGN.md`, il nuovo `Header`, `Screen` e `Button`.

## Compito 6 — `prenota/[id]`

**File:** `screens/BookScreen.tsx`, `components/{HouseSummary,StayFields,RangeCalendar,GuestStepper,PriceQuote,ShuttleFields,CheckRow}.tsx`,
`src/app/prenota/[id].tsx`; test `__tests__/booking-book-screen.test.tsx`.

- Skill `impeccable:impeccable` prima di costruire.
- Ordine (come il sito): casa e «da … a notte» → date e ospiti → avviso date occupate → anteprima
  → i tuoi dati + codice promo → navetta → consenso → invio (in fondo, sopra la tastiera) → note.
- Corallo: «Scegli le date» senza soggiorno, poi «Richiedi la prenotazione». Invio spento senza
  consenso o con notti occupate.
- Dopo il successo `router.replace(destinationAfterBooking(result))`.
- Nome ed email precompilati da `useAuth` finché l'utente non li tocca.
- [ ] Test di schermata: stati (caricamento, casa assente, errore + riprova), invio con consenso,
  doppio tocco, errori `payment-details`, `dates-unavailable`, `promo-invalid`.

## Compito 7 — `prenotazione-inviata` e `pagamento/[bookingId]`

**File:** `screens/{RequestSentScreen,DepositScreen}.tsx`, `components/{CopyRow,ShuttleSummary}.tsx`,
le due rotte; test `__tests__/booking-deposit-screen.test.tsx`.

- Skill `impeccable:impeccable` per ciascuna.
- `pagamento`: caricamento, link non valido, errore + riprova, stati non pagabili, istruzioni;
  IBAN copiato senza spazi, causale copiabile, scadenza in ora di Roma, PayPal.me con
  `Linking.openURL` (corallo; senza PayPal il corallo è «Copia IBAN»); trascina per aggiornare.
- [ ] Test di schermata, codice, verdi, commit.

## Compito 8 — Verifica e consegna

- [ ] `npm run verify` + jest con `--testMatch` (compreso `routes.test.tsx`).
- [ ] `grep` che nelle tre rotte non resti `Placeholder`.
- [ ] Revisione del diff completo, commit finale, resoconto.

## Decisioni prese

1. «Oggi» è il giorno di Roma (il sito usa il giorno UTC); l'ultimo check-in è oggi + 549 giorni.
2. Niente selettore di date o di orario nativi: calendario proprio (un mese alla volta, settimane
   da lunedì), orario scritto con il tastierino (`HH:MM`, i due punti li mette l'app).
3. Se la disponibilità non si carica si può comunque inviare (il server ricontrolla), con un
   avviso e «Ricarica il calendario».
4. Risposta con caparra ma senza token (il tipo lo consente): `prenotazione-inviata?email=1` con
   «controlla l'email».
5. Con `payment-details` il modulo si chiude e si offre «Scrivi all'host» (`messaggi/nuovo?casa=`,
   area C). Con `not-found` la schermata diventa «Casa non disponibile».
6. Errori d'invio sempre tradotti: mai il messaggio inglese del server (il sito lo mostra). Con
   rete assente o timeout si avverte di non rimandare se è già arrivata un'email.
7. Dopo l'invio `router.replace` (Indietro non riporta al modulo). Se l'ospite ha lasciato la
   schermata mentre l'invio era in volo, `router.push`: la prenotazione esiste e le istruzioni
   gli si aprono sopra.
8. Registri (DESIGN.md): `prenota` è di navigazione (gruppo bordato come BookingWidget, filetti,
   ricevuta per l'anteprima); `prenotazione-inviata` e `pagamento` sono nel registro
   incorniciato dei funnel (`FunnelCard`: bordo Ombra, ombra netta, testata Cielo).
9. Controlli di sistema dove DESIGN.md lo chiede: la navetta è un `Switch` (`SwitchRow`); consenso
   e scelta dell'aeroporto restano disegnati (casella e pillole in Ombra).
10. Corallo: giorni scelti nel calendario (come da DESIGN.md) e un solo invito per schermata:
   «Scegli le date» poi «Richiedi la prenotazione»; «Torna alla home»; il pulsante PayPal, oppure
   «Copia l'IBAN» se c'è solo il bonifico. Selezioni (caselle, aeroporti) in Ombra.
11. L'invio sta in un piede fisso sotto lo scorrimento, dentro il `KeyboardAvoidingView` di
    `Screen`: nessuna modifica a `src/ui`.
12. Monospazio solo per cifre: `TicketText` mette in mono il solo prezzo/data dentro la frase.
    L'IBAN e la causale restano in Karla.
13. Il consenso: link a privacy e termini sotto la casella (un link dentro la casella la
    spunterebbe per sbaglio).
14. `prenotazione-inviata` non ripete il titolo nell'intestazione (c'è già nella testata).

## Revisione del finish (solo codice, nessuna schermata)

Fatta con `impeccable-finish-reviewer` su codice, test e token. Corretto: errori del server su
date/promo portano al campo e si annunciano a voce (iOS non ha le live region), calendario con
giorni da 48 pt senza margine laterale, interruttore della navetta tutto toccabile, prezzo in
promozione in `coralloFondo` (contrasto), piede fisso più leggero con la tastiera aperta.
Non fatto: le icone di `RoundButton`/`CheckRow` restano disegnate nella feature (aggiungerle a
`src/ui/Icon.tsx` avrebbe toccato un file condiviso: ne resta la scelta all'orchestratore).

## Non verificato

- Nessuna schermata è stata vista su un dispositivo, un emulatore o un simulatore (vietati
  nell'incarico): niente controllo di spaziature, caratteri grandi, contrasto reale, tastiera
  su Android (edge-to-edge), sfocatura, molle. Solo test con testing-library.
- Il filtro di jest nei worktree era rotto (`verify` verde senza test): corretto su `main` in
  `144b659`; dopo l'unione `npm run verify` esegue tutti i test (398 in 21 suite).
- Intl su Android: non verificato (come per tutta l'app). Le date usano solo opzioni già provate
  su Hermes iOS (`weekday`, `day`, `month`, `year`, `hour`, `minute`).
