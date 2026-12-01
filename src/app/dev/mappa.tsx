// Schermata di prova (siciliahost://dev/mappa), usata dalla CI iOS: MapView nei suoi tre modi con
// coordinate inventate. Nessun link dell'app porta qui.
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { spacing } from '@/theme';
import { Header } from '@/ui/Header';
import { MapView } from '@/ui/map/MapView';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const CENTRE = { lat: 38.1157, lng: 13.3615 }; // centro di Palermo
const PINS = [
  { id: 'a', label: '€70', lat: 38.1203, lng: 13.3571 },
  { id: 'b', label: '€95', lat: 38.1161, lng: 13.3689 },
  { id: 'c', label: '€120', lat: 38.1092, lng: 13.3602 },
];

export default function MapProbeScreen() {
  const [active, setActive] = useState('b');
  return (
    <Screen testID="route:dev/mappa" scroll header={<Header title="dev/mappa" />} contentStyle={styles.content}>
      <AppText variant="caption">pins · {active}</AppText>
      <MapView mode="pins" pins={PINS} activeId={active} onPinPress={setActive} />
      <AppText variant="caption">area</AppText>
      <MapView mode="area" center={CENTRE} radiusM={350} />
      <AppText variant="caption">exact</AppText>
      <MapView mode="exact" center={CENTRE} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
});
