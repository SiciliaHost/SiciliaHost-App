# Guida di Palermo

Sei sottomondi per i turisti, ognuno una schermata a sé con funzioni sue: **Dall'aeroporto**
(`aeroporto`), **Spiagge** (`spiagge`), **Cibo di strada e mercati** (`cibo`), **Musei e monumenti**
(`musei`), **Gite in un giorno** (`gite`), **Numeri utili** (`numeri`). Rotte sottili in
`src/app/guida/<mondo>.tsx`; l'elenco è la scheda «Palermo» della barra (`src/app/(tabs)/guida.tsx`, `GuideTabScreen`), che sta a `/guida`. Tutto si importa da
`@/features/guide`.

## `GuideTiles` (la scheda «Palermo»)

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
  mai dalle pagine pubbliche), prezzo, indicazioni, e i pulsanti «Mappa e come arrivare» (`/mappa`), «Chiama» (con
  conferma), «Sito ufficiale» (solo https), più `source`/`verifiedAt`. `children` per il resto del mondo.
  Nessun pulsante corallo: l'invito corallo di una schermata resta uno, scelto da chi compone il mondo.
  Le azioni sono **cerchi con la sola icona** (`RoundAction`/`RoundActionRow` di `@/ui`, 48 pt, nome e suggerimento accessibili,
  il nome si legge sotto la riga a pressione lunga; la riga va a capo con i caratteri grandi). Altre azioni del mondo: `extraActions`
  (per esempio `<RoundAction icon="ticket" …/>`), mai un `Button` largo accanto alla riga.
- **Bus e tram** (prossime partenze AMAT): `PlaceCard` mostra da sé il pulsante `TransitButton` quando il luogo è a Palermo o
  nei dintorni serviti (`isInAmatArea`: riquadro prudente, Mondello e Monreale dentro; Cefalù, Erice, Segesta fuori, `transit={false}`
  per spegnerlo). Per le mete lontane resta la mappa. Nel mondo `aeroporto` le mete sono `AIRPORT_PMO` e `PALERMO_CENTRALE`.
- **Mappa**: `<MapView mode="pins" pins=… />` di `@/ui` (`LatLng`, `MapPin`). `exact` solo per un luogo
  che è davvero un punto pubblico (un museo, una spiaggia: sì; la casa: mai).
- **Azioni**: `useGuideActions()` → `{ openMap({name, coordinates, address}), call(numero, nome), openLink(url) }`. `openMap` apre `/mappa`,
  la mappa **dentro l'app** (`src/features/map`); solo senza coordinate ripiega sull'app di mappe del telefono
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
  un recapito senza coordinate verificate si usa un tipo proprio del mondo (`Contact` in `numeri/data.ts`): senza
  `coordinates` il pulsante della mappa non c'è. Le coordinate vengono da OpenStreetMap, con l'oggetto citato accanto.
