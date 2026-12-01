// I disegni della casa: tracciati di site/src/components/property/HouseIcon.tsx e AmenityIcon.tsx
// (griglia 24, tratto 1,75, un punto Sole), più i pochi che servono solo all'app. Mai caratteri
// di testo al posto di un'icona.
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { AMENITY_KEYS, type AmenityKey, type ServiceCategory } from '@/site/types';
import { colors } from '@/theme';

import type { HouseIconName } from '../house';

// Una stringa è un tracciato; ['o', x, y, r] un cerchio a tratto; ['•', x, y, r] il punto Sole;
// ['□', x, y, larghezza, altezza, raggio] un riquadro.
type Shape = string | ['o' | '•', number, number, number] | ['□', number, number, number, number, number];

type ExtraName =
  | 'kitchen' | 'tv' | 'fridge' | 'freezer' | 'oven' | 'stove' | 'microwave' | 'coffee'
  | 'van' | 'share' | 'minus' | 'plus' | 'filters' | 'chevron'
  | 'sky-clear' | 'sky-partly' | 'sky-partly-night' | 'sky-cloudy' | 'sky-fog' | 'sky-rain' | 'sky-sleet' | 'sky-snow' | 'sky-thunder';

export type DrawingName = HouseIconName | AmenityKey | ExtraName;

const sleeperBed = (left: number, right: number): Shape[] => [
  `M${left} 19v-7.5A1.5 1.5 0 0 1 ${left + 1.5} 10h${right - left - 3}a1.5 1.5 0 0 1 1.5 1.5V19M${left} 15h${right - left}`,
  `M${left + 2} 10V6.5A1.5 1.5 0 0 1 ${left + 3.5} 5h${right - left - 7}A1.5 1.5 0 0 1 ${right - 2} 6.5V10`,
];

// Il meteo: una nuvola sola, in alto (sotto c'è posto per pioggia, neve, fulmine) e un punto Sole.
const CLOUD_UP = 'M7.5 15A4 4 0 0 1 7 7.1 5.5 5.5 0 0 1 17.6 6.3 4.35 4.35 0 0 1 17 15Z';

