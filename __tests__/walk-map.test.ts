// La pagina della mappa della passeggiata eseguita davvero (Leaflet in jsdom, senza rete): percorso,
// ricalcolo, posizione, e la mappa che non si riprende la vista di chi la sta trascinando.
import { buildMapHtml, type MapContent } from '@/ui/map/mapHtml';

const { JSDOM } = require('jsdom');

const stops = [{ name: 'Quattro Canti', lat: 38.11572, lng: 13.36141 }];
const at = (lat: number) => ({ lat, lng: 13.3573, label: 'Tu', animate: false });

function openPage(content: MapContent = { mode: 'walk', stops }) {
  const sent: string[] = [];
  const errors: unknown[] = [];
  const dom = new JSDOM(buildMapHtml(content, { zoomIn: '+', zoomOut: '-' }), {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window: any) {
      // jsdom non impagina: si danno le misure di un telefono e il poco di SVG che Leaflet controlla.
      Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { get: () => 400 });
      Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', { get: () => 600 });
      window.SVGSVGElement.prototype.createSVGRect = () => ({});
      window.ReactNativeWebView = { postMessage: (data: string) => sent.push(data) };
      window.addEventListener('error', (event: any) => errors.push(event.error));
      let leaflet: any;
      Object.defineProperty(window, 'L', {
        configurable: true,
        get: () => leaflet,
        set(value) {
          leaflet = value;
          value.Map.addInitHook(function (this: unknown) {
            window.testMap = this;
          });
        },
      });
    },
  });
  const window = dom.window as any;
  const map = window.testMap;
  const lines = () => Object.values(map._layers).filter((layer: any) => layer instanceof window.L.Polyline) as any[];
  return { window, map, sent, errors, lines };
}

afterEach(() => jest.restoreAllMocks());

it('disegna il percorso, lo sostituisce al ricalcolo e sposta chi cammina', () => {
  const page = openPage();
  expect(page.errors).toEqual([]);
  expect(page.sent).toContain('{"type":"ready"}');
  page.window.setWalkPath([[38.12, 13.357], [38.116, 13.361]]);
  page.window.setMe(at(38.12));
  expect(page.lines()).toHaveLength(1);
  expect(page.map.getZoom()).toBe(17);
  page.window.setWalkPath([[38.119, 13.357], [38.118, 13.358], [38.116, 13.361]]);
  expect(page.lines()).toHaveLength(1);
  expect(page.lines()[0].getLatLngs()).toHaveLength(3);
  // Lontano dal centro: la mappa segue.
  page.window.setMe(at(38.13));
  expect(page.map.getCenter().lat).toBeCloseTo(38.13, 3);
  expect(page.errors).toEqual([]);
});

it('chi trascina la mappa non se la vede strappare; si torna a seguire al centro o dopo una pausa', () => {
  let now = 1_000_000;
  const page = openPage();
  jest.spyOn(page.window.Date, 'now').mockImplementation(() => now);
  page.window.setMe(at(38.12));
  page.map.fire('dragstart');
  page.map.panTo([38.14, 13.3573], { animate: false });
  page.map.fire('dragend');
  const looking = page.map.getCenter().lat;
  for (const lat of [38.12, 38.1201, 38.1202]) page.window.setMe(at(lat));
  expect(page.map.getCenter().lat).toBeCloseTo(looking, 4);
  now += 21_000;
  page.window.setMe(at(38.1203));
  expect(page.map.getCenter().lat).toBeCloseTo(38.1203, 3);

  // Trascinata di poco: il punto è ancora al centro, quindi si continua a seguire.
  page.map.fire('dragstart');
  page.window.setMe(at(38.1203));
  page.window.setMe(at(38.13));
  expect(page.map.getCenter().lat).toBeCloseTo(38.13, 3);
});

it('fra le puntine, «Tu» resta sul punto vero e nell’inquadratura', () => {
  const pins = [0, 1, 2].map((i) => ({ id: `p${i}`, lat: 38.1157 + i * 1e-5, lng: 13.3614, label: `Luogo ${i}` }));
  const { window, map, errors } = openPage({ mode: 'pins', pins });
  window.setMe({ lat: 38.1157, lng: 13.3614, label: 'Tu', animate: false });
  window.setMe({ lat: 38.12, lng: 13.35, label: 'Tu', animate: false });
  const dots = window.document.querySelectorAll('.sh-pt.origin');
  expect(dots).toHaveLength(1);
  expect(dots[0].textContent).toBe('Tu');
  expect(dots[0].style.marginTop).toBe('');
  expect(map.getBounds().contains([38.12, 13.35])).toBe(true);
  expect(errors).toEqual([]);
});
