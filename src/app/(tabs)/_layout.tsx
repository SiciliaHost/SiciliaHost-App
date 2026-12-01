// Barra a schede: Esplora · Eventi · Soggiorni · Profilo. La scheda attiva è Ombra, non
// corallo (il corallo vuol dire solo «fai questo»).
import { Tabs } from 'expo-router/js-tabs';
import { useTranslations } from 'use-intl';

import { colors, fonts } from '@/theme';
import { Icon, type IconName } from '@/ui/Icon';

const TABS: { name: string; key: string; icon: IconName }[] = [
  { name: 'index', key: 'explore', icon: 'explore' },
  { name: 'eventi', key: 'events', icon: 'events' },
  { name: 'soggiorni', key: 'stays', icon: 'stays' },
  { name: 'profilo', key: 'profile', icon: 'profile' },
];

export default function TabsLayout() {
  const t = useTranslations('app.core.tabs' as never) as (key: string) => string;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ombra,
        tabBarInactiveTintColor: colors.ombra45,
        tabBarStyle: { backgroundColor: colors.calcePuro, borderTopColor: colors.ombra12 },
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.calce },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: t(tab.key), tabBarIcon: ({ color }) => <Icon name={tab.icon} color={String(color)} /> }}
        />
      ))}
    </Tabs>
  );
}
