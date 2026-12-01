// Il menu a riquadri delle schermate lunghe (scheda casa, Profilo, Guest Hub), con la struttura
// di HubLayout dell'app host: griglia di riquadri grandi con anteprima; il tocco apre la sezione a
// tutta pagina NELLA STESSA ROTTA (stato interno). Freccia e Indietro di Android tornano al menu.
//
// È una schermata intera (usa Screen): si restituisce direttamente dal file di rotta.
//
//   <Hub testID="route:hub/[bookingId]" title={nome} header={<Foto />} sections={[
//     { key: 'wifi', title: 'Wi-Fi', icon: 'wifi',
//       preview: { lines: previewLines([ssid]), alert: password ? null : 'Password mancante' },
//       visible: !!ssid, content: () => <WifiSection /> },
//   ]} />
import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadow, spacing } from '@/theme';

import { Header } from '../Header';
import { Icon, type IconName } from '../Icon';
import { PressableScale } from '../PressableScale';
import { Screen } from '../Screen';
import { useInTabs } from '../tabbar/TabBarInset';
import { AppText } from '../Text';
import { hubColumns, hubTileAccessibilityLabel, hubTileWidth, previewLines, visibleSections, type HubPreview } from './hubLogic';

const GAP = spacing.md;

export interface HubTileProps {
  title: string;
  /** Nome di un'icona di Icon, oppure un elemento disegnato su misura. */
  icon: IconName | ReactElement;
  preview: HubPreview;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function HubTile({ title, icon, preview, onPress, style, testID }: HubTileProps) {
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={hubTileAccessibilityLabel(title, preview)}
      onPress={onPress}
      style={[styles.tile, style]}
      pressedStyle={styles.tilePressed}
    >
      <View style={styles.iconCircle}>{typeof icon === 'string' ? <Icon name={icon} color={colors.verde} /> : icon}</View>
      <AppText variant="cardTitle" numberOfLines={2}>
        {title}
      </AppText>
      {previewLines(preview.lines).map((line, index) => (
        <AppText key={index} variant="small" color="ombra70" numberOfLines={2}>
          {line}
        </AppText>
      ))}
      {preview.alert ? (
        <AppText variant="small" color="soleScuro" numberOfLines={2} style={styles.alert}>
          {preview.alert}
        </AppText>
      ) : null}
    </PressableScale>
  );
}

export interface HubSection<K extends string = string> {
  key: K;
  title: string;
  icon: IconName | ReactElement;
  preview: HubPreview;
  /** Il contenuto a tutta pagina; si costruisce solo quando la sezione è aperta. */
  content: () => ReactNode;
  /** false: la sezione non compare (nessun dato da mostrare). */
  visible?: boolean;
  /** false se la sezione scorre da sé (elenco lungo, chat). */
  scroll?: boolean;
  /** Senza margini laterali (foto, mappa a tutta larghezza). */
  flush?: boolean;
}

export interface HubProps<K extends string = string> {
  sections: HubSection<K>[];
  /** Titolo dell'intestazione al livello del menu. Nelle schede principali non si passa. */
  title?: string;
  /** Freccia al livello del menu. Predefinito: sì fuori dalle schede, no dentro. */
  back?: boolean;
  /** Azioni a destra nell'intestazione del menu. */
  actions?: ReactNode;
  /** A tutta riga sopra e sotto i riquadri. */
  header?: ReactNode;
  footer?: ReactNode;
  /** Se passato, la sezione aperta la decide chi chiama (con onOpenChange). */
  open?: K | null;
  initialOpen?: K | null;
  onOpenChange?: (key: K | null) => void;
  testID?: string;
}

export function Hub<K extends string = string>({ sections, title, back, actions, header, footer, open, initialOpen = null, onOpenChange, testID }: HubProps<K>) {
  const inTabs = useInTabs();
  const navigation = useNavigation();
  const window = useWindowDimensions();
  const [ownOpen, setOwnOpen] = useState<K | null>(initialOpen);
  const [gridWidth, setGridWidth] = useState(0);

  const shown = visibleSections(sections);
  const openKey = open !== undefined ? open : ownOpen;
  // Una chiave sconosciuta o nascosta (dati cambiati) riporta al menu.
  const section = shown.find((candidate) => candidate.key === openKey) ?? null;
  const isOpen = section !== null;

  const setOpen = useCallback(
    (key: K | null) => {
      setOwnOpen(key);
      onOpenChange?.(key);
    },
    [onOpenChange]
  );

  // Indietro di Android: chiude la sezione. Solo con la schermata in primo piano.
  useFocusEffect(
    useCallback(() => {
      if (!isOpen) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        setOpen(null);
        return true;
      });
      return () => subscription.remove();
    }, [isOpen, setOpen])
  );

  // iOS: a sezione aperta lo scorrimento dal bordo uscirebbe dall'intera schermata; si sospende
  // (per tornare al menu c'è la freccia).
  useEffect(() => {
    if (!isOpen) return undefined;
    navigation.setOptions({ gestureEnabled: false });
    return () => navigation.setOptions({ gestureEnabled: true });
  }, [isOpen, navigation]);

  if (section) {
    return (
      <Screen
        key={section.key}
        testID={testID}
        scroll={section.scroll !== false}
        flush={section.flush}
        header={<Header title={section.title} onBack={() => setOpen(null)} />}
      >
        {section.content()}
      </Screen>
    );
  }

  const showBack = back ?? !inTabs;
  const available = gridWidth || window.width - spacing.gutter * 2;
  const tileWidth = hubTileWidth(available, hubColumns(available, window.fontScale, GAP), GAP);

  return (
    <Screen
      key="menu"
      testID={testID}
      scroll
      header={title || showBack || actions ? <Header title={title} back={showBack} right={actions} /> : undefined}
    >
      {header}
      <View style={styles.grid} onLayout={(event) => setGridWidth(Math.floor(event.nativeEvent.layout.width))}>
        {shown.map((entry) => (
          <HubTile
            key={entry.key}
            testID={`hub-tile:${entry.key}`}
            title={entry.title}
            icon={entry.icon}
            preview={entry.preview}
            onPress={() => setOpen(entry.key)}
            style={{ width: tileWidth }}
          />
        ))}
      </View>
      {footer}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: {
    minHeight: 128,
    padding: 14,
    gap: spacing.xs,
    borderRadius: radius.soft,
    borderWidth: 1,
    borderColor: colors.ombra12,
    backgroundColor: colors.calcePuro,
    ...shadow.soft,
  },
  tilePressed: { borderColor: colors.ombra25 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.verdeVelo,
    marginBottom: spacing.xs,
  },
  alert: { fontFamily: 'Karla_700Bold' },
});
