---
name: SiciliaHost — app ospiti
description: La luce siciliana come materia, prima le case, su un fondo di calce al sole.
colors:
  ombra: "#211E18"
  ombra-70: "rgba(33, 30, 24, 0.72)"
  ombra-45: "rgba(33, 30, 24, 0.66)"
  ombra-25: "rgba(33, 30, 24, 0.22)"
  ombra-12: "rgba(33, 30, 24, 0.12)"
  calce: "#FBF5E9"
  calce-puro: "#FFFDF7"
  sole: "#EBA83B"
  sole-velo: "rgba(235, 168, 59, 0.35)"
  sole-scuro: "#8A5A0B"
  cielo: "#1C63C4"
  corallo: "#C9481F"
  corallo-fondo: "#A63A18"
  verde: "#2F7A47"
  verde-velo: "rgba(47, 122, 71, 0.14)"
typography:
  display:
    fontFamily: "Bricolage Grotesque"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.19
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Bricolage Grotesque"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.27
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Bricolage Grotesque"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: "Bricolage Grotesque"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Karla"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Karla"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  caption:
    fontFamily: "Karla"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.33
  button:
    fontFamily: "Karla"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.25
  price:
    fontFamily: "JetBrains Mono"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.38
    fontFeature: "'tnum' 1"
  date:
    fontFamily: "JetBrains Mono"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.43
    fontFeature: "'tnum' 1"
rounded:
  postcard: "4px"
  window: "10px"
  soft: "14px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  gutter: "20px"
  xl: "24px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.corallo}"
    textColor: "{colors.calce-puro}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
    height: "48px"
  button-primary-pressed:
    backgroundColor: "{colors.corallo-fondo}"
    textColor: "{colors.calce-puro}"
  button-secondary:
    backgroundColor: "{colors.calce-puro}"
    textColor: "{colors.ombra}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: "48px"
  card:
    backgroundColor: "{colors.calce-puro}"
    textColor: "{colors.ombra}"
    rounded: "{rounded.soft}"
    padding: "16px"
  hub-tile:
    backgroundColor: "{colors.calce-puro}"
    textColor: "{colors.ombra}"
    rounded: "{rounded.soft}"
    padding: "14px"
  input:
    backgroundColor: "{colors.calce-puro}"
    textColor: "{colors.ombra}"
    typography: "{typography.body}"
    rounded: "{rounded.window}"
    padding: "10px 14px"
    height: "48px"
  tab-indicator:
    backgroundColor: "{colors.ombra}"
    textColor: "{colors.calce}"
    rounded: "{rounded.pill}"
    height: "48px"
---

# Design System: SiciliaHost — app ospiti

I token qui sopra rispecchiano `src/theme/index.ts`, **unico posto dei valori nel codice**: se
cambiano lì, si aggiorna questo file (un test confronta i colori). Origine: il registro «pagine di
navigazione» del `DESIGN.md` del sito. Componenti in `src/ui/`; **come si usano:**
[docs/interfaccia.md](docs/interfaccia.md).

## Overview

**Creative North Star: «Una finestra spalancata sulla luce di Sicilia».**

Il prodotto è la luce di una strada di Palermo e le case sono ciò su cui cade. Il colore è materia:
fondo di calce al sole, cielo, sole e verde fico d'India usati con intenzione, un grottesco da
manifesto per i titoli e un sans umanista per leggere. Mai scuro, mai «crema + serif». Modo
**Operate**: l'ospite deve concludere un compito, quindi contano leggibilità, coerenza e le abitudini
della piattaforma; l'identità vive nei dettagli precisi. L'unica eccezione voluta alla navigazione di
sistema è la barra a pillola, chiesta dal titolare per somigliare all'app host.

Due registri, e ogni superficie appartiene a uno solo. **Navigazione** (Esplora, ricerca, scheda
casa, account, messaggi): foto senza cornice, filetti leggeri, ombre morbide, pillole.
**Incorniciato** (funnel della caparra, Guest Hub, eventi): superfici bordate di Ombra con ombra
netta (`<Card framed>`).

