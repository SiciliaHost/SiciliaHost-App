// Schermate di esplorazione: catalogo dei luoghi, scheda del luogo, menu dei percorsi, percorso, «La tua giornata».
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen, userEvent, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { CatalogScreen, CATALOG, catalogPlace, PlaceDetailScreen } from '@/features/guide/catalog';
import { DayScreen, ROUTES, RouteScreen, RoutesMenuScreen } from '@/features/guide/routes';
import { menuColumns } from '@/features/guide/routes/RoutesMenuScreen';
import { MY_DAY_KEY } from '@/features/guide/routes/storage';
import { I18nProvider } from '@/i18n';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.setTimeout(30_000);
// Il foglio (Modal) aspetta le misure native dell'area sicura: nei test si usa quella finta della libreria.
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const wrap = (ui: ReactNode, language = 'it') => <I18nProvider deviceTags={[language]}>{ui}</I18nProvider>;
const TUESDAY = new Date('2026-12-01T12:00:00+01:00');

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('catalogo dei luoghi', () => {
  it('mantiene il testID di rotta, mostra i luoghi e li conta', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/luoghi')).toBeOnTheScreen();
    expect(screen.getByTestId('catalog-count')).toHaveTextContent(`${CATALOG.length} luoghi`);
    expect(screen.getAllByTestId(/^place-row:/).filter((node) => !String(node.props.testID).endsWith('-open'))).toHaveLength(20);
    expect(screen.getByTestId('catalog-more')).toBeOnTheScreen();
  });

  it('la ricerca restringe l’elenco e, senza risultati, offre di azzerare', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} />));
    await userEvent.type(screen.getByTestId('catalog-search'), 'fontana pretoria');
    expect(screen.getByTestId('place-row:fontana-pretoria')).toBeOnTheScreen();
    expect(screen.queryByTestId('place-row:quattro-canti')).toBeNull();
    await userEvent.clear(screen.getByTestId('catalog-search'));
    await userEvent.type(screen.getByTestId('catalog-search'), 'qwxyz');
    expect(screen.getByTestId('catalog-empty')).toBeOnTheScreen();
  });

  it('si apre già su una categoria e la mostra', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} initialCategory="garden" />));
    const gardens = CATALOG.filter((p) => p.category === 'garden').length;
    expect(screen.getByTestId('catalog-count')).toHaveTextContent(`${gardens} luoghi`);
    expect(screen.queryByTestId('place-row:cattedrale')).toBeNull();
  });

  it('funziona anche in inglese', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} />, 'en'));
    expect(screen.getByTestId('catalog-count')).toHaveTextContent(`${CATALOG.length} places`);
  });
});

