// Luoghi / Percorsi / La tua giornata: tre in fila solo se la parola più lunga ci sta intera.
import { stackShortcuts } from '@/features/guide/components/GuideShortcuts';
import { guideCatalogs } from '@/i18n/app/guide';

type Titled = Record<'catalog' | 'routes' | 'day', { title: string }>;
const titles = (language: 'it' | 'en' | 'fr' | 'pl') => {
  const texts = guideCatalogs[language] as Titled;
  return [texts.catalog.title, texts.routes.title, texts.day.title];
};
const available = (width: number) => width - 40;

describe('porte della guida', () => {
  it.each(['it', 'en', 'fr', 'pl'] as const)('%s: in fila su un telefono normale (390 dp)', (language) => {
    expect(stackShortcuts(titles(language), available(390), 1)).toBe(false);
  });

  it('a 320 dp una per riga dove «suggeriti» o «Proponowane» si spezzerebbero', () => {
    for (const language of ['it', 'en', 'pl'] as const) expect(stackShortcuts(titles(language), available(320), 1)).toBe(true);
  });

  it.each(['it', 'en', 'fr', 'pl'] as const)('%s: una per riga con i caratteri grandi', (language) => {
    expect(stackShortcuts(titles(language), available(390), 1.5)).toBe(true);
  });
});
