// prenota/[id]: la richiesta di prenotazione, con la logica di BookingWidget del sito.
// Una colonna nell'ordine in cui l'ospite decide: casa, date e ospiti, quanto costa, chi chiede,
// navetta, consenso. L'invio resta fermo in basso, sopra la tastiera.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';

import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import type { BlockedNights, PropertyDetail } from '@/site/api';
import { FREE_CANCELLATION_DAYS } from '@/site/bookingPolicy';
import { todayInRome } from '@/site/stay';
import { colors, spacing } from '@/theme';
import { AppText, Button, EmptyState, ErrorState, Header, Input, LoadingState, Screen, useKeyboardVisible } from '@/ui';

import { ConsentField } from '../components/ConsentField';
import { HouseSummary } from '../components/HouseSummary';
import { Notice } from '../components/Notice';
import { PriceQuote } from '../components/PriceQuote';
import { ShuttleFields } from '../components/ShuttleFields';
import { StayFields } from '../components/StayFields';
import { announce, useT } from '../format';
import { useBookingProperty } from '../hooks/useBookingProperty';
import { useSubmitBooking } from '../hooks/useSubmitBooking';
import { buildBookingInput, hasErrors, validateDetails, type BookingValues } from '../logic/form';
import { clampGuests, firstParam, parseBookingParams, type BookingParams } from '../logic/params';
import { quoteStay } from '../logic/quote';
import { initialShuttleState, type ShuttleFormState } from '../logic/shuttle';
import { destinationAfterBooking } from '../logic/submit';
import { isCompleteRange, MAX_NIGHTS, stayProblem, type DateRange } from '../logic/stay';

export const BOOK_TEST_ID = 'route:prenota/[id]';

export function BookScreen() {
  const raw = useLocalSearchParams<{ id: string; checkIn?: string; checkOut?: string; guests?: string }>();
  const id = firstParam(raw.id);
  const routes = useT('app.core.routes');
  const router = useRouter();
  const gone = useT('app.booking.gone');
  const site = useT('depositPayment');
  const { state, retry, reloadAvailability } = useBookingProperty(id);
  // La casa può sparire anche al momento dell'invio.
  const [goneId, setGoneId] = useState<string | null>(null);
  const header = <Header title={routes('book')} />;
  const markGone = useCallback(() => setGoneId(id), [id]);

  if (state.status === 'ready' && goneId !== id) {
    return (
      <BookForm
        key={id}
        header={header}
        property={state.property}
        blocked={state.blocked}
        availabilityFailed={state.availabilityFailed}
        onReloadAvailability={reloadAvailability}
        onGone={markGone}
        initial={parseBookingParams(raw, todayInRome())}
      />
    );
  }

  return (
    <Screen testID={BOOK_TEST_ID} header={header} scroll>
      {state.status === 'loading' ? (
        <LoadingState rows={2} />
      ) : state.status === 'error' ? (
        <ErrorState error={state.error} onRetry={retry} />
      ) : (
        <EmptyState title={gone('title')} body={gone('body')} actionLabel={site('backToHome')} onAction={() => router.replace('/')} />
      )}
    </Screen>
  );
}

interface BookFormProps {
  header: ReactNode;
  property: PropertyDetail;
  blocked: BlockedNights[];
  availabilityFailed: boolean;
  onReloadAvailability: () => void;
  onGone: () => void;
  initial: BookingParams;
}

type Section = 'stay' | 'details' | 'shuttle';

