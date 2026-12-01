// Area A: calendario, riepilogo del prezzo, disegni e traduzioni.
import { render, screen, userEvent } from '@testing-library/react-native';
import { useState } from 'react';

import { BookingSummary } from '@/features/explore/components/BookingSummary';
import { serviceDrawing } from '@/features/explore/components/Drawing';
import { RangeCalendar } from '@/features/explore/components/RangeCalendar';
import { I18nProvider } from '@/i18n';
import { appCatalogs } from '@/i18n/messages';

import { makeProperty } from './explore-fixtures';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => true }) }));

const TODAY = '2026-12-01';
const BLOCKED = [{ start: '2026-12-10', end: '2026-12-12' }];

const inItalian = (ui: React.ReactElement) => render(<I18nProvider deviceTags={['it']}>{ui}</I18nProvider>);

function Calendar({ onChange, today = TODAY }: { onChange?: (checkIn: string, checkOut: string) => void; today?: string }) {
  const [dates, setDates] = useState({ checkIn: '', checkOut: '' });
  return (
    <RangeCalendar
      today={today}
      {...dates}
      blocked={BLOCKED}
      priceFor={() => 80}
      onChange={(checkIn, checkOut) => {
        setDates({ checkIn, checkOut });
        onChange?.(checkIn, checkOut);
      }}
    />
  );
}

describe('RangeCalendar', () => {
  it('due tocchi scelgono arrivo e partenza e il riepilogo conta le notti', async () => {
    const onChange = jest.fn();
    await inItalian(<Calendar onChange={onChange} />);
    await userEvent.press(screen.getByTestId('day-2026-12-14'));
    expect(onChange).toHaveBeenLastCalledWith('2026-12-14', '');
    expect(screen.getByText('Ora scegli il giorno di partenza.')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('day-2026-12-17'));
    expect(onChange).toHaveBeenLastCalledWith('2026-12-14', '2026-12-17');
    expect(screen.getByText('3 notti')).toBeOnTheScreen();
    expect(screen.getByTestId('day-2026-12-14')).toBeSelected();
    expect(screen.getByTestId('day-2026-12-17')).toBeSelected();
  });

  it('le notti occupate e il passato non si scelgono; l’etichetta dice perché', async () => {
    await inItalian(<Calendar today="2026-12-05" />);
    expect(screen.getByTestId('day-2026-12-10')).toBeDisabled();
    expect(screen.getByTestId('day-2026-12-10').props.accessibilityLabel).toMatch(/occupato/);
    expect(screen.getByTestId('day-2026-12-03')).toBeDisabled();
    const free = screen.getByTestId('day-2026-12-14');
    expect(free).toBeEnabled();
    expect(free.props.accessibilityLabel).toMatch(/€80 a notte/);
  });

  it('scelto l’arrivo, la mattina dopo l’ultima notte libera è una partenza valida', async () => {
    await inItalian(<Calendar />);
    await userEvent.press(screen.getByTestId('day-2026-12-08'));
    expect(screen.getByTestId('day-2026-12-10')).toBeEnabled();
    expect(screen.getByTestId('day-2026-12-11')).toBeDisabled();
    expect(screen.getByTestId('day-2026-12-20')).toBeDisabled();
  });

  it('i mesi si sfogliano e non si va prima di oggi', async () => {
    await inItalian(<Calendar />);
    expect(screen.getByRole('button', { name: 'Mese precedente' })).toBeDisabled();
    await userEvent.press(screen.getByRole('button', { name: 'Mese successivo' }));
    expect(screen.getByText('gennaio 2027')).toBeOnTheScreen();
    expect(screen.getByTestId('day-2027-01-15')).toBeEnabled();
  });
});

describe('BookingSummary', () => {
  const house = makeProperty({ basePricePerNight: 80, cleaningFee: 30 });

  it('senza date dice «da» e invita a scegliere; «Prenota» e «Scrivi all’host» rispondono', async () => {
    const onBook = jest.fn();
    const onMessage = jest.fn();
    const onPickDates = jest.fn();
    await inItalian(<BookingSummary property={house} stay={{}} today={TODAY} onBook={onBook} onMessage={onMessage} onPickDates={onPickDates} />);
    expect(screen.getByText(/Da/)).toBeOnTheScreen();
    expect(screen.queryByText('Totale stimato')).toBeNull();
    await userEvent.press(screen.getByRole('button', { name: 'Prenota' }));
    await userEvent.press(screen.getByRole('button', { name: 'Scrivi all\'host' }));
    await userEvent.press(screen.getByRole('button', { name: 'Scegli le date' }));
    expect(onBook).toHaveBeenCalledTimes(1);
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(onPickDates).toHaveBeenCalledTimes(1);
  });

  it('con le date mostra notti, pulizie, totale e caparra, e dichiara che è indicativo', async () => {
    await inItalian(
      <BookingSummary property={house} stay={{ checkIn: '2026-12-14', checkOut: '2026-12-17' }} today={TODAY} onBook={jest.fn()} />
    );
    expect(screen.getByText('Totale stimato')).toBeOnTheScreen();
    expect(screen.getByText(/3 notti × 80,00/)).toBeOnTheScreen();
    expect(screen.getByText(/270,00/)).toBeOnTheScreen(); // 240 + 30 di pulizie
    expect(screen.getByText(/81,00/)).toBeOnTheScreen(); // caparra del 30%
    expect(screen.getByText(/Prezzo indicativo/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Scegli le date' })).toBeNull();
  });
});

describe('disegni dei servizi', () => {
  it('un servizio storico, uno di cucina e uno qualunque', () => {
    expect(serviceDrawing('wifi', 'work')).toBe('wifi');
    expect(serviceDrawing('moka', 'kitchen')).toBe('coffee');
    expect(serviceDrawing('board_games', 'entertainment')).toBe('tv');
  });

  it('una chiave dell’host come «constructor» non tocca Object.prototype', () => {
    expect(serviceDrawing('constructor', 'safety')).toBe('shield');
    expect(serviceDrawing('__proto__', 'family')).toBe('crib');
  });
});

describe('traduzioni di Esplora', () => {
  function keyPaths(value: unknown, prefix = ''): string[] {
    if (typeof value !== 'object' || value === null) return [prefix];
    return Object.entries(value).flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key));
  }

  it('en, fr e pl hanno le stesse chiavi dell’italiano', () => {
    const italian = keyPaths(appCatalogs.explore.it).sort();
    expect(italian.length).toBeGreaterThan(20);
    for (const language of ['en', 'fr', 'pl'] as const) expect(keyPaths(appCatalogs.explore[language]).sort()).toEqual(italian);
  });
});
