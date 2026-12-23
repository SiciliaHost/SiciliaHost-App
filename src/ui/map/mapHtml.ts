// HTML della mappa (Leaflet + tessere OpenStreetMap) mostrata in una WebView. Funzione pura.
// Stesse regole del sito (site/src/components/PropertyMapView.tsx).
import { AREA_ZOOM, EXACT_ZOOM, MAP_COLORS, TILE_ATTRIBUTION, TILE_URL, ZOOM_IN_SVG, ZOOM_OUT_SVG } from '@/site/mapConfig';
import { PIN_BOX } from '@/site/mapPins';
import { colors } from '@/theme';

import { LEAFLET_CSS, LEAFLET_JS } from './leafletAssets';
import { MARKER_SCRIPT, PICK_SCRIPT, PINS_ME_SCRIPT, PLACE_SCRIPT, ROUTE_SCRIPT, ROUTE_STYLE, STOP_SCRIPT, WALK_SCRIPT } from './routeScript';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MapPin extends LatLng {
  id: string;
  /** Testo della pillola (di solito il prezzo). */
  label: string;
  accessibilityLabel?: string;
}

/** Un luogo con il suo nome, sulla mappa del percorso. */
export interface RoutePlace extends LatLng {
  name: string;
}

/** Tutto ciò che serve a disegnare un percorso coi mezzi: fermata, linea, camminate, meta. */
export interface RouteMapData {
  /** Dove si parte (posizione o punto scelto). Senza, la mappa parte dalla fermata. */
  origin?: LatLng;
  originLabel: string;
  /** La fermata da evidenziare. */
  stop: RoutePlace;
  /** Dove si scende, se la linea porta fino a lì. */
  toStop?: RoutePlace;
  destination: RoutePlace;
  /** [lat, lng] dalla fermata a `toStop`. */
  path: [number, number][];
  /** Colore della linea, `#rrggbb` (qualunque altro valore ripiega su Cielo). */
  color: string;
  /** Treno o tram: sulla fermata l'icona del treno al posto dell'autobus. */
  rail?: boolean;
  /** false con «riduci movimento»: niente volo né pulsazione, solo la vista finale. */
  animate: boolean;
  /** Fonte dei dati (AMAT), accanto all'attribuzione di OpenStreetMap. */
  attribution?: string;
}

/** La fermata più vicina e da dove si parte. */
export interface StopMapData {
  origin?: LatLng;
  originLabel: string;
  stop: RoutePlace;
  /** Colore della linea (l'anello attorno alla fermata). */
  color: string;
  rail?: boolean;
  /** false: anteprima ferma, senza comandi (il tocco è di chi la contiene). */
  interactive: boolean;
}

export type MapContent =
  // Pagina pubblica: SOLO un cerchio sull'area approssimata. Il centro non è la casa: mai un marcatore.
  | { mode: 'area'; center: LatLng; radiusM: number }
  // Guest Hub (prenotazione confermata) o luogo di un evento: il punto esatto.
  | { mode: 'exact'; center: LatLng }
  // Un luogo col suo nome, a tutto schermo; `me` di MapView aggiunge dove si è.
  | { mode: 'place'; place: RoutePlace }
  // Elenco su mappa: una pillola per voce. Con `path` una linea tratteggiata le unisce nell'ordine dato (un percorso a tappe).
  | { mode: 'pins'; pins: MapPin[]; path?: [number, number][] }
  // Percorso coi mezzi: scorre fino alla fermata, la evidenzia, disegna la linea fino alla meta.
  | { mode: 'route'; route: RouteMapData }
  // La fermata più vicina, grande, con la camminata per arrivarci.
  | { mode: 'stop'; stop: StopMapData }
  // La passeggiata guidata: le tappe nella pagina; il percorso (`path`) e la posizione (`me`) di MapView
  // arrivano e cambiano senza ricaricarla.
  | { mode: 'walk'; stops: RoutePlace[] }
  // Scelta di un punto: un tocco sulla mappa lo segna e lo comunica (`onPick` di MapView).
  | { mode: 'pick'; center: LatLng };

