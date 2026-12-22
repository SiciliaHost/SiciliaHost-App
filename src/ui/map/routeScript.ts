// La parte della mappa che disegna un percorso coi mezzi (`mode: 'route'`) e quella che fa
// scegliere un punto (`mode: 'pick'`). Stringhe di CSS e JavaScript (ES5, come il resto della
// pagina) incollate in mapHtml.ts; nessun dato entra qui dentro, arriva tutto da CONFIG.
import { colors } from '@/theme';

export const ROUTE_STYLE = `
.sh-pt-wrap{background:none;border:0}
.sh-pt{position:absolute;left:0;top:0;pointer-events:none;font:700 12px -apple-system,Roboto,sans-serif}
.sh-pt .dot{position:absolute;box-sizing:border-box;border-radius:50%;border:3px solid ${colors.calcePuro};box-shadow:0 1px 4px rgba(33,30,24,.45);left:-9px;top:-9px;width:18px;height:18px}
.sh-pt .ring{position:absolute;box-sizing:border-box;border-radius:50%;border:3px solid var(--line,${colors.cielo});box-shadow:0 0 0 1.5px ${colors.ombra};left:-22px;top:-22px;width:44px;height:44px;opacity:0}
.sh-pt .lab{position:absolute;left:0;top:14px;transform:translateX(-50%);white-space:nowrap;max-width:170px;overflow:hidden;text-overflow:ellipsis;background:${colors.calcePuro};color:${colors.ombra};border:1px solid ${colors.ombra25};border-radius:999px;padding:3px 9px}
.sh-pt .lab.above{top:auto;bottom:24px}
.sh-pt.origin .dot{background:${colors.cielo}}
.sh-pt.stop .dot{background:var(--line,${colors.cielo});box-shadow:0 0 0 1.5px ${colors.ombra};left:-12px;top:-12px;width:24px;height:24px;border-width:4px}
.sh-pt.tostop .dot{background:var(--line,${colors.cielo});left:-7px;top:-7px;width:14px;height:14px}
.sh-pt.dest .dot{background:${colors.sole};border-color:${colors.ombra};left:-10px;top:-10px;width:20px;height:20px}
.sh-pt.stop.on .ring{animation:sh-pulse 1.6s ease-out infinite}
body.still .sh-pt.stop .ring{animation:none;opacity:.4;transform:none}
@keyframes sh-pulse{0%{transform:scale(.45);opacity:.85}100%{transform:scale(1.45);opacity:0}}
`;

