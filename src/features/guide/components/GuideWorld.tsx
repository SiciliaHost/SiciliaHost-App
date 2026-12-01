// Il guscio di un sottomondo: freccia indietro, testata con la tavola del mondo e il suo colore
// d'accento, poi le sezioni (`GuideSection`). Ogni mondo è una schermata a sé con funzioni sue:
// questo componente dà solo la cornice comune.
//
//   <GuideWorld world="numeri" testID="route:guida/numeri">
//     <GuideSection title="Emergenze">…</GuideSection>
//   </GuideWorld>
import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Header, Screen } from '@/ui';

import { WorldArt } from '../art/WorldArt';
import { useGuideT } from '../useT';
import { WORLD_STYLES, type GuideWorldId, type WorldStyle } from '../worlds';

const WorldContext = createContext<WorldStyle | null>(null);

/** Il colore d'accento e la rotta del mondo in cui ci si trova (per i figli di `GuideWorld`). */
export function useWorldStyle(): WorldStyle {
  const value = useContext(WorldContext);
  if (!value) throw new Error('useWorldStyle va usato dentro <GuideWorld>');
  return value;
}

export interface GuideWorldProps {
  world: GuideWorldId;
  /** Sempre `route:guida/<mondo>`, in ogni stato (anche mentre carica). */
  testID: string;
  /** Predefiniti: titolo e sottotitolo del pulsante nella Guida. */
  title?: string;
  lead?: string;
  /** Azioni a destra nell'intestazione (per esempio un interruttore). */
  actions?: ReactNode;
  children?: ReactNode;
}

export function GuideWorld({ world, testID, title, lead, actions, children }: GuideWorldProps) {
  const style = WORLD_STYLES[world];
  const t = useGuideT('tiles');
  const common = useGuideT('common');

  return (
    <WorldContext.Provider value={style}>
      <Screen testID={testID} scroll header={<Header right={actions} />}>
        <View style={styles.banner} testID={`guide-banner:${world}`}>
          <View style={styles.clip}>
            <View style={styles.art}>
              <WorldArt world={world} />
            </View>
            <View style={[styles.band, { backgroundColor: style.accent }]}>
              <AppText variant="display" color="calcePuro" accessibilityRole="header">
                {title ?? t(`${world}.title`)}
              </AppText>
              <AppText color="calcePuro">{lead ?? t(`${world}.subtitle`)}</AppText>
            </View>
          </View>
        </View>
        {children}
        <AppText variant="small" color="ombra70" testID="guide-sources-note">
          {common('sourcesNote')}
        </AppText>
      </Screen>
    </WorldContext.Provider>
  );
}

export interface GuideSectionProps {
  title: string;
  description?: string;
  children?: ReactNode;
  testID?: string;
}

/** Un blocco del mondo: titolo di sezione, una riga di spiegazione, contenuto. */
export function GuideSection({ title, description, children, testID }: GuideSectionProps) {
  return (
    <View style={styles.section} testID={testID}>
      <View style={styles.sectionHead}>
        <AppText variant="headline" accessibilityRole="header">
          {title}
        </AppText>
        {description ? (
          <AppText variant="small" color="ombra70">
            {description}
          </AppText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.window, borderWidth: 1, borderColor: colors.ombra, backgroundColor: colors.calcePuro, ...shadow.sun, marginBottom: spacing.sm },
  clip: { borderRadius: radius.window - 1, overflow: 'hidden' },
  art: { aspectRatio: 2 },
  band: { padding: spacing.lg, gap: spacing.xs },
  section: { gap: spacing.md, marginTop: spacing.sm },
  sectionHead: { gap: 2 },
});
