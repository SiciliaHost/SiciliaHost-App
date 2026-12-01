import { colors, fonts, type } from '@/theme';
import { fontAssets } from '@/theme/fontAssets';

type Rgb = [number, number, number];

function parse(color: string, on: Rgb = [255, 255, 255]): Rgb {
  if (color.startsWith('#')) return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as Rgb;
  const [r, g, b, a] = color.match(/[\d.]+/g)!.map(Number);
  return [r, g, b].map((c, i) => c * a + on[i] * (1 - a)) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const [x, y, z] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

function contrast(foreground: string, background: string): number {
  const bg = parse(background);
  const [a, b] = [luminance(parse(foreground, bg)), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

describe('token di DESIGN.md', () => {
  it('ha i colori dell’identità', () => {
    expect(colors).toMatchObject({
      ombra: '#211E18',
      calce: '#FBF5E9',
      calcePuro: '#FFFDF7',
      sole: '#EBA83B',
      cielo: '#1C63C4',
      corallo: '#C9481F',
      verde: '#2F7A47',
    });
  });

  it.each([
    ['ombra', 'calce'],
    ['ombra70', 'calce'],
    ['ombra45', 'calce'],
    ['ombra45', 'calcePuro'],
    ['calcePuro', 'corallo'],
    ['calcePuro', 'coralloFondo'],
    ['coralloFondo', 'calce'],
    ['calce', 'cielo'],
    ['verde', 'calcePuro'],
    ['soleScuro', 'calcePuro'],
    ['soleScuro', 'calce'],
    ['calce', 'ombra'],
  ] as const)('%s su %s raggiunge il contrasto AA (4.5)', (foreground, background) => {
    expect(contrast(colors[foreground], colors[background])).toBeGreaterThanOrEqual(4.5);
  });

  it('DESIGN.md riporta gli stessi colori del tema', () => {
    const frontmatter = require('fs').readFileSync('DESIGN.md', 'utf8').split('---')[1] as string;
    const block = frontmatter.split('colors:')[1].split('typography:')[0];
    const documented = Object.fromEntries(
      [...block.matchAll(/^ {2}([a-z0-9-]+): "(.+)"$/gm)].map(([, name, value]) => [name, value])
    );
    const camel = (name: string) => name.replace(/-(\w)/g,(_m, letter: string) => letter.toUpperCase());
    expect(Object.fromEntries(Object.entries(documented).map(([name, value]) => [camel(name), value]))).toEqual(colors);
  });

  it('ogni famiglia usata dal tema ha il suo file caricato', () => {
    for (const family of Object.values(fonts)) expect(Object.keys(fontAssets)).toContain(family);
  });

  it('il monospazio è solo per prezzi e date', () => {
    const mono = Object.entries(type).filter(([, style]) => String(style.fontFamily).startsWith('JetBrains'));
    expect(mono.map(([name]) => name).sort()).toEqual(['date', 'price']);
  });
});
