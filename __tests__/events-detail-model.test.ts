import { accentOf, calendarFileUrl, directionsUrl, eventPageUrl, safeSources, truncate } from '@/features/events/detail/detailModel';
import { loadEvent } from '@/features/events/detail/loadEvent';

import { makeEventDetail } from './fixtures/events';

jest.mock('@/api', () => ({ getEventDetail: jest.fn() }));

const server = (byId: Record<string, ReturnType<typeof makeEventDetail> | null>) => async (id: string) => {
  if (!(id in byId)) throw new Error('rete');
  return byId[id];
};

describe('loadEvent', () => {
  it('un evento che non esiste', async () => {
    await expect(loadEvent('x', server({ x: null }))).resolves.toEqual({ kind: 'missing' });
  });

  it('una copia rimanda all’originale', async () => {
    const byId = { copia: makeEventDetail({ id: 'copia', duplicateOf: 'vero' }), vero: makeEventDetail({ id: 'vero' }) };
    await expect(loadEvent('copia', server(byId))).resolves.toEqual({ kind: 'redirect', id: 'vero' });
  });

  it('se anche l’originale si dice copia, si mostra la pagina chiesta: mai un giro', async () => {
    const byId = {
      a: makeEventDetail({ id: 'a', duplicateOf: 'b' }),
      b: makeEventDetail({ id: 'b', duplicateOf: 'a' }),
    };
    await expect(loadEvent('a', server(byId))).resolves.toMatchObject({ kind: 'event', event: { id: 'a' } });
  });

  it('se l’originale non si legge, si mostra la copia', async () => {
    const byId = { copia: makeEventDetail({ id: 'copia', duplicateOf: 'sparito' }) };
    await expect(loadEvent('copia', server(byId))).resolves.toMatchObject({ kind: 'event' });
  });

  it('un errore di rete resta un errore', async () => {
    await expect(loadEvent('x', server({}))).rejects.toThrow('rete');
  });
});

describe('dettaglio', () => {
  it('delle fonti restano solo quelle https, con il nome del sito', () => {
    const event = makeEventDetail({
      articleSources: [
        { url: 'https://www.esempio.example/pagina', title: '' },
        { url: 'http://non-sicuro.example', title: 'No' },
        { url: 'javascript:alert(1)', title: 'No' },
      ],
    });
    expect(safeSources(event)).toEqual([
      { url: 'https://www.esempio.example/pagina', title: 'esempio.example', host: 'esempio.example' },
    ]);
  });

  it('indicazioni stradali: coordinate se ci sono, altrimenti il luogo scritto', () => {
    expect(directionsUrl(makeEventDetail({ coordinates: { lat: 38.1, lng: 13.3 } }))).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=38.1,13.3'
    );
    expect(directionsUrl(makeEventDetail())).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=Piazza%20Immaginaria%2C%20Via%20di%20Prova%201%2C%20Palermo'
    );
  });

  it('indirizzi del sito per condividere e per il calendario', () => {
    expect(eventPageUrl(makeEventDetail(), 'fr')).toBe('https://siciliahost.com/fr/eventi/ev-1/festa-di-prova-palermo');
    expect(calendarFileUrl('a b')).toBe('https://siciliahost.com/api/eventi/a%20b/ics');
  });
});

describe('colore e testi', () => {
  it('il colore della locandina vale solo se è un esadecimale', () => {
    expect(accentOf('#A1B2C3')).toBe('#A1B2C3');
    for (const bad of ['red', '#fff', 'url(x)', '#A1B2C3; x', undefined]) expect(accentOf(bad)).toBe('#1C63C4');
  });

  it('truncate accorcia senza lasciare spazi in coda', () => {
    expect(truncate('uno  due\ntre quattro', 12)).toBe('uno due tre…');
    expect(truncate('breve', 12)).toBe('breve');
  });
});
