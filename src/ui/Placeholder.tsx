// Schermata minima di una rotta non ancora costruita. Le aree della fase 2 sostituiscono il
// contenuto dei propri file in src/app (conservando testID="route:<file>"): quando non resta
// nessun segnaposto, questo file si cancella.
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';

import { spacing } from '@/theme';

import { Header } from './Header';
import { Logo } from './Logo';
import { Screen } from './Screen';
import { AppText } from './Text';

export interface PlaceholderProps {
  route: string;
  /** Chiave sotto `app.core`. */
  titleKey: string;
  tab?: boolean;
  logo?: boolean;
}

export function Placeholder({ route, titleKey, tab = false, logo = false }: PlaceholderProps) {
  const t = useTranslations('app.core' as never) as (key: string) => string;
  return (
    // Le schede principali non hanno intestazione: il titolo è la prima riga del contenuto.
    <Screen testID={`route:${route}`} header={tab ? undefined : <Header title={t(titleKey)} />}>
      {tab ? (
        <AppText variant="title" accessibilityRole="header">
          {t(titleKey)}
        </AppText>
      ) : null}
      <View style={styles.body}>
        {logo ? <Logo size={96} wordmark /> : null}
        <AppText color="ombra70" align="center">
          {t('placeholder')}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
});
