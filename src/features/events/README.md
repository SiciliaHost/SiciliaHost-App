# Area D — Eventi, Guest Hub e pagine informative

Rotte sottili in `src/app/` che montano le schermate di questa cartella. Testi:
`src/i18n/app/events.<it|en|fr|pl>.json` → `useT('app.events.<gruppo>')`; ciò che esiste già nel
catalogo del sito (`guestHub`, `events`, `eventPage`, `submitEvent`, `legal`, `diventaHost`,
`esperienzePlaceholder`) si usa da lì. Piano: `docs/superpowers/plans/2026-12-01-area-d-eventi-hub.md`.

| Cartella | Contenuto |
|---|---|
| `useAsync.ts`, `useT.ts`, `useOpenLink.ts`, `links.ts` | caricamento con «riprova», testi tipizzati, apertura sicura di link, telefono e mappe |
| `hub/` | Guest Hub: `hubModel` (sezioni e contatti), `useGuestHub`, `GuestHubView`, `HubSections`, le due porte in `GuestHubScreens` |
| `list/`, `detail/` | elenco eventi con filtri sul telefono, pagina di un evento |
| `forms/` | proposta di un evento e assistenza: maschere, convalida, codici d'errore del server |
| `info/` | privacy, termini, cookie, esperienze, diventa host |
| `components/` | `EventCard`, `Chip`, blocchi di lettura |

Regole che valgono qui:
- Il Guest Hub è un solo componente (`GuestHubView`) per `hub/[bookingId]` e `guest/[code]`; non salva
  nulla sul telefono oltre alla sessione Firebase e non scrive codici o dati nei log.
- Ogni link che arriva dal server passa da `links.ts` (`tel:`, `https://wa.me/`, `http(s)`) prima di
  aprirsi; il colore della locandina vale solo se è un esadecimale.
- Gli errori dei moduli sono sempre testi del catalogo (`proposalErrorKey`, `supportErrorKey`).
- Nessun selettore di date o di immagini: data e ora si scrivono in cifre, la locandina non si allega.
