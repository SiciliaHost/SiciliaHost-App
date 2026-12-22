# Prossima partenza AMAT (bus e tram di Palermo)

L'app manda **la posizione dell'utente** (arrotondata a 4 decimali) e la meta alla callable
`getNearbyDepartures` del sito; la risposta dà, per le fermate vicine, i **prossimi due orari** e il
percorso fino alla meta. Toccando un orario si apre una mappa che scorre fino alla fermata, la
evidenzia e disegna la linea. Orari **programmati** dal GTFS del Comune (CC BY 4.0), non in tempo
reale; l'attribuzione «AMAT Palermo / Comune di Palermo» è sempre a schermo.

## Per i mondi della Guida

```tsx
import { TransitButton } from '@/features/transit';

<TransitButton destination={{ name: 'Teatro Massimo', lat: 38.1203, lng: 13.3573 }} />
// home (facoltativo): la casa, SOLO se il punto esatto viene dal Guest Hub di una prenotazione
// confermata. Offre «Da {casa}» tra le partenze alternative.
```

`TransitButton` apre `/guida/partenze?name=…&lat=…&lng=…[&fromName=…&fromLat=…&fromLng=…]`.
Non importa moduli nativi (la posizione sta dietro `location.ts`, raggiunta solo dalla schermata).
`NextDepartures` (props `destination`, `home?`) è la schermata senza cornice:
`import { NextDepartures } from '@/features/transit/NextDepartures'`.

## Com'è fatto

| File | Cosa fa |
|---|---|
| `types.ts`, `parse.ts` | contratto della callable; la risposta si legge con prudenza (scarta le opzioni malformate, ordina le partenze) |
| `logic.ts` | «tra X min» da `epochMs` (`now` sempre da fuori), ordine delle linee, camminata a 80 m/min, colore della linea (`#`, contrasto), arrotondamento a 4 decimali, parametri della rotta |
| `api.ts` | l'unica chiamata (`call()` di `@/api/callables`, app di default); arrotonda qui la posizione |
| `location.ts` | **unico** file che importa `expo-location`: permesso «solo mentre usi l'app», lettura con timeout |
| `useOrigin.ts` | spiegazione → richiesta → posizione; permesso negato = alternative (centro, casa, punto sulla mappa) |
| `useDepartures.ts` | carica; ricarica al più una volta al minuto (limite del backend) |
| `NextDepartures.tsx`, `components/` | elenco per linea, mappe a tutto schermo (`MapSheets.tsx`); in cima `NearestStopCard.tsx`, la fermata più vicina su mappa |
| `api.ts`, raggio | 500 m; se non parte nulla si riprova una volta a 1000 m (la stazione dell'aeroporto è a ~600 m dal terminal) |
| `links.ts` | ripiego «Come arrivare»: **Google Maps** in modalità mezzi pubblici (iOS: prima l'app `comgooglemaps://`, poi il browser; mai Apple Maps). L'origine solo se l'utente ha dato la posizione |

**Fermata più vicina** (`nearestStop` in `logic.ts`): la meno distante tra quelle delle partenze mostrate, cioè da cui
parte un mezzo diretto per la meta; può esserci una fermata più vicina ancora, ma senza corse utili. L'anteprima
(`mode="stop"`, `interactive: false`) non riceve tocchi: la scheda intera apre la mappa grande.

Mappa: `MapView` di `@/ui` ha tre modi in più, retrocompatibili: `mode="stop"`, `mode="route" (volo fino alla
fermata, anello che pulsa, linea disegnata nel suo colore, camminate tratteggiate in linea d'aria) e
`mode="pick"` (un tocco segna un punto, `onPick`). Con «riduci movimento» niente volo né pulsazione:
vista finale e anello fermo.

## Regole

- La posizione **non si salva** e **non si scrive nei log**; resta nello stato React e parte arrotondata.
- Il permesso si chiede solo dopo la spiegazione, quando l'utente apre la funzione.
- **Regola dei due mesi** (titolare): se `feed.expired`, `feed.stale` o `publishedAt` è più vecchio di due mesi
  di calendario (ora di Roma; si ricalcola anche lato app se `stale` manca) gli orari AMAT non si mostrano.
- **Fonti** (`option.source`: `amat` | `trenitalia` | `here`, `feeds?`): la regola vale per fonte; si mostrano le opzioni delle
  fonti valide e si ripiega su Google Maps solo se non ne resta nessuna. Un'opzione senza `source` (o con una fonte
  sconosciuta) è AMAT; di Trenitalia senza `feeds.trenitalia` e di HERE senza `feeds.here` non c'è motivo di scartarla.
  HERE (orari programmati, niente tempo reale) dà i treni e sostituisce AMAT quando gli orari del Comune sono scaduti:
  per questo non segue lo stato di AMAT. `route.type` può essere `train` (icona treno).
- **Tempo reale**: `delayMin` vale solo con `realtime: true`: si mostra «+N min» o «in orario» e «tra X minuti» si
  calcola sull'orario effettivo (programmato + ritardo). `attribution` può contenere più fonti: si mostra intera.
- Errori della callable: `invalid-argument` = fuori Palermo (si invita a scegliere un altro punto);
  qualunque altro errore (anche `unavailable`), nessuna opzione valida o orari vecchi = ripiego «Come arrivare»
  (corallo, l'unico invito).
- Test con dati finti: `__tests__/transit-*.test.ts(x)`; nessuna chiamata di rete vera.
- Non verificato su un dispositivo: animazione del volo nella WebView, richiesta del permesso, Modal.
