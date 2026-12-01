// Il meteo di Palermo, piccolo: temperatura e cielo di adesso, minima e massima di oggi e i tre
// giorni dopo, in una fascia sola sotto la ricerca. Non è una scheda da toccare e non ha colore
// di campo: le case restano la prima cosa che si vede. Se il meteo non arriva sparisce (mai un
// errore: non è ciò per cui si apre l'app). L'attribuzione a MET Norway è un obbligo della licenza.
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, radius, spacing } from '@/theme';
import { AppText, Skeleton } from '@/ui';

import { useT, type Translate } from '../i18n';
import type { Forecast, SkyKind, WeatherDay } from '../weather/forecast';
import { useWeather } from '../weather/useWeather';
import { Drawing, type DrawingName } from './Drawing';

const NO_DAYS = 3;

export function skyDrawing(sky: SkyKind, night = false): DrawingName {
  if (sky === 'clear') return night ? 'moon' : 'sky-clear';
  if (sky === 'partly') return night ? 'sky-partly-night' : 'sky-partly';
  return `sky-${sky}`;
}

function weekday(date: string, locale: string, style: 'short' | 'long'): string {
  // Mezzogiorno UTC: il giorno del calendario non cambia con il fuso del telefono.
  return new Intl.DateTimeFormat(locale, { weekday: style, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

function describe(t: Translate, forecast: Forecast, days: WeatherDay[], locale: string): string {
  const sky = (kind: SkyKind | null) => (kind ? t(`sky.${kind}`) : '');
  const today = forecast.days[0];
  const head = t('summary', {
    temperature: forecast.current.temperature,
    sky: sky(forecast.current.sky),
    min: today?.min ?? forecast.current.temperature,
    max: today?.max ?? forecast.current.temperature,
  });
  const rest = days.map((day) =>
    day.sky
      ? t('dayLabel', { day: weekday(day.date, locale, 'long'), sky: sky(day.sky), min: day.min, max: day.max })
      : t('dayNoSky', { day: weekday(day.date, locale, 'long'), min: day.min, max: day.max })
  );
  return [head, ...rest].join('. ');
}

export function WeatherStrip() {
  const state = useWeather();
  if (state.status === 'unavailable') return null;
  if (state.status === 'loading') return (
      <View testID="weather-loading">
        <Skeleton height={76} round={radius.soft} />
      </View>
    );
  return <Loaded forecast={state.forecast} />;
}

function Loaded({ forecast }: { forecast: Forecast }) {
  const t = useT('app.explore.weather');
  const { language } = useLanguage();
  const { current } = forecast;
  const today = forecast.days[0];
  const next = forecast.days.slice(1, 1 + NO_DAYS);

  return (
    <View
      testID="weather"
      accessible
      accessibilityLabel={`${t('title')}. ${describe(t, forecast, next, language)}. ${t('attribution')}`}
      style={styles.strip}
    >
      <View style={styles.row}>
        <View style={styles.now}>
          {current.sky ? <Drawing name={skyDrawing(current.sky, current.night)} size={40} color={colors.ombra} /> : null}
          <View style={styles.nowText}>
            <AppText variant="title">{`${current.temperature}°`}</AppText>
            <AppText variant="small" color="ombra70">
              {current.sky ? t('place', { sky: t(`sky.${current.sky}`) }) : t('title')}
            </AppText>
            {today ? (
              <AppText variant="small" color="ombra70">
                {t('range', { min: today.min, max: today.max })}
              </AppText>
            ) : null}
          </View>
        </View>
        {next.length > 0 ? (
          <View style={styles.days}>
            {next.map((day) => (
              <View key={day.date} style={styles.day}>
                <AppText variant="caption" color="ombra70">
                  {weekday(day.date, language, 'short')}
                </AppText>
                {day.sky ? <Drawing name={skyDrawing(day.sky)} size={24} color={colors.ombra} /> : null}
                <AppText variant="bodyStrong">{`${day.max}°`}</AppText>
                <AppText variant="small" color="ombra45">{`${day.min}°`}</AppText>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <AppText variant="caption" color="ombra45" align="right">
        {t('attribution')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.soft,
    borderWidth: 1,
    borderColor: colors.ombra12,
    backgroundColor: colors.calcePuro,
  },
  // A capo con i caratteri grandi: i giorni scendono sotto l'ora.
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  now: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexShrink: 1 },
  nowText: { flexShrink: 1 },
  days: { flexDirection: 'row', gap: spacing.md },
  day: { alignItems: 'center', gap: 2, minWidth: 40 },
});
