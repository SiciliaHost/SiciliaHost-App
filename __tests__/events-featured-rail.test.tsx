// «In primo piano»: la fila di schede.
import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { FeaturedEventsRail } from '@/features/events';
import { I18nProvider } from '@/i18n';

import { makeEvent } from './fixtures/events';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;
const NOW = Date.parse('2026-12-01T12:00:00+01:00');
const at = (iso: string) => Date.parse(iso);

const tonight = makeEvent({ id: 'stasera', title: { it: 'Concerto di stasera' }, startAt: at('2026-12-01T21:00:00+01:00'), endAt: at('2026-12-01T23:00:00+01:00') });
const tomorrow = makeEvent({ id: 'domani', title: { it: 'Teatro di domani' }, startAt: at('2026-12-02T20:30:00+01:00'), endAt: at('2026-12-02T22:30:00+01:00') });
const fair = makeEvent({ id: 'sagra', title: { it: 'Sagra del mare' }, startAt: at('2026-11-29T10:00:00+01:00'), endAt: at('2026-12-08T20:00:00+01:00') });

beforeEach(() => jest.clearAllMocks());

describe('FeaturedEventsRail', () => {
  it('Oggi con l’ora, Domani, e «fino al» per ciò che dura giorni', async () => {
    await render(wrap(<FeaturedEventsRail events={[tonight, tomorrow, fair]} nowMs={NOW} />));
    expect(screen.getByRole('button', { name: /^Oggi, 21:00, Concerto di stasera/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Domani, 20:30, Teatro di domani/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Oggi, fino all’8 dic, Sagra del mare/ })).toBeOnTheScreen();
  });

  it('un giorno più avanti porta il giorno della settimana', async () => {
    const later = makeEvent({ id: 'dopo', title: { it: 'Più avanti' }, startAt: at('2026-12-04T21:00:00+01:00'), endAt: at('2026-12-04T23:00:00+01:00') });
    await render(wrap(<FeaturedEventsRail events={[later]} nowMs={NOW} />));
    expect(screen.getByRole('button', { name: /^ven 4, 21:00, Più avanti/i })).toBeOnTheScreen();
  });

  it('il tocco apre l’evento, o chiama onOpen se c’è', async () => {
    const onOpen = jest.fn();
    const { unmount } = await render(wrap(<FeaturedEventsRail events={[tonight]} nowMs={NOW} />));
    await userEvent.press(screen.getByRole('button', { name: /Concerto di stasera/ }));
    expect(mockPush).toHaveBeenCalledWith('/eventi/stasera');
    unmount();
    await render(wrap(<FeaturedEventsRail events={[tonight]} nowMs={NOW} onOpen={onOpen} />));
    await userEvent.press(screen.getByRole('button', { name: /Concerto di stasera/ }));
    expect(onOpen).toHaveBeenCalledWith(tonight);
    expect(mockPush).toHaveBeenCalledTimes(1);
  });

  it('senza eventi non disegna nulla', async () => {
    await render(wrap(<FeaturedEventsRail events={[]} nowMs={NOW} />));
    expect(screen.queryByTestId('featured-events')).toBeNull();
  });
});
