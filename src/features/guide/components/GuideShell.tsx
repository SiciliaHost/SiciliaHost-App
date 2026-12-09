// La cornice delle pagine della Guida che non sono un mondo (elenco dei luoghi, scheda di un luogo,
// percorsi, «La tua giornata»): freccia indietro e, se serve, la testata con la tavola e il colore.
// Come `GuideWorld`, ma il colore e la tavola si danno da fuori. testID in OGNI stato.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Header, Screen } from '@/ui';

import { WorldArt } from '../art/WorldArt';
import { useGuideT } from '../useT';
import type { GuideWorldId } from '../worlds';

export interface GuideShellProps {
  /** `route:guida/<file>`: presente anche mentre carica. */
  testID: string;
  /** Con `title` si disegna la testata (tavola + fascia); senza, solo il contenuto. */
  title?: string;
  lead?: string;
  art?: GuideWorldId;
  accent?: string;
  /** Mostra la nota sulle fonti in fondo (predefinito sì). */
  sourcesNote?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}

export function GuideShell({ testID, title, lead, art = 'musei', accent = colors.ombra, sourcesNote = true, actions, children }: GuideShellProps) {
  const common = useGuideT('common');
  return (
    <Screen testID={testID} scroll header={<Header right={actions} />}>
      {title ? (
        <View style={styles.banner}>
          <View style={styles.clip}>
            <View style={styles.art}>
              <WorldArt world={art} />
            </View>
            <View style={[styles.band, { backgroundColor: accent }]}>
              <AppText variant="display" color="calcePuro" accessibilityRole="header">
                {title}
              </AppText>
              {lead ? <AppText color="calcePuro">{lead}</AppText> : null}
            </View>
          </View>
        </View>
      ) : null}
      {children}
      {sourcesNote ? (
        <AppText variant="small" color="ombra70" testID="guide-sources-note">
          {common('sourcesNote')}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.window, borderWidth: 1, borderColor: colors.ombra, backgroundColor: colors.calcePuro, ...shadow.sun, marginBottom: spacing.sm },
  clip: { borderRadius: radius.window - 1, overflow: 'hidden' },
  art: { aspectRatio: 2.4 },
  band: { padding: spacing.lg, gap: spacing.xs },
});
