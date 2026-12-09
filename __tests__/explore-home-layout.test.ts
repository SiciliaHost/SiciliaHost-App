// Le colonne della home, in funzioni pure: larghezza utile (finestra meno 2 × 20 di margine), testo.
import { columnWidth, houseColumns, menuColumns, tileColumns } from '@/features/explore/homeLayout';

const usable = (window: number) => window - 40;

describe('colonne delle case', () => {
  // [finestra, testo, colonne attese]
  it.each([
    [320, 1, 1], // telefono stretto: una colonna, nomi interi
    [360, 1, 2],
    [390, 1, 2],
    [390, 1.15, 2],
    [390, 1.3, 1],
    [390, 1.5, 1],
    [390, 2, 1],
    [437, 1, 2], // un pannello del Fold aperto
    [437, 1.3, 2],
    [437, 2, 1],
    [873, 1, 4], // Fold aperto a tutta finestra: due colonne per pannello
    [873, 2, 2],
  ])('finestra %i dp, testo %sx: %i colonne', (window, fontScale, columns) => {
    expect(houseColumns(usable(window), fontScale, window)).toBe(columns);
  });

  it('ogni scheda resta larga almeno quanto serve a testo normale', () => {
    for (const window of [360, 390, 437, 873]) {
      const columns = houseColumns(usable(window), 1, window);
      expect(columnWidth(usable(window), columns)).toBeGreaterThanOrEqual(140);
    }
  });

  it('i caratteri più grandi del doppio contano come il doppio', () => {
    expect(tileColumns(400, 3, 140, 4)).toBe(tileColumns(400, 2, 140, 4));
    expect(tileColumns(400, 0.5, 140, 4)).toBe(tileColumns(400, 1, 140, 4));
  });

  it('non scende mai sotto una colonna', () => {
    expect(houseColumns(100, 2, 140)).toBe(1);
  });
});

describe('colonne del megamenù', () => {
  it.each([
    [320, 1, 2], // i due pulsanti stanno affiancati anche a 320
    [360, 1, 2],
    [437, 1.5, 2],
    [320, 1.2, 1],
    [390, 1.5, 1],
    [390, 2, 1],
  ])('finestra %i dp, testo %sx: %i colonne', (window, fontScale, columns) => {
    expect(menuColumns(usable(window), fontScale)).toBe(columns);
  });
});

describe('megamenù su una finestra larga', () => {
  it('quattro pulsanti in una fila su un tablet, due per fila sul telefono', () => {
    expect(menuColumns(808, 1, 840)).toBe(4);
    expect(menuColumns(808, 1, 390)).toBe(2);
    expect(menuColumns(808, 2, 840)).toBe(3); // testo grande: meno colonne
  });
});

describe('larghezza di una colonna', () => {
  it('somma colonne e spazi senza superare lo spazio utile', () => {
    for (const columns of [1, 2, 3, 4]) {
      const width = columnWidth(350, columns);
      expect(width * columns + 12 * (columns - 1)).toBeLessThanOrEqual(350);
      expect(width * columns + 12 * (columns - 1)).toBeGreaterThan(350 - columns);
    }
  });
});
