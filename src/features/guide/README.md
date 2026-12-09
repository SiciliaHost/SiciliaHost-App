# Guida di Palermo

Sei sottomondi per i turisti, ognuno una schermata a sé con funzioni sue: **Dall'aeroporto**
(`aeroporto`), **Spiagge** (`spiagge`), **Cibo di strada e mercati** (`cibo`), **Musei e monumenti**
(`musei`), **Gite in un giorno** (`gite`), **Numeri utili** (`numeri`). Rotte sottili in
`src/app/guida/<mondo>.tsx`; l'elenco a tutta pagina è `/guida`. Tutto si importa da
`@/features/guide`.

## Per la home: `GuideTiles`

```tsx
import { GuideTiles } from '@/features/guide';
import { useGuideT } from '@/features/guide';

const g = useGuideT();                       // g('title') = «Guida di Palermo», g('intro')
<AppText variant="headline" accessibilityRole="header">{g('title')}</AppText>
<GuideTiles />                               // sei pulsanti grandi, 2 colonne (1 con i caratteri molto grandi)
```

Props: `worlds` (quali e in che ordine), `onOpen(mondo)` (senza, apre `/guida/<mondo>`), `style`,
`testID` (`guide-tiles`; i pulsanti hanno `guide-tile:<mondo>`). Niente titolo né margini propri.
Registro incorniciato di DESIGN.md: bordo Ombra, ombra `sun`, tavola disegnata sopra e fascia di colore
con titolo e una riga sotto. Con due righe di titolo la fascia cresce: nessuna altezza fissa.

## Per chi scrive un mondo

Si lavora **solo** in `src/features/guide/worlds/<mondo>/` e nel proprio `guide-<mondo>.<lingua>.json`
(i sei file × quattro lingue esistono già, vuoti, e sono già montati: non si tocca `messages.ts`).
La schermata si chiama `<Mondo>Screen` ed è esportata da `worlds/<mondo>/index.ts`; la rotta la
importa già. Dove c'è il segnaposto `ComingSoonWorld` si mette la schermata vera.

```tsx
export function NumeriScreen() {
  const a = useGuideT('worlds.numeri');           // app.guide.worlds.numeri = guide-numeri.<lingua>.json
  return (
    <GuideWorld world="numeri" testID="route:guida/numeri">   // testID in OGNI stato, anche mentre carica
      <GuideSection title={a('emergency.title')} description={a('emergency.note')}>…</GuideSection>
    </GuideWorld>
  );
}
```

- **`GuideWorld`**: freccia indietro, testata con la tavola e il colore d'accento del mondo (titolo e
  sottotitolo predefiniti dal catalogo comune, sovrascrivibili con `title`/`lead`), le sezioni, e in
  fondo la nota sulle fonti. `actions` = azioni a destra della freccia. `useWorldStyle()` dà
  `{ accent, href }` ai figli. **`GuideSection`**: titolo di sezione + riga di spiegazione + contenuto.
- **`PlaceCard`**: nome, zona, aperto/chiuso adesso (se ha `hours`), distanza (`origin`: centro di
  Palermo, o la casa solo se si conosce il punto esatto: dal Guest Hub di una prenotazione confermata,
  mai dalle pagine pubbliche), prezzo, indicazioni, e i pulsanti «Apri in Mappe», «Chiama» (con
  conferma), «Sito ufficiale» (solo https), più `source`/`verifiedAt`. `children` per il resto del mondo.
  Nessun pulsante corallo: l'invito corallo di una schermata resta uno, scelto da chi compone il mondo.
  Le azioni sono **cerchi con la sola icona** (`RoundAction`/`RoundActionRow` di `@/ui`, 48 pt, nome e suggerimento accessibili,
  il nome si legge sotto la riga a pressione lunga; la riga va a capo con i caratteri grandi). Altre azioni del mondo: `extraActions`
  (per esempio `<RoundAction icon="ticket" …/>`), mai un `Button` largo accanto alla riga.
- **Bus e tram** (prossime partenze AMAT): `PlaceCard` mostra da sé il pulsante `TransitButton` quando il luogo è a Palermo o
  nei dintorni serviti (`isInAmatArea`: riquadro prudente, Mondello e Monreale dentro; Cefalù, Erice, Segesta fuori, `transit={false}`
  per spegnerlo). Per le mete lontane resta il link «mezzi pubblici» (`openTransit`). Nel mondo `aeroporto` la meta è `AIRPORT_PMO`.
- **Mappa**: `<MapView mode="pins" pins=… />` di `@/ui` (`LatLng`, `MapPin`). `exact` solo per un luogo
  che è davvero un punto pubblico (un museo, una spiaggia: sì; la casa: mai).
- **Azioni**: `useGuideActions()` → `{ openMap({name, coordinates}), openTransit({name, coordinates}), call(numero, nome), openLink(url) }`
  (`openTransit` = «come arrivare» con i mezzi pubblici dall'app di mappe: Apple Maps `dirflg=r` su iOS, Google Maps `travelmode=transit`
  altrove, origine = posizione di chi cerca; **mai API di orari**, che non esistono affidabili. Pura: `transitUrl(os, target)`)
  (la telefonata chiede sempre conferma; gli errori sono un avviso tradotto). Pure: `telUrl`,
  `safeWebUrl`, `nativeMapUrl`.
- **Orari** (ora di Roma, `now` si passa sempre da fuori): `WeeklyHours` = `{ mon: [{from:'09:00',
  to:'13:00'}, …] }`, giorno mancante o `[]` = chiuso, `to <= from` passa la mezzanotte; `everyDay([...])`,
  `ALWAYS_OPEN`; `isOpenNow(hours, now)`, `nextOpening(hours, now)`, `openStatus(hours, now)`
  (`{state:'open', until}` / `{state:'closed', next}`), `statusLabel(hours, now, t)`/`<StatusLine>`.
