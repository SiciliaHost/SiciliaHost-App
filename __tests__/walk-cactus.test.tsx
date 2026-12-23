import { render, screen } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import * as Reanimated from 'react-native-reanimated';

import { Cactus, CACTUS_IMAGES, type CactusPose } from '@/features/walk/cactus';

const POSES: CactusPose[] = ['guide', 'story', 'arrived', 'lost'];
// Il Cactus è nascosto ai lettori di schermo: senza questa opzione le query non lo vedono.
const hidden = { includeHiddenElements: true };
const png = (file: string) => fs.readFileSync(path.join(__dirname, '..', 'assets', file));
const sideOf = (data: Buffer) => [data.readUInt32BE(16), data.readUInt32BE(20)];

afterEach(() => jest.restoreAllMocks());

describe('immagini del Cactus', () => {
  it('ogni posa ha la sua immagine', () => {
    expect(Object.keys(CACTUS_IMAGES).sort()).toEqual([...POSES].sort());
    for (const pose of POSES) expect(CACTUS_IMAGES[pose]).toBeDefined();
  });

  it('i file sono quadrati di 600 px, sotto i 150 KB e diversi fra loro', () => {
    const files = POSES.map((pose) => png(`cactus/${pose}.png`));
    for (const data of files) {
      expect(sideOf(data)).toEqual([600, 600]);
      expect(data.length).toBeLessThan(150 * 1024);
    }
    expect(new Set(files.map((data) => data.toString('base64'))).size).toBe(POSES.length);
  });

  it('le immagini delle notifiche hanno le misure giuste', () => {
    expect(sideOf(png('images/notification-icon.png'))).toEqual([96, 96]);
    expect(sideOf(png('images/notification-large.png'))).toEqual([512, 512]);
  });
});

describe('Cactus', () => {
  it('si monta, cambia posa e si smonta', async () => {
    const view = await render(<Cactus pose="guide" size={200} testID="cactus" />);
    expect(screen.getByTestId('cactus-guide', hidden).props.source).toBe(CACTUS_IMAGES.guide);

    for (const pose of ['story', 'arrived', 'lost', 'guide'] as const) {
      await view.rerender(<Cactus pose={pose} size={200} testID="cactus" />);
      expect(screen.getByTestId(`cactus-${pose}`, hidden).props.source).toBe(CACTUS_IMAGES[pose]);
    }
    await view.unmount();
  });

  it('è nascosto ai lettori di schermo', async () => {
    await render(<Cactus pose="guide" size={120} testID="cactus" />);
    expect(screen.queryByTestId('cactus')).toBeNull();
    const box = screen.getByTestId('cactus', hidden);
    expect(box.props.accessibilityElementsHidden).toBe(true);
    expect(box.props.importantForAccessibility).toBe('no-hide-descendants');
  });

  it('con «riduci movimento» non avvia animazioni', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    const repeat = jest.spyOn(Reanimated, 'withRepeat');
    const timing = jest.spyOn(Reanimated, 'withTiming');
    const view = await render(<Cactus pose="arrived" size={120} testID="cactus" />);
    await view.rerender(<Cactus pose="lost" size={120} testID="cactus" />);
    expect(repeat).not.toHaveBeenCalled();
    expect(timing).not.toHaveBeenCalled();
  });

  it('allo smontaggio ferma le animazioni', async () => {
    const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
    const view = await render(<Cactus pose="arrived" size={120} />);
    cancel.mockClear();
    await view.unmount();
    expect(cancel.mock.calls.length).toBeGreaterThanOrEqual(3);
  });
});
