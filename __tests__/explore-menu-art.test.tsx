// Le tavole dei quattro pulsanti del megamenù: contrasto della fascia, montaggio e colori del tema.
import { render, screen } from '@testing-library/react-native';
import { isValidElement, type ReactElement, type ReactNode } from 'react';

import { MENU_ART_FIELD, MenuArt, type MenuEntry } from '@/features/explore/components/MenuArt';
import { colors } from '@/theme';

const ENTRIES: MenuEntry[] = ['search', 'events', 'guide', 'profile'];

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

/**
 * Tutti i colori (`fill`, `stroke`) della tavola, letti dagli elementi React prima di
 * react-native-svg (che li converte in numeri). Le scene sono funzioni senza hook: si espandono;
 * gli elementi di react-native-svg sono classi: se ne leggono le proprietà e i figli.
 */
function paints(node: ReactNode, out: Set<string> = new Set()): Set<string> {
  if (Array.isArray(node)) {
    for (const child of node) paints(child, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  const element = node as ReactElement<Record<string, unknown> & { children?: ReactNode }>;
  const { type, props } = element;
  if (typeof type === 'function' && !(type.prototype as { isReactComponent?: unknown } | undefined)?.isReactComponent) {
    return paints((type as (p: typeof props) => ReactNode)(props), out);
  }
  for (const key of ['fill', 'stroke'] as const) {
    const value = props[key];
    if (typeof value === 'string') out.add(value);
  }
  return paints(props.children, out);
}

describe('tavole del megamenù', () => {
  it.each(ENTRIES)('%s: il testo calce puro sulla fascia ha contrasto ≥ 4,5:1', (entry) => {
    expect(contrast(MENU_ART_FIELD[entry].accent, colors.calcePuro)).toBeGreaterThanOrEqual(4.5);
  });

  it('i quattro campi sono colori pieni del tema, diversi tra loro', () => {
    const fields = ENTRIES.map((entry) => MENU_ART_FIELD[entry].field);
    for (const field of fields) expect(field).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(new Set(fields).size).toBe(ENTRIES.length);
  });

  it.each(ENTRIES)('%s: la tavola si monta ed è nascosta ai lettori di schermo', async (entry) => {
    await render(<MenuArt entry={entry} />);
    expect(screen.queryByTestId(`menu-art:${entry}`)).toBeNull();
    expect(screen.getByTestId(`menu-art:${entry}`, { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it.each(ENTRIES)('%s: usa solo i colori del tema', (entry) => {
    const allowed = new Set<string>([...Object.values(colors), 'none']);
    const used = paints(MenuArt({ entry }));
    // Il campo, almeno un altro colore e il Sole come punto di luce.
    expect(used.has(MENU_ART_FIELD[entry].field)).toBe(true);
    expect(used.size).toBeGreaterThan(2);
    expect(used.has(colors.sole)).toBe(true);
    expect([...used].filter((color) => !allowed.has(color))).toEqual([]);
  });
});
