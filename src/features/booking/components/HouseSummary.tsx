// La casa che si sta prenotando: foto, nome, zona e prezzo «da» a notte. Niente sopra la foto.
import { Image, StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import type { PropertyDetail } from '@/site/api';
import { cardNightlyPrice } from '@/site/cardPrice';
import { localizedText } from '@/site/localizedText';
import { colors, fonts, radius, spacing } from '@/theme';
import { AppText } from '@/ui';

import { useT } from '../format';

export function HouseSummary({ property, guests, onDate }: { property: PropertyDetail; guests: number; onDate: string }) {
  const t = useT('bookingWidget');
  const a = useT('app.booking.house');
  const { language } = useLanguage();
  const title = localizedText(property.title, language);
  const from = cardNightlyPrice(property, guests, onDate);
  return (
    <View style={styles.row}>
      {property.photos[0] ? (
        <Image source={{ uri: property.photos[0] }} style={styles.photo} accessibilityRole="image" accessibilityLabel={a('photo', { title })} />
      ) : null}
      <View style={styles.texts}>
        <AppText variant="cardTitle">{title}</AppText>
        <AppText variant="small" color="ombra70">
          {property.zone}
        </AppText>
        <AppText variant="small" color="ombra70">
          {from.original !== undefined ? (
            <AppText variant="date" color="ombra45" style={styles.struck}>
              {`€${from.original} `}
            </AppText>
          ) : null}
          {t.rich('fromPerNightRich', {
            price: from.price,
            b: (chunks) => (
              <AppText variant="price" color={from.original !== undefined ? 'coralloFondo' : 'ombra'} style={styles.price}>
                {chunks}
              </AppText>
            ),
          })}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  photo: { width: 96, aspectRatio: 4 / 3, borderRadius: radius.window, backgroundColor: colors.ombra12 },
  texts: { flex: 1, gap: 2 },
  price: { fontFamily: fonts.monoBold },
  struck: { textDecorationLine: 'line-through' },
});
