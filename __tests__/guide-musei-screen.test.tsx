// Schermata «Musei e monumenti»: stato adesso, filtri, domenica gratuita, orari della settimana, lingue.
import { render, screen, userEvent, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { MuseiScreen } from '@/features/guide/worlds/musei';
import { I18nProvider } from '@/i18n';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.setTimeout(30_000);
// Il foglio (Modal) aspetta le misure native dell'area sicura: nei test si usa quella finta della libreria.
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const wrap = (ui: ReactNode, language = 'it') => <I18nProvider deviceTags={[language]}>{ui}</I18nProvider>;
// Martedì 1 dicembre 2026, mezzogiorno a Roma; sabato 5 sera; domenica 6 (prima del mese).
const TUESDAY = new Date('2026-12-01T12:00:00+01:00');
const TUESDAY_LATE = new Date('2026-12-01T17:30:00+01:00');
const FIRST_SUNDAY = new Date('2026-12-06T10:00:00+01:00');
const NEW_YEAR = new Date('2026-12-25T10:00:00+01:00');

const statusOf = (id: string) => within(screen.getByTestId(`museum:${id}-status`));

describe('schermata Musei e monumenti', () => {
  it('mantiene il testID di rotta e mostra tutti i luoghi, con stato adesso', async () => {
    await render(wrap(<MuseiScreen now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/musei')).toBeOnTheScreen();
    expect(screen.getByTestId('museums-count')).toHaveTextContent('19 luoghi');
    expect(statusOf('teatro-massimo').getByText('Aperto fino alle 18:00 · ultimo ingresso 17:20')).toBeOnTheScreen();
    expect(statusOf('quattro-canti').getByText('Sempre visitabile')).toBeOnTheScreen();
    // Palazzo dei Normanni: la fascia è l'ultimo ingresso.
    expect(statusOf('palazzo-normanni').getByText('Ultimo ingresso alle 16:30')).toBeOnTheScreen();
  });

  it('dopo l’ultimo ingresso non dice «aperto»; il lunedì dice quando riapre', async () => {
    await render(wrap(<MuseiScreen now={TUESDAY_LATE} />));
    expect(statusOf('teatro-massimo').getByText('Ultimo ingresso passato · chiude alle 18:00')).toBeOnTheScreen();
    expect(statusOf('palazzo-normanni').getByText(/^Chiuso · riapre domani alle 08:30$/)).toBeOnTheScreen();
  });

  it('i filtri: UNESCO mostra solo gli otto componenti; «Aperti ora» toglie i chiusi; si può azzerare', async () => {
    await render(wrap(<MuseiScreen now={TUESDAY_LATE} />));
    await userEvent.press(screen.getByTestId('museums-filters'));
    await userEvent.press(screen.getByTestId('museums-filter:unesco'));
    expect(screen.getByTestId('museums-count')).toHaveTextContent('8 luoghi');
    expect(screen.getByTestId('museums-unesco-note')).toBeOnTheScreen();
    expect(screen.queryByTestId('museum:cuba')).toBeNull();
    await userEvent.press(screen.getByTestId('museums-open-now'));
    // Alle 17:30 di martedì: il Ponte (sempre) e la Zisa (fino alle 18:30) sì, la Cattedrale (area libera 7–19) è tra le chiese.
    expect(screen.getByTestId('museum:ponte-ammiraglio')).toBeOnTheScreen();
    expect(screen.getByTestId('museum:zisa')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('museums-filter:church'));
    await userEvent.press(screen.getByTestId('museums-open-now'));
    expect(screen.getByTestId('museums-count')).toHaveTextContent('6 luoghi');
  });

  it('i filtri stanno nel foglio: pillole, rimozione di una e «Azzera»', async () => {
    await render(wrap(<MuseiScreen now={TUESDAY_LATE} />));
    expect(screen.queryByTestId('museums-filter')).toBeNull();
    expect(screen.queryByTestId('museums-open-now')).toBeNull();
    await userEvent.press(screen.getByRole('button', { name: 'Filtri' }));
    const sheet = within(screen.getByTestId('museums-sheet'));
    await userEvent.press(sheet.getByTestId('museums-filter:church'));
    await userEvent.press(sheet.getByTestId('museums-open-now'));
    await userEvent.press(sheet.getByRole('button', { name: /^Mostra \d+ luogh?/ }));
    expect(screen.queryByTestId('museums-sheet')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filtri (2)' })).toBeOnTheScreen();

    await userEvent.press(screen.getByRole('button', { name: 'Togli il filtro Aperti ora' }));
    expect(screen.getByTestId('museums-count')).toHaveTextContent('6 luoghi');
    expect(screen.getByRole('button', { name: 'Filtri (1)' })).toBeOnTheScreen();

    await userEvent.press(within(screen.getByTestId('museums-active-filters')).getByRole('button', { name: 'Azzera' }));
    expect(screen.getByTestId('museums-count')).toHaveTextContent('19 luoghi');
    expect(screen.queryByTestId('museums-active-filters')).toBeNull();
  });

  it('prima domenica del mese: avviso in cima e «gratuito oggi» solo dove la fonte lo dice', async () => {
    await render(wrap(<MuseiScreen now={FIRST_SUNDAY} />));
    expect(screen.getByText('Oggi è la prima domenica del mese')).toBeOnTheScreen();
    expect(screen.getByTestId('museum:salinas-free')).toBeOnTheScreen();
    expect(screen.getByTestId('museum:zisa-free')).toHaveTextContent('Gratuito oggi, con prenotazione');
    expect(screen.queryByTestId('museum:teatro-massimo-free')).toBeNull();
    expect(screen.queryByTestId('museum:palazzo-normanni-free')).toBeNull();
  });

  it('un giorno normale dà la prossima domenica gratuita', async () => {
    await render(wrap(<MuseiScreen now={TUESDAY} />));
    expect(screen.getByTestId('museums-free-sunday-next')).toHaveTextContent(/Prossima: domenica 6 dicembre./);
    expect(screen.queryByTestId('museum:salinas-free')).toBeNull();
  });

  it('Natale: gli orari sono «da verificare», non aperto né chiuso', async () => {
    await render(wrap(<MuseiScreen now={NEW_YEAR} />));
    expect(statusOf('abatellis').getByText(/Giorno di festa/)).toBeOnTheScreen();
  });

  it('gli orari della settimana si aprono e si chiudono', async () => {
    await render(wrap(<MuseiScreen now={TUESDAY} />));
    expect(screen.queryByTestId('museum:abatellis-week')).toBeNull();
    await userEvent.press(screen.getByTestId('museum:abatellis-week-toggle'));
    expect(screen.getByTestId('museum:abatellis-week')).toHaveTextContent(/lunedì.*chiuso/);
    await userEvent.press(screen.getByTestId('museum:abatellis-week-toggle'));
    expect(screen.queryByTestId('museum:abatellis-week')).toBeNull();
  });

  it('il giro a piedi ha le tappe in ordine e cambia con il secondo giro', async () => {
    await render(wrap(<MuseiScreen now={TUESDAY} />));
    expect(screen.getByTestId('museums-itinerary-stop:palazzo-normanni')).toBeOnTheScreen();
    expect(screen.getByTestId('museums-itinerary-total')).toHaveTextContent(/in linea d'aria/);
    await userEvent.press(screen.getByTestId('museums-itinerary-chips:kalsa'));
    expect(screen.getByTestId('museums-itinerary-stop:orto-botanico')).toBeOnTheScreen();
    expect(screen.queryByTestId('museums-itinerary-stop:palazzo-normanni')).toBeNull();
  });

  it.each([
    ['en', 'Open now', 'Last entry at 16:30'],
    ['fr', 'Ouverts maintenant', 'Dernière entrée à 16:30'],
    ['pl', 'Otwarte teraz', 'Ostatnie wejście o 16:30'],
  ] as const)('%s: testi tradotti', async (language, openNow, lastEntry) => {
    await render(wrap(<MuseiScreen now={TUESDAY} />, language));
    await userEvent.press(screen.getByTestId('museums-filters'));
    expect(screen.getByRole('switch', { name: openNow })).toBeOnTheScreen();
    expect(statusOf('palazzo-normanni').getByText(lastEntry)).toBeOnTheScreen();
  });
});
