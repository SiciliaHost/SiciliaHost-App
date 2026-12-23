// L'unico componente mappa dell'app: Leaflet in react-native-webview, nessuna chiave Google.
//
//   <MapView mode="area" center={property.publicArea} radiusM={property.areaRadiusM} />  // scheda casa
//   <MapView mode="exact" center={coordinates} />                                        // Guest Hub
//   <MapView mode="pins" pins={pins} activeId={id} onPinPress={setId} />                 // elenco
//   <MapView mode="route" route={route} />                  // percorso coi mezzi (scorre alla fermata)
//   <MapView mode="stop" stop={stop} />                     // la fermata più vicina e chi guarda
//   <MapView mode="place" place={place} me={me} />            // un luogo e dove si è (/mappa)
//   <MapView mode="walk" stops={stops} path={path} me={me} /> // passeggiata guidata (/cammina)
//   <MapView mode="pick" center={c} onPick={setPoint} />    // un tocco sceglie un punto
import { useEffect, useMemo, useRef } from 'react';
import { Linking, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useTranslations } from 'use-intl';

import { colors, radius } from '@/theme';

import { buildMapHtml, serializeConfig, type LatLng, type MapContent } from './mapHtml';

export const MAP_BASE_URL = 'https://siciliahost.com/';

export type MapViewProps = MapContent & {
  activeId?: string | null;
  onPinPress?: (id: string) => void;
  /** Solo `mode="place"`, `"walk"` e `"pins"`: dove si è. Arriva o cambia senza ricaricare la mappa. */
  me?: (LatLng & { label: string; animate: boolean }) | null;
  /** Solo `mode="walk"`: il percorso [lat, lng]; cambia (ricalcolo) senza ricaricare la mappa. */
  path?: [number, number][];
  /** Solo `mode="pick"`: il punto toccato sulla mappa. */
  onPick?: (point: LatLng) => void;
  /** Di norma la mappa è 3:2 come sul sito; `style` può cambiare dimensioni. */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

type Message = { type?: unknown; id?: unknown; lat?: unknown; lng?: unknown };

function parseMessage(data: string): Message {
  try {
    return (JSON.parse(data) as Message | null) ?? {};
  } catch {
    return {};
  }
}

// Ciò che, se cambia, obbliga a ricostruire la pagina (l'elemento attivo no).
function contentKeyOf(props: MapContent): string {
  switch (props.mode) {
    case 'pins':
      return JSON.stringify({ mode: props.mode, pins: props.pins, path: props.path });
    case 'place':
      return JSON.stringify({ mode: props.mode, place: props.place });
    case 'route':
      return JSON.stringify({ mode: props.mode, route: props.route });
    case 'stop':
      return JSON.stringify({ mode: props.mode, stop: props.stop });
    case 'walk':
      return JSON.stringify({ mode: props.mode, stops: props.stops });
    default:
      return JSON.stringify({ mode: props.mode, center: props.center, radiusM: props.mode === 'area' ? props.radiusM : undefined });
  }
}

export function MapView(props: MapViewProps) {
  const t = useTranslations('app.core.map' as never) as (key: string) => string;
  const webview = useRef<WebView<object>>(null);
  const zoomIn = t('zoomIn');
  const zoomOut = t('zoomOut');
  // La pagina si ricostruisce solo se cambiano i dati della mappa, non l'elemento attivo.
  const contentKey = contentKeyOf(props);
  const html = useMemo(() => buildMapHtml(JSON.parse(contentKey) as MapContent, { zoomIn, zoomOut }), [contentKey, zoomIn, zoomOut]);

  const activeScript = `window.setActivePin && window.setActivePin(${JSON.stringify(props.activeId ?? null)}); true;`;
  useEffect(() => {
    webview.current?.injectJavaScript?.(activeScript);
  }, [activeScript]);

  const meScript =
    props.mode === 'place' || props.mode === 'walk' || (props.mode === 'pins' && props.me !== undefined) ? `window.setMe && window.setMe(${props.me ? serializeConfig(props.me) : 'null'}); true;` : null;
  const pathScript = props.mode === 'walk' ? `window.setWalkPath && window.setWalkPath(${serializeConfig(props.path ?? [])}); true;` : null;
  useEffect(() => {
    if (pathScript) webview.current?.injectJavaScript?.(pathScript);
  }, [pathScript]);
  useEffect(() => {
    if (meScript) webview.current?.injectJavaScript?.(meScript);
  }, [meScript]);

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseMessage(event.nativeEvent.data);
    if (message.type === 'pin' && typeof message.id === 'string') props.onPinPress?.(message.id);
    if (message.type === 'pick' && typeof message.lat === 'number' && typeof message.lng === 'number') {
      props.onPick?.({ lat: message.lat, lng: message.lng });
    }
    if (message.type === 'ready') {
      webview.current?.injectJavaScript?.(activeScript);
      if (pathScript) webview.current?.injectJavaScript?.(pathScript);
      if (meScript) webview.current?.injectJavaScript?.(meScript);
    }
  };

  return (
    <View style={[styles.frame, props.style]} accessibilityLabel={props.accessibilityLabel ?? t('label')}>
      {/* Il generico va indicato: il predefinito dei tipi della libreria (undefined) annulla le proprietà. */}
      <WebView<object>
        ref={webview}
        source={{ html, baseUrl: MAP_BASE_URL }}
        originWhitelist={['*']}
        onMessage={onMessage}
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(request) => {
          if (request.url === MAP_BASE_URL || request.url === 'about:blank') return true;
          // I link della mappa (attribuzione OSM) si aprono nel browser.
          if (/^https?:\/\//.test(request.url)) void Linking.openURL(request.url);
          return false;
        }}
        overScrollMode="never"
        bounces={false}
        nestedScrollEnabled={props.mode !== 'area'}
        style={styles.web}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 3 / 2, borderRadius: radius.soft, overflow: 'hidden', backgroundColor: colors.calce },
  web: { flex: 1, backgroundColor: colors.calce },
});
