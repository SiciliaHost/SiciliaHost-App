// «In primo piano» nella home: lo slider della scheda Eventi (area D) e il rimando all'elenco
// completo. Il caricamento è dell'area D (`useFeaturedEvents`); qui niente scheletro né errore:
// se non ci sono eventi da mostrare la sezione non c'è, e la home resta quella delle case.
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FeaturedEventsRail, useFeaturedEvents } from '@/features/events';
import { spacing } from '@/theme';
import { AppText, Button } from '@/ui';

import { useT } from '../i18n';

export function FeaturedEventsSection() {
  const router = useRouter();
  const t = useT('app.explore.events');
  const featured = useFeaturedEvents();
  if (featured.events.length === 0) return null;

  return (
    <View testID="home-events" style={styles.section}>
      <View style={styles.head}>
        <AppText variant="headline" accessibilityRole="header" style={styles.title}>
          {t('title')}
        </AppText>
        <Button variant="link" label={t('all')} onPress={() => router.push('/eventi')} testID="home-events-all" />
      </View>
      <FeaturedEventsRail events={featured.events} nowMs={featured.nowMs} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.md },
  title: { flexShrink: 1 },
});