function BookForm({ header, property, blocked, availabilityFailed, onReloadAvailability, onGone, initial }: BookFormProps) {
  const t = useT('bookingWidget');
  const a = useT('app.booking');
  const root = useT();
  const routes = useT('app.core.routes');
  const router = useRouter();
  const { language } = useLanguage();
  const { user } = useAuth();
  const today = todayInRome();

  const [range, setRange] = useState<DateRange>(initial.range);
  const [chosenGuests, setGuests] = useState(initial.guests);
  const [calendarChoice, setCalendarOpen] = useState<boolean | null>(null);
  // null = mai toccato: vale quello dell'account, appena si conosce.
  const [typedName, setName] = useState<string | null>(null);
  const [typedEmail, setEmail] = useState<string | null>(null);
  const [promo, setPromo] = useState('');
  const [promoToggled, setPromoToggled] = useState(false);
  const [shuttle, setShuttle] = useState<ShuttleFormState>(initialShuttleState);
  const [consent, setConsent] = useState(false);
  const [attempted, setAttempted] = useState(false);

  const scroll = useRef<ScrollViewInstance>(null);
  // Dove comincia ogni sezione: serve a portare l'ospite sul campo da correggere.
  const [offsets, setOffsets] = useState<Record<Section, number>>({ stay: 0, details: 0, shuttle: 0 });
  const measure = (section: Section) => (event: LayoutChangeEvent) => {
    const y = event.nativeEvent.layout.y;
    setOffsets((current) => (current[section] === y ? current : { ...current, [section]: y }));
  };
  const scrollTo = (section: Section) => scroll.current?.scrollTo({ y: Math.max(0, offsets[section] - spacing.md), animated: true });

  const { submitting, problem, submit, clearProblem } = useSubmitBooking((result, mounted) => {
    const destination = destinationAfterBooking(result);
    // Indietro non deve riportare al modulo compilato. Se l'ospite l'ha già lasciato, la
    // prenotazione esiste comunque: gli si aprono le istruzioni sopra dove si trova.
    if (mounted) router.replace(destination);
    else router.push(destination);
  });

  // Reazioni agli errori del server, una volta per errore (stato derivato, senza effetti).
  const [handled, setHandled] = useState(problem);
  if (problem !== handled) {
    setHandled(problem);
    if (problem?.target === 'dates') setCalendarOpen(true);
  }

  // Le date sono state prese nel frattempo: si rilegge il calendario per vederle barrate.
  const datesTaken = problem?.target === 'dates';
  useEffect(() => {
    if (datesTaken) onReloadAvailability();
  }, [datesTaken, problem, onReloadAvailability]);

  const guests = clampGuests(chosenGuests, property.maxGuests);
  const values: BookingValues = {
    range,
    guests,
    name: typedName ?? user?.displayName ?? '',
    email: typedEmail ?? user?.email ?? '',
    promo,
    shuttle,
    consent,
  };
  const ready = isCompleteRange(range);
  const datesProblem = stayProblem(range, blocked, today);
  const quote = datesProblem ? null : quoteStay(property, range, guests);
  const errors = attempted ? validateDetails(values) : { times: [] };
  const localErrors = attempted && hasErrors(errors);

  // Con l'invio fisso in basso l'ospite non vede il campo da correggere: lo si porta lì e si
  // annuncia a voce (su iOS le live region non esistono).
  const target = problem?.target;
  useEffect(() => {
    if (target === 'dates') scrollTo('stay');
    else if (target === 'promo') scrollTo('details');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo all'arrivo di un nuovo errore
  }, [problem]);
  const fieldMessages = [errors.name && a(`fields.${errors.name}`), errors.email && a(`fields.${errors.email}`), errors.times.length > 0 && a('fields.timeInvalid')]
    .filter(Boolean)
    .join(' ');
  useEffect(() => {
    announce(fieldMessages);
  }, [fieldMessages]);
  const unbookable = problem?.target === 'unbookable';
  const keyboard = useKeyboardVisible();
  // Il campo del codice si apre da sé se è lui a essere rifiutato.
  const promoOpen = promoToggled || promo !== '' || problem?.target === 'promo';
  const calendarOpen = calendarChoice ?? !ready;

  /** Ogni correzione toglie l'errore del server (tranne «non si prenota online»). */
  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      if (problem && !unbookable) clearProblem();
      set(value);
    };

  async function send() {
    const found = validateDetails(values);
    setAttempted(true);
    if (hasErrors(found)) {
      scrollTo(found.name || found.email ? 'details' : 'shuttle');
      return;
    }
    await submit(buildBookingInput(property.id, values, language));
  }

  // «Casa non trovata» all'invio: cambia lo stato di tutta la schermata, non solo del modulo.
  const isGone = problem?.target === 'gone';
  useEffect(() => {
    if (isGone) onGone();
  }, [isGone, onGone]);

  // Sotto l'invio: dov'è il problema, o il messaggio stesso se non riguarda un campo.
  const footerMessage = problem && problem.target !== 'dates' && problem.target !== 'promo' ? root(problem.messageKey) : null;
  const pointsAtField = localErrors || problem?.target === 'dates' || problem?.target === 'promo';

  const datesMessage = datesProblem
    ? datesProblem === 'taken'
      ? t('datesTaken')
      : a(`dates.${datesProblem}`, { nights: MAX_NIGHTS })
    : problem?.target === 'dates'
      ? root(problem.messageKey)
      : null;

  return (
    <Screen testID={BOOK_TEST_ID} header={header} flush contentStyle={styles.screen}>
      <ScrollView
        ref={scroll}
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <HouseSummary property={property} guests={guests} onDate={range.checkIn || today} />

        <View style={styles.section} onLayout={measure('stay')}>
          <AppText variant="headline" accessibilityRole="header">
            {t('stayLegend')}
          </AppText>
          {availabilityFailed ? (
            <View>
              <Notice tone="info" text={a('availability.failed')} />
              <Button variant="link" label={a('availability.reload')} onPress={onReloadAvailability} />
            </View>
          ) : null}
          <StayFields
            range={range}
            onRangeChange={edit(setRange)}
            calendarOpen={calendarOpen}
            onCalendarOpenChange={setCalendarOpen}
            blocked={blocked}
            today={today}
            guests={guests}
            maxGuests={property.maxGuests}
            onGuestsChange={edit(setGuests)}
          />
          {datesMessage ? <Notice text={datesMessage} /> : null}
          {quote ? (
            <>
              <PriceQuote quote={quote} />
              <AppText variant="small" color="ombra70">
                {t('previewNote')}
              </AppText>
            </>
          ) : null}
        </View>

        {/* Come sul sito, chi sei si chiede quando c'è un soggiorno da chiedere. Ciò che è
            stato scritto resta anche se le date si cambiano. */}
        {ready ? (
          <>
            <View style={styles.section} onLayout={measure('details')}>
              <AppText variant="headline" accessibilityRole="header">
                {t('detailsLegend')}
              </AppText>
              <Input
                label={t('namePlaceholder')}
                value={values.name}
                onChangeText={edit<string>(setName)}
                autoComplete="name"
                textContentType="name"
                autoCapitalize="words"
                error={errors.name ? a(`fields.${errors.name}`) : null}
              />
              <Input
                label={t('emailPlaceholder')}
                value={values.email}
                onChangeText={edit<string>(setEmail)}
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                autoCapitalize="none"
                autoCorrect={false}
                error={errors.email ? a(`fields.${errors.email}`) : null}
              />
              {promoOpen ? (
                <Input
                  label={t('promoPlaceholder')}
                  value={promo}
                  onChangeText={edit(setPromo)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  error={problem?.target === 'promo' ? root(problem.messageKey) : null}
                />
              ) : (
                <Button variant="link" label={t('promoToggle')} onPress={() => setPromoToggled(true)} style={styles.promoToggle} />
              )}
            </View>

            <View onLayout={measure('shuttle')}>
              <ShuttleFields state={shuttle} onChange={edit(setShuttle)} range={range} invalid={errors.times} />
            </View>

            <ConsentField checked={consent} onChange={edit(setConsent)} />
          </>
        ) : null}

        <AppText variant="small" color="ombra70">
          {t('depositNote', { days: FREE_CANCELLATION_DAYS })}
        </AppText>
      </ScrollView>

      <View style={styles.footer}>
        {footerMessage ? <Notice text={footerMessage} /> : null}
        {problem?.maybeSent && !keyboard ? (
          <AppText variant="small" color="ombra70">
            {a('submit.maybeSent')}
          </AppText>
        ) : null}
        {!footerMessage && pointsAtField ? (
          <AppText variant="small" color="coralloFondo" accessibilityLiveRegion="polite">
            {a('submit.fixFields')}
          </AppText>
        ) : null}
        {unbookable ? (
          <Button
            variant="secondary"
            label={routes('newConversation')}
            onPress={() => router.push({ pathname: '/messaggi/nuovo', params: { casa: property.id } })}
          />
        ) : ready ? (
          <>
            {!consent && !datesProblem && !keyboard ? (
              <AppText variant="small" color="ombra70" align="center">
                {a('submit.consentHint')}
              </AppText>
            ) : null}
            <Button
              label={submitting ? t('submitting') : t('submit')}
              loading={submitting}
              disabled={!consent || !!datesProblem}
              onPress={() => void send()}
            />
          </>
        ) : (
          <Button
            label={t('chooseDates')}
            onPress={() => {
              setCalendarOpen(true);
              scrollTo('stay');
            }}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 0, paddingTop: 0, paddingBottom: 0 },
  fill: { flex: 1 },
  content: { gap: spacing.section, paddingHorizontal: spacing.gutter, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  section: { gap: spacing.md },
  promoToggle: { alignSelf: 'flex-start' },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.ombra12,
    backgroundColor: colors.calce,
  },
});