- **«Attivo adesso»** come funzione pura con `now`: `guardiaMedicaStatus`, `isTouristGuardSeason`, `ztlStatus` (tabelle
  `WeeklyHours` estiva/invernale; per un'attività che non è «aperto/chiuso» si usa `openStatus` e etichette proprie).
- **Chiamare** passa sempre da `useGuideActions().call` (avviso di conferma, poi `tel:`). Un solo pulsante corallo per
  schermata: il 112 in Numeri, la navetta in Aeroporto.
- **Navetta SiciliaHost**: tariffe e regole da `@/site/shuttle` (mai ricopiate), testi dal catalogo del sito (`useSiteT('shuttle')`,
  `t.rich('palermoRates', { m: … })` con la cifra in mono). Non si usa `estimatedHint` (ha «€50» scritto dentro).
- Test per mondo: ogni `source`/`officialUrl` passa `safeWebUrl` (solo https), ogni `verifiedAt` è `AAAA-MM-GG`, ogni testo ha
  le quattro lingue, ogni numero passa `telUrl`, la chiamata non parte prima della conferma.

## Esplora: luoghi, percorsi e «La tua giornata»

Tre schermate fuori dai mondi, raggiungibili da `/guida/luoghi`, `/guida/percorsi` e `/guida/giornata` (la scheda di un
luogo è `/guida/luogo/[id]`, il percorso `/guida/percorsi/[id]`). La home della Guida deve solo linkarle.

- **Catalogo** (`catalog/`): un modello (`CatalogPlace`) per monumenti, chiese, palazzi, musei, mercati, cibo, quartieri,
  giardini e luoghi notevoli. `catalog.generated.json` si genera, non si scrive a mano.
  `data.ts` lo completa con i dati pratici dei mondi che li hanno già (`ref: 'musei' | 'cibo' | 'spiagge'`): orari,
  prezzi e coordinate restano nel mondo, la scheda del luogo riusa `MuseumCard`/`MarketCard` (per spiagge e gite
  `WorldPlaceCard`; Cefalù e lo Zingaro hanno una scheda sola). **Orari solo se
  verificati**: per gli altri luoghi la scheda dice «Orari non verificati» o rimanda al sito ufficiale.
- **Come si rigenera** (`tools/guide-catalog/`, serve la rete, si lancia a mano e il risultato si committa):
  1. `seed.mjs` — elenco curato (id, voce di it.wikipedia, categoria, quartiere, etichette, minuti di visita). Per
     togliere una foto sbagliata: `noPhoto: 'motivo'`.
  2. `node tools/guide-catalog/resolve.mjs [id…]` — da Wikipedia a Wikidata (coordinate P625, sito P856, immagini P18,
     categoria Commons) e da Commons la **licenza di ogni file**, letta dall'API (`commons.mjs`): solo pubblico dominio,
     CC0, CC BY, CC BY-SA, mai NC/ND; per CC BY e CC BY-SA serve l'autore; JPEG ≥ 900×500, mai mappe/stemmi. Scrive
     `resolved.json` (con data di verifica). Wikimedia limita le richieste anonime (429): lo script attende e riprova.
  3. `texts.mjs` — una frase per luogo in quattro lingue, solo fatti controllabili sulla voce.
  4. `node tools/guide-catalog/build.mjs` — compone il JSON; si ferma se manca coordinata, testo o licenza.
  User-Agent generico (`CityGuideDataBuilder/1.0`): nessun dato del progetto o di persone esce verso Wikimedia.
- **Foto**: miniature da 500 px nelle liste (con segnaposto se mancano); in cima alla scheda la galleria
  (`PhotoGallery`, 960 px: copertina più `gallery`, `catalog/gallery.ts`), con autore, licenza e pagina di Commons
  **sotto** la foto, mai sopra. Una scheda senza foto non ha riquadri vuoti.
- **Nomi**: il nome di un luogo è un `PlaceLink`, quello di un piatto un `DishLink`; i piatti hanno la scheda
  `/guida/piatto/[id]` (`worlds/cibo/DishScreen.tsx`; descrizione e foto in `worlds/cibo/dishes.generated.json`).
- **Dati delle schede**: gallerie, luoghi fuori città (`outside.generated.json`) e piatti si rigenerano con
  gli strumenti di `tools/guide-catalog/` (vedi il suo README): le foto si scelgono guardandole, in `picks.mjs`.
- **Percorsi** (`routes/data.ts`): nove, scritti a mano come id di luoghi del catalogo. Tempi a piedi stimati
  (`catalog/walking.ts`: linea d'aria × 1,3 a 75 m/min, dichiarati «stimati»); oltre 40 minuti la tratta è segnalata e
  offre «Bus e tram». Le note di tappa non portano orari o prezzi.
- **La tua giornata** (`routes/wizard.ts`, `DayScreen.tsx`): interessi → ritmo → partenza/durata/pranzo. Algoritmo
  greedy per vicinanza (un luogo con più interessi vale 6 minuti di cammino), con orari di apertura verificati
  (`isOpenAt`) all'arrivo e alla fine della sosta; mercati del mattino non dopo le 13:30; pranzo di cibo di strada in
  una sola tappa fra le 12:00 e le 14:30; fuori da 6 km dal centro solo il mare, e solo con «panorama». Il risultato si
  mostra come un percorso suggerito e si salva **solo sul telefono** (`guide.myDay.v1`, AsyncStorage).
- Prove: `guide-catalog-data` (integrità, licenze, coordinate dentro Palermo), `guide-catalog-logic`,
  `guide-routes-wizard`, `guide-explore-screens`, `map-path`.
