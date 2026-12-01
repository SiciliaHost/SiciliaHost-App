// Mattoni di interfaccia comuni a «Spiagge» e «Gite in un giorno». Stesso registro dell'app:
// navigazione (filetti leggeri); ciò che è scelto è Ombra, non corallo.
import { useState, type ReactNode } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button, Icon, PressableScale } from '@/ui';

import type { OfficialLink, SourceRef, TransitOption } from '../sources';

import { extraLinks, formatIsoDate, hostOf, latestVerified, oneSourcePerHost, uniqueSources } from './format';

/** `useTranslations` senza chiavi tipizzate (vedi CLAUDE.md): i testi della sezione. */
export type SectionT = ((key: string, values?: Record<string, string | number>) => string) & {
  has: (key: string) => boolean;
};

// ---------------------------------------------------------------------------------- filtri

export interface ChipOption {
  key: string;
  label: string;
  selected: boolean;
}

/** Fila di filtri a pillola, scorrevole di lato. Ogni pillola è un pulsante con stato «selezionato». */
export function ChipRow({ title, options, onToggle }: { title: string; options: ChipOption[]; onToggle: (key: string) => void }) {
  return (
    <View style={styles.chipGroup}>
      <AppText variant="caption" color="ombra70">
        {title}
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow} accessibilityLabel={title}>
        {options.map((option) => (
          <PressableScale
            key={option.key}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: option.selected }}
            onPress={() => onToggle(option.key)}
            scaleTo={0.96}
            style={[styles.chip, option.selected && styles.chipOn]}
          >
            <AppText variant="small" color={option.selected ? 'calce' : 'ombra'} style={styles.chipText}>
              {option.label}
            </AppText>
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}

// ------------------------------------------------------------------------------------ link

/** Apre un indirizzo; se il telefono non sa aprirlo lo dice, non resta muto. */
export function ExternalLink({ link, label, failedMessage }: { link: OfficialLink; label: string; failedMessage: string }) {
  const open = async () => {
    try {
      await Linking.openURL(link.url);
    } catch {
      Alert.alert(failedMessage);
    }
  };
  return <Button variant="link" label={label} onPress={() => void open()} accessibilityHint={hostOf(link.url)} style={styles.link} />;
}

// ---------------------------------------------------------------------------- come arrivare

export interface HowToGetProps {
  t: SectionT;
  placeId: string;
  transit: readonly TransitOption[];
  links: readonly OfficialLink[];
  /** Testo in più sotto «In auto» (es. distanza lunga). */
  fullDayKm?: number;
  /** Il pulsante «Apri in Mappe» della base della guida. */
  openInMaps?: ReactNode;
  sources: readonly SourceRef[];
}

const operatorsOf = (option: TransitOption) => option.operator;

export function HowToGet({ t, placeId, transit, links, fullDayKm, openInMaps, sources }: HowToGetProps) {
  const failed = t('detail.linkFailed');
  const carText = t.has(`places.${placeId}.car`) ? t(`places.${placeId}.car`) : t('detail.carDefault');
  const all = uniqueSources([...sources, ...transit.flatMap((option) => option.sources)]);
  const checked = latestVerified(all);

  return (
    <View style={styles.block}>
      <AppText variant="cardTitle" accessibilityRole="header">
        {t('detail.howToTitle')}
      </AppText>

      {fullDayKm !== undefined ? (
        <View style={styles.notice} accessible accessibilityRole="text">
          <Icon name="clock" size={20} color={colors.soleScuro} />
          <AppText variant="small" color="soleScuro" style={styles.noticeText}>
            {t('detail.fullDayNote', { km: fullDayKm })}
          </AppText>
        </View>
      ) : null}

      <View style={styles.group}>
        <AppText variant="bodyStrong">{t('detail.publicTransit')}</AppText>
        {transit.length === 0 ? (
          <AppText variant="small" color="ombra70">
            {t('detail.noPublic')}
          </AppText>
        ) : (
          transit.map((option) => (
            <View key={`${option.mode}-${option.operator}-${option.lines.join(',')}`} style={styles.option}>
              <View style={styles.optionHead}>
                {option.mode === 'bus' ? <Icon name="bus" size={20} /> : null}
                <AppText variant="body" style={styles.optionTitle}>
                  {t(`transit.modes.${option.mode}`)}
                  {' · '}
                  {operatorsOf(option)}
                  {option.lines.length > 0 ? ` · ${t('detail.linesLabel', { lines: option.lines.join(', ') })}` : ''}
                </AppText>
              </View>
              {option.note ? (
                <AppText variant="small" color="ombra70">
                  {t(`transit.notes.${option.note}`, { operators: option.operator })}
                </AppText>
              ) : null}
              <ExternalLink link={option.check} label={t(`links.${option.check.label}`)} failedMessage={failed} />
            </View>
          ))
        )}
      </View>

      <View style={styles.group}>
        <AppText variant="bodyStrong">{t('detail.car')}</AppText>
        <AppText variant="small" color="ombra70">
          {carText}
        </AppText>
        {openInMaps}
      </View>

      {extraLinks(links, transit).map((link) => (
        <ExternalLink key={link.url} link={link} label={t(`links.${link.label}`)} failedMessage={failed} />
      ))}

      <SourceNote t={t} sources={all} checked={checked} />
    </View>
  );
}

// ------------------------------------------------------------------------------------ fonti

/** «Dati controllati il …» e le fonti, come link. Chi legge può sempre risalire al dato. */
export function SourceNote({ t, sources, checked }: { t: SectionT; sources: readonly SourceRef[]; checked: string }) {
  const [open, setOpen] = useState(false);
  if (sources.length === 0) return null;
  return (
    <View style={styles.group}>
      <AppText variant="caption" color="ombra70">
        {t('detail.verifiedOn', { date: formatIsoDate(checked) })}
      </AppText>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('detail.sources')}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        scaleTo={0.98}
        style={styles.sourcesToggle}
      >
        <AppText variant="small" style={styles.linkText}>
          {t('detail.sources')}
        </AppText>
      </PressableScale>
      {open
        ? oneSourcePerHost(sources).map((source) => (
            <ExternalLink
              key={source.url}
              link={{ url: source.url, label: 'site' }}
              label={hostOf(source.url)}
              failedMessage={t('detail.linkFailed')}
            />
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chipGroup: { gap: spacing.xs },
  chipRow: { gap: spacing.sm, paddingRight: spacing.gutter },
  chip: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  chipOn: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  chipText: { flexShrink: 1 },
  link: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  block: { gap: spacing.lg },
  group: { gap: spacing.sm },
  notice: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  noticeText: { flex: 1 },
  option: { gap: spacing.xs },
  optionHead: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  optionTitle: { flex: 1 },
  sourcesToggle: { minHeight: touch.min, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
});