const DRAWINGS: Record<DrawingName, Shape[]> = {
  guests: [['o', 9, 8, 3.2], 'M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5', 'M15.5 5.2a3 3 0 0 1 0 5.6M17.5 13.8c2 .6 3.5 2.4 3.5 5.2', ['•', 9, 8, 1]],
  bedrooms: ['M4 20V5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5V20', 'M2.5 20h19M14 4v16', ['•', 11.5, 12.5, 1.1]],
  beds: ['M3 18V7M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5', ['o', 7, 11.2, 1.8], ['•', 7, 11.2, 0.6]],
  bathrooms: ['M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2Z', 'M6 12V5.5A1.5 1.5 0 0 1 9 5.5M7 19l-1 2M17 19l1 2', ['•', 9, 8, 1]],
  size: [['□', 3.5, 3.5, 17, 17, 1.5], 'M8 16 16 8M12 8h4v4M12 16H8v-4', ['•', 17.5, 17.5, 1]],
  clock: [['o', 12, 12, 8.5], 'M12 7.5V12l3 2', ['•', 12, 12, 1]],
  calendar: [['□', 3.5, 5, 17, 15, 1.5], 'M3.5 9.5h17M8 3v4M16 3v4', ['•', 15.5, 15, 1.2]],
  shield: ['M12 3 4.5 6v5.5c0 4.4 3.1 8 7.5 9.5 4.4-1.5 7.5-5.1 7.5-9.5V6L12 3Z', 'm8.8 12 2.2 2.2 4.2-4.4'],
  card: [['□', 2.5, 5.5, 19, 13, 1.5], 'M2.5 10h19M6 15h4', ['•', 17, 15, 1.1]],
  id: [['□', 3, 4.5, 18, 15, 1.5], ['o', 9, 11, 2.3], 'M5.5 16.5c.6-1.6 2-2.5 3.5-2.5s2.9.9 3.5 2.5M14.5 9.5h3.5M14.5 13h3.5'],
  house: ['M3.5 11 12 4l8.5 7', 'M5.5 9.5V20h13V9.5', 'M10 20v-5h4v5', ['•', 12, 10.5, 1.1]],
  pin: ['M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z', ['o', 12, 9.8, 2.4], ['•', 12, 9.8, 0.9]],
  double: [...sleeperBed(3, 21), ['□', 6.5, 7.5, 4.5, 2.5, 1], ['□', 13, 7.5, 4.5, 2.5, 1]],
  queen: [...sleeperBed(3, 21), ['□', 6.5, 7.5, 4.5, 2.5, 1], ['□', 13, 7.5, 4.5, 2.5, 1], ['•', 12, 4, 1]],
  king: [...sleeperBed(2, 22), ['□', 5.5, 7.5, 5.5, 2.5, 1], ['□', 13, 7.5, 5.5, 2.5, 1], ['•', 12, 4, 1]],
  single: [...sleeperBed(7, 17), ['□', 10, 7.5, 4, 2.5, 1]],
  sofa_bed: ['M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3', 'M3 11.5A1.5 1.5 0 0 1 6 11.5V14h12v-2.5a1.5 1.5 0 0 1 3 0V18H3v-6.5ZM5 18v2M19 18v2', ['•', 12, 10, 1]],
  bunk: ['M5 3v18M19 3v18M5 9h14M5 17h14', ['□', 7, 6, 4, 2, 1], ['□', 7, 14, 4, 2, 1]],
  crib: ['M4 5v15M20 5v15M4 9h16M4 17h16M8 9v8M12 9v8M16 9v8', ['•', 12, 5.5, 1.2]],
  kitchen: ['M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7ZM3 10h18', 'M9 6c0-1.5 1-2 1-3.5M14 6c0-1.5 1-2 1-3.5', ['•', 12, 15, 1]],
  tv: [['□', 3, 6, 18, 12, 1.5], 'M9 3l3 3 3-3M9 21h6', ['•', 12, 12, 1]],
  pets: [['o', 7, 10, 1.8], ['o', 12, 7, 1.8], ['o', 17, 10, 1.8], 'M8 17c0-2.5 2-4.5 4-4.5s4 2 4 4.5c0 1.5-1.5 2.5-4 2.5s-4-1-4-2.5Z', ['•', 12, 16.5, 1]],
  smoking: [['□', 3, 15, 13, 3.5, 0.8], 'M19 15v3.5M21.5 15v3.5M19 11c0-1.8 2.5-1.8 2.5-4', ['•', 6, 16.8, 0.9]],
  party: ['M5 20 9 8l7 7-11 5Z', 'M13 5v2M18 9h2M16 3l1 2M19 13l2 1', ['•', 9, 15, 1]],
  child: [['o', 12, 7, 3], 'M6 20c0-3.5 2.7-6 6-6s6 2.5 6 6', ['•', 12, 7, 1]],
  moon: ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z', ['•', 16, 7, 1]],
  stairs: ['M3 20h5v-4h4v-4h4V8h5', ['•', 6, 14, 1]],
  elevator: [['□', 5, 3.5, 14, 17, 1.5], 'M12 3.5v17M9 10l-1.5-2L6 10M16 14l1.5 2 1.5-2', ['•', 12, 12, 1]],
  car: ['M4 15v-3l2-5h12l2 5v3M4 15h16v3h-3v-3M4 15v3h3v-3', ['•', 8, 12, 1]],
  key: [['o', 8, 12, 3.5], 'M11.5 12H21M17 12v3M20 12v2.5', ['•', 8, 12, 1]],
  coins: [['o', 12, 12, 8.5], 'M14.5 9.2A3.5 3.5 0 0 0 9 11v2a3.5 3.5 0 0 0 5.5 1.8M7.5 11h5M7.5 13h5'],
  walk: [['o', 13, 5, 1.8], 'M12 9l-2 4 3 3 1 5M12 9l3 3 3 1M10 13l-3 1', ['•', 13, 5, 0.7]],
  sea: ['M3 9c2 0 2-1.5 4.5-1.5S10 9 12 9s2.5-1.5 4.5-1.5S19 9 21 9M3 14c2 0 2-1.5 4.5-1.5S10 14 12 14s2.5-1.5 4.5-1.5S19 14 21 14M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2.5-1.5 4.5-1.5S19 19 21 19', ['•', 17, 4.5, 1.2]],
  building: ['M5 20V8l7-4 7 4v12M3 20h18M9 20v-5h6v5', ['•', 12, 10.5, 1.2]],
  cart: ['M3 4h2.5l2 11h10l2-8H7', ['o', 9, 19, 1.4], ['o', 17, 19, 1.4], ['•', 12, 10, 1]],
  plane: ['M21 4 3 11l6 2.5L11.5 20 14 14l7-10Z', ['•', 9, 13.5, 0.9]],
  cross: [['□', 4, 4, 16, 16, 2], 'M12 8v8M8 12h8', ['•', 12, 12, 1]],
  fork: ['M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M17 21V3c-2 1-3 4-3 8h3', ['•', 7, 15, 1]],
  bus: [['□', 4, 4, 16, 13, 2], 'M4 11h16M7 20v-3M17 20v-3', ['•', 8.5, 14, 0.9]],
  fridge: [['□', 6, 3, 12, 18, 2], 'M6 10h12M9 6v1.5M9 13v3', ['•', 14.5, 15.5, 1]],
  freezer: ['M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', 'M9.6 4.6 12 7l2.4-2.4M9.6 19.4 12 17l2.4 2.4', ['•', 12, 12, 1.1]],
  oven: [['□', 4, 4, 16, 16, 2], 'M4 9h16M12 6.5h4.5', ['□', 7.5, 12, 9, 5, 1], ['•', 8, 6.5, 1]],
  stove: [['□', 3, 5, 18, 14, 2], ['o', 8.5, 12, 2.6], ['o', 15.5, 12, 2.6], ['•', 8.5, 12, 0.9]],
  microwave: [['□', 3, 6, 18, 12, 2], ['□', 6, 9, 8.5, 6, 1], 'M17.5 9.5v2', ['•', 17.5, 14.5, 0.9]],
  coffee: ['M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z', 'M16 10.5h1.5a2.5 2.5 0 0 1 0 5h-1.9M8.5 6c0-1.2.8-1.6.8-2.8M12 6c0-1.2.8-1.6.8-2.8', ['•', 10.5, 13.5, 1]],
  wifi: ['M4 9a12 12 0 0 1 16 0', 'M7 12.5a7.5 7.5 0 0 1 10 0', 'M10 16a3.5 3.5 0 0 1 4 0', ['•', 12, 19, 1.4]],
  air_conditioning: [['□', 3, 6, 18, 6, 1.5], 'M6 15v3M11 15v4M16 15v3', ['•', 19, 9, 1.2]],
  heating: ['M12 3c2 3-1 4-1 6.5A3.5 3.5 0 0 0 15 13c0 3.5-2.5 6-6 6s-6-2.5-6-6c0-2.5 1.5-4 3-5.5C7.5 6 9 4.5 12 3Z', ['•', 10, 16, 1.2]],
  pool: ['M3 10h18M3 14h18', 'M3 18c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0', ['•', 18, 6, 1.4]],
  sea_view: [['o', 7, 7, 3], 'M2 15l5-5 4 4 5-6 6 7', 'M2 19h20', ['•', 7, 7, 1]],
  parking: [['□', 3, 3, 18, 18, 3], 'M9 17V7h4a3 3 0 0 1 0 6H9', ['•', 17, 6, 1.1]],
  washing_machine: [['□', 3, 3, 18, 18, 2], ['o', 12, 13, 5], 'M9 13a3 3 0 0 0 5 2.2', ['•', 7, 6, 0.9]],
  dishwasher: [['□', 4, 3, 16, 18, 2], 'M7 9h10M7 13h10M7 17h6', ['•', 17.5, 6, 1]],
  terrace_balcony: ['M3 21V9M21 21V9M3 9h18', 'M6 21v-8M10 21v-8M14 21v-8M18 21v-8', ['•', 12, 5, 1.4]],
  workspace: [['□', 4, 5, 16, 10, 1.5], 'M2 19h20M9 19l1-4h4l1 4', ['•', 17, 8, 1]],
  // Solo dell'app.
  van: ['M4 15V8.5A2.5 2.5 0 0 1 6.5 6h8.6a2.5 2.5 0 0 1 2 1l2.4 3.2a2.5 2.5 0 0 1 .5 1.5V15M4 15h16M4 15v1.5M20 15v1.5M7.5 18.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Zm9 0a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z'],
  share: ['M12 14V3.500M8 7l4-4 4 4M6 11.500H5.500a1 1 0 0 0-1 1V19a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-6.500a1 1 0 0 0-1-1H18'],
  minus: ['M6 12h12'],
  plus: ['M6 12h12M12 6v12'],
  filters: ['M4 7h10M18 7h2M4 17h2M10 17h10', ['o', 16, 7, 2], ['o', 8, 17, 2]],
  chevron: ['M6 9.500 12 15.500l6-6'],
  'sky-clear': [['o', 12, 12, 4], 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4', ['•', 12, 12, 1.2]],
  'sky-partly': [['o', 8, 8, 2.8], 'M8 2.5v1.2M2.5 8h1.2M4.1 4.1l.9.9M11.9 4.1 11 5', 'M9.5 19.5a3.5 3.5 0 0 1-.4-6.97 4.8 4.8 0 0 1 9.2 1.2 3.6 3.6 0 0 1-.8 5.77Z', ['•', 8, 8, 1]],
  'sky-partly-night': ['M10 3.2a4.3 4.3 0 1 0 5.3 6.2A3.6 3.6 0 0 1 10 3.2Z', 'M9.5 19.5a3.5 3.5 0 0 1-.4-6.97 4.8 4.8 0 0 1 9.2 1.2 3.6 3.6 0 0 1-.8 5.77Z', ['•', 14, 4.5, 0.9]],
  'sky-cloudy': ['M7.5 19A4.5 4.5 0 0 1 7 10.1 6 6 0 0 1 18.6 9.2 4.9 4.9 0 0 1 17.5 19Z', ['•', 12, 14.5, 1.1]],
  'sky-fog': [CLOUD_UP, 'M4 18h16M7 21.5h10', ['•', 12, 11, 1]],
  'sky-rain': [CLOUD_UP, 'M8 18.5 7 21.5M12 18.5l-1 3M16 18.5l-1 3', ['•', 12, 11, 1]],
  'sky-sleet': [CLOUD_UP, 'M8 18.5 7 21.5M16 18.5l-1 3M12 19.5h.01M12 22h.01', ['•', 12, 11, 1]],
  'sky-snow': [CLOUD_UP, 'M8 19h.01M12 21.5h.01M16 19h.01M10 21.8h.01M14 19.2h.01', ['•', 12, 11, 1]],
  'sky-thunder': [CLOUD_UP, 'M12.8 16 10 20h3.8l-2 3', ['•', 12, 11, 1]],
};

export interface DrawingProps {
  name: DrawingName;
  size?: number;
  color?: string;
}

export function Drawing({ name, size = 24, color = colors.verde }: DrawingProps) {
  const stroke = { fill: 'none', stroke: color, strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {DRAWINGS[name].map((shape, index) => {
        if (typeof shape === 'string') return <Path key={index} {...stroke} d={shape} />;
        if (shape[0] === '□') {
          const [, x, y, width, height, round] = shape;
          return <Rect key={index} {...stroke} x={x} y={y} width={width} height={height} rx={round} />;
        }
        const [kind, cx, cy, r] = shape;
        return kind === 'o' ? <Circle key={index} {...stroke} cx={cx} cy={cy} r={r} /> : <Circle key={index} cx={cx} cy={cy} r={r} fill={colors.sole} />;
      })}
    </Svg>
  );
}

// Come site/src/components/property/ServiceIcon.tsx: i dieci servizi storici e quelli di cucina
// hanno un disegno proprio, gli altri quello della categoria.
const KEY_DRAWING: Record<string, DrawingName> = {
  refrigerator: 'fridge', freezer: 'freezer', oven: 'oven', stove: 'stove', microwave: 'microwave',
  coffee_machine: 'coffee', moka: 'coffee', kettle: 'coffee', dishes_cutlery: 'fork', dining_table: 'fork',
};

const CATEGORY_DRAWING: Record<ServiceCategory, DrawingName> = {
  kitchen: 'kitchen', bathroom: 'bathrooms', bedroom: 'beds', climate: 'air_conditioning', entertainment: 'tv',
  outdoor: 'terrace_balcony', work: 'workspace', family: 'crib', safety: 'shield',
};

export function serviceDrawing(key: string, category: ServiceCategory): DrawingName {
  if ((AMENITY_KEYS as readonly string[]).includes(key)) return key as AmenityKey;
  // hasOwn: una chiave scritta dall'host come «constructor» non deve toccare Object.prototype.
  if (Object.hasOwn(KEY_DRAWING, key)) return KEY_DRAWING[key];
  return CATEGORY_DRAWING[category] ?? 'house';
}
