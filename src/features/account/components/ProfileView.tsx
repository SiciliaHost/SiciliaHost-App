// (tabs)/profilo — megamenu come le Impostazioni dell'app host: in cima chi sei, poi un riquadro
// per categoria con l'anteprima; il riquadro apre la sezione a tutta pagina e Indietro torna al
// menu. Le sezioni sono stato di questa rotta (nessuna rotta nuova).
import { useNavigation, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getMessagingStatus } from '@/api';
import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import { spacing } from '@/theme';
import { AppText, Hub, Skeleton, type HubSection } from '@/ui';

import { PROFILE_SECTIONS, profilePreview, profileSectionVisible, type ProfileSectionId } from '../profileMenu';
import { useRemote } from '../useRemote';
import { useText } from '../useText';
import { withVerifiedToken } from '../verifiedToken';
import { MessagesInbox } from './MessagesInbox';
import { InfoSection, LANGUAGE_NAMES, LanguageSection, AccountSection } from './ProfileSections';
import { SignInInvite } from './SignInInvite';
import { VerifyEmailNotice } from './VerifyEmailNotice';

function ProfileHeader({ deleted }: { deleted: boolean }) {
  const { user, loading, emailVerified } = useAuth();
  const t = useText();
  if (loading) return <Skeleton width="60%" height={28} />;
  if (!user) {
    return (
      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header">
          {t('app.account.profile.title')}
        </AppText>
        {deleted ? <AppText color="ombra70">{t('app.account.profile.accountDeleted')}</AppText> : null}
        <SignInInvite body={t('app.account.invite.profileBody')} />
      </View>
    );
  }
  return (
    <View style={styles.header}>
      <View style={styles.identity}>
        <AppText variant="title" accessibilityRole="header" numberOfLines={2}>
          {user.displayName || user.email}
        </AppText>
        {user.displayName ? (
          <AppText color="ombra70" numberOfLines={1}>
            {user.email}
          </AppText>
        ) : null}
      </View>
      {emailVerified ? null : <VerifyEmailNotice />}
    </View>
  );
}

export function ProfileView({ testID }: { testID: string }) {
  const { user, emailVerified } = useAuth();
  const { language } = useLanguage();
  const router = useRouter();
  const navigation = useNavigation();
  const t = useText();
  const [open, setOpen] = useState<ProfileSectionId | null>(null);
  const [deleted, setDeleted] = useState(false);

  // Quante conversazioni hanno risposte da leggere: si rilegge a ogni ritorno sulla scheda.
  const unread = useRemote(
    async () => (await withVerifiedToken(getMessagingStatus)).guest.unread,
    user && emailVerified ? user.uid : null
  );
  const unreadCount = unread.data ?? 0;

  useEffect(() => {
    navigation.setOptions({ tabBarBadge: unreadCount > 0 ? unreadCount : undefined });
  }, [navigation, unreadCount]);

  const state = {
    signedIn: !!user,
    verified: emailVerified,
    email: user?.email ?? null,
    languageName: LANGUAGE_NAMES[language],
    unread: unreadCount,
  };

  const titles: Record<ProfileSectionId, string> = {
    stays: t('app.account.stays.title'),
    account: t('profile.accountTitle'),
    language: t('profile.languageRow'),
    messages: t('messages.title'),
    info: t('app.account.profile.info'),
    host: t('app.account.profile.becomeHost'),
  };
  const icons = { stays: 'stays', account: 'profile', language: 'globe', messages: 'messages', info: 'help', host: 'home' } as const;

  const sections: HubSection<ProfileSectionId>[] = PROFILE_SECTIONS.map((id) => ({
    key: id,
    title: titles[id],
    icon: icons[id],
    preview: profilePreview(id, state, t),
    visible: profileSectionVisible(id, !!user),
    content: () => {
      switch (id) {
        case 'account':
          return user ? (
            <AccountSection
              user={user}
              onSignedOut={() => setOpen(null)}
              onDeleted={() => {
                setOpen(null);
                setDeleted(true);
              }}
            />
          ) : null;
        case 'language':
          return <LanguageSection />;
        case 'messages':
          return <MessagesInbox onLoaded={() => void unread.reload()} />;
        case 'info':
          return <InfoSection />;
        // «I miei soggiorni» e «Diventa host» sono rotte: il riquadro apre quelle, non una sezione.
        case 'stays':
        case 'host':
          return null;
      }
    },
  }));

  return (
    <Hub<ProfileSectionId>
      testID={testID}
      sections={sections}
      header={<ProfileHeader deleted={deleted} />}
      // Uscito l'utente, una sezione che richiede l'account non resta aperta in memoria.
      open={user || open === 'language' || open === 'info' ? open : null}
      onOpenChange={(key) => {
        // «Diventa host» è una rotta dell'area D e «I miei soggiorni» ha la sua: il riquadro apre quelle.
        if (key === 'host') router.push('/diventa-host');
        else if (key === 'stays') router.push('/miei-soggiorni');
        else {
          setOpen(key);
          if (key === null) void unread.reload();
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md },
  identity: { gap: spacing.xs },
});
