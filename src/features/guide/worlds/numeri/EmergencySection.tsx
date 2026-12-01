// Le emergenze: un grande pulsante corallo per il 112 (l'unico invito corallo della schermata) e le
// altre cinque come tessere grandi da un tocco. Il telefono chiede sempre conferma prima di comporre.
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText, Button, hubColumns, Icon, PressableScale } from '@/ui';

import { SourceNote } from '../../components/SourceNote';
import { useGuideText } from '../../localized';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT } from '../../useT';
import { EMERGENCY_NUMBERS } from './data';

const GAP = spacing.md;

export function EmergencySection() {
  const t = useGuideT('worlds.numeri.emergency');
  const l = useGuideText();
  const { call } = useGuideActions();
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const available = measured || window.width - spacing.gutter * 2;
  const columns = Math.min(2, hubColumns(available, window.fontScale, GAP));
  const width = Math.floor((available - GAP * (columns - 1)) / columns);

  const [hero, ...others] = EMERGENCY_NUMBERS;
  const sources = EMERGENCY_NUMBERS.filter((item, index, all) => all.findIndex((other) => other.source === item.source) === index);

  return (
    <View style={styles.root}>
      <Button
        testID="emergency-hero"
        label={t('hero', { number: hero.number, name: l(hero.label) })}
        icon={<Icon name="phone" size={22} color={colors.calcePuro} />}
        onPress={() => call(hero.number, l(hero.label))}
      />
      <View style={styles.grid} onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
        {others.map((item) => (
          <PressableScale
            key={item.number}
            testID={`emergency:${item.number}`}
            accessibilityRole="button"
            accessibilityLabel={t('tile', { number: item.number, name: l(item.label) })}
            onPress={() => call(item.number, l(item.label))}
            style={[styles.tile, { width }]}
          >
            <AppText variant="display">{item.number}</AppText>
            <AppText variant="small" color="ombra70">
              {l(item.label)}
            </AppText>
          </PressableScale>
        ))}
      </View>
      {sources.map((item) => (
        <SourceNote key={item.source} source={item.source} verifiedAt={item.verifiedAt} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { minHeight: 92, padding: spacing.md, gap: 2, borderRadius: radius.soft, borderWidth: 1, borderColor: colors.ombra25, backgroundColor: colors.calcePuro },
});
