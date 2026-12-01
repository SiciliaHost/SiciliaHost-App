// «Assistenza»: il modulo per scrivere a SiciliaHost. Nome ed email si precompilano dall'account
// finché non si scrive qualcosa di proprio.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { sendSupportMessage } from '@/api';
import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import { spacing } from '@/theme';
import { AppText, Button, Card, Header, Input, Screen } from '@/ui';

import { TextLink } from '../components/blocks';
import { useOpenLink } from '../useOpenLink';
import { useT } from '../useT';
import { supportErrorKey, supportServerField, toSupportPayload, validateSupport, type SupportDraft, type SupportErrors, type SupportField } from './support';

const TESTID = 'route:assistenza';

export function SupportScreen() {
  const a = useT('app.events.support');
  const routes = useT('app.core.routes');
  const footer = useT('footer');
  const global = useT();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { open } = useOpenLink();

  // `null`: non toccato, vale il dato dell'account (che può arrivare dopo l'apertura).
  const [typed, setTyped] = useState<Partial<Record<SupportField, string>>>({});
  const [errors, setErrors] = useState<SupportErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const draft: SupportDraft = {
    name: typed.name ?? user?.displayName ?? '',
    email: typed.email ?? user?.email ?? '',
    message: typed.message ?? '',
  };
  const set = (field: SupportField, value: string) => {
    setTyped((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    if (busy) return;
    const found = validateSupport(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError(null);
      return;
    }
    setFormError(null);
    setBusy(true);
    const result = await sendSupportMessage(toSupportPayload(draft, language));
    setBusy(false);
    if (result.ok) {
      setSent(true);
      return;
    }
    const field = supportServerField(result.error);
    if (field) setErrors({ [field]: field });
    else setFormError(global(supportErrorKey(result.error)));
  };

  const email = footer('contactEmail');
  const direct = (
    <>
      <AppText variant="small" color="ombra70">
        {a('direct', { email })}
      </AppText>
      <TextLink label={a('writeEmail')} onPress={() => open(`mailto:${email}`)} />
    </>
  );

  if (sent) {
    return (
      <Screen testID={TESTID} scroll header={<Header title={a('title')} />}>
        <Card framed accessibilityRole="alert">
          <AppText variant="headline" accessibilityRole="header">
            {a('sentTitle')}
          </AppText>
          <AppText color="ombra70">{a('sentBody')}</AppText>
        </Card>
        <Button
          variant="secondary"
          label={a('another')}
          onPress={() => {
            setSent(false);
            setTyped((current) => ({ name: current.name, email: current.email }));
          }}
        />
      </Screen>
    );
  }

  const text = (field: SupportField) => (errors[field] ? a(`errors.${field}`) : null);

  return (
    <Screen testID={TESTID} scroll header={<Header title={routes('support')} />}>
      <AppText color="ombra70">{a('intro')}</AppText>
      <Input
        label={a('nameLabel')}
        value={draft.name}
        onChangeText={(value) => set('name', value)}
        error={text('name')}
        autoComplete="name"
        textContentType="name"
        maxLength={80}
        editable={!busy}
      />
      <Input
        label={a('emailLabel')}
        hint={a('emailHint')}
        value={draft.email}
        onChangeText={(value) => set('email', value)}
        error={text('email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        maxLength={200}
        editable={!busy}
      />
      <Input
        label={a('messageLabel')}
        hint={a('messageHint')}
        value={draft.message}
        onChangeText={(value) => set('message', value)}
        error={text('message')}
        multiline
        maxLength={2000}
        autoCapitalize="sentences"
        editable={!busy}
      />
      {formError ? (
        <AppText color="coralloFondo" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {formError}
        </AppText>
      ) : null}
      <Button label={a('submit')} loading={busy} onPress={() => void submit()} />
      <View style={styles.direct}>{direct}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  direct: { gap: spacing.xs, alignItems: 'flex-start' },
});
