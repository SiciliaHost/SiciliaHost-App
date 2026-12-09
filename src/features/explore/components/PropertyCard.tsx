// Una casa a colpo d'occhio: la foto senza cornice, poi ciò che si confronta (nome, dove, quanti
// ci dormono, prezzo a notte). Ciò che l'host non ha compilato non si mostra. Come
// site/src/components/PropertyCard.tsx.
import { Image, StyleSheet, View } from 'react-native';

import type { PublicProperty } from '@/api';
import { useLanguage } from '@/i18n';
import { cardNightlyPrice } from '@/site/cardPrice';
import { localizedText } from '@/site/localizedText';
import { colors, radius, spacing } from '@/theme';
import { AppText, PressableScale } from '@/ui';

import { useT } from '../i18n';
import { FromPrice } from './FromPrice';

export interface PropertyCardProps {
  property: PublicProperty;
  guests?: number;
  onDate: string;
  onPress: () => void;
  /** Riga compatta con la foto a sinistra (sotto la mappa dei risultati). */
  compact?: boolean;
  /** Scheda da griglia (home): foto, nome e prezzo «da», niente righe di dettaglio. */
  tile?: boolean;
}

export function PropertyCard({ property, guests, onDate, onPress, compact = false, tile = false }: PropertyCardProps) {
  const { language } = useLanguage();
  const t = useT('propertyCard');
  const facts = useT('propertyPage.facts');
  const title = localizedText(property.title, language);
  const price = cardNightlyPrice(property, guests, onDate);
  const details = [
    property.zone,
    property.maxGuests ? facts('guests', { count: property.maxGuests }) : null,
    property.bedrooms ? facts('bedrooms', { count: property.bedrooms }) : null,
    property.beds ? facts('beds', { count: property.beds }) : null,
  ].filter(Boolean);

  return (
    <PressableScale
      testID={`property-card:${property.id}`}
      accessibilityRole="button"
      accessibilityLabel={[title, ...details, t('priceFromPerNight', { price: price.price })].join(', ')}
      onPress={onPress}
      scaleTo={0.98}
      style={compact ? styles.row : tile ? styles.tile : styles.card}
    >
      {property.photos[0] ? (
        <Image source={{ uri: property.photos[0] }} style={compact ? styles.thumb : styles.photo} accessibilityIgnoresInvertColors />
      ) : (
        <View style={compact ? styles.thumb : styles.photo} />
      )}
      <View style={styles.body}>
        <AppText variant="cardTitle" numberOfLines={compact ? 2 : undefined}>
          {title}
        </AppText>
        {tile ? null : (
          <AppText variant="small" color="ombra70">
            {details.join(' · ')}
          </AppText>
        )}
        <FromPrice {...price} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  tile: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.soft,
    borderWidth: 1,
    borderColor: colors.ombra12,
    backgroundColor: colors.calcePuro,
  },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.soft, backgroundColor: colors.ombra12 },
  thumb: { width: 96, aspectRatio: 1, borderRadius: radius.window, backgroundColor: colors.ombra12 },
  body: { flexShrink: 1, flexGrow: 1, gap: 2 },
});
