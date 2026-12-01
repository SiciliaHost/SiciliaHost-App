// «Perché prenotare qui»: solo affermazioni vere, dal catalogo del sito. Un elenco, non schede.
// Niente stella accanto a «case scelte»: sembrerebbe una valutazione.
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText } from '@/ui';

import { useT } from '../i18n';
import { SectionTitle } from './Controls';
import { Drawing, type DrawingName } from './Drawing';

const REASONS: { key: 'selected' | 'direct' | 'price' | 'local'; drawing: DrawingName }[] = [
  { key: 'selected', drawing: 'house' },
  { key: 'direct', drawing: 'guests' },
  { key: 'price', drawing: 'coins' },
  { key: 'local', drawing: 'pin' },
];

export function WhyBookHere() {
  const t = useT('home.why');
  return (
    <SectionTitle title={t('title')} intro={t('intro')}>
      <AppText color="ombra70">{t('story')}</AppText>
      {REASONS.map(({ key, drawing }) => (
        <View key={key} style={styles.reason}>
          <Drawing name={drawing} size={28} />
          <View style={styles.text}>
            <AppText variant="cardTitle">{t(`reasons.${key}.title`)}</AppText>
            <AppText variant="small" color="ombra70">
              {t(`reasons.${key}.body`)}
            </AppText>
          </View>
        </View>
      ))}
    </SectionTitle>
  );
}

const styles = StyleSheet.create({
  reason: { flexDirection: 'row', gap: spacing.md, paddingTop: spacing.sm },
  text: { flex: 1, gap: spacing.xs },
});
