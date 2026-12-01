// Cosa vede chi non ha fatto l'accesso: perché accedere e come. Nessun reindirizzamento forzato.
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button } from '@/ui';

import { useText } from '../useText';

export function SignInInvite({ title, body }: { title?: string; body: string }) {
  const router = useRouter();
  const t = useText();
  return (
    <View style={styles.box}>
      {title ? (
        <AppText variant="headline" accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      <AppText color="ombra70">{body}</AppText>
      <Button label={t('auth.loginSubmit')} onPress={() => router.push('/accedi')} />
      <Button variant="link" label={`${t('auth.loginNoAccount')} ${t('auth.loginRegisterLink')}`} onPress={() => router.push('/registrati')} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.md } });
