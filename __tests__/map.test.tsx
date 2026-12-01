import { render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { I18nProvider } from '@/i18n';
import { MapView } from '@/ui/map/MapView';
import { buildMapHtml, serializeConfig } from '@/ui/map/mapHtml';

const labels = { zoomIn: 'Ingrandisci', zoomOut: 'Riduci' };
const center = { lat: 38.1157, lng: 13.3615 };

// La parte di HTML scritta da noi: senza i sorgenti di Leaflet.
const ownHtml = (html: string) => html.slice(html.indexOf('var CONFIG='));
const configOf = (html: string) => JSON.parse(ownHtml(html).match(/^var CONFIG=(.*);$/m)![1]);

describe('buildMapHtml', () => {
  it('usa le tessere OpenStreetMap con attribuzione e invia il Referer del sito', () => {
    const html = buildMapHtml({ mode: 'exact', center }, labels);
    expect(html).toContain('<meta name="referrer" content="strict-origin-when-cross-origin">');
    const config = configOf(html);
    expect(config.tileUrl).toBe('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(config.attribution).toContain('openstreetmap.org/copyright');
    expect(html).not.toContain('unpkg.com');
  });

  it('la mappa pubblica è un’area senza marcatori, con lo zoom limitato a 15', () => {
    const config = configOf(buildMapHtml({ mode: 'area', center, radiusM: 400 }, labels));
    expect(config.mode).toBe('area');
    expect(config.zoom).toEqual({ min: 12, max: 15, initial: 15 });
    expect(config.pins).toEqual([]);
    expect(config.dragging).toBe(false);
  });

  it('un raggio non valido non diventa mai un punto esatto', () => {
    const config = configOf(buildMapHtml({ mode: 'area', center, radiusM: Number.NaN }, labels));
    expect(config.mode).toBe('area');
    expect(config.radiusM).toBe(0);
  });

  it('il Guest Hub ha il punto esatto con zoom libero', () => {
    const config = configOf(buildMapHtml({ mode: 'exact', center }, labels));
    expect(config).toMatchObject({ mode: 'exact', zoom: { min: 10, max: 19, initial: 17 }, dragging: true });
  });

  it('un testo ostile non può chiudere lo script', () => {
    const hostile = '</script><script>alert(1)</script>';
    const html = buildMapHtml({ mode: 'pins', pins: [{ id: 'a', label: hostile, ...center }] }, labels);
    expect(ownHtml(html).match(/<\/script>/g)).toHaveLength(1);
    expect(configOf(html).pins[0].label).toBe(hostile);
    expect(serializeConfig({ a: '\u2028<' })).toBe('{"a":"\\u2028\\u003c"}');
  });
});

describe('MapView', () => {
  const setup = async (onPinPress = jest.fn()) => {
    await render(
      <I18nProvider deviceTags={['it']}>
        <MapView mode="pins" pins={[{ id: 'a', label: '€90', ...center }]} onPinPress={onPinPress} />
      </I18nProvider>
    );
    return { webview: screen.getByTestId('webview'), onPinPress };
  };

  it('carica l’HTML con l’origine del sito, così le tessere ricevono il Referer', async () => {
    const { webview } = await setup();
    expect(webview.props.source.baseUrl).toBe('https://siciliahost.com/');
    expect(webview.props.source.html).toContain('var CONFIG=');
  });

  it('inoltra il tocco su un prezzo e ignora messaggi non validi', async () => {
    const { webview, onPinPress } = await setup();
    for (const data of ['non json', '{"type":"altro"}', '{"type":"pin"}', 'null']) {
      webview.props.onMessage({ nativeEvent: { data } });
    }
    expect(onPinPress).not.toHaveBeenCalled();
    webview.props.onMessage({ nativeEvent: { data: '{"type":"pin","id":"a"}' } });
    expect(onPinPress).toHaveBeenCalledWith('a');
  });

  it('apre i link esterni fuori dalla mappa', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { webview } = await setup();
    expect(webview.props.onShouldStartLoadWithRequest({ url: 'https://siciliahost.com/' })).toBe(true);
    expect(webview.props.onShouldStartLoadWithRequest({ url: 'https://www.openstreetmap.org/copyright' })).toBe(false);
    expect(open).toHaveBeenCalledWith('https://www.openstreetmap.org/copyright');
  });
});
