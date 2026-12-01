// Fondamenta della Guida: pulsanti, guscio dei mondi, rotte, testi e contrasto degli accenti.
import { render, screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { ReactNode } from 'react';

import { GuideSection, GuideTiles, GuideWorld, GUIDE_WORLD_IDS, WORLD_STYLES } from '@/features/guide';
import { ART_FIELD } from '@/features/guide/art/WorldArt';
import { I18nProvider } from '@/i18n';
import { getMessages } from '@/i18n/messages';
import { colors } from '@/theme';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.setTimeout(30_000);
// Come in routes.test.tsx: il backend è finto e non risponde mai.
jest.mock('@/api/http', () => {
  const never = () => new Promise(() => undefined);
  return { ...jest.requireActual('@/api/http'), request: never, getJson: never, getJsonOrNull: never };
});
jest.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: () => () => new Promise(() => undefined) }));
jest.mock('@/api/firebase', () => {
  const auth = () => ({ currentUser: null, authStateReady: async () => undefined, _getPersistenceType: () => 'LOCAL' });
  return { DEFAULT_APP_NAME: '[DEFAULT]', GUEST_HUB_APP_NAME: 'guest-hub', firebaseApp: () => ({}), functionsClient: () => ({}), accountAuth: auth, guestHubAuth: auth };
});
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, next: (user: null) => void) => {
    next(null);
    return () => undefined;
  },
  signOut: async () => undefined,
  signInWithCustomToken: () => new Promise(() => undefined),
}));

type Tree = { [key: string]: string | Tree };
const flatten = (tree: Tree, prefix = ''): Record<string, string> =>
  Object.entries(tree).reduce<Record<string, string>>(
    (out, [key, value]) => Object.assign(out, typeof value === 'string' ? { [`${prefix}${key}`]: value } : flatten(value, `${prefix}${key}.`)),
    {}
  );

function luminance(hex: string): number {
  const channel = (offset: number) => {
    const v = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const wrap = (ui: ReactNode, language = 'it') => <I18nProvider deviceTags={[language]}>{ui}</I18nProvider>;

describe('sfondi e colori dei mondi', () => {
  it.each(GUIDE_WORLD_IDS)('%s: il testo calce puro sulla fascia ha contrasto ≥ 4,5:1', (world) => {
    expect(contrast(WORLD_STYLES[world].accent, colors.calcePuro)).toBeGreaterThanOrEqual(4.5);
  });
  it('ogni mondo ha una rotta /guida/<mondo> e un campo per la sua tavola', () => {
    for (const world of GUIDE_WORLD_IDS) {
      expect(WORLD_STYLES[world].href).toBe(`/guida/${world}`);
      expect(ART_FIELD[world]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe('testi della Guida', () => {
  it.each(['en', 'fr', 'pl'] as const)('%s: stesse chiavi dell’italiano nelle parti comuni e titoli dei sei mondi non vuoti', (language) => {
    const it = flatten((getMessages('it') as unknown as { app: { guide: Tree } }).app.guide);
    const other = flatten((getMessages(language) as unknown as { app: { guide: Tree } }).app.guide);
    // Il catalogo di un mondo può essere ancora vuoto in una lingua: il ripiego è l'italiano (mergeMessages).
    for (const key of Object.keys(it)) expect({ key, found: typeof other[key] }).toEqual({ key, found: 'string' });
    for (const world of GUIDE_WORLD_IDS) {
      expect(other[`tiles.${world}.title`].trim()).not.toBe('');
      expect(other[`tiles.${world}.subtitle`].trim()).not.toBe('');
    }
  });
});

describe('GuideTiles', () => {
  it('mostra i sei pulsanti con titolo e sottotitolo, e il tocco apre la rotta del mondo', async () => {
    const onOpen = jest.fn();
    await render(wrap(<GuideTiles onOpen={onOpen} />));
    expect(screen.getAllByRole('button')).toHaveLength(6);
    expect(screen.getByRole('button', { name: /^Numeri utili\. / })).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: /^Spiagge\. / }));
    expect(onOpen).toHaveBeenCalledWith('spiagge');
  });
  it('in inglese i titoli sono tradotti', async () => {
    await render(wrap(<GuideTiles />, 'en'));
    expect(screen.getByRole('button', { name: /^Airport transfers\. / })).toBeOnTheScreen();
  });
});

describe('GuideWorld', () => {
  it('banner con titolo, sezioni e nota sulle fonti', async () => {
    await render(
      wrap(
        <GuideWorld world="cibo" testID="route:guida/cibo">
          <GuideSection title="Prova" description="Una sezione">
            {null}
          </GuideSection>
        </GuideWorld>
      )
    );
    expect(screen.getByTestId('route:guida/cibo')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Cibo di strada e mercati' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Prova' })).toBeOnTheScreen();
    expect(screen.getByTestId('guide-sources-note')).toBeOnTheScreen();
    expect(screen.getByTestId('guide-art:cibo', { includeHiddenElements: true })).toBeOnTheScreen();
  });
});

describe('rotte della Guida', () => {
  it.each([['/guida', 'guida/index'], ...GUIDE_WORLD_IDS.map((w) => [`/guida/${w}`, `guida/${w}`])])('%s apre %s', async (path, file) => {
    await renderRouter('./src/app', { initialUrl: path });
    expect(await screen.findByTestId(`route:${file}`)).toBeOnTheScreen();
  });
  it('il pulsante della Guida apre il mondo e «Torna alla Guida» riporta all’elenco', async () => {
    await renderRouter('./src/app', { initialUrl: '/guida' });
    await screen.findByTestId('route:guida/index');
    await userEvent.press(screen.getByTestId('guide-tile:spiagge'));
    expect(await screen.findByTestId('route:guida/spiagge')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: /Torna alla Guida|Back to the guide/ }));
    expect(await screen.findByTestId('route:guida/index')).toBeOnTheScreen();
  });
});