describe('catalogo dei luoghi: filtri nel foglio', () => {
  const gardens = CATALOG.filter((p) => p.category === 'garden').length;
  const count = (n: number) => expect(screen.getByTestId('catalog-count')).toHaveTextContent(`${n} luoghi`);
  const openSheet = async () => {
    await userEvent.press(screen.getByTestId('catalog-filters'));
    return within(screen.getByTestId('catalog-sheet'));
  };

  it('fuori restano solo pulsante, ricerca, vista e conteggio; la scelta vale subito e si vede come pillola', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} />));
    expect(screen.queryByTestId('catalog-category')).toBeNull();
    expect(screen.queryByTestId('catalog-theme')).toBeNull();
    expect(screen.queryByTestId('catalog-open-now')).toBeNull();
    expect(screen.queryByTestId('catalog-active-filters')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filtri' })).toBeOnTheScreen();

    const sheet = await openSheet();
    await userEvent.press(sheet.getByTestId('catalog-category:garden'));
    await userEvent.press(sheet.getByRole('button', { name: gardens === 1 ? 'Mostra 1 luogo' : `Mostra ${gardens} luoghi` }));
    expect(screen.queryByTestId('catalog-sheet')).toBeNull();
    count(gardens);
    expect(screen.getByRole('button', { name: 'Filtri (1)' })).toBeOnTheScreen();

    await userEvent.press(screen.getByRole('button', { name: 'Togli il filtro Giardini e parchi' }));
    count(CATALOG.length);
    expect(screen.queryByTestId('catalog-active-filters')).toBeNull();
  });

  it('«Azzera» toglie i filtri ma non la ricerca; il filtro riporta alla prima pagina', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} />));
    await userEvent.press(screen.getByTestId('catalog-more'));
    const sheet = await openSheet();
    await userEvent.press(sheet.getByTestId('catalog-open-now'));
    expect(screen.getAllByTestId(/^place-row:/).filter((node) => !String(node.props.testID).endsWith('-open')).length).toBeLessThanOrEqual(20);
    await userEvent.press(sheet.getByTestId('catalog-category:church'));
    await userEvent.press(sheet.getByRole('button', { name: 'Azzera' }));
    count(CATALOG.length);
    await userEvent.press(sheet.getByRole('button', { name: 'Chiudi' }));

    await userEvent.type(screen.getByTestId('catalog-search'), 'fontana pretoria');
    const again = await openSheet();
    await userEvent.press(again.getByTestId('catalog-category:garden'));
    await userEvent.press(again.getByRole('button', { name: 'Mostra 0 luoghi' }));
    expect(screen.getByTestId('catalog-empty')).toBeOnTheScreen();
    await userEvent.press(within(screen.getByTestId('catalog-empty')).getByRole('button', { name: 'Azzera i filtri' }));
    expect(screen.getByTestId('place-row:fontana-pretoria')).toBeOnTheScreen();
    expect(screen.getByTestId('catalog-search')).toHaveDisplayValue('fontana pretoria');
  });

  it('con la sola ricerca senza risultati offre di cancellarla', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} />));
    await userEvent.type(screen.getByTestId('catalog-search'), 'qwxyz');
    await userEvent.press(screen.getByRole('button', { name: 'Cancella la ricerca' }));
    count(CATALOG.length);
  });

  it('l’interruttore passa dall’elenco alla mappa', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} />));
    await userEvent.press(screen.getByRole('tab', { name: 'Mappa' }));
    expect(screen.getByRole('tab', { name: 'Mappa' })).toBeSelected();
    expect(screen.getByLabelText('Mappa dei luoghi di Palermo')).toBeOnTheScreen();
    expect(screen.queryAllByTestId(/^place-row:/)).toHaveLength(0);
  });

  it('aperta su una categoria: pillola attiva, e «Azzera» torna a tutti i luoghi', async () => {
    await render(wrap(<CatalogScreen now={TUESDAY} initialCategory="garden" />));
    expect(screen.getByRole('button', { name: 'Togli il filtro Giardini e parchi' })).toBeOnTheScreen();
    await userEvent.press(within(screen.getByTestId('catalog-active-filters')).getByRole('button', { name: 'Azzera' }));
    count(CATALOG.length);
  });
});

