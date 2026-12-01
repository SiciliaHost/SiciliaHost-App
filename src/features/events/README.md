# Area D — Eventi, Guest Hub e pagine informative

Rotte sottili in `src/app/` che montano le schermate di questa cartella. Testi:
`src/i18n/app/events.<it|en|fr|pl>.json` → `useT('app.events.<gruppo>')`; ciò che esiste già nel
catalogo del sito (`guestHub`, `events`, `eventPage`, `submitEvent`, `legal`, `diventaHost`,
`esperienzePlaceholder`) si usa da lì. Piano: `docs/superpowers/plans/2026-12-01-area-d-eventi-hub.md`.

| Cartella | Contenuto |
|---|---|
| `useAsync.ts`, `useT.ts`, `useOpenLink.ts`, `links.ts` | caricamento con «riprova», testi tipizzati, apertura sicura di link, telefono e mappe |
| `hub/` | Guest Hub: `hubModel` (sezioni e contatti), `useGuestHub`, `GuestHubView`, `HubSections`, le due porte in `GuestHubScreens` |
| `list/`, `detail/` | scheda Eventi (primo piano, filtri sul telefono, calendario, mappa, pagine da 10) e pagina di un evento |
| `forms/` | proposta di un evento e assistenza: maschere, convalida, codici d'errore del server |
| `info/` | privacy, termini, cookie, esperienze, diventa host |
| `components/` | `EventCard`, `Chip`, `FilterButton`, `FeaturedEventsRail`, blocchi di lettura |
| `index.ts` | ciò che le altre aree possono importare: `FeaturedEventsRail`, `useFeaturedEvents` |

Regole che valgono qui:
- Il Guest Hub è un solo componente (`GuestHubView`) per `hub/[bookingId]` e `guest/[code]`; non salva
  nulla sul telefono oltre alla sessione Firebase e non scrive codici o dati nei log.
- Ogni link che arriva dal server passa da `links.ts` (`tel:`, `https://wa.me/`, `http(s)`) prima di
  aprirsi; il colore della locandina vale solo se è un esadecimale.
- Gli errori dei moduli sono sempre testi del catalogo (`proposalErrorKey`, `supportErrorKey`).
- Scheda Eventi (`list/`): niente ricerca per testo. Un solo caricamento, poi tutto sul telefono:
  `eventsModel` (filtri, pagine da 10, punti della mappa), `featured` (primo piano: oggi e domani,
  poi fino a 7 giorni, mai eventi oltre una settimana; porta di `eventProgramme.ts` del sito) e
  `free` («gratis» ricavato da `priceInfo`, prudente: nel dubbio non è gratis). Categoria: foglio
  con le sole categorie che hanno eventi. «Solo oggi/domani/weekend» e le date del calendario si
  escludono tra loro; «Solo gratis» si combina con tutto. Con un filtro acceso l'elenco mostra tutto
  ciò che corrisponde (anche il primo piano); senza, gli eventi del primo piano non si ripetono.
- Il calendario delle date è `RangeCalendar` di Esplora (con `texts`: un giorno basta, il secondo
  tocco estende). Sulla mappa vanno solo gli eventi con `coordinates` (la geocodifica lato server
  non è ancora rilasciata): gli altri si contano e restano nell'elenco.
- Nessun selettore di immagini: la locandina non si allega. Date e ora del modulo «Proponi» si
  scrivono in cifre.
