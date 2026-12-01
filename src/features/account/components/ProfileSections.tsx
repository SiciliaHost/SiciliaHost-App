// Le sezioni a tutta pagina del Profilo (si aprono nella stessa rotta, dal megamenu).
import type { User } from 'firebase/auth';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { updateMyProfile, type AppLanguage } from '@/api';
import { toApiError } from '@/api/errors';
import { accountAuth } from '@/api/firebase';
import { useAuth } from '@/auth';
import { APP_LANGUAGES, useLanguage } from '@/i18n';
import { spacing } from '@/theme';
import { AppText, Button } from '@/ui';

import { signOutGoogle } from '../providers';
import { useText } from '../useText';
import { DeleteAccountPanel } from './DeleteAccountPanel';
import { ListGroup, ListRow, Notice } from './parts';

/** Il nome di una lingua si scrive sempre nella lingua stessa. */
export const LANGUAGE_NAMES: Record<AppLanguage, string> = { it: 'Italiano', en: 'English', fr: 'Français', pl: 'Polski' };

export function AccountSection({ user, onDeleted, onSignedOut }: { user: User; onDeleted: () => void; onSignedOut: () => void }) {
  const { signOut, emailVerified } = useAuth();
  const t = useText();
  const [busy, setBusy] = useState(false);

  async function leave() {
    setBusy(true);
    try {
      await signOut();
      await signOutGoogle();
    } finally {
      setBusy(false);
      onSignedOut();
    }
  }

  return (
    <View style={styles.box}>
      <View style={styles.identity}>
        {user.displayName ? (
          <AppText variant="headline" accessibilityRole="header">
            {user.displayName}
          </AppText>
        ) : null}
        <AppText>{user.email}</AppText>
        <AppText variant="small" color={emailVerified ? 'verde' : 'soleScuro'}>
          {emailVerified ? t('profile.emailVerified') : t('profile.emailNotVerified')}
        </AppText>
      </View>
      <Button variant="secondary" label={t('profile.signOut')} loading={busy} onPress={() => void leave()} />
      <DeleteAccountPanel user={user} onDeleted={onDeleted} />
    </View>
  );
}

export function LanguageSection() {
  const { language, setLanguage } = useLanguage();
  const { user } = useAuth();
  const t = useText();
  const [error, setError] = useState<string | null>(null);

  async function choose(next: AppLanguage) {
    if (next === language) return;
    setError(null);
    try {
      await setLanguage(next);
    } catch (caught) {
      setError(t(`app.core.errors.${toApiError(caught).key}`));
      return;
    }
    // Le email di Firebase (verifica, nuova password) partono nella nuova lingua.
    accountAuth().languageCode = next;
    if (user) {
      try {
        await updateMyProfile(next);
      } catch (caught) {
        // La lingua vale comunque su questo telefono; solo il salvataggio sull'account è fallito.
        setError(t(`app.core.errors.${toApiError(caught).key}`));
      }
    }
  }

  return (
    <View style={styles.box}>
      <ListGroup radios label={t('nav.languageSheetTitle')}>
        {APP_LANGUAGES.map((code) => (
          <ListRow key={code} title={LANGUAGE_NAMES[code]} selected={code === language} onPress={() => void choose(code)} />
        ))}
      </ListGroup>
      <Notice text={error} />
    </View>
  );
}

export function InfoSection() {
  const router = useRouter();
  const t = useText();
  return (
    <ListGroup>
      <ListRow icon="help" title={t('app.core.routes.support')} onPress={() => router.push('/assistenza')} />
      <ListRow icon="shield" title={t('app.core.routes.privacy')} onPress={() => router.push('/privacy')} />
      <ListRow icon="rules" title={t('app.core.routes.terms')} onPress={() => router.push('/termini')} />
      <ListRow icon="info" title={t('app.core.routes.cookie')} onPress={() => router.push('/cookie')} />
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.lg },
  identity: { gap: spacing.xs },
});
