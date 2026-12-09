// Quanto sta nella pillola a cinque voci: a 320 dp l'etichetta della voce attiva non c'è, e dove c'è
// ci sta intera. Il titolo più lungo di ogni lingua è quello che decide.
import { PILL_ITEM, pillLayout } from '@/ui/tabbar/pillLayout';

const core = {
  it: require('@/i18n/app/core.it.json'),
  en: require('@/i18n/app/core.en.json'),
  fr: require('@/i18n/app/core.fr.json'),
  pl: require('@/i18n/app/core.pl.json'),
} as Record<string, { tabs: Record<string, string> }>;

const longest = (language: string) => Math.max(...Object.values(core[language].tabs).map((title) => title.length));

describe('pillLayout', () => {
  it('le schede sono cinque, in ogni lingua con un titolo', () => {
    for (const language of ['it', 'en', 'fr', 'pl']) {
      expect(Object.keys(core[language].tabs)).toEqual(['explore', 'guide', 'events', 'stays', 'profile']);
    }
  });

  it('le cinque icone ci stanno anche a 320 dp, con le voci da 48', () => {
    const { margin, gap } = pillLayout({ width: 320, fontScale: 1, count: 5, longestLabel: 10 });
    const icons = 5 * PILL_ITEM + 4 * gap + 10;
    expect(icons).toBeLessThanOrEqual(320 - margin * 2);
  });

  it.each(['it', 'en', 'fr', 'pl'])('lingua %s: a 320 dp la voce attiva è solo icona, a 390 e 437 ha l’etichetta', (language) => {
    const longestLabel = longest(language);
    expect(pillLayout({ width: 320, fontScale: 1, count: 5, longestLabel }).showLabel).toBe(false);
    expect(pillLayout({ width: 390, fontScale: 1, count: 5, longestLabel }).showLabel).toBe(true);
    expect(pillLayout({ width: 437, fontScale: 1, count: 5, longestLabel }).showLabel).toBe(true);
  });

  it('con il carattere grande la pillola non cresce oltre lo schermo: l’etichetta cresce al più del 20%', () => {
    for (const language of ['it', 'en', 'fr', 'pl']) {
      const longestLabel = longest(language);
      const normal = pillLayout({ width: 437, fontScale: 1, count: 5, longestLabel });
      const large = pillLayout({ width: 437, fontScale: 2, count: 5, longestLabel });
      expect(large.needed).toBeLessThan(normal.needed + 30);
      // Se l'etichetta c'è, la barra intera sta nello spazio.
      if (large.showLabel) expect(large.needed).toBeLessThanOrEqual(437 - large.margin * 2);
    }
  });

  it('la regola vale per tutte le voci insieme: dipende dal titolo più lungo, non da quello attivo', () => {
    const wide = pillLayout({ width: 360, fontScale: 1, count: 5, longestLabel: 9 });
    const wider = pillLayout({ width: 360, fontScale: 1, count: 5, longestLabel: 11 });
    expect(wide.needed).toBeLessThan(wider.needed);
  });

  it('a 360 dp, il telefono Android più comune, l’italiano resta senza etichetta per un soffio (337 contro 336 dp)', () => {
    const it = pillLayout({ width: 360, fontScale: 1, count: 5, longestLabel: longest('it') });
    expect(it.needed).toBe(337);
    expect(it.showLabel).toBe(false);
    // L'inglese, con titoli più corti, la mostra.
    expect(pillLayout({ width: 360, fontScale: 1, count: 5, longestLabel: longest('en') }).showLabel).toBe(true);
  });

  it('con quattro voci l’etichetta c’era già a 320 e ci resta', () => {
    expect(pillLayout({ width: 320, fontScale: 1, count: 4, longestLabel: 9 }).showLabel).toBe(true);
  });

  it('sui telefoni stretti i margini laterali si riducono', () => {
    expect(pillLayout({ width: 320, fontScale: 1, count: 5, longestLabel: 9 }).margin).toBe(12);
    expect(pillLayout({ width: 390, fontScale: 1, count: 5, longestLabel: 9 }).margin).toBe(20);
  });
});
