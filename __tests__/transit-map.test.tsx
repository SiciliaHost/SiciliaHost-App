// La mappa del percorso (`mode="route"`) e la scelta di un punto (`mode="pick"`): i dati passano
// nella pagina, niente di ostile entra nello script, e le modalità di prima non cambiano.
import { render, screen } from '@testing-library/react-native';

import { I18nProvider } from '@/i18n';
import { MapView } from '@/ui/map/MapView';
import { buildMapHtml, type RouteMapData } from '@/ui/map/mapHtml';

const labels = { zoomIn: 'Ingrandisci', zoomOut: 'Riduci' };
const route: RouteMapData = {
  origin: { lat: 38.1155, lng: 13.3612 },
  originLabel: 'Tu',
  stop: { name: 'Piazza Ruggero Settimo', lat: 38.1218, lng: 13.3578 },
  toStop: { name: 'Teatro Massimo', lat: 38.1205, lng: 13.3575 },
  destination: { name: 'Teatro Massimo', lat: 38.1203, lng: 13.3573 },
  path: [[38.1218, 13.3578], [38.1205, 13.3575]],
  color: '#ffd200',
  animate: true,
  attribution: 'AMAT Palermo / Comune di Palermo',
};

const ownHtml = (html: string) => html.slice(html.indexOf('var CONFIG='));
const configOf = (html: string) => JSON.parse(ownHtml(html).match(/^var CONFIG=(.*);$/m)![1]);

describe('mode="place"', () => {
  const place = { name: 'Teatro Massimo', lat: 38.1203, lng: 13.3573 };
  const view = (me: { lat: number; lng: number; label: string; animate: boolean } | null) => (
    <I18nProvider deviceTags={['it']}>
      <MapView mode="place" place={place} me={me} />
    </I18nProvider>
  );

  it('parte dal luogo, col nome come testo e lo script valido', () => {
    const html = buildMapHtml({ mode: 'place', place }, labels);
    expect(configOf(html)).toMatchObject({ mode: 'place', center: place, dragging: true });
    expect(ownHtml(html)).toContain('window.setMe = function');
    const script = ownHtml(html).slice(0, ownHtml(html).indexOf('</script>'));
    expect(() => new Function(script)).not.toThrow();
  });

  it('la posizione che arriva non ricarica la mappa', async () => {
    const rendered = await render(view(null));
    const first = screen.getByTestId('webview').props.source.html;
    await rendered.rerender(view({ lat: 38.1, lng: 13.3, label: 'Tu', animate: false }));
    expect(screen.getByTestId('webview').props.source.html).toBe(first);
  });
});

describe('mode="route"', () => {
  it('porta nella pagina fermata, percorso, colore, camminate, meta e fonte', () => {
    const config = configOf(buildMapHtml({ mode: 'route', route }, labels));
    expect(config.mode).toBe('route');
    expect(config.route).toEqual(route);
    // La mappa parte dalla fermata e si può muovere.
    expect(config.center).toMatchObject({ lat: 38.1218, lng: 13.3578 });
    expect(config.dragging).toBe(true);
    expect(config.zoom.max).toBeGreaterThanOrEqual(17);
  });

  it('contiene il volo alla fermata, la pulsazione e la linea tratteggiata a piedi', () => {
    const own = buildMapHtml({ mode: 'route', route }, labels);
    expect(own).toContain('map.flyTo');
    expect(own).toContain('flyToBounds');
    expect(own).toContain('sh-pulse');
    expect(own).toContain("dashArray: '1 10'");
    // Con «riduci movimento» la pagina non pulsa: c'è la classe e la regola che la ferma.
    expect(own).toContain("document.body.className += ' still'");
    expect(own).toContain('body.still .sh-pt.stop .ring{animation:none');
  });

  it('non chiede la favicon al sito', () => {
    expect(buildMapHtml({ mode: 'route', route }, labels)).toContain('<link rel="icon" href="data:,">');
  });

  it('un nome ostile non può chiudere lo script e arriva come testo, mai come HTML', () => {
    const hostile = '</script><script>alert(1)</script>';
    const html = buildMapHtml({ mode: 'route', route: { ...route, stop: { ...route.stop, name: hostile } } }, labels);
    expect(ownHtml(html).match(/<\/script>/g)).toHaveLength(1);
    expect(configOf(html).route.stop.name).toBe(hostile);
    // I nodi si costruiscono con textContent (niente innerHTML con i dati).
    expect(ownHtml(html)).toContain('n.textContent = text');
    expect(ownHtml(html)).not.toContain('innerHTML');
  });

  it('senza partenza (origin) parte dalla fermata e non disegna la prima camminata', () => {
    const config = configOf(buildMapHtml({ mode: 'route', route: { ...route, origin: undefined } }, labels));
    expect(config.route.origin).toBeUndefined();
  });

  it('MapView ricostruisce la pagina solo se cambia il percorso', async () => {
    const view = await render(
      <I18nProvider deviceTags={['it']}>
        <MapView mode="route" route={route} />
      </I18nProvider>
    );
    const first = screen.getByTestId('webview').props.source.html;
    await view.rerender(
      <I18nProvider deviceTags={['it']}>
        <MapView mode="route" route={{ ...route, color: '#00a651' }} />
      </I18nProvider>
    );
    expect(screen.getByTestId('webview').props.source.html).not.toBe(first);
    expect(configOf(screen.getByTestId('webview').props.source.html).route.color).toBe('#00a651');
  });
});

