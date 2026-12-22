// Il meteo di Palermo ridotto al minimo: l'icona del cielo e la temperatura di adesso, accanto alla
// ricerca. Niente scheda, niente giorni dopo: serve a colpo d'occhio e non toglie spazio agli strumenti.
// Il nome del cielo e le minime/massime stanno nell'etichetta per chi usa lo screen reader. Se il meteo
// non arriva sparisce (mai un errore); l'attribuzione a MET Norway, obbligo della licenza, sta in
// fondo alla home (`WeatherCredit`). Mentre carica occupa già il posto del chip: la ricerca non salta.
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText, Skeleton } from '@/ui';

import { useT } from '../i18n';
import type { SkyKind } from '../weather/forecast';
import type { WeatherState } from '../weather/useWeather';
import { Drawing, type DrawingName } from './Drawing';

const ICON = 24;

export function skyDrawing(sky: SkyKind, night = false): DrawingName {
  if (sky === 'clear') return night ? 'moon' : 'sky-clear';
  if (sky === 'partly') return night ? 'sky-partly-night' : 'sky-partly';
  return `sky-${sky}`;
}

export function WeatherChip({ state }: { state: WeatherState }) {
  const t = useT('app.explore.weather');
  if (state.status === 'unavailable') return null;
  if (state.status === 'loading') {
    return (
      <View testID="weather-loading" style={styles.chip}>
        <Skeleton width={ICON} height={ICON} round={ICON / 2} />
        <Skeleton width={32} height={18} />
      </View>
    );
  }
  const { current, today } = state.forecast;
  const sky = current.sky ? t(`sky.${current.sky}`) : null;
  // Senza un cielo riconosciuto non se ne nomina uno: solo la temperatura.
  const label = !sky
    ? `${t('title')}: ${current.temperature}°`
    : today
      ? t('summary', { temperature: current.temperature, sky, min: today.min, max: today.max })
      : t('summaryNow', { temperature: current.temperature, sky });
  return (
    <View testID="weather" accessible accessibilityLabel={label} style={styles.chip}>
      {current.sky ? <Drawing name={skyDrawing(current.sky, current.night)} size={ICON} color={colors.ombra} /> : null}
      <AppText variant="bodyStrong">{`${current.temperature}°`}</AppText>
    </View>
  );
}

/** «Dati: MET Norway», in fondo alla home, solo se il meteo c'è. */
export function WeatherCredit({ state }: { state: WeatherState }) {
  const t = useT('app.explore.weather');
  if (state.status !== 'ready') return null;
  return (
    <AppText testID="weather-credit" variant="caption" color="ombra45" align="center">
      {t('attribution')}
    </AppText>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs },
});
