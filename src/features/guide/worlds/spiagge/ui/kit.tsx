// Mattoni di interfaccia comuni a «Spiagge» e «Gite in un giorno». Stesso registro dell'app:
// navigazione (filetti leggeri); ciò che è scelto è Ombra, non corallo. «Apri in Mappe», «Chiama» e
// «Sito ufficiale» li dà `PlaceCard` della base: qui c'è solo ciò che è proprio di questi due mondi.
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button, Icon, PressableScale } from '@/ui';

import { useGuideActions } from '../../../useGuideActions';
import type { GuideTranslate } from '../../../useT';
import type { OfficialLink, SourceRef, TransitOption } from '../sources';

import { extraLinks, hostOf, oneSourcePerHost, uniqueSources } from './format';

export type SectionT = GuideTranslate;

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

/** Apre un indirizzo https tramite le azioni della guida (che avvisano se il telefono non lo apre). */
export function ExternalLink({ link, label }: { link: OfficialLink; label: string }) {
  const { openLink } = useGuideActions();
  return <Button variant="link" label={label} onPress={() => openLink(link.url)} accessibilityHint={hostOf(link.url)} style={styles.link} />;
}

// ---------------------------------------------------------------------------- come arrivare

export interface HowToGetProps {
  t: SectionT;
  placeId: string;
  transit: readonly TransitOption[];
  links: readonly OfficialLink[];
  /** Distanza in linea d'aria quando serve una giornata: aggiunge l'avviso onesto. */
  fullDayKm?: number;
  sources: readonly SourceRef[];
}

export function HowToGet({ t, placeId, transit, links, fullDayKm, sources }: HowToGetProps) {
  const carText = t.has(`places.${placeId}.car`) ? t(`places.${placeId}.car`) : t('detail.carDefault');
  const all = uniqueSources([...sources, ...transit.flatMap((option) => option.sources)]);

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
                  {option.operator}
                  {option.lines.length > 0 ? ` · ${t('detail.linesLabel', { lines: option.lines.join(', ') })}` : ''}
                </AppText>
              </View>
              {option.note ? (
                <AppText variant="small" color="ombra70">
                  {t(`transit.notes.${option.note}`, { operators: option.operator })}
                </AppText>
              ) : null}
              <ExternalLink link={option.check} label={t(`links.${option.check.label}`)} />
            </View>
          ))
        )}
      </View>

      <View style={styles.group}>
        <AppText variant="bodyStrong">{t('detail.car')}</AppText>
        <AppText variant="small" color="ombra70">
          {carText}
        </AppText>
      </View>

      {extraLinks(links, transit).map((link) => (
        <ExternalLink key={link.url} link={link} label={t(`links.${link.label}`)} />
      ))}

      <SourcesList t={t} sources={all} />
    </View>
  );
}

// ------------------------------------------------------------------------------------ fonti

/** Le fonti dei dati di questa scheda, come link: chi legge può sempre risalire al dato. */
export function SourcesList({ t, sources }: { t: SectionT; sources: readonly SourceRef[] }) {
  const [open, setOpen] = useState(false);
  if (sources.length === 0) return null;
  return (
    <View style={styles.group}>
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
      {open ? oneSourcePerHost(sources).map((source) => <ExternalLink key={source.url} link={{ url: source.url, label: 'site' }} label={hostOf(source.url)} />) : null}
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
