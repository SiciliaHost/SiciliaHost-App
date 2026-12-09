// Percorso a tappe sulla mappa: i punti si uniscono con una linea tratteggiata, solo in modalità «pins».
import { buildMapHtml } from '@/ui/map/mapHtml';

const labels = { zoomIn: 'Ingrandisci', zoomOut: 'Riduci' };
const ownHtml = (html: string) => html.slice(html.indexOf('var CONFIG='));
const configOf = (html: string) => JSON.parse(ownHtml(html).match(/^var CONFIG=(.*);$/m)![1]);
const pins = [
  { id: 'a', lat: 38.11, lng: 13.36, label: 'A', accessibilityLabel: 'A' },
  { id: 'b', lat: 38.12, lng: 13.37, label: 'B', accessibilityLabel: 'B' },
];

describe('mappa: percorso fra le tappe', () => {
  it('porta nella configurazione la linea nell’ordine dato', () => {
    const path: [number, number][] = [[38.11, 13.36], [38.12, 13.37]];
    expect(configOf(buildMapHtml({ mode: 'pins', pins, path }, labels)).path).toEqual(path);
  });

  it('senza percorso la linea è vuota, e fuori da «pins» non c’è mai', () => {
    expect(configOf(buildMapHtml({ mode: 'pins', pins }, labels)).path).toEqual([]);
    expect(configOf(buildMapHtml({ mode: 'exact', center: { lat: 38.1, lng: 13.3 } }, labels)).path).toEqual([]);
  });

  it('lo script disegna la linea tratteggiata solo se ci sono almeno due punti', () => {
    const html = buildMapHtml({ mode: 'pins', pins }, labels);
    expect(html).toContain('CONFIG.path.length > 1');
    expect(html).toContain("dashArray: '2 8'");
  });
});
