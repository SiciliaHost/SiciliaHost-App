// «Proponi un evento»: il modulo del sito, senza la locandina (non c'è un selettore di immagini
// nell'app) e con data e ora in cifre. Il corallo è «Invia evento».
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentProps, type ComponentRef } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';

import { submitEventProposal } from '@/api';
import { EVENT_GENRES } from '@/site/types';
import { colors, spacing, touch } from '@/theme';
import { AppText, Button, Card, Header, Input, Screen } from '@/ui';

import { Chip } from '../components/Chip';
import { TextLink } from '../components/blocks';
import { useT } from '../useT';
import {
  EMPTY_PROPOSAL,
  maskDate,
  maskTime,
  MAX_GENRES,
  proposalErrorKey,
  proposalServerField,
  toggleGenre,
  toProposalPayload,
  validateProposal,
  type ProposalDraft,
  type ProposalErrors,
  type ProposalField,
} from './proposal';

const TESTID = 'route:eventi/proponi';

export function ProposeEventScreen() {
  const router = useRouter();
  const routes = useT('app.core.routes');
  const form = useT('submitEvent');
  const events = useT('events');
  const a = useT('app.events.propose');
  const footer = useT('footer');
  const global = useT();

  const [draft, setDraft] = useState<ProposalDraft>(EMPTY_PROPOSAL);
  const [errors, setErrors] = useState<ProposalErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const refs = useRef<Partial<Record<ProposalField, ComponentRef<typeof TextInput> | null>>>({});

  const set = <K extends ProposalField>(field: K, value: ProposalDraft[K]) => {
    setDraft((current) => ({ ...current, [field]: value }));
    // Chi corregge un campo non deve vedere ancora l'errore di prima.
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const errorText = (field: ProposalField): string | null => {
    const code = errors[field];
    if (!code) return null;
    if (code === 'consent') return a('consentError');
    if (field === 'startTime') return a('startError');
    return form(`errors.${code}`);
  };

  const submit = async () => {
    if (busy) return;
    const found = validateProposal(draft, new Date());
    setErrors(found);
    const first = (Object.keys(found) as ProposalField[])[0];
    if (first) {
      setFormError(a('fixErrors'));
      refs.current[first]?.focus();
      return;
    }
    setFormError(null);
    setBusy(true);
    const result = await submitEventProposal(toProposalPayload(draft));
    setBusy(false);
    if (result.ok) {
      setSent(true);
      return;
    }
    const field = proposalServerField(result.error);
    if (field) setErrors({ [field]: result.error });
    setFormError(global(proposalErrorKey(result.error)));
  };

  if (sent) {
    return (
      <Screen testID={TESTID} scroll header={<Header title={routes('proposeEvent')} />}>
        <Card framed accessibilityRole="alert">
          <AppText variant="headline" accessibilityRole="header">
            {form('thanksTitle')}
          </AppText>
          <AppText color="ombra70">{form('thanksBody')}</AppText>
        </Card>
        <Button label={form('backToEvents')} onPress={() => router.replace('/eventi')} />
      </Screen>
    );
  }

  const field = (name: ProposalField, props: Partial<ComponentProps<typeof Input>> & { label: string }) => (
    <Input
      ref={(node) => {
        refs.current[name] = node;
      }}
      value={draft[name] as string}
      onChangeText={(text) => set(name, text as never)}
      error={errorText(name)}
      editable={!busy}
      {...props}
    />
  );

  return (
    <Screen testID={TESTID} scroll header={<Header title={routes('proposeEvent')} />}>
      <AppText color="ombra70">{form('pageIntro')}</AppText>

      {field('title', { label: form('titleLabel'), maxLength: 120, autoCapitalize: 'sentences' })}
      {field('description', {
        label: form('descriptionLabel'),
        hint: form('descriptionHint'),
        multiline: true,
        maxLength: 2000,
        autoCapitalize: 'sentences',
      })}

      <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={form('genresLabel')}>
        <AppText variant="caption">{form('genresLabel')}</AppText>
        <View style={styles.chips}>
          {EVENT_GENRES.map((genre) => {
            const on = draft.genres.includes(genre);
            return (
              <Chip
                key={genre}
                role="checkbox"
                label={events(`genres.${genre}`)}
                selected={on}
                disabled={!on && draft.genres.length >= MAX_GENRES}
                onPress={() => set('genres', toggleGenre(draft.genres, genre))}
              />
            );
          })}
        </View>
        {errors.genres ? (
          <AppText variant="small" color="coralloFondo" accessibilityRole="alert">
            {form('errors.genres')}
          </AppText>
        ) : (
          <AppText variant="small" color="ombra45">
            {form('genresHint')}
          </AppText>
        )}
      </View>

      {field('venueName', { label: form('venueLabel'), maxLength: 120 })}
      {field('address', { label: form('addressLabel'), maxLength: 200, autoComplete: 'street-address' })}
      {field('date', {
        label: form('dateLabel'),
        hint: a('dateHint'),
        placeholder: a('datePlaceholder'),
        keyboardType: 'number-pad',
        maxLength: 10,
        onChangeText: (text) => set('date', maskDate(text)),
      })}
      <View style={styles.times}>
        {field('startTime', {
          label: form('startLabel'),
          placeholder: a('timePlaceholder'),
          keyboardType: 'number-pad',
          maxLength: 5,
          containerStyle: styles.time,
          onChangeText: (text) => set('startTime', maskTime(text)),
        })}
        {field('endTime', {
          label: form('endLabel'),
          hint: form('endHint'),
          placeholder: a('timePlaceholder'),
          keyboardType: 'number-pad',
          maxLength: 5,
          containerStyle: styles.time,
          onChangeText: (text) => set('endTime', maskTime(text)),
        })}
      </View>
      {field('ticketUrl', { label: form('ticketLabel'), keyboardType: 'url', autoCapitalize: 'none', autoCorrect: false, placeholder: 'https://', maxLength: 500 })}
      {field('priceInfo', { label: form('priceLabel'), hint: form('priceHint'), maxLength: 80 })}

      <AppText variant="small" color="ombra70">
        {a('posterNote', { email: footer('contactEmail') })}
      </AppText>

      {field('organizerName', { label: form('organizerLabel'), maxLength: 100, autoComplete: 'name' })}
      {field('email', {
        label: form('emailLabel'),
        hint: form('emailHint'),
        keyboardType: 'email-address',
        autoCapitalize: 'none',
        autoCorrect: false,
        autoComplete: 'email',
        maxLength: 120,
      })}

      <View style={styles.group}>
        <View style={styles.consent}>
          <Switch
            value={draft.consent}
            onValueChange={(value) => set('consent', value)}
            disabled={busy}
            accessibilityLabel={`${form('consentPrefix')}${form('consentPrivacyLink')}${form('consentSuffix')}`}
            trackColor={{ true: colors.ombra, false: colors.ombra25 }}
          />
          <AppText style={styles.consentText}>{`${form('consentPrefix')}${form('consentPrivacyLink')}${form('consentSuffix')}`}</AppText>
        </View>
        <TextLink label={a('readPrivacy')} onPress={() => router.push('/privacy')} />
        {errors.consent ? (
          <AppText variant="small" color="coralloFondo" accessibilityRole="alert">
            {a('consentError')}
          </AppText>
        ) : null}
      </View>

      {formError ? (
        <AppText color="coralloFondo" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {formError}
        </AppText>
      ) : null}
      <Button label={busy ? form('submitting') : form('submit')} loading={busy} onPress={() => void submit()} />
      <AppText variant="small" color="ombra45">
        {form('reviewNote')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  time: { flexGrow: 1, flexBasis: 140 },
  consent: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.min },
  consentText: { flex: 1 },
});