**Caratteristiche:**
- fondo di calce caldo, un solo invito corallo per schermata;
- le foto sono la pagina: niente sopra, angolo morbido;
- bersagli da pollice, testo che segue la dimensione del sistema;
- movimento parco: risposta al tocco, indicatore della barra; fermo con «riduci movimento».

## Colors

Colori saturi di luce meridionale su calce, con un solo quasi-nero caldo per inchiostro e struttura.

### Primary
- **Corallo** (`corallo`): l'unico colore che vuol dire «fai questo». Pulsante primario, giorni
  scelti nel calendario, prezzo in promozione, contorno del campo a fuoco. `corallo-fondo` per il
  pulsante premuto e il testo d'errore piccolo.
- **Sole** (`sole`): la luce. Il punto nelle icone, la fascia tra due date, il filo sotto un link.
  `sole-scuro` è il giallo **leggibile come testo** (avvisi dei riquadri): `sole` non lo è.

### Secondary
- **Cielo** (`cielo`): campo pieno delle testate del registro incorniciato, link quieti.

### Tertiary
- **Verde fico d'India** (`verde`): tratto delle icone informative; `verde-velo` è il cerchio che le
  contiene nei riquadri.

### Neutral
- **Ombra** e le sue velature (`ombra-70` prosa, `ombra-45` etichette, `ombra-25` contorni,
  `ombra-12` filetti). Mai nero puro.
- **Calce** (fondo pagina) e **Calce puro** (controlli, schede, barra).

### Named Rules
**La regola dell'unico invito.** Un solo elemento corallo per schermata chiede un'azione. Ciò che è
solo selezionato (la scheda attiva, un interruttore di vista) è Ombra, non corallo.

**La regola del colore-luce.** Un colore saturo compare a campo pieno nel registro incorniciato, mai
come chip o velature sparse sul bianco. Le pagine di navigazione si aprono senza campi di colore.

## Typography

**Titoli:** Bricolage Grotesque (500/700/800). **Testo:** Karla (400/500/700). **Cifre:** JetBrains
Mono (500/700), tabulari.

**Carattere:** un grottesco caldo da manifesto per i titoli, un sans umano per tutto ciò che si
legge, il monospazio razionato ai numeri di cui ci si deve fidare.

### Hierarchy
- **display**: l'affermazione sopra un campo di colore (registro incorniciato).
- **title**: titolo di pagina nelle schede principali.
- **headline**: titoli di sezione.
- **cardTitle**: nome di una casa, titolo di riquadro e dell'intestazione compatta.
- **body / bodyStrong / small / caption**: tutto ciò che si legge; in navigazione le didascalie sono
  in minuscolo normale, mai maiuscoletto spaziato.
- **price / date**: solo il numero.

### Named Rules
**La regola del biglietto.** JetBrains Mono solo per un prezzo o una data (`variant="price" | "date"`).
In una frase è mono solo la cifra. Mai etichette, titoli o testo corrente.

**Niente occhielli.** Nessuna riga sopra un titolo: il titolo regge da solo.

Con i font statici di Expo il peso sta nel nome della famiglia: non usare `fontWeight`.

## Layout

Una colonna, margini laterali `gutter`, ritmo `spacing`: gruppi stretti, separazioni generose.
Densità da pollice: un compito chiaro per schermata. `Screen` è l'unico punto che gestisce aree
sicure, tastiera, scorrimento e **lo spazio sotto la barra a schede**: le schermate non aggiungono
margini propri in basso. Nessuna altezza fissa attorno a un testo: con i caratteri grandi tutto va a
capo e scorre. Il tablet deve reggere, non è ottimizzato.

## Elevation & Depth

Registro di navigazione: ombre morbide e sfocate in colore d'inchiostro. `soft` appoggia un
controllo o una scheda sul fondo; `lift` solleva ciò che galleggia (la barra a pillola). Foto e
schede casa non hanno ombra. Registro incorniciato: `sun`, ombra netta spostata in basso a destra.
Non si aggiungono ombre nuove per risolvere un problema locale.

