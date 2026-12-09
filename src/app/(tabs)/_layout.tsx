// Barra a schede: Esplora · Palermo · Eventi · Cerca · Profilo, nella pillola flottante di
// src/ui/tabbar. Le schede principali non hanno intestazione. Per un numero da leggere:
// options.tabBarBadge sulla scheda.
import { Tabs } from 'expo-router/js-tabs';
import { useTranslations } from 'use-intl';

import { colors } from '@/theme';
import { Icon, type IconName } from '@/ui/Icon';
import { PillTabBar } from '@/ui/tabbar/PillTabBar';
import { TabBarInsetProvider } from '@/ui/tabbar/TabBarInset';

const TABS: { name: string; key: string; icon: IconName }[] = [
  { name: 'index', key: 'explore', icon: 'explore' },
  // La Guida di Palermo: il file è `guida` per tenere `/guida` e `siciliahost://guida`.
  { name: 'guida', key: 'guide', icon: 'map' },
  { name: 'eventi', key: 'events', icon: 'events' },
  // La ricerca delle case: il file resta `soggiorni` (l'indirizzo `/soggiorni`). I soggiorni
  // dell'utente sono in `/miei-soggiorni`, dal Profilo.
  { name: 'soggiorni', key: 'search', icon: 'search' },
  { name: 'profilo', key: 'profile', icon: 'profile' },
];

export default function TabsLayout() {
  const t = useTranslations('app.core.tabs' as never) as (key: string) => string;
  return (
    <TabBarInsetProvider>
      <Tabs
        tabBar={(props) => <PillTabBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.calce } }}
      >
        {TABS.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{ title: t(tab.key), tabBarIcon: ({ color }) => <Icon name={tab.icon} color={String(color)} /> }}
          />
        ))}
      </Tabs>
    </TabBarInsetProvider>
  );
}