- **Distanze**: `distanceKm`, `formatDistance(km, lingua)` («350 m», «2,3 km»), `distanceLabel`,
  `PALERMO_CENTER` (Quattro Canti).
- **Modello**: `GuidePlace` (`id, name, zone, coordinates, address?, hours?, hoursNote?, price?,
  directions?, phone?, officialUrl?, source, verifiedAt`). `GuideText = Record<AppLanguage,string>`:
  i testi dei **contenuti** (prezzi, indicazioni, note) stanno nei dati in tutte e quattro le lingue
  (il compilatore le pretende); i testi dell'**interfaccia** del mondo stanno nel suo catalogo JSON.
  Si legge con `const l = useGuideText(); l(place.price)`.
- **Fonti**: ogni dato porta `source` (indirizzo ufficiale) e `verifiedAt` (`AAAA-MM-GG`). **Non si
  inventano prezzi, orari o numeri**: se una fonte affidabile manca si scrive «orari e prezzi sul sito
  ufficiale» (`common.officialHours`) e si dà il link. Un test per mondo deve controllare che ogni
  dato abbia fonte https e data, e che i testi siano in quattro lingue.

## Sfondi (`art/WorldArt.tsx`)

Illustrazioni piatte disegnate nel codice con `react-native-svg`: nessun file, nessun credito, nessun
download. Una tavola 320×200 per mondo, ritagliata con `slice`; colori del tema, Sole come punto di luce.
`<WorldArt world="spiagge" />` riempie il contenitore (decorativa: nascosta ai lettori di schermo). Il
colore d'accento di ogni mondo (`WORLD_STYLES`, `worlds.ts`) è il campo della fascia del titolo: il
testo calce puro sopra passa 4,5:1 (lo verifica un test). L'unico colore nuovo è `SEA_TEAL`.
Foto: **non usarle** salvo CC0/CC-BY da Wikimedia Commons con crediti in `assets/guide/CREDITS.md` e
attribuzione visibile a schermo; finora nessuna.

## Testi

`src/i18n/app/guide.<lingua>.json` = parti comuni (`app.guide`: `title`, `intro`, `tiles.<mondo>.title`
e `.subtitle`, `common.*` con le etichette di aperto/chiuso, mappe, chiamata, fonti, giorni della
settimana). `guide-<mondo>.<lingua>.json` = il mondo (`app.guide.worlds.<mondo>`). Chiavi nuove: prima
in italiano; ciò che manca in en/fr/pl ripiega sull'italiano e un test rifiuta chiavi presenti solo in
una lingua straniera. I segnaposto ICU (`{time}`) devono coincidere fra le lingue.
`useGuideT()` / `useGuideT('worlds.<mondo>')` tipizzano `t`.

## Prove

`siciliahost://guida` e `siciliahost://guida/<mondo>`. Test: `__tests__/guide-*.test.ts(x)`.
Non verificato su un dispositivo: la resa delle tavole SVG ritagliate nei pulsanti, l'ombra `sun`
dei pulsanti con la molla al tocco, i caratteri grandi.

## Mondi già fatti: `aeroporto` e `numeri`

Servono anche da esempio. Dati con fonte in `worlds/<mondo>/data.ts` (testi dei contenuti con `gt('it','en','fr','pl')`),
funzioni pure in `status.ts`/`shuttle.ts` (con test), schermata in `<Mondo>Screen.tsx`, testi dell'interfaccia in
`guide-<mondo>.<lingua>.json`. Cose imparate che valgono per tutti:

- **Una cifra senza fonte leggibile non entra**: nella scheda si scrive «sul sito ufficiale» (`worlds.aeroporto.officialSite`)
  e si dà il link. Le fonti ufficiali spesso hanno orari e prezzi in PDF o immagini: non si ricostruiscono a memoria.
- **Il nome di un numero è quello della fonte** (112 = Carabinieri, 091 6954111 = centralino della Polizia Municipale,
  non «sala operativa»): la scheda non promette ciò che la fonte non dice.
- **Niente coordinate inventate**: `GuidePlace.coordinates` è obbligatorio (e `PlaceCard` calcola la distanza), quindi per
  un recapito senza coordinate verificate si usa un tipo proprio del mondo (`Contact` in `numeri/data.ts`) e
  `openMap({ name, address })`. Le Mappe cercano l'indirizzo scritto dalla fonte.
- **«Attivo adesso»** come funzione pura con `now`: `guardiaMedicaStatus`, `isTouristGuardSeason`, `ztlStatus` (tabelle
  `WeeklyHours` estiva/invernale; per un'attività che non è «aperto/chiuso» si usa `openStatus` e etichette proprie).
- **Chiamare** passa sempre da `useGuideActions().call` (avviso di conferma, poi `tel:`). Un solo pulsante corallo per
  schermata: il 112 in Numeri, la navetta in Aeroporto.
- **Navetta SiciliaHost**: tariffe e regole da `@/site/shuttle` (mai ricopiate), testi dal catalogo del sito (`useSiteT('shuttle')`,
  `t.rich('palermoRates', { m: … })` con la cifra in mono). Non si usa `estimatedHint` (ha «€50» scritto dentro).
- Test per mondo: ogni `source`/`officialUrl` passa `safeWebUrl` (solo https), ogni `verifiedAt` è `AAAA-MM-GG`, ogni testo ha
  le quattro lingue, ogni numero passa `telUrl`, la chiamata non parte prima della conferma.
