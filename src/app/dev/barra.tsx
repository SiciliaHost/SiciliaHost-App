// Schermata di prova (siciliahost://dev/barra): la barra a pillola sopra un contenuto colorato,
// per vedere il vetro, l'indicatore che scivola e il numero da leggere. Nessun link porta qui.
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing } from '@/theme';
import { Header } from '@/ui/Header';
import { Icon, type IconName } from '@/ui/Icon';
import { PillTabBar } from '@/ui/tabbar/PillTabBar';
import { AppText } from '@/ui/Text';

const ITEMS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Esplora', icon: 'explore' },
  { name: 'guida', title: 'Palermo', icon: 'map' },
  { name: 'eventi', title: 'Eventi', icon: 'events' },
  { name: 'soggiorni', title: 'Soggiorni', icon: 'stays' },
  { name: 'profilo', title: 'Profilo', icon: 'profile' },
];
const BANDS = [colors.cielo, colors.sole, colors.verde, colors.corallo];

export default function TabBarProbeScreen() {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(2);
  const routes = ITEMS.map((item) => ({ key: item.name, name: item.name }));
  const descriptors = Object.fromEntries(
    ITEMS.map((item) => [
      item.name,
      {
        options: {
          title: item.title,
          tabBarBadge: item.name === 'profilo' ? 2 : undefined,
          tabBarIcon: ({ color }: { color: string }) => <Icon name={item.icon} color={color} />,
        },
      },
    ])
  );
  // La barra vera la monta il navigatore a schede: qui le si passano le stesse proprietà, finte.
  const barProps = {
    state: { index, routes },
    descriptors,
    emitter: { emit: () => ({ defaultPrevented: false }) },
    navigateToTab: (key: string) => setIndex(routes.findIndex((route) => route.key === key)),
    insets,
  } as unknown as BottomTabBarProps;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen} testID="route:dev/barra">
      <Header title="dev/barra" />
      <ScrollView contentContainerStyle={styles.content}>
        {Array.from({ length: 14 }, (_, i) => (
          <View key={i} style={[styles.band, { backgroundColor: BANDS[i % BANDS.length] }]}>
            <AppText variant="bodyStrong" color="calcePuro">{`Contenuto di prova ${i + 1}`}</AppText>
          </View>
        ))}
      </ScrollView>
      <PillTabBar {...barProps} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.calce },
  content: { gap: spacing.sm, paddingHorizontal: spacing.gutter },
  band: { minHeight: 72, borderRadius: radius.soft, padding: spacing.lg },
});
