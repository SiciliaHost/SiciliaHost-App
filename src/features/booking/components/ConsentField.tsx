// Il consenso a privacy e condizioni. I due link stanno sotto la casella, con il loro bersaglio:
// un link dentro la casella la spunterebbe per sbaglio.
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing, touch } from '@/theme';
import { AppText } from '@/ui';

import { useT } from '../format';
import { CheckRow } from './CheckRow';

/** «Accetto l'» + «informativa privacy»: dopo l'apostrofo non va lo spazio. */
export const joinPhrase = (parts: string[]) =>
  parts.reduce((text, part) => (!text ? part : /['’]$/.test(text) ? `${text}${part}` : `${text} ${part}`), '');

export function ConsentField({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const t = useT('bookingWidget');
  const router = useRouter();
  const label = joinPhrase([t('consentPrefix'), t('consentPrivacyLink'), t('consentMiddle'), t('consentTermsLink')]);
  const link = (text: string, route: '/privacy' | '/termini') => (
    <Pressable accessibilityRole="link" accessibilityLabel={text} onPress={() => router.push(route)} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <AppText variant="small" style={styles.linkText}>
        {text}
      </AppText>
    </Pressable>
  );
  return (
    <View>
      <CheckRow label={label} checked={checked} onChange={onChange} />
      <View style={styles.links}>
        {link(t('consentPrivacyLink'), '/privacy')}
        {link(t('consentTermsLink'), '/termini')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Allineati al testo della casella (24 di casella più lo spazio).
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, paddingLeft: 24 + spacing.md },
  link: { minHeight: touch.min, justifyContent: 'center' },
  linkText: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
  pressed: { opacity: 0.6 },
});