**Vetro, con misura.** La sfocatura serve solo dove il contenuto scorre **dietro** una superficie
(la barra). Dove non si sfoca (Android, «riduci trasparenza») la superficie è quasi opaca. Mai vetro
come decorazione di schede ferme.

**Profondità al tocco.** Pulsanti, riquadri e schede toccabili rientrano con una molla e tornano,
con un'aptica leggera. Con «riduci movimento» non si muove nulla.

## Shapes

Quattro raggi: `postcard` (4) miniature e funnel; `window` (10) campi e superfici incorniciate;
`soft` (14) foto, schede, riquadri; `pill` ogni azione e interruttore, la barra e il suo indicatore.
Foto 4:3 sulle schede. Filetti leggeri in navigazione; bordo Ombra pieno solo nell'incorniciato.

## Components

### Pulsanti (`Button`)
A pillola, alti almeno 48. `primary` corallo (uno per schermata), `secondary` calce puro con filetto,
`link` testo sottolineato in sole. Disabilitato al 50%; in corso mostra l'indicatore.

### Schede (`Card`)
Calce puro, filetto, ombra `soft`, angolo `soft`; `framed` per il registro incorniciato. Con
`onPress` è toccabile (molla e aptica). Niente schede dentro schede.

### Campi (`Input`)
Etichetta sopra, riquadro con contorno `ombra-45`, a fuoco corallo; errore breve sotto il campo.

### Stati (`LoadingState`, `Skeleton`, `EmptyState`, `ErrorState`)
Caricamento a scheletri, vuoto con una via d'uscita, errore con «Riprova». Mai testo grezzo.

### Icone (`Icon`)
Disegnate, griglia 24, tratto 1,75, un punto Sole. Mai caratteri o emoji al posto di un'icona.

### Mappa (`MapView`)
Leaflet + OpenStreetMap con attribuzione visibile. `area`: cerchio cielo senza punto (scheda casa);
`exact`: disco sole (Guest Hub, eventi); `pins`: pillole col prezzo, attiva in sole; `place`: disco sole
col nome e, se si sa, il disco cielo «Tu»; `stop`: la fermata più vicina, disco Ombra di 40 con l'icona del
mezzo (la stessa in `route`) dentro un anello nel colore della linea, unita a «Tu» dal tratteggio a piedi. I due
nomi stanno dalle parti opposte.

**Fermata più vicina** (partenze): in cima all'elenco una scheda con la mappa ferma, il nome, la camminata e le
linee; tutta la scheda è un pulsante che apre la stessa mappa a tutto schermo, da spostare e ingrandire.

**Schermata `/mappa`**: ogni pulsante «Mappa e come arrivare» apre questa, non un'altra app. La mappa occupa
tutto lo spazio sopra un pannello che scorre (al più il 45% dello schermo): indirizzo, distanza da chi guarda,
«Portami lì» (guida a piedi) nella zona coperta, «Bus e tram» se il luogo è servito, e in fondo il link «Apri in
Google Maps». Se è un luogo della guida il nome in cima al pannello apre la sua scheda.
Nessun corallo. La posizione si chiede al tocco di «Mostra dove sono», con la spiegazione accanto.

**Schermata `/cammina`**: in alto l'indicazione su fondo Ombra (freccia, metri, via), la mappa `walk` col percorso
cielo e il disco «Tu», in basso quanto manca, la prossima tappa, voce, curiosità e «Termina». Il Cactus sta
sulla mappa e cambia posa. Fuori da qui, mentre si cammina, una pastiglia Ombra col Cactus riporta alla guida.

## Navigazione e menù

La struttura è quella dell'app host; i colori sono questi.

### Barra a schede (pillola)
- Galleggia in basso al centro sopra il contenuto; vetro (sfocatura su iOS), altrimenti calce puro
  quasi opaco; filetto, ombra `lift`.
