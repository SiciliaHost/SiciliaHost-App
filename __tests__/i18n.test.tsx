import { render, screen, userEvent } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, Text } from 'react-native';
import { createTranslator, useTranslations } from 'use-intl';
import { resolveLanguage } from '@/i18n/languages';
import { APP_AREAS, appCatalogs, getMessages, mergeMessages } from '@/i18n/messages';
import { I18nProvider, useLanguage } from '@/i18n';
import { installFormatRangeFallback } from '@/i18n/formatRangeFallback';
import siteIt from '@/site/messages/it.json';

function keyPaths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key));
}

describe('resolveLanguage', () => {
  it('usa la lingua del telefono se è fra le quattro', () => {
    expect(resolveLanguage(['fr-CA', 'en-US'], null)).toBe('fr');
    expect(resolveLanguage(['pl'], null)).toBe('pl');
  });

  it('altrimenti inglese (conta la prima lingua del telefono)', () => {
    expect(resolveLanguage(['de-DE', 'it-IT'], null)).toBe('en');
    expect(resolveLanguage([], null)).toBe('en');
  });

  it('la scelta salvata dal Profilo vince, una scelta non valida no', () => {
    expect(resolveLanguage(['de-DE'], 'it')).toBe('it');
    expect(resolveLanguage(['it-IT'], 'xx')).toBe('it');
  });
});

describe('cataloghi', () => {
  it('le stringhe mancanti ripiegano sull’italiano', () => {
    expect(mergeMessages({ a: { b: 'uno', c: 'due' } }, { a: { b: 'one' } })).toEqual({ a: { b: 'one', c: 'due' } });
  });

  it.each([
    ['it', '1 notte', '3 notti'],
    ['en', '1 night', '3 nights'],
    ['fr', '1 nuit', '3 nuits'],
    ['pl', '1 noc', '3 noce'],
  ] as const)('formatta il plurale ICU del sito in %s', (language, one, three) => {
    const t = createTranslator({ locale: language, messages: getMessages(language) as never, namespace: 'searchBar' as never });
    expect((t as any)('nights', { nights: 1 })).toBe(one);
    expect((t as any)('nights', { nights: 3 })).toBe(three);
  });

  it('i cataloghi delle aree stanno sotto app.<area> e non collidono con il sito', () => {
    expect(Object.keys(siteIt)).not.toContain('app');
    const app = (getMessages('it') as any).app;
    expect(Object.keys(app).sort()).toEqual([...APP_AREAS].sort());
    expect(APP_AREAS).toEqual(expect.arrayContaining(['core', 'explore', 'booking', 'account', 'events', 'guideSpiagge', 'guideGite']));
  });

  it.each(APP_AREAS)('%s: ogni chiave di en/fr/pl esiste anche in italiano', (area) => {
    const italian = new Set(keyPaths(appCatalogs[area].it));
    for (const language of ['en', 'fr', 'pl'] as const) {
      const extra = keyPaths(appCatalogs[area][language]).filter((key) => key && !italian.has(key));
      expect({ language, extra }).toEqual({ language, extra: [] });
    }
  });

  it('core è tradotto per intero nelle quattro lingue', () => {
    const italian = keyPaths(appCatalogs.core.it).sort();
    for (const language of ['en', 'fr', 'pl'] as const) expect(keyPaths(appCatalogs.core[language]).sort()).toEqual(italian);
  });
});

describe('I18nProvider', () => {
  function Probe() {
    const t = useTranslations('app.core.tabs' as never) as any;
    const { language, setLanguage } = useLanguage();
    return (
      <Pressable accessibilityRole="button" onPress={() => void setLanguage('pl')}>
        <Text testID="value">{`${language}:${t('explore')}`}</Text>
      </Pressable>
    );
  }

  beforeEach(() => AsyncStorage.clear());

  it('cambia lingua dal Profilo e la ricorda', async () => {
    await render(
      <I18nProvider deviceTags={['it-IT']}>
        <Probe />
      </I18nProvider>
    );
    expect(screen.getByTestId('value')).toHaveTextContent('it:Esplora');
    await userEvent.press(screen.getByRole('button'));
    expect(screen.getByTestId('value')).toHaveTextContent(/^pl:/);
    expect(await AsyncStorage.getItem('sh.language')).toBe('pl');
  });

  it('rilegge la scelta salvata', async () => {
    await AsyncStorage.setItem('sh.language', 'en');
    await render(
      <I18nProvider deviceTags={['it-IT']}>
        <Probe />
      </I18nProvider>
    );
    expect(await screen.findByText('en:Explore')).toBeOnTheScreen();
  });
});

describe('ripiego di formatRange (motori senza il metodo)', () => {
  it('unisce le due date e non ripete quando coincidono', () => {
    class Fake {
      format(date: Date) {
        return date.toISOString().slice(0, 10);
      }
    }
    installFormatRangeFallback(Fake as never);
    const formatter = new Fake() as unknown as { formatRange(a: Date, b: Date): string };
    expect(formatter.formatRange(new Date('2026-12-01'), new Date('2026-12-03'))).toBe('2026-12-01 – 2026-12-03');
    expect(formatter.formatRange(new Date('2026-12-01'), new Date('2026-12-01'))).toBe('2026-12-01');
  });

  it('non tocca il metodo nativo', () => {
    const native = Intl.DateTimeFormat.prototype.formatRange;
    installFormatRangeFallback();
    expect(Intl.DateTimeFormat.prototype.formatRange).toBe(native);
  });
});