describe('scheda del luogo', () => {
  it('mostra la galleria con autore e licenza sotto', async () => {
    const place = catalogPlace('fontana-pretoria')!;
    await render(wrap(<PlaceDetailScreen id="fontana-pretoria" now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/luogo/[id]')).toBeOnTheScreen();
    const gallery = within(screen.getByTestId('place-gallery'));
    expect(gallery.getByRole('imagebutton', { name: /Fontana Pretoria, apri la foto 1/i })).toBeOnTheScreen();
    const credit = within(screen.getByTestId('gallery-credit'));
    expect(credit.getByText(new RegExp(place.photo!.author.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeOnTheScreen();
    expect(credit.getByText(new RegExp(place.photo!.license))).toBeOnTheScreen();
  });

  it('senza foto non c’è nessun riquadro vuoto né credito', async () => {
    const without = CATALOG.find((p) => !p.photo && p.gallery.length === 0)!;
    await render(wrap(<PlaceDetailScreen id={without.id} now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/luogo/[id]')).toBeOnTheScreen();
    expect(screen.queryByTestId('place-gallery')).toBeNull();
    expect(screen.queryByTestId('gallery-credit')).toBeNull();
  });

  it('dove gli orari non sono verificati lo dice, non li inventa', async () => {
    await render(wrap(<PlaceDetailScreen id="fontana-pretoria" now={TUESDAY} />));
    expect(screen.getByTestId('place-hours-unknown')).toBeOnTheScreen();
  });

  it('elenca i percorsi in cui compare e i luoghi vicini', async () => {
    await render(wrap(<PlaceDetailScreen id="quattro-canti" now={TUESDAY} />));
    expect(screen.getByTestId('place-route:barocco')).toBeOnTheScreen();
    expect(screen.getByTestId('place-nearby')).toBeOnTheScreen();
  });

  it('un id sconosciuto mantiene il testID di rotta e non si rompe', async () => {
    await render(wrap(<PlaceDetailScreen id="non-esiste" now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/luogo/[id]')).toBeOnTheScreen();
  });
});

describe('menu dei percorsi', () => {
  it('ha nove grandi pulsanti e il pulsante della propria giornata', async () => {
    await render(wrap(<RoutesMenuScreen />));
    expect(screen.getByTestId('route:guida/percorsi')).toBeOnTheScreen();
    for (const route of ROUTES) expect(screen.getByTestId(`route-tile:${route.id}`)).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^route-tile:/)).toHaveLength(9);
    expect(screen.getByTestId('routes-day-cta')).toBeOnTheScreen();
  });

  it('ogni pulsante ha un’etichetta con titolo, tappe e durata', async () => {
    await render(wrap(<RoutesMenuScreen />));
    expect(screen.getByTestId('route-tile:barocco').props.accessibilityLabel).toMatch(/Il Barocco in centro\. \d+ tappe/);
  });

  it('con caratteri grandi scende a due colonne, poi a una', () => {
    expect([menuColumns(1), menuColumns(1.3), menuColumns(1.5), menuColumns(1.8), menuColumns(2)]).toEqual([3, 3, 2, 2, 1]);
  });
});

describe('percorso', () => {
  it('mostra le tappe in ordine con i tempi a piedi stimati e i link alle schede', async () => {
    await render(wrap(<RouteScreen id="barocco" now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/percorsi/[id]')).toBeOnTheScreen();
    expect(screen.getByTestId('route-summary')).toBeOnTheScreen();
    const stops = screen.getAllByTestId(/^stop:/).map((node) => node.props.testID);
    expect(stops[0]).toBe('stop:quattro-canti');
    expect(stops).toHaveLength(6);
    expect(screen.getByTestId('leg:1')).toBeOnTheScreen();
  });

  it('un percorso sconosciuto mantiene il testID di rotta', async () => {
    await render(wrap(<RouteScreen id="non-esiste" now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/percorsi/[id]')).toBeOnTheScreen();
  });

  it('«Il mare» segnala la tratta lunga e offre i mezzi', async () => {
    await render(wrap(<RouteScreen id="mare" now={TUESDAY} />));
    expect(screen.getByTestId('leg:3')).toBeOnTheScreen();
    expect(screen.getByTestId('leg:3-transit')).toBeOnTheScreen();
  });
});

describe('«La tua giornata»', () => {
  it('guida per passi, compone il percorso e lo salva solo sul telefono', async () => {
    await render(wrap(<DayScreen now={TUESDAY} />));
    expect(screen.getByTestId('route:guida/giornata')).toBeOnTheScreen();
    expect(screen.getByTestId('day-step:interests')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('day-interest:arabNorman'));
    await userEvent.press(screen.getByTestId('day-next'));
    expect(screen.getByTestId('day-step:pace')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('day-next'));
    expect(screen.getByTestId('day-step:when')).toBeOnTheScreen();
    expect(screen.getByTestId('day-lunch')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('day-compose'));
    expect(screen.getByTestId('day-result')).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^stop:/).length).toBeGreaterThan(1);
    expect(screen.getByTestId('day-walk')).toBeOnTheScreen();
    expect(await AsyncStorage.getItem(MY_DAY_KEY)).toContain('"arabNorman"');
  });

  it('riapre la giornata salvata e permette di cancellarla', async () => {
    await render(wrap(<DayScreen now={TUESDAY} />));
    await userEvent.press(screen.getByTestId('day-interest:baroque'));
    for (let i = 0; i < 2; i += 1) await userEvent.press(screen.getByTestId('day-next'));
    await userEvent.press(screen.getByTestId('day-compose'));
    await screen.unmount();
    await render(wrap(<DayScreen now={TUESDAY} />));
    expect(await screen.findByTestId('day-result')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('day-delete'));
    expect(await AsyncStorage.getItem(MY_DAY_KEY)).toBeNull();
  });
});