- **Solo icone.** La voce attiva si allarga e mostra l'etichetta; le altre restano compatte. Cinque
  voci (Esplora · Palermo · Eventi · Soggiorni · Profilo): `pillLayout` (`src/ui/tabbar`) decide se
  l'etichetta ci sta. Su un telefono stretto (320 dp) o con i caratteri grandi la voce attiva resta
  solo icona, per tutte le voci insieme; mai un'etichetta accorciata.
- Un solo indicatore **Ombra** (testo e icona in calce) scivola con una molla da una voce all'altra;
  l'icona scelta fa un piccolo rimbalzo; aptica leggera. Mai corallo.
- Con «riduci movimento»: nessuna molla né rimbalzo.
- Ogni voce è una scheda per i lettori di schermo (`tab`), con la sua etichetta sempre presente. Con
  caratteri grandi l'etichetta (al più 1,2×) non spinge fuori le altre voci.
- Si nasconde quando c'è la tastiera.

### Schede principali
**Senza intestazione**: il contenuto parte dall'alto. Un eventuale titolo di pagina è la prima riga
del contenuto e scorre con lui.

### Intestazione compatta (`Header`, secondo livello)
Una sola riga: freccia indietro, titolo su al massimo due righe, azioni a destra. Dentro le aree
sicure (le gestisce `Screen`). Mai una barra alta con il titolo grande.

### Menu a riquadri (`Hub`)
Per le schermate lunghe: **scheda casa, Profilo, Guest Hub**.
- Griglia di riquadri grandi a colonne adattive (più larghe con i caratteri grandi, fino a una sola).
- Ogni riquadro: icona in un cerchio `verde-velo`, titolo, una o due righe di **anteprima con i dati
  veri** della sezione, avviso facoltativo in `sole-scuro` quando serve attenzione.
- Il tocco apre la sezione **a tutta pagina nella stessa rotta** (stato interno). La freccia e il
  tasto Indietro di Android tornano al menu, non fuori dalla schermata.
- `header` e `footer` a tutta riga sopra e sotto i riquadri (foto della casa, invito a prenotare).
- Non è una griglia decorativa di riquadri tutti uguali: l'anteprima deve dire qualcosa. Una sezione
  senza dati si nasconde.

### Named Rules
**La regola delle eccezioni volute (vale sopra le guide di piattaforma di impeccable).** L'app è
`adaptive`, quindi impeccable carica le guide iOS e Android; su questi punti **vince questo file**,
per decisione del titolare e per identità di marca:
- su iOS e Android **Karla** porta testo, etichette e controlli (non SF Pro né Roboto) e Bricolage
  i titoli; la dimensione del testo di sistema si rispetta lo stesso;
- le icone vengono **solo da `Icon`** (non SF Symbols né Material Symbols);
- la **barra a pillola** sostituisce la barra a schede di sistema su entrambe le piattaforme, e il
  suo vetro è voluto;
- i colori sono i token qui sopra (niente colori di sistema, Dynamic Color o tema scuro nella v1).
Tutto il resto delle guide (aree sicure, bersagli da dito, gesto Indietro, «riduci movimento»,
controlli di sistema per interruttori e selettori) si segue.

## Do's and Don'ts

### Do:
- **Do** mettere le case e il compito prima di tutto, nel primo schermo.
- **Do** usare i componenti di `src/ui` e i token di `src/theme`.
- **Do** dare a ogni controllo un ruolo e un'etichetta, e almeno 44 pt (48 nella barra).
- **Do** mostrare solo i dati che l'host ha compilato.
- **Do** rispettare «riduci movimento» e la dimensione del testo del sistema.

### Don't:
- **Don't** inventare stelle, recensioni, valutazioni, «preferito dagli ospiti», cuori o salvataggi.
- **Don't** mettere due inviti corallo sulla stessa schermata.
- **Don't** disegnare nulla sopra le foto nel registro di navigazione.
- **Don't** usare il nero puro, un secondo font di titolo o di testo, o il monospazio per le parole.
- **Don't** dare un'intestazione alle schede principali o un margine in basso proprio per la barra.
- **Don't** creare rotte nuove per le sezioni di un `Hub`.
