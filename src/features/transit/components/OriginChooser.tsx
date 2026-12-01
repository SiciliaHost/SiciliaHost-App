// «Oppure parti da…»: le alternative alla posizione, che funzionano anche con il permesso negato.
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button, Icon } from '@/ui';

import type { Destination } from '../types';
import { useTransitT } from '../useT';

export interface OriginChooserProps {
  /** «La mia posizione»: solo se non è già quella in uso. */
  onGps?: () => void;
  onCenter: () => void;
  /** La casa della prenotazione, se chi monta la funzione la conosce (dal Guest Hub). */
  home?: Destination | null;
  onHome?: () => void;
  onPick: () => void;
}

export function OriginChooser({ onGps, onCenter, home, onHome, onPick }: OriginChooserProps) {
  const t = useTransitT('origin');
  return (
    <View style={styles.box} testID="transit-origin-chooser">
      <AppText variant="headline" accessibilityRole="header">
        {t('title')}
      </AppText>
      {onGps ? <Button variant="secondary" label={t('gps')} icon={<Icon name="pin" size={20} />} onPress={onGps} testID="origin:gps" /> : null}
      {home && onHome ? (
        <Button variant="secondary" label={home.name ? t('homeNamed', { name: home.name }) : t('home')} icon={<Icon name="home" size={20} />} onPress={onHome} testID="origin:home" />
      ) : null}
      <Button variant="secondary" label={t('center')} icon={<Icon name="explore" size={20} />} onPress={onCenter} testID="origin:center" />
      <Button variant="secondary" label={t('pick')} icon={<Icon name="search" size={20} />} onPress={onPick} testID="origin:pick" />
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.sm } });
