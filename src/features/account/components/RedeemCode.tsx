// «Aggiungi con codice»: chi ha prenotato su un'altra piattaforma inserisce il codice che gli ha
// mandato l'host e il soggiorno compare qui.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { redeemGuestHubCode } from '@/api';
import { spacing } from '@/theme';
import { AppText, Button, Input } from '@/ui';

import { redeemErrorKey } from '../stays';
import { useText } from '../useText';
import { withVerifiedToken } from '../verifiedToken';
import { Notice } from './parts';

export function RedeemCode({ onRedeemed }: { onRedeemed: () => void }) {
  const t = useText();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit() {
    if (busy || code.trim() === '') return;
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      await withVerifiedToken(() => redeemGuestHubCode(code.trim()));
      setCode('');
      setOpen(false);
      setDone(true);
      onRedeemed();
    } catch (caught) {
      setError(t(redeemErrorKey(caught)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <AppText variant="headline" accessibilityRole="header">
        {t('profile.redeemTitle')}
      </AppText>
      <AppText color="ombra70">{t('profile.redeemBody')}</AppText>
      {done ? <Notice tone="info" text={t('profile.redeemDone')} /> : null}
      {open ? (
        <View style={styles.form}>
          <Input
            label={t('profile.redeemCodeLabel')}
            value={code}
            onChangeText={(value) => {
              setCode(value);
              setError(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            error={error}
          />
          <Button label={t('profile.redeemSubmit')} onPress={() => void submit()} loading={busy} disabled={code.trim() === ''} />
          <Button
            variant="link"
            label={t('profile.deleteCancel')}
            disabled={busy}
            onPress={() => {
              setOpen(false);
              setCode('');
              setError(null);
            }}
          />
        </View>
      ) : (
        <Button variant="secondary" label={t('app.account.stays.addWithCode')} onPress={() => setOpen(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.md }, form: { gap: spacing.md } });
