# Motore di navigazione a piedi

Funzioni pure in TypeScript, senza rete, senza React, senza orologio di sistema (il tempo è `fix.at`).
La posizione non esce dal telefono. Da importare da `@/features/walk/engine`:
`isInWalkArea`, `planWalk`, `startWalk`, `advance`.

| File | Contenuto |
|---|---|
| `walkGraph.data.json` | il grafo pedonale (generato, non modificare a mano) |
| `graph.ts` | caricamento pigro, decodifica in typed array, indice a griglia, aggancio a un arco |
| `route.ts` | A* fra due punti a metà di un arco |
| `steps.ts` | indicazioni di svolta dalla geometria |
| `plan.ts` | `planWalk`: più tappe in sequenza |
| `guide.ts` | `startWalk` / `advance`: aggancio al percorso, annunci, arrivi, ricalcolo |

## Cose da sapere per chi usa lo stato

- Dopo un ricalcolo (`rerouted`) va riletto `state.plan`: `path`, `steps`, `meters`, `minutes` e
  `progressM` ripartono dal punto attuale. `stops` e `stopIndex` **non** si rinumerano; in `stopAtM` le
  tappe già raggiunte valgono 0.
- C'è una `depart` all'inizio di ogni tratta (non produce eventi e non compare in `nextStep`): la
  schermata deve mostrarne la strada alla partenza e dopo ogni tappa. Le pieghe entro 15 m da partenza
  e tappe non diventano svolte, quindi quella `street` è l'unica indicazione per imboccare la via.
- Finché si resta nel posto da cui parte la tratta, anche lontano dalla strada (un parco, un cortile),
  non si è fuori percorso.
- La tolleranza del fuori percorso è `max(30 m, 1,8 × accuracyM)`, per 12 s (15 s se `accuracyM` supera
  20). Camminare all'indietro lungo il percorso non genera avvisi.
- Con `accuracyM` oltre 60 il fix è ignorato: la schermata può dirlo leggendo il fix.
- Raggiunta l'ultima tappa, `finished` è vero e `advance` non fa più nulla.

## Formato del file

JSON: `version`, `attribution`, `license`, `osmDate` (data dei dati OSM), `bbox` `[sud, ovest, nord,
est]`, `names` (nomi delle strade) e `data`, un flusso binario in base64. Il flusso usa varint (7 bit
per byte), con lo zigzag per i numeri con segno; le coordinate sono in 1e-5 gradi (circa 1 m).

1. `nodeCount`, `edgeCount`, `pointCount`.
2. Nodi (solo incroci, estremi e cambi di nome o di tipo): differenza di lat e lng dal precedente, il
   primo dall'angolo sud-ovest.
3. Archi ordinati per primo nodo: differenza del primo nodo dall'arco precedente, secondo nodo meno
   primo, segni (1 scale, 2 strada grande senza marciapiede dichiarato, 4 attraversamento), indice del
   nome + 1 (0 = senza nome), numero di punti intermedi, e i punti intermedi come differenze dal
   precedente.

## Rigenerare

```
node tools/walk-graph/build.mjs             # riusa tools/walk-graph/.cache/overpass.json
node tools/walk-graph/build.mjs --refresh   # riscarica da Overpass
```

Una sola richiesta a Overpass (`User-Agent: CityGuideDataBuilder/1.0`). Sono escluse autostrade,
superstrade, strade in costruzione o in progetto, `foot=no` e gli accessi privati senza permesso ai
pedoni; resta solo la componente connessa più grande. Dopo la rigenerazione:
`npx jest --ci __tests__/walk-engine` (le indicazioni attese in un test possono cambiare con OSM).

## Nomi dei marciapiedi

In OpenStreetMap i marciapiedi di solito non hanno nome. In generazione (`tools/walk-graph/sidewalks.mjs`)
i way `highway=footway` + `footway=sidewalk` prendono il nome di `is_sidepath:of:name` o `street:name`
(oggi assenti nel riquadro) o della strada che affiancano: per almeno il 75% della lunghezza, con un
campione ogni 4 m, la via con nome più vicina è la stessa, entro 15 m e con direzione entro 25°. Il
tratto si spezza agli angoli oltre 40°; sotto i 20 m prende il nome solo se tocca la stessa via.
Restano senza nome attraversamenti, scale, footway generici (vialetti dei giardini) e raccordi.
Contano anche le strade non percorribili presenti nella risposta di Overpass; autostrade e superstrade
non sono scaricate, quindi i loro marciapiedi non ne prendono il nome.

`--report <file>` scrive i tratti nominati, per controllarli a campione.

## Licenza

Il grafo è un database derivato da OpenStreetMap, distribuito con licenza
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/): «© OpenStreetMap contributors». Il
database derivato (questo file, e lo script che lo genera) è disponibile a richiesta sotto la stessa
licenza. L'attribuzione va mostrata dove si usa il percorso.

## Limiti

- I dati sono quelli di OSM alla data `osmDate`: chiusure e lavori successivi non si vedono.
- Il percorso va dal punto di strada più vicino alla partenza a quello più vicino a ogni tappa: il
  pezzo fuori strada (una piazza, un parco) non è disegnato né contato.
- Molti passaggi restano senza nome (piazze, attraversamenti, vialetti): lì l'indicazione ha
  `street: null`.