export const ROUTE_SCRIPT = `
  if (CONFIG.mode === 'route' && CONFIG.route) {
    var R = CONFIG.route;
    var C = CONFIG.colors;
    var lineColor = /^#[0-9a-fA-F]{6}$/.test(R.color) ? R.color : C.cielo;
    if (!R.animate) document.body.className += ' still';
    var ll = function (p) { return [p.lat, p.lng]; };
    var node = function (tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    var place = function (p, cls, label, above) {
      var root = node('div', 'sh-pt ' + cls);
      root.style.setProperty('--line', lineColor);
      root.appendChild(node('span', 'ring'));
      root.appendChild(node('span', 'dot'));
      if (label) root.appendChild(node('span', above ? 'lab above' : 'lab', label));
      var marker = L.marker(ll(p), { icon: L.divIcon({ className: 'sh-pt-wrap', html: root, iconSize: [0, 0] }), interactive: false, keyboard: false });
      marker.root = root;
      return marker.addTo(map);
    };
    if (R.attribution) {
      map.attributionControl.addAttribution(String(R.attribution).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
    }
    var stopMarker = place(R.stop, 'stop', R.stop.name, true);
    if (R.origin) place(R.origin, 'origin', R.originLabel);
    var bounds = L.latLngBounds([ll(R.stop), ll(R.destination)]);
    if (R.origin) bounds.extend(ll(R.origin));
    if (R.toStop) bounds.extend(ll(R.toStop));
    R.path.forEach(function (p) { bounds.extend(p); });
    var fit = { padding: [36, 36], maxZoom: 16 };
    var walk = { color: C.ombra, weight: 4, opacity: 0.9, dashArray: '1 10', lineCap: 'round', interactive: false };
    var draw = function (layer) {
      var path = layer.getElement && layer.getElement();
      if (!R.animate || !path || !path.getTotalLength) return;
      var length = path.getTotalLength();
      path.style.strokeDasharray = length + ' ' + length;
      path.style.strokeDashoffset = length;
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset 1.5s ease-in-out';
      path.style.strokeDashoffset = '0';
      setTimeout(function () { path.style.strokeDasharray = ''; path.style.strokeDashoffset = ''; path.style.transition = ''; }, 1700);
    };
    var reveal = function () {
      if (R.origin) L.polyline([ll(R.origin), ll(R.stop)], walk).addTo(map);
      if (R.path.length > 1) {
        draw(L.polyline(R.path, { color: C.ombra, weight: 10, opacity: 0.85, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(map));
        draw(L.polyline(R.path, { color: lineColor, weight: 6, opacity: 1, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(map));
      }
      if (R.toStop) {
        place(R.toStop, 'tostop', R.toStop.name, true);
        L.polyline([ll(R.toStop), ll(R.destination)], walk).addTo(map);
      }
      place(R.destination, 'dest', R.destination.name);
      stopMarker.setZIndexOffset(1000);
    };
    // La pagina può nascere prima che il contenitore abbia la sua misura: si rilegge prima di inquadrare.
    map.invalidateSize(false);
    if (!R.animate) {
      reveal();
      setTimeout(function () { map.invalidateSize(false); map.fitBounds(bounds, fit); }, 60);
    } else {
      // Si parte da dove si è, si scorre fino alla fermata e la si evidenzia; poi si allarga
      // sul percorso intero mentre la linea si disegna.
      map.setView(ll(R.origin || R.stop), 15, { animate: false });
      setTimeout(function () { map.invalidateSize(false); }, 60);
      var arrived = false;
      var onStop = function () {
        if (arrived) return;
        arrived = true;
        stopMarker.root.className += ' on';
        setTimeout(function () {
          reveal();
          map.flyToBounds(bounds, { padding: fit.padding, maxZoom: fit.maxZoom, duration: 1.8 });
        }, 900);
      };
      setTimeout(function () {
        map.once('moveend', onStop);
        map.flyTo(ll(R.stop), 17, { duration: 1.8, easeLinearity: 0.2 });
        setTimeout(onStop, 3400);
      }, 400);
    }
  }
`;

// Un luogo col suo nome e, se si sa, dove si è (`window.setMe`, chiamata da MapView): la pagina non si
// ricarica quando la posizione arriva o cambia. Oltre ~60 km l'inquadratura resta sul luogo.
export const PLACE_SCRIPT = `
  if (CONFIG.mode === 'place') {
    var spot = function (p, cls, label, above) {
      var root = document.createElement('div');
      root.className = 'sh-pt ' + cls;
      var dot = document.createElement('span');
      dot.className = 'dot';
      root.appendChild(dot);
      var lab = document.createElement('span');
      lab.className = above ? 'lab above' : 'lab';
      lab.textContent = label;
      root.appendChild(lab);
      return L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'sh-pt-wrap', html: root, iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(map);
    };
    spot(CONFIG.center, 'dest', CONFIG.center.name, true).setZIndexOffset(1000);
    var meMarker = null;
    window.setMe = function (me) {
      if (meMarker) { map.removeLayer(meMarker); meMarker = null; }
      if (!me) return;
      meMarker = spot(me, 'origin', me.label, false);
      map.invalidateSize(false);
      if (map.distance([me.lat, me.lng], [CONFIG.center.lat, CONFIG.center.lng]) > 60000) return;
      map.fitBounds([[me.lat, me.lng], [CONFIG.center.lat, CONFIG.center.lng]], { padding: [56, 56], maxZoom: 17, animate: !!me.animate });
    };
    setTimeout(function () { map.invalidateSize(false); }, 60);
  }
`;

export const PICK_SCRIPT = `
  if (CONFIG.mode === 'pick') {
    var chosen = null;
    map.on('click', function (event) {
      if (chosen) chosen.setLatLng(event.latlng);
      else chosen = L.circleMarker(event.latlng, { radius: 10, color: CONFIG.colors.ombra, weight: 2, fillColor: CONFIG.colors.sole, fillOpacity: 1, interactive: false }).addTo(map);
      send({ type: 'pick', lat: event.latlng.lat, lng: event.latlng.lng });
    });
  }
`;
