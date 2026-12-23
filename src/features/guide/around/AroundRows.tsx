// Le due voci dell'elenco. Un luogo è la solita riga con la foto (tutta toccabile, apre la scheda) e
// sotto distanza e «Portami qui». Una curiosità è un appunto senza foto né ombra che si legge lì:
// testo, fonte e, se il luogo ha una scheda, il collegamento. Così non sembra un doppione del luogo.
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button, Icon } from '@/ui';

import { catalogPlace, placeHref } from '../catalog/data';
import { PlaceRow } from '../catalog/PlaceRow';
import { PlaceLink } from '../components/PlaceLink';
import { sourceHost } from '../components/SourceNote';
import { pickText } from '../localized';
import { useGuideActions } from '../useGuideActions';
import { useGuideT } from '../useT';

import { distanceText, type AroundEntry } from './logic';

export interface AroundRowProps {
  entry: AroundEntry;
  now: Date;
  onOpenPlace: (href: ReturnType<typeof placeHref>) => void;
}

export function AroundRow({ entry, now, onOpenPlace }: AroundRowProps) {
  const t = useGuideT('around');
  const common = useGuideT('common');
  const { language } = useLanguage();
  const { openMap, openLink } = useGuideActions();
  const distance = t('distance', { distance: distanceText(entry.meters, language), minutes: entry.minutes });

  // A «Portami qui» va solo la meta: la posizione di chi guarda non entra nei parametri.
  const take = (
    <Button
      variant="link"
      label={t('take')}
      accessibilityHint={t('takeHint', { name: entry.name })}
      icon={<Icon name="directions" size={20} />}
      onPress={() => openMap({ name: entry.name, coordinates: entry.point, address: entry.type === 'place' ? entry.place.address : undefined })}
      testID={`around-take:${entry.key}`}
    />
  );

  if (entry.type === 'place') {
    return (
      <View style={styles.group} testID={`around-row:${entry.key}`}>
        <PlaceRow place={entry.place} now={now} onPress={() => onOpenPlace(placeHref(entry.place.id))} testID={`place-row:${entry.place.id}`} />
        <View style={styles.footer}>
          <AppText variant="small" style={styles.distance}>
            {distance}
          </AppText>
          {take}
        </View>
      </View>
    );
  }

  const { story } = entry;
  const place = story.placeId ? catalogPlace(story.placeId) : undefined;
  return (
    <View style={styles.story} testID={`around-row:${entry.key}`}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <Icon name="info" size={22} color={colors.verde} />
        </View>
        <View style={styles.titles}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {place?.name === story.name ? t('storyAbout', { name: story.name }) : story.name}
          </AppText>
          <AppText variant="small" color="ombra70">
            {`${t('story')} · ${distance}`}
          </AppText>
        </View>
      </View>
      <AppText>{pickText(story.text, language)}</AppText>
      {place ? (
        <PlaceLink id={place.id} variant="bodyStrong" testID={`around-place-link:${story.id}`}>
          {t('placePage', { name: place.name })}
        </PlaceLink>
      ) : null}
      <View style={styles.footer}>
        <Button variant="link" label={`${common('source')}: ${sourceHost(story.source)}`} onPress={() => openLink(story.source)} testID={`around-source:${story.id}`} />
        {take}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.xs },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.md },
  distance: { flexShrink: 1 },
  story: { borderRadius: radius.soft, borderWidth: 1, borderColor: colors.ombra25, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: touch.min, height: touch.min, borderRadius: radius.pill, backgroundColor: colors.verdeVelo, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1 },
});
