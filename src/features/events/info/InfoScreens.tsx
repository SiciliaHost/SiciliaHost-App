// Le pagine informative: testi legali, esperienze e «Diventa host». Tutti i testi vengono dal
// catalogo del sito: l'app non ne inventa.
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { spacing } from '@/theme';
import { AppText, Button, Card, Header, Screen } from '@/ui';

import { Section } from '../components/blocks';
import { SITE_URL } from '../detail/detailModel';
import { useOpenLink } from '../useOpenLink';
import { useT } from '../useT';

export type LegalKind = 'privacy' | 'terms' | 'cookie';
const LEGAL_ROUTE = { privacy: 'privacy', terms: 'terms', cookie: 'cookie' } as const;

interface LegalSection {
  heading: string;
  body: string;
}

const isSection = (value: unknown): value is LegalSection =>
  typeof value === 'object' && value !== null && typeof (value as LegalSection).heading === 'string' && typeof (value as LegalSection).body === 'string';

/** Privacy, termini e cookie: i testi legali del sito, parola per parola. */
export function LegalScreen({ testID, kind }: { testID: string; kind: LegalKind }) {
  const t = useT(`legal.${kind}`);
  const routes = useT('app.core.routes');
  // `raw`: il testo non passa dal formato dei messaggi, che leggerebbe le graffe e gli apostrofi.
  const raw = t.raw('sections');
  const sections = Array.isArray(raw) ? raw.filter(isSection) : [];

  return (
    <Screen testID={testID} scroll header={<Header title={routes(LEGAL_ROUTE[kind])} />}>
      <View style={styles.title}>
        <AppText variant="title" accessibilityRole="header">
          {t('title')}
        </AppText>
        <AppText variant="small" color="ombra70">
          {t('updated')}
        </AppText>
      </View>
      <AppText color="ombra70" selectable>
        {String(t.raw('intro'))}
      </AppText>
      {sections.map((section) => (
        <Section key={section.heading} title={section.heading} style={styles.section}>
          <AppText color="ombra70" selectable>
            {section.body}
          </AppText>
        </Section>
      ))}
    </Screen>
  );
}

/** «Esperienze»: come sul sito, per ora un annuncio. */
export function ExperiencesScreen() {
  const t = useT('esperienzePlaceholder');
  const routes = useT('app.core.routes');
  return (
    <Screen testID="route:esperienze" scroll header={<Header title={routes('experiences')} />}>
      <Card framed style={styles.center}>
        <AppText variant="title" align="center" accessibilityRole="header">
          {t('title')}
        </AppText>
        <AppText color="ombra70" align="center">
          {t('body')}
        </AppText>
      </Card>
    </Screen>
  );
}

/** «Diventa host»: solo informazioni. Nessuna registrazione nell'app, il passo si fa sul sito. */
export function BecomeHostScreen() {
  const t = useT('diventaHost');
  const a = useT('app.events.host');
  const routes = useT('app.core.routes');
  const { language } = useLanguage();
  const { open } = useOpenLink();

  const criteria = ['critSicily', 'critRatings', 'critHistory', 'critCin'] as const;
  const reasons = ['why1', 'why2', 'why3'] as const;

  return (
    <Screen testID="route:diventa-host" scroll header={<Header title={routes('becomeHost')} />}>
      <View style={styles.title}>
        <AppText variant="title" accessibilityRole="header">
          {t('title')}
        </AppText>
        <AppText color="ombra70">{t('subtitle')}</AppText>
      </View>

      {/* Niente pulsanti degli store: sul telefono non si nominano altre piattaforme. */}
      <Card framed>
        <AppText variant="headline" accessibilityRole="header">
          {t('appTitle')}
        </AppText>
        <AppText color="ombra70">{t('appSubtitle')}</AppText>
        <AppText variant="bodyStrong">{t('appComingSoonBadge')}</AppText>
      </Card>

      <Section title={t('criteriaTitle')}>
        <AppText color="ombra70">{t('criteriaSubtitle')}</AppText>
        <View style={styles.rows}>
          {criteria.map((key) => (
            <View key={key} style={styles.row}>
              <AppText variant="cardTitle">{t(`${key}Title`)}</AppText>
              <AppText color="ombra70">{t(`${key}Desc`)}</AppText>
            </View>
          ))}
        </View>
      </Section>

      <Section title={t('whyTitle')}>
        <View style={styles.rows}>
          {reasons.map((key) => (
            <View key={key} style={styles.row}>
              <AppText variant="cardTitle">{t(`${key}Title`)}</AppText>
              <AppText color="ombra70">{t(`${key}Desc`)}</AppText>
            </View>
          ))}
        </View>
      </Section>

      <Section title={t('ctaTitle')}>
        <AppText color="ombra70">{t('ctaSubtitle')}</AppText>
        <Button label={a('openSite')} onPress={() => open(`${SITE_URL}/${language}/diventa-host`)} />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { gap: spacing.xs },
  section: { marginTop: spacing.sm },
  center: { gap: spacing.md, paddingVertical: spacing.section },
  rows: { gap: spacing.lg },
  row: { gap: spacing.xs },
});
