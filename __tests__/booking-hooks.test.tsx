import { act, renderHook, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api/errors';
import { useBookingProperty } from '@/features/booking/hooks/useBookingProperty';
import { useDepositPayment } from '@/features/booking/hooks/useDepositPayment';
import { useSubmitBooking } from '@/features/booking/hooks/useSubmitBooking';
import type { CreateBookingInput } from '@/site/firebaseTypes';

const mockDetail = jest.fn();
const mockAvailability = jest.fn();
const mockDeposit = jest.fn();
const mockCreate = jest.fn();
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api/errors'),
  getPropertyDetail: (id: string) => mockDetail(id),
  getPropertyAvailability: (id: string) => mockAvailability(id),
  getDepositPayment: (id: string, token: string) => mockDeposit(id, token),
  createDirectBooking: (input: unknown) => mockCreate(input),
}));

const HOUSE = { id: 'p1', title: { it: 'Casa di prova' } };
const BLOCKED = [{ start: '2027-03-10', end: '2027-03-13' }];

/** Promessa che si risolve quando lo decide il test. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  jest.resetAllMocks();
});

describe('useBookingProperty', () => {
  it('carica casa e notti occupate', async () => {
    mockDetail.mockResolvedValue(HOUSE);
    mockAvailability.mockResolvedValue(BLOCKED);
    const { result } = await renderHook(() => useBookingProperty('p1'));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    expect(result.current.state).toEqual({ status: 'ready', property: HOUSE, blocked: BLOCKED, availabilityFailed: false });
    expect(mockDetail).toHaveBeenCalledWith('p1');
    expect(mockAvailability).toHaveBeenCalledWith('p1');
  });

  it('parte in caricamento', async () => {
    mockDetail.mockReturnValue(new Promise(() => undefined));
    mockAvailability.mockReturnValue(new Promise(() => undefined));
    const { result } = await renderHook(() => useBookingProperty('p1'));
    expect(result.current.state).toEqual({ status: 'loading' });
  });

  it('casa inesistente', async () => {
    mockDetail.mockResolvedValue(null);
    mockAvailability.mockRejectedValue(new ApiError('not-found'));
    const { result } = await renderHook(() => useBookingProperty('p1'));
    await waitFor(() => expect(result.current.state).toEqual({ status: 'notFound' }));
  });

  it('senza id è una casa inesistente, senza chiamate', async () => {
    const { result } = await renderHook(() => useBookingProperty(''));
    await waitFor(() => expect(result.current.state).toEqual({ status: 'notFound' }));
    expect(mockDetail).not.toHaveBeenCalled();
  });

  it('errore, poi «riprova»', async () => {
    const failure = new ApiError('network');
    mockDetail.mockRejectedValueOnce(failure).mockResolvedValue(HOUSE);
    mockAvailability.mockResolvedValue([]);
    const { result } = await renderHook(() => useBookingProperty('p1'));
    await waitFor(() => expect(result.current.state).toEqual({ status: 'error', error: failure }));
    await act(async () => result.current.retry());
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
  });

  it('se manca solo la disponibilità la casa si vede lo stesso, e il calendario si può ricaricare', async () => {
    mockDetail.mockResolvedValue(HOUSE);
    mockAvailability.mockRejectedValueOnce(new ApiError('unavailable')).mockResolvedValue(BLOCKED);
    const { result } = await renderHook(() => useBookingProperty('p1'));
    await waitFor(() => expect(result.current.state).toMatchObject({ status: 'ready', availabilityFailed: true, blocked: [] }));
    await act(async () => result.current.reloadAvailability());
    await waitFor(() => expect(result.current.state).toMatchObject({ availabilityFailed: false, blocked: BLOCKED }));
    expect(mockDetail).toHaveBeenCalledTimes(1);
  });
});

describe('useDepositPayment', () => {
  const DATA = { status: 'pending_payment' };

  it('senza token il link non è valido, senza chiamare il server', async () => {
    const { result } = await renderHook(() => useDepositPayment('b1', ''));
    expect(result.current.state).toEqual({ status: 'invalid' });
    expect(mockDeposit).not.toHaveBeenCalled();
  });

  it('carica le istruzioni', async () => {
    mockDeposit.mockResolvedValue(DATA);
    const { result } = await renderHook(() => useDepositPayment('b1', 'tok'));
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', data: DATA, refreshing: false, refreshFailed: false }));
    expect(mockDeposit).toHaveBeenCalledWith('b1', 'tok');
  });

  it('«not-found» è un link non valido, il resto è un errore con riprova', async () => {
    mockDeposit.mockRejectedValue(new ApiError('not-found'));
    const first = await renderHook(() => useDepositPayment('b1', 'tok'));
    await waitFor(() => expect(first.result.current.state).toEqual({ status: 'invalid' }));

    const failure = new ApiError('unavailable');
    mockDeposit.mockReset().mockRejectedValueOnce(failure).mockResolvedValue(DATA);
    const second = await renderHook(() => useDepositPayment('b2', 'tok'));
    await waitFor(() => expect(second.result.current.state).toEqual({ status: 'error', error: failure }));
    await act(async () => second.result.current.retry());
    await waitFor(() => expect(second.result.current.state.status).toBe('ready'));
  });

  it('l’aggiornamento che fallisce tiene i dati già a schermo', async () => {
    mockDeposit.mockResolvedValueOnce(DATA).mockRejectedValueOnce(new ApiError('network')).mockResolvedValue({ status: 'confirmed' });
    const { result } = await renderHook(() => useDepositPayment('b1', 'tok'));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    await act(async () => result.current.refresh());
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', data: DATA, refreshing: false, refreshFailed: true }));
    await act(async () => result.current.refresh());
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'ready', data: { status: 'confirmed' }, refreshing: false, refreshFailed: false })
    );
  });

  it('cambiando link non resta a schermo la caparra di prima', async () => {
    const slow = deferred<unknown>();
    mockDeposit.mockResolvedValueOnce(DATA).mockReturnValueOnce(slow.promise);
    const { result, rerender } = await renderHook(({ id }: { id: string }) => useDepositPayment(id, 'tok'), { initialProps: { id: 'b1' } });
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    await rerender({ id: 'b2' });
    expect(result.current.state).toEqual({ status: 'loading' });
  });
});

const INPUT: CreateBookingInput = {
  propertyId: 'p1',
  checkIn: '2027-03-05',
  checkOut: '2027-03-08',
  guestName: 'Ada Prova',
  guestEmail: 'ada@example.com',
  language: 'it',
  guests: 1,
};
const RESULT = { bookingId: 'b1', status: 'awaiting_confirmation', paymentToken: null, priceBreakdown: {} };

describe('useSubmitBooking', () => {
  it('un secondo invio mentre il primo è in volo non fa nulla; riuscito, resta «in corso»', async () => {
    const pending = deferred<unknown>();
    mockCreate.mockReturnValue(pending.promise);
    const onDone = jest.fn();
    const { result } = await renderHook(() => useSubmitBooking(onDone));
    await act(async () => {
      result.current.submit(INPUT);
      result.current.submit(INPUT);
    });
    expect(result.current.submitting).toBe(true);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    await act(async () => pending.resolve(RESULT));
    expect(onDone).toHaveBeenCalledWith(RESULT, true);
    expect(result.current.submitting).toBe(true);
    await act(async () => result.current.submit(INPUT));
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it('dopo un errore si può riprovare', async () => {
    mockCreate.mockRejectedValueOnce(new ApiError('dates-unavailable')).mockResolvedValue(RESULT);
    const onDone = jest.fn();
    const { result } = await renderHook(() => useSubmitBooking(onDone));
    await act(async () => result.current.submit(INPUT));
    expect(result.current.problem).toMatchObject({ target: 'dates' });
    expect(result.current.submitting).toBe(false);
    await act(async () => result.current.submit(INPUT));
    expect(result.current.problem).toBeNull();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('l’errore si può togliere quando l’ospite corregge', async () => {
    mockCreate.mockRejectedValue(new ApiError('promo-invalid'));
    const { result } = await renderHook(() => useSubmitBooking(jest.fn()));
    await act(async () => result.current.submit(INPUT));
    expect(result.current.problem?.target).toBe('promo');
    await act(async () => result.current.clearProblem());
    expect(result.current.problem).toBeNull();
  });

  it('se la schermata è stata chiusa, chi riceve l’esito lo sa', async () => {
    const pending = deferred<unknown>();
    mockCreate.mockReturnValue(pending.promise);
    const onDone = jest.fn();
    const { result, unmount } = await renderHook(() => useSubmitBooking(onDone));
    await act(async () => {
      void result.current.submit(INPUT);
    });
    await unmount();
    await act(async () => pending.resolve(RESULT));
    expect(onDone).toHaveBeenCalledWith(RESULT, false);
  });
});