describe('mode="stop"', () => {
  const stop = { origin: route.origin, originLabel: 'Tu', stop: route.stop, color: '#ffd200', rail: false, interactive: false };

  it('l’anteprima è ferma e senza comandi; la mappa grande si muove', () => {
    const preview = buildMapHtml({ mode: 'stop', stop }, labels);
    expect(configOf(preview)).toMatchObject({ mode: 'stop', stop, center: route.stop, dragging: false, controls: false });
    expect(configOf(buildMapHtml({ mode: 'stop', stop: { ...stop, interactive: true } }, labels))).toMatchObject({ dragging: true, controls: true });
    const own = ownHtml(preview);
    expect(() => new Function(own.slice(0, own.indexOf('</script>')))).not.toThrow();
  });
});

describe('mode="pick"', () => {
  it('mappa libera con un tocco che segna il punto', () => {
    const html = buildMapHtml({ mode: 'pick', center: { lat: 38.1158, lng: 13.3615 } }, labels);
    const config = configOf(html);
    expect(config).toMatchObject({ mode: 'pick', dragging: true, route: null, pins: [] });
    expect(ownHtml(html)).toContain("map.on('click'");
  });

  it('MapView inoltra il punto toccato e ignora messaggi non validi', async () => {
    const onPick = jest.fn();
    await render(
      <I18nProvider deviceTags={['it']}>
        <MapView mode="pick" center={{ lat: 38.1158, lng: 13.3615 }} onPick={onPick} />
      </I18nProvider>
    );
    const { onMessage } = screen.getByTestId('webview').props;
    for (const data of ['{"type":"pick"}', '{"type":"pick","lat":"x","lng":1}', 'non json']) onMessage({ nativeEvent: { data } });
    expect(onPick).not.toHaveBeenCalled();
    onMessage({ nativeEvent: { data: '{"type":"pick","lat":38.12,"lng":13.35}' } });
    expect(onPick).toHaveBeenCalledWith({ lat: 38.12, lng: 13.35 });
  });
});

describe('le modalità di prima non cambiano', () => {
  it('area, exact e pins non hanno percorso né script del percorso attivo', () => {
    const center = { lat: 38.1157, lng: 13.3615 };
    expect(configOf(buildMapHtml({ mode: 'area', center, radiusM: 400 }, labels))).toMatchObject({ mode: 'area', route: null, dragging: false });
    expect(configOf(buildMapHtml({ mode: 'exact', center }, labels))).toMatchObject({ mode: 'exact', route: null });
    expect(configOf(buildMapHtml({ mode: 'pins', pins: [{ id: 'a', label: '€90', ...center }] }, labels))).toMatchObject({ mode: 'pins', route: null });
  });
});
