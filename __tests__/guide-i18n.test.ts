// Testi della Guida: stesse chiavi e stessi segnaposto ICU in tutte le lingue, nessun testo vuoto.
import { appCatalogs } from '@/i18n/messages';

type Tree = { [key: string]: string | Tree };
const flatten = (tree: Tree, prefix = ''): Record<string, string> =>
  Object.entries(tree).reduce<Record<string, string>>(
    (out, [key, value]) => Object.assign(out, typeof value === 'string' ? { [`${prefix}${key}`]: value } : flatten(value, `${prefix}${key}.`)),
    {}
  );
const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort();

const italian = flatten(appCatalogs.guide.it as Tree);

describe('cataloghi della Guida (app.guide)', () => {
  it('l’italiano ha le parti comuni e i mondi già scritti (aeroporto, numeri)', () => {
    expect(Object.keys(italian).some((key) => key.startsWith('worlds.aeroporto.'))).toBe(true);
    expect(Object.keys(italian).some((key) => key.startsWith('worlds.numeri.'))).toBe(true);
    expect(italian['tiles.numeri.title']).toBe('Numeri utili');
  });

  // Il comune e i mondi di questa sessione (aeroporto, numeri) sono tradotti per intero. Gli altri mondi
  // (spiagge, cibo, musei, gite) li scrivono altre sessioni: lì conta solo che nessuna lingua abbia
  // chiavi in più dell'italiano (il resto ripiega sull'italiano), ma i segnaposto devono coincidere.
  const OTHER_WORLDS = /^worlds\.(spiagge|cibo|musei|gite)\./;

  it.each(['en', 'fr', 'pl'] as const)('%s: stesse chiavi (comune, aeroporto, numeri), nessuna chiave in più, stessi segnaposto', (language) => {
    const other = flatten(appCatalogs.guide[language] as Tree);
    const required = Object.keys(italian).filter((key) => !OTHER_WORLDS.test(key));
    expect(required.filter((key) => !(key in other))).toEqual([]);
    expect(Object.keys(other).filter((key) => !(key in italian))).toEqual([]);
    for (const key of Object.keys(other)) {
      expect({ key, vars: placeholders(other[key]) }).toEqual({ key, vars: placeholders(italian[key]) });
      expect({ key, empty: other[key].trim() === '' }).toEqual({ key, empty: false });
    }
  });
});
