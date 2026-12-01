// L'unico componente mappa dell'app: Leaflet in react-native-webview, nessuna chiave Google.
//
//   <MapView mode="area" center={property.publicArea} radiusM={property.areaRadiusM} />  // scheda casa
//   <MapView mode="exact" center={coordinates} />                                        // Guest Hub
//   <MapView mode="pins" pins={pins} activeId={id} onPinPress={setId} />                 // elenco
import { useEffect, useMemo, useRef } from 'react';
import { Linking, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useTranslations } from 'use-intl';

import { colors, radius } from '@/theme';

import { buildMapHtml, type MapContent } from './mapHtml';

export const MAP_BASE_URL = 'https://siciliahost.com/';

export type MapViewProps = MapContent & {
  activeId?: string | null;
  onPinPress?: (id: string) => void;
  /** Di norma la mappa è 3:2 come sul sito; `style` può cambiare dimensioni. */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

function parseMessage(data: string): { type?: unknown; id?: unknown } {
  try {
    return (JSON.parse(data) as { type?: unknown; id?: unknown } | null) ?? {};
  } catch {
    return {};
  }
}

export function MapView(props: MapViewProps) {
  const t = useTranslations('app.core.map' as never) as (key: string) => string;
  const webview = useRef<WebView<object>>(null);
  const zoomIn = t('zoomIn');
  const zoomOut = t('zoomOut');
  // La pagina si ricostruisce solo se cambiano i dati della mappa, non l'elemento attivo.
  const contentKey = JSON.stringify(
    props.mode === 'pins'
      ? { mode: props.mode, pins: props.pins }
      : { mode: props.mode, center: props.center, radiusM: props.mode === 'area' ? props.radiusM : undefined }
  );
  const html = useMemo(() => buildMapHtml(JSON.parse(contentKey) as MapContent, { zoomIn, zoomOut }), [contentKey, zoomIn, zoomOut]);

  const activeScript = `window.setActivePin && window.setActivePin(${JSON.stringify(props.activeId ?? null)}); true;`;
  useEffect(() => {
    webview.current?.injectJavaScript?.(activeScript);
  }, [activeScript]);

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseMessage(event.nativeEvent.data);
    if (message.type === 'pin' && typeof message.id === 'string') props.onPinPress?.(message.id);
    if (message.type === 'ready') webview.current?.injectJavaScript?.(activeScript);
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
