// Un recapito: nome, numero, nota, e i pulsanti Chiama (con conferma), Mappe (dall'indirizzo scritto
// dalla fonte: nessuna coordinata inventata) e sito ufficiale. Il numero resta in Karla: il
// monospazio è solo per prezzi e date.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button, Card, Icon } from '@/ui';

import { SourceNote } from '../../components/SourceNote';
import { useGuideText } from '../../localized';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT } from '../../useT';
import type { Contact } from './data';

export function ContactCard({ contact, children, testID }: { contact: Contact; children?: ReactNode; testID?: string }) {
  const t = useGuideT('common');
  const l = useGuideText();
  const { call, openMap, openLink } = useGuideActions();
  const name = l(contact.name);
  return (
    <Card testID={testID ?? `contact:${contact.id}`} style={styles.card}>
      <View style={styles.head}>
        <AppText variant="cardTitle" accessibilityRole="header">
          {name}
        </AppText>
        {contact.number ? <AppText variant="bodyStrong">{contact.number}</AppText> : null}
        {contact.address ? (
          <AppText variant="small" color="ombra70">
            {contact.address}
          </AppText>
        ) : null}
      </View>
      {contact.note ? (
        <AppText variant="small" color="ombra70">
          {l(contact.note)}
        </AppText>
      ) : null}
      {children}
      <View style={styles.actions}>
        {contact.number ? <Button variant="secondary" label={`${t('call')} ${contact.number}`} icon={<Icon name="phone" size={20} />} onPress={() => call(contact.number!, name)} /> : null}
        {contact.address || contact.mapQuery ? <Button variant="secondary" label={t('map')} icon={<Icon name="pin" size={20} />} onPress={() => openMap({ name, address: contact.address ?? contact.mapQuery })} /> : null}
        {contact.url ? <Button variant="link" label={t('website')} onPress={() => openLink(contact.url!)} /> : null}
      </View>
      <SourceNote source={contact.source} verifiedAt={contact.verifiedAt} />
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md }, head: { gap: 2 }, actions: { gap: spacing.sm } });
