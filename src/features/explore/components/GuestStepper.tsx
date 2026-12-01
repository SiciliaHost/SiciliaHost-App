// «Quanti siete»: meno, numero, più. Zero vuol dire «non indicato».
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, selectionHaptic } from '@/ui';

import { useT } from '../i18n';
import { RoundButton } from './Controls';

export interface GuestStepperProps {
  value: number;
  onChange: (value: number) => void;
  max: number;
}

export function GuestStepper({ value, onChange, max }: GuestStepperProps) {
  const t = useT('searchBar');
  const change = (next: number) => {
    selectionHaptic();
    onChange(next);
  };
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{t('guestsLabel')}</AppText>
        <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
          {value > 0 ? t('guestsCount', { count: value }) : t('guestsAny')}
        </AppText>
      </View>
      <RoundButton testID="guests-fewer" drawing="minus" label={t('guestsFewer')} disabled={value <= 0} onPress={() => change(value - 1)} />
      <AppText variant="bodyStrong" align="center" style={styles.value} accessibilityElementsHidden importantForAccessibility="no">
        {value}
      </AppText>
      <RoundButton testID="guests-more" drawing="plus" label={t('guestsMore')} disabled={value >= max} onPress={() => change(value + 1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { flex: 1 },
  value: { minWidth: 28 },
});
