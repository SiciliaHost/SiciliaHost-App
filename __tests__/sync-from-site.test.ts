const { extractTypes, stripNamespaces, diffTrees, missingImports } = require('../tools/sync-lib');
const ts = require('typescript');

const SOURCE = `// intestazione
import { initializeApp } from 'firebase/app';
import type { MultilingualText, Unused } from './types';
import type { HostThing } from './hostThing';
import { PublicEvent } from './api';

const secret = process.env.X;

// commento del primo
export interface Booking {
  id: string;
  title: MultilingualText;
  events: PublicEvent[];
}

export type Language = 'it' | 'en';

export interface HostOnly {
  thing: HostThing;
}

export function call(): void {}
`;

describe('extractTypes', () => {
  it('tiene solo i tipi richiesti e solo gli import che usano', () => {
    const out = extractTypes(ts, SOURCE, ['Booking', 'Language']);
    expect(out).toContain('// commento del primo');
    expect(out).toContain('export interface Booking');
    expect(out).toContain("export type Language = 'it' | 'en';");
    expect(out).toContain("import type { MultilingualText } from './types';");
    expect(out).toContain("import type { PublicEvent } from './api';");
    expect(out).not.toMatch(/HostOnly|HostThing|Unused|firebase|process\.env|function call/);
  });

  it('senza elenco tiene tutti i tipi esportati e nessun codice', () => {
    const out = extractTypes(ts, SOURCE, null);
    expect(out).toContain('export interface HostOnly');
    expect(out).not.toMatch(/process\.env|function call/);
  });

  it('fallisce se un tipo richiesto non esiste più nel sito', () => {
    expect(() => extractTypes(ts, SOURCE, ['Booking', 'Sparito'])).toThrow('Sparito');
  });

  it('fallisce se un tipo richiesto dipende da un tipo locale non richiesto', () => {
    const source = 'export interface A { b: B }\nexport interface B { x: number }';
    expect(() => extractTypes(ts, source, ['A'])).toThrow('B');
  });
});

describe('stripNamespaces', () => {
  it('toglie i namespace esclusi e mantiene gli altri', () => {
    expect(stripNamespaces({ home: { a: 'b' }, host: { x: 'y' }, seo: {} }, ['host', 'seo'])).toEqual({ home: { a: 'b' } });
  });
});

describe('missingImports', () => {
  it('segnala un import relativo verso un file che non è fra quelli copiati', () => {
    const files = new Map([
      ['a.ts', "import { b } from './b';\nimport { c } from './c';"],
      ['b.ts', 'export const b = 1;'],
    ]);
    expect(missingImports(ts, files)).toEqual(['a.ts -> ./c']);
  });
});

describe('diffTrees', () => {
  const expected = new Map([['a.ts', 'uno\ndue\n'], ['b.ts', 'tre\n']]);

  it('ignora i fine riga di Windows', () => {
    expect(diffTrees(expected, new Map([['a.ts', 'uno\r\ndue\r\n'], ['b.ts', 'tre\n']]))).toEqual([]);
  });

  it('segnala file diversi, mancanti e in più', () => {
    const actual = new Map([['a.ts', 'cambiato\n'], ['c.ts', 'extra\n']]);
    expect(diffTrees(expected, actual)).toEqual(['diverso: a.ts', 'in più: c.ts', 'mancante: b.ts']);
  });
});
