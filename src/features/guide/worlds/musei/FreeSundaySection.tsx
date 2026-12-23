// Domeniche gratuite: i luoghi con la regola della prima domenica del mese (fonte: elenco del
// Comune di Palermo) e la prossima data. Il giorno stesso lo dice a chiare lettere.
import { StyleSheet, View } from 'react-native';
import { useFormatter } from 'use-intl';

import { colors, radius, spacing } from '@/theme';
import { AppText } from '@/ui';

import { PlaceLink } from '../../components/PlaceLink';
import { useGuideT } from '../../useT';

import { isFirstSunday } from './calendar';
import { MUSEUM_PLACES } from './data';
import { nextFirstSunday, todayInRome } from './logic';

export function FreeSundaySection({ now }: { now: Date }) {
  const a = useGuideT('worlds.musei');
  const format = useFormatter();
  const day = todayInRome(now);
  const today = isFirstSunday(day);
  const next = nextFirstSunday(day);
  const date = format.dateTime(new Date(`${next}T12:00:00Z`), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
  // Il luogo intero o una sua parte (il chiostro di Monreale): il collegamento va alla scheda del luogo.
  const names = MUSEUM_PLACES.flatMap((place) => [
    ...(place.schedule.firstSunday ? [{ id: place.id, name: place.name }] : []),
    ...(place.areas ?? []).filter((area) => area.schedule.firstSunday).map((area) => ({ id: place.id, name: area.name })),
  ]);

  return (
    <View style={styles.wrap} testID="museums-free-sunday">
      {today ? (
        <View style={styles.today} accessible accessibilityLabel={`${a('freeSunday.todayTitle')}. ${a('freeSunday.todayBody')}`}>
          <AppText variant="headline" accessibilityRole="header">
            {a('freeSunday.todayTitle')}
          </AppText>
          <AppText variant="small">{a('freeSunday.todayBody')}</AppText>
        </View>
      ) : (
        <AppText variant="small" testID="museums-free-sunday-next">
          {a('freeSunday.body', { date })}
        </AppText>
      )}
      <View style={styles.list}>
        {names.map(({ id, name }) => (
          <View key={name} style={styles.item}>
            <View style={styles.dot} />
            <PlaceLink id={id} variant="small">
              {name}
            </PlaceLink>
          </View>
        ))}
      </View>
      <AppText variant="small" color="ombra70">
        {a('freeSunday.booking')}
      </AppText>
      <AppText variant="small" color="ombra70">
        {a('freeSunday.notIncluded')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  today: { gap: spacing.xs, padding: spacing.lg, borderRadius: radius.soft, backgroundColor: colors.verdeVelo, borderWidth: 1, borderColor: colors.verde },
  list: { gap: spacing.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.xs },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.sole },
});