export interface MapLabels {
  zoomIn: string;
  zoomOut: string;
}

// I dati entrano in uno <script>: niente "<" né separatori di riga Unicode in chiaro.
export function serializeConfig(config: object): string {
  return JSON.stringify(config).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

const PIN_ZOOM = { min: 8, max: 18, initial: 14 } as const;
const PLACE_ZOOM = { min: 8, max: 18, initial: 16 } as const;
const PICK_ZOOM = { min: 10, max: 18, initial: 13 } as const;

function toConfig(content: MapContent, labels: MapLabels) {
  const radiusM = content.mode === 'area' && Number.isFinite(content.radiusM) && content.radiusM > 0 ? content.radiusM : 0;
  return {
    mode: content.mode,
    center: content.mode === 'pins' ? null : content.mode === 'walk' ? content.stops[0] : content.mode === 'route' ? content.route.stop : content.mode === 'stop' ? content.stop.stop : content.mode === 'place' ? content.place : content.center,
    radiusM,
    pins: content.mode === 'pins' ? content.pins : [],
    path: content.mode === 'pins' ? content.path ?? [] : [],
    route: content.mode === 'route' ? content.route : null,
    stop: content.mode === 'stop' ? content.stop : null,
    stops: content.mode === 'walk' ? content.stops : [],
    zoom: content.mode === 'area' ? AREA_ZOOM : content.mode === 'exact' ? EXACT_ZOOM : content.mode === 'place' || content.mode === 'stop' || content.mode === 'walk' ? PLACE_ZOOM : content.mode === 'pick' ? PICK_ZOOM : PIN_ZOOM,
    // Come sul sito: la mappa dell'area è decorativa e un dito non deve restarci intrappolato.
    dragging: content.mode !== 'area' && !(content.mode === 'stop' && !content.stop.interactive),
    controls: content.mode !== 'stop' || content.stop.interactive,
    tileUrl: TILE_URL,
    attribution: TILE_ATTRIBUTION,
    colors: MAP_COLORS,
    zoomInSvg: ZOOM_IN_SVG,
    zoomOutSvg: ZOOM_OUT_SVG,
    labels,
    pinBox: PIN_BOX,
  };
}

const STYLE = `${ROUTE_STYLE}
html,body,#map{margin:0;padding:0;height:100%;width:100%;background:${colors.calce}}
.leaflet-container{font-family:-apple-system,Roboto,sans-serif}
.leaflet-bar a{background:${colors.calcePuro};color:${colors.ombra};display:flex;align-items:center;justify-content:center;width:40px;height:40px}
.sh-pin{background:none;border:0}
.sh-pin button{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;border:1px solid ${colors.ombra25};border-radius:999px;background:${colors.calcePuro};color:${colors.ombra};font:700 13px ui-monospace,Menlo,monospace;padding:6px 10px;box-shadow:0 2px 6px rgba(33,30,24,.18)}
.sh-pin button.active{background:${colors.sole};border-color:${colors.ombra}}
`;

const SCRIPT = `
(function () {
  var send = function (message) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message)); };
  var first = CONFIG.center || CONFIG.pins[0] || { lat: 38.1157, lng: 13.3615 };
  var map = L.map('map', {
    center: [first.lat, first.lng], zoom: CONFIG.zoom.initial, minZoom: CONFIG.zoom.min, maxZoom: CONFIG.zoom.max,
    zoomControl: false, dragging: CONFIG.dragging
  });
  if (CONFIG.controls) L.control.zoom({ position: 'topright', zoomInText: CONFIG.zoomInSvg, zoomOutText: CONFIG.zoomOutSvg, zoomInTitle: CONFIG.labels.zoomIn, zoomOutTitle: CONFIG.labels.zoomOut }).addTo(map);
  L.tileLayer(CONFIG.tileUrl, { attribution: CONFIG.attribution, maxZoom: CONFIG.zoom.max }).addTo(map);
  if (CONFIG.mode === 'area' && CONFIG.radiusM > 0) {
    L.circle([first.lat, first.lng], { radius: CONFIG.radiusM, color: CONFIG.colors.cielo, weight: 2, fillColor: CONFIG.colors.cielo, fillOpacity: 0.16, interactive: false }).addTo(map);
  } else if (CONFIG.mode === 'exact') {
    L.circleMarker([first.lat, first.lng], { radius: 9, color: CONFIG.colors.ombra, weight: 2, fillColor: CONFIG.colors.sole, fillOpacity: 1, interactive: false }).addTo(map);
  }
  var buttons = {};
  var activeId = null;
  CONFIG.pins.forEach(function (pin) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = pin.label;
    button.setAttribute('aria-label', pin.accessibilityLabel || pin.label);
    button.addEventListener('click', function () { send({ type: 'pin', id: pin.id }); });
    L.DomEvent.disableClickPropagation(button);
    buttons[pin.id] = button;
    L.marker([pin.lat, pin.lng], { icon: L.divIcon({ className: 'sh-pin', html: button, iconSize: [0, 0] }), keyboard: false }).addTo(map);
  });
  // Pillole che si coprirebbero vengono impilate verso l'alto (come stackOffsets del sito).
  var stack = function () {
    var placed = [];
    CONFIG.pins.map(function (pin) { var p = map.latLngToContainerPoint([pin.lat, pin.lng]); return { id: pin.id, x: p.x, y: p.y }; })
      .sort(function (a, b) { return b.y - a.y || a.x - b.x; })
      .forEach(function (point) {
        var dy = 0;
        while (placed.some(function (box) { return Math.abs(box.x - point.x) < CONFIG.pinBox.width && Math.abs(box.y - (point.y + dy)) < CONFIG.pinBox.height; })) dy -= CONFIG.pinBox.height;
        placed.push({ x: point.x, y: point.y + dy });
        buttons[point.id].style.marginTop = dy + 'px';
      });
  };
  window.setActivePin = function (id) {
    if (activeId && buttons[activeId]) buttons[activeId].className = '';
    activeId = id;
    if (id && buttons[id]) buttons[id].className = 'active';
  };
  if (CONFIG.mode === 'pins') {
    map.on('zoomend', stack);
    if (CONFIG.path.length > 1) L.polyline(CONFIG.path, { color: CONFIG.colors.cielo, weight: 3, opacity: 0.85, dashArray: '2 8', lineCap: 'round', interactive: false }).addTo(map);
    if (CONFIG.pins.length > 1) map.fitBounds(CONFIG.pins.map(function (p) { return [p.lat, p.lng]; }), { padding: [48, 40] });
    stack();
  }
${MARKER_SCRIPT}${ROUTE_SCRIPT}${STOP_SCRIPT}${PINS_ME_SCRIPT}${PLACE_SCRIPT}${WALK_SCRIPT}${PICK_SCRIPT}
  send({ type: 'ready' });
})();
`;

export function buildMapHtml(content: MapContent, labels: MapLabels): string {
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">',
    // L'origine della pagina è https://siciliahost.com/ (baseUrl della WebView): le tessere la
    // ricevono come Referer, come richiede la politica d'uso di OpenStreetMap.
    '<meta name="referrer" content="strict-origin-when-cross-origin">',
    // Senza, la WebView chiede /favicon.ico al sito: un 404 che si porta dietro tre font.
    '<link rel="icon" href="data:,">',
    `<style>${LEAFLET_CSS}${STYLE}</style></head><body><div id="map"></div>`,
    `<script>${LEAFLET_JS}</script>`,
    `<script>\nvar CONFIG=${serializeConfig(toConfig(content, labels))};\n${SCRIPT}</script></body></html>`,
  ].join('');
}
