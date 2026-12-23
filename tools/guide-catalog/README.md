# Catalogo della guida: come si rigenera

Tutti i comandi dalla radice dell'app. Verso Wikimedia: User-Agent `CityGuideDataBuilder/1.0`, richieste distanziate; davanti a un 429 si aspetta.

| File | Cosa fa |
| --- | --- |
| `seed.mjs` | elenco curato: `SEED` (Palermo) e `OUTSIDE_SEED` (spiagge e gite senza scheda; id uguali a quelli dei mondi) |
| `resolve.mjs` | Wikipedia/Wikidata/Commons → `resolved.json` (coordinate, sito ufficiale, copertina). Rete |
| `texts.mjs`, `dishes.mjs`, `dish-texts.mjs` | testi in quattro lingue, scritti dalle voci lette; fonti dei 12 piatti |
| `candidates.mjs <cartella-temporanea> [id…]` | foto candidate (categoria Commons, voce, P18). Rete |
| `picks.mjs` | foto scelte a mano (`COVERS`, `GALLERY`, `DISH_PHOTOS`), dopo averle guardate |
| `gallery.mjs` | licenza, autore e miniature delle scelte → `gallery.json` (scarta lato lungo < 1000 px o larghezza < 961). Rete |
| `build.mjs` | compone `catalog.generated.json`, `outside.generated.json`, `dishes.generated.json`. Senza rete |

Regole delle foto: solo PD, CC0, CC BY, CC BY-SA con autore; niente mappe, stemmi, piante, documenti, stampe antiche, persone riconoscibili in primo piano. Copertina + al massimo 5 in galleria; 4 per piatto. I `noPhoto` del seed si rispettano (Catacombe dei Cappuccini: nessuna immagine di resti umani).

Per aggiungere una foto: nome del file (senza `File:`) in `picks.mjs`, poi `gallery.mjs` e `build.mjs`.
