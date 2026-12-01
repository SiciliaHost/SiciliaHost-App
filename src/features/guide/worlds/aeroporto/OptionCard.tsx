// Una scheda del confronto: tempo, prezzo e frequenza in tre righe, poi i dettagli, i telefoni
// (con conferma) e i link ufficiali. Un valore che la fonte non dà si scrive «sul sito ufficiale».
import { StyleSheet, View } from 'react-native';
import { useFormatter } from 'use-intl';

import { SourceNote } from '../../components/SourceNote';
import { useGuideText } from '../../localized';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT } from '../../useT';
import { spacing } from '@/theme';
import { AppText, Button, Card, Icon } from '@/ui';

import type { AirportOption } from './data';

function Stat({ label, children, testID }: { label: string; children: React.ReactNode; testID?: string }) {
  return (
    <View style={styles.stat} testID={testID}>
      <AppText variant="caption" color="ombra45" style={styles.statLabel}>
        {label}
      </AppText>
      <View style={styles.statValue}>{children}</View>
    </View>
  );
}

export function OptionCard({ option }: { option: AirportOption }) {
  const a = useGuideT('worlds.aeroporto');
  const t = useGuideT('common');
  const l = useGuideText();
  const format = useFormatter();
  const { call, openLink } = useGuideActions();
  const official = a('officialSite');
  const money = (amount: number) => format.number(amount, { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 });

  return (
    <Card testID={`airport-option:${option.id}`} style={styles.card}>
      <View>
        <AppText variant="cardTitle" accessibilityRole="header">
          {l(option.title)}
        </AppText>
        <AppText variant="small" color="ombra70">
          {option.name}
        </AppText>
      </View>

      <View style={styles.stats}>
        <Stat label={a('time')}>
          <AppText variant="small" color={option.time ? 'ombra' : 'ombra70'}>
            {option.time ? l(option.time) : official}
          </AppText>
        </Stat>
        <Stat label={a('price')} testID={`airport-price:${option.id}`}>
          {option.price ? (
            <View style={styles.priceBox}>
              <AppText variant="price" accessibilityLabel={`${option.price.kind === 'from' ? a('priceFrom') + ' ' : ''}${money(option.price.amount)}`}>
                {`${option.price.kind === 'from' ? a('priceFrom') + ' ' : ''}${money(option.price.amount)}`}
              </AppText>
              <AppText variant="small" color="ombra70">
                {l(option.price.note)}
              </AppText>
            </View>
          ) : (
            <AppText variant="small" color="ombra70">
              {official}
            </AppText>
          )}
        </Stat>
        <Stat label={a('frequency')}>
          <AppText variant="small" color={option.frequency ? 'ombra' : 'ombra70'}>
            {option.frequency ? l(option.frequency) : official}
          </AppText>
        </Stat>
      </View>

      {option.details.map((detail, index) => (
        <AppText key={index} variant="small" color="ombra70">
          {l(detail)}
        </AppText>
      ))}

      <View style={styles.actions}>
        {(option.contacts ?? []).map((contact) => (
          <Button
            key={contact.number}
            variant="secondary"
            label={`${t('call')} ${contact.label}`}
            icon={<Icon name="phone" size={20} />}
            onPress={() => call(contact.number, contact.label)}
          />
        ))}
        {option.ticketsUrl ? <Button variant="secondary" label={a('tickets')} onPress={() => openLink(option.ticketsUrl!)} /> : null}
        <Button variant="link" label={t('website')} onPress={() => openLink(option.officialUrl)} />
      </View>
      <SourceNote source={option.source} verifiedAt={option.verifiedAt} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  stats: { gap: spacing.sm },
  stat: { flexDirection: 'row', gap: spacing.md },
  statLabel: { width: 84, paddingTop: 2 },
  statValue: { flex: 1 },
  priceBox: { gap: 2 },
  actions: { gap: spacing.sm },
});
