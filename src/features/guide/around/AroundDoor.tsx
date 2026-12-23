// La porta di «Intorno a me» nella scheda Palermo. Solo un collegamento: qui la posizione non si
// tocca né si chiede.
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText, Card, Icon } from '@/ui';

import { useGuideT } from '../useT';

export function AroundDoor() {
  const t = useGuideT('around');
  const router = useRouter();
  return (
    <Card framed testID="guide-around" accessibilityLabel={`${t('title')}. ${t('door')}`} onPress={() => router.push('/guida/intorno')}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Icon name="pin" size={26} color={colors.calcePuro} />
        </View>
        <View style={styles.text}>
          <AppText variant="cardTitle">{t('title')}</AppText>
          <AppText variant="small" color="ombra70">
            {t('door')}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.ombra, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
});
