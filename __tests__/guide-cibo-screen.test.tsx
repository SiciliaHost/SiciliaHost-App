// Schermata «Cibo di strada e mercati»: mercati con «aperto ora» solo dove c'è un orario, percorso, piatti.
import { render, screen, userEvent, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { CiboScreen } from '@/features/guide/worlds/cibo';
import { DISHES } from '@/features/guide/worlds/cibo/data';
import { I18nProvider } from '@/i18n';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.setTimeout(30_000);
// Il foglio (Modal) aspetta le misure native dell'area sicura: nei test si usa quella finta della libreria.
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const wrap = (ui: ReactNode, language = 'it') => <I18nProvider deviceTags={[language]}>{ui}</I18nProvider>;
const TUESDAY = new Date('2026-12-01T12:00:00+01:00');
const TUESDAY_NIGHT = new Date('2026-12-01T21:00:00+01:00');
const SUNDAY_AFTERNOON = new Date('2026-12-06T15:00:00+01:00');
const AFTER_SANTA_LUCIA = new Date('2026-12-14T12:00:00+01:00');

const statusOf = (id: string) => within(screen.getByTestId(`market:${id}-status`));

describe('schermata Cibo di strada e mercati', () => {
  it('mantiene il testID di rotta, ha i quattro mercati e la mappa', async () => {
    await render(wrap(<CiboScreen now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/cibo')).toBeOnTheScreen();
    for (const id of ['ballaro', 'vucciria', 'capo', 'borgo-vecchio']) expect(screen.getByTestId(`market:${id}`)).toBeOnTheScreen();
  });

  it('solo Ballarò dice «Aperto fino alle 20:00»; gli altri «di solito animato»', async () => {
    await render(wrap(<CiboScreen now={TUESDAY} />));
    expect(statusOf('ballaro').getByText('Aperto fino alle 20:00')).toBeOnTheScreen();
    expect(statusOf('vucciria').getByText('Di solito animato mattina e pomeriggio')).toBeOnTheScreen();
    expect(statusOf('capo').getByText('Di solito animato mattina e pomeriggio')).toBeOnTheScreen();
    expect(statusOf('borgo-vecchio').getByText('Di solito animato la mattina')).toBeOnTheScreen();
    // Nessun mercato non ufficiale dice mai «Aperto».
    for (const id of ['vucciria', 'capo', 'borgo-vecchio']) expect(screen.getByTestId(`market:${id}-status`)).not.toHaveTextContent(/^Aperto/);
  });

  it('di sera Ballarò è chiuso e dice quando riapre; la domenica è «di solito la mattina»', async () => {
    await render(wrap(<CiboScreen now={TUESDAY_NIGHT} />));
    expect(statusOf('ballaro').getByText('Chiuso · riapre domani alle 07:30')).toBeOnTheScreen();
    await screen.unmount();
    await render(wrap(<CiboScreen now={SUNDAY_AFTERNOON} />));
    expect(statusOf('ballaro').getByText('Di solito animato la mattina')).toBeOnTheScreen();
  });

  it('a Natale Ballarò dice che gli orari possono cambiare', async () => {
    await render(wrap(<CiboScreen now={new Date('2026-12-25T11:00:00+01:00')} />));
    expect(statusOf('ballaro').getByText('Giorno di festa: gli orari possono cambiare')).toBeOnTheScreen();
  });

  it('i mercati non ufficiali avvertono che gli orari non sono ufficiali', async () => {
    await render(wrap(<CiboScreen now={TUESDAY} />));
    expect(screen.getAllByText('Orari non ufficiali: sul posto possono cambiare.')).toHaveLength(3);
  });

  it('Santa Lucia: avviso fino al 13 dicembre, non dopo', async () => {
    await render(wrap(<CiboScreen now={TUESDAY} />));
    expect(screen.getByTestId('food-santa-lucia')).toHaveTextContent(/Tra 12 giorni/);
    await screen.unmount();
    await render(wrap(<CiboScreen now={AFTER_SANTA_LUCIA} />));
    expect(screen.queryByTestId('food-santa-lucia')).toBeNull();
  });

  it('il percorso ha tre tappe in ordine e distanza in linea d’aria', async () => {
    await render(wrap(<CiboScreen now={TUESDAY} />));
    for (const id of ['capo', 'vucciria', 'ballaro']) expect(screen.getByTestId(`food-walk-stop:${id}`)).toBeOnTheScreen();
    expect(within(screen.getByTestId('food-walk')).getByText(/in linea d'aria/)).toBeOnTheScreen();
  });

  it('i piatti: avvertenze dalle fonti, filtro per dolci, nessuna promessa «senza glutine»', async () => {
    await render(wrap(<CiboScreen now={TUESDAY} />));
    for (const dish of DISHES) expect(screen.getByTestId(`dish:${dish.id}`)).toBeOnTheScreen();
    expect(within(screen.getByTestId('dish:pani-ca-meusa-warnings')).getByText('Frattaglie')).toBeOnTheScreen();
    expect(within(screen.getByTestId('dish:panelle-variants')).getByText('Glutine')).toBeOnTheScreen();
    expect(screen.getByTestId('dish:pani-ca-meusa')).not.toHaveTextContent(/Prodotto agroalimentare tradizionale/);
    expect(screen.getByTestId('dish:sfincione-pat')).toHaveTextContent('Prodotto agroalimentare tradizionale (PAT)');
    expect(screen.getByTestId('food-disclaimer')).toHaveTextContent(/chiedi sempre gli ingredienti/);

    await userEvent.press(screen.getByTestId('food-filters'));
    await userEvent.press(screen.getByTestId('food-filter:sweet'));
    for (const dish of DISHES) expect(Boolean(screen.queryByTestId(`dish:${dish.id}`))).toBe(dish.kind === 'sweet');
    expect(screen.getByTestId('dish:granita-pat')).toHaveTextContent(/limone, di mandorla e di gelsi neri/);
    expect(screen.queryByText(/senza glutine|vegano/i)).toBeNull();
  });

  it('il tipo di piatto si sceglie nel foglio: pillola, conteggio, rimozione e «Azzera»', async () => {
    await render(wrap(<CiboScreen now={TUESDAY} />));
    const count = (n: number) => expect(screen.getByTestId('food-count')).toHaveTextContent(`${n} piatti`);
    const sweets = DISHES.filter((dish) => dish.kind === 'sweet').length;
    expect(screen.queryByTestId('food-filter')).toBeNull();
    count(DISHES.length);

    await userEvent.press(screen.getByRole('button', { name: 'Filtri' }));
    await userEvent.press(screen.getByTestId('food-filter:sweet'));
    await userEvent.press(within(screen.getByTestId('food-sheet')).getByRole('button', { name: `Mostra ${sweets} piatti` }));
    expect(screen.queryByTestId('food-sheet')).toBeNull();
    count(sweets);
    await userEvent.press(screen.getByRole('button', { name: 'Togli il filtro Dolci' }));
    count(DISHES.length);

    await userEvent.press(screen.getByTestId('food-filters'));
    await userEvent.press(screen.getByTestId('food-filter:street'));
    await userEvent.press(within(screen.getByTestId('food-sheet')).getByRole('button', { name: 'Azzera' }));
    count(DISHES.length);
  });

  it.each([
    ['en', 'Historic markets', 'Offal'],
    ['fr', 'Marchés historiques', 'Abats'],
    ['pl', 'Historyczne targi', 'Podroby'],
  ] as const)('%s: testi tradotti', async (language, title, offal) => {
    await render(wrap(<CiboScreen now={TUESDAY} />, language));
    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    expect(within(screen.getByTestId('dish:stigghiola-warnings')).getByText(offal)).toBeOnTheScreen();
  });
});
