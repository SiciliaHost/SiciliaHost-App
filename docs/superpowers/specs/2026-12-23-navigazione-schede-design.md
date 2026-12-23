# Navigazione a piedi, curiosità, schede con galleria, filtri in finestra

Approvata dal titolare il 2026-12-23 («Procedi con tutto»). Backend e sito non si toccano.

## 1. Navigazione a piedi (`src/features/walk/`)

- **Percorso calcolato sul telefono** su un grafo pedonale di OpenStreetMap incluso nell'app
  (riquadro 38.05–38.23 N, 13.26–13.42 E: Palermo, Mondello, Sferracavallo, Monreale). Funziona senza
  rete; la posizione non esce dal telefono. Sostituisce l'idea «Functions + HERE» del 2026-12-22.
  Fuori dal riquadro si resta sulla mappa di oggi, con il link a Google Maps.
- **Licenza ODbL**: attribuzione «© OpenStreetMap contributors» a schermo; il grafo è un database
  derivato, lo script che lo genera sta in `tools/walk-graph/` e nei «Dati e fonti» si dice che il
  database è disponibile a richiesta sotto ODbL.
- **Si avvia** da `/mappa`, dalla fermata più vicina (`/guida/partenze`) e da un percorso a tappe
  (`RouteView`, suggerito o «La tua giornata»). Le tratte oltre `LONG_WALK_MINUTES` non si camminano:
  la guida arriva all'ultima tappa raggiungibile e propone «Bus e tram» per la successiva.
- **In background**: `Location.startLocationUpdatesAsync` con servizio in primo piano, avviato con
  l'app aperta. Mai chiedere «Consenti sempre», mai geofencing. La logica gira nel task (definito a
  livello di modulo, importato all'avvio dell'app), non in un componente. Si ferma con «Termina»,
  all'arrivo finale, o da sola dopo 30 minuti senza spostamenti (2 ore in un tour, dove ci si ferma a visitare) o 4 ore (10 in un tour); se si chiude da sola avvisa.
- **Notifiche locali** con il Cactus: svolta vicina, tappa raggiunta, fuori percorso (con ricalcolo),
  curiosità. Ad app aperta non si mostrano: c'è la schermata. Se il permesso è negato la guida
  funziona lo stesso, a schermo e a voce, e la schermata lo dice.
- **Voce** (`expo-speech`), nella lingua dell'app, spenta all'inizio; interruttore nella schermata.
- **Alla fermata**: arrivati a una fermata si aprono le prossime partenze per la meta di partenza.
- **Privacy**: posizioni solo in memoria. Mai in AsyncStorage, log, notifiche o richieste di rete.

## 2. Curiosità

Luoghi minori lungo il cammino. Ogni testo: quattro lingue, ≤ 260 caratteri, scritto leggendo la fonte
citata (mai a memoria), `source` https e `verifiedAt`. Leggenda e tradizione si dichiarano tali.
Una volta sola per passeggiata, almeno 3 minuti fra una e l'altra, mai a meno di 40 m da una svolta;
le indicazioni hanno la precedenza. Si spengono con un interruttore.

## 3. Cactus

Le notifiche non mostrano un 3D vivo: immagini ricavate da `siciliahost_avatar_tech.glb` (icona
monocroma e immagine grande su Android; su iOS l'icona resta quella dell'app). Nella schermata di
navigazione il Cactus è animato (Reanimated sulle immagini) e cambia posa; fermo con «riduci movimento».

## 4. Filtri

Un pulsante «Filtri (n)» apre un foglio con tutte le scelte, «Azzera» e «Mostra N risultati». Fuori
restano solo ricerca, elenco/mappa e il conteggio; sotto il pulsante, i filtri attivi come pillole
che si tolgono con un tocco. Vale per Luoghi, Musei, Cibo, Spiagge, Gite, Eventi. Non si toccano i
moduli (`DayScreen`, `SearchSheet`, `ProposeEventScreen`): lì le pillole sono risposte, non filtri.

## 5. Schede e galleria

Ogni luogo ha `/guida/luogo/[id]`, con copertina e galleria (fino a 6 foto di Commons, licenza e
autore per ciascuna) e visore a schermo intero. Nuove: spiagge e mete delle gite (`OUTSIDE_PLACES`,
fuori dal catalogo della città). I piatti tipici hanno `/guida/piatto/[id]`. Il nome di un luogo è
sempre un collegamento (`PlaceLink`), salvo dentro la sua stessa scheda.

## 6. Intorno a me

`/guida/intorno`: luoghi del catalogo e curiosità in ordine di distanza dalla posizione, elenco e
mappa, con «Portami qui». Porta dalla scheda Palermo.

## Per dopo (non ora)

Luoghi salvati, timbri dei tour completati, percorsi che preferiscono l'ombra.

## Non verificabile qui

Background, notifiche, voce e GPS su un telefono vero; iOS (CI ferma). Prima degli store: informativa
privacy del sito, dichiarazione Play per il servizio in primo piano di tipo posizione (con video),
scheda privacy di Apple.
