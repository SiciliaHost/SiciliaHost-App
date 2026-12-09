// Icone disegnate (mai caratteri di testo al posto di un'icona). Quelle di navigazione sono i
// tracciati di site/src/components/NavIcon.tsx; le altre seguono le stesse regole: griglia 24,
// tratto 1,75, un punto Sole.
import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

export const ICON_NAMES = [
  'explore', 'stays', 'experiences', 'events', 'messages', 'profile', 'back', 'close', 'search',
  'info', 'wifi', 'pin', 'calendar', 'rules', 'key', 'bed', 'users', 'globe', 'shield', 'help',
  'logout', 'phone', 'tips', 'clock', 'photos', 'price', 'home', 'bus', 'train',
  'check', 'forward', 'map', 'directions', 'ticket',
] as const;

export type IconName = (typeof ICON_NAMES)[number];

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color = colors.ombra }: IconProps) {
  const stroke = { fill: 'none', stroke: color, strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const dot = (cx: number, cy: number, r = 1.1) => <Circle cx={cx} cy={cy} r={r} fill={colors.sole} />;
  const draw = (d: string, accent?: [number, number]) => (
    <>
      <Path {...stroke} d={d} />
      {accent ? dot(...accent) : null}
    </>
  );
  const calendar = (
    <>
      <Rect x={3} y={5} width={18} height={15} rx={2} {...stroke} />
      <Path {...stroke} d="M3 10h18M8 3v4M16 3v4" />
      {dot(16.5, 14.5)}
    </>
  );
  const paths: Record<IconName, ReactNode> = {
    explore: draw('M4 11.5 12 4l8 7.5M6 10v9a1 1 0 0 0 1 1h4v-6h2v6h4a1 1 0 0 0 1-1v-9', [12, 4]),
    stays: draw('M3.5 19V6M3.5 15h17v4M20.5 15v-3a2.5 2.5 0 0 0-2.5-2.5h-7V15', [7.2, 11.5]),
    experiences: (
      <>
        <Circle cx={12} cy={12} r={8.5} {...stroke} />
        <Path {...stroke} d="M15 9l-4.5 2-1.5 4.5 4.5-2 1.5-4.5Z" />
        {dot(12, 4.2, 1)}
      </>
    ),
    events: calendar,
    calendar,
    messages: draw('M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4.5 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 9.5h8M8 12.5h5', [19, 5]),
    profile: (
      <>
        <Circle cx={12} cy={8.5} r={3.5} {...stroke} />
        <Path {...stroke} d="M4.5 20c1.4-4 4-6 7.5-6s6.1 2 7.5 6" />
        {dot(12, 8.5, 1)}
      </>
    ),
    back: draw('M14.5 5.5 8 12l6.5 6.5'),
    forward: draw('M9.5 5.5 16 12l-6.5 6.5'),
    check: draw('M5 12.5l4.5 4.5L19 7.5'),
    close: draw('M6.5 6.5l11 11M17.5 6.5l-11 11'),
    search: (
      <>
        <Circle cx={10.5} cy={10.5} r={6} {...stroke} />
        <Path {...stroke} d="m15 15 5 5" />
      </>
    ),
    info: (
      <>
        <Circle cx={12} cy={12} r={8.5} {...stroke} />
        <Path {...stroke} d="M12 11v5" />
        {dot(12, 8, 1.2)}
      </>
    ),
    wifi: draw('M3.5 9.5a13 13 0 0 1 17 0M6.5 13a8.5 8.5 0 0 1 11 0M9.5 16.3a4.2 4.2 0 0 1 5 0', [12, 19.3]),
    pin: draw('M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11Z', [12, 10]),
    rules: draw('M9 7h10M9 12h10M9 17h10M5 7h.1M5 17h.1', [5, 12]),
    key: (
      <>
        <Circle cx={8} cy={12} r={4} {...stroke} />
        <Path {...stroke} d="M12 12h9M18 12v3.5M21 12v2.5" />
        {dot(8, 12)}
      </>
    ),
    bed: draw('M3.5 19V6M3.5 15h17v4M20.5 15v-3a2.5 2.5 0 0 0-2.5-2.5h-7V15', [7.2, 11.5]),
    users: (
      <>
        <Circle cx={9} cy={9} r={3} {...stroke} />
        <Path {...stroke} d="M3.5 19c1-3.2 3-4.8 5.5-4.8s4.5 1.6 5.5 4.8M15.5 6.5a3 3 0 0 1 0 5.4M17 14.6c1.8.7 3 2.2 3.5 4.4" />
        {dot(9, 9, 1)}
      </>
    ),
    globe: (
      <>
        <Circle cx={12} cy={12} r={8.5} {...stroke} />
        <Path {...stroke} d="M3.5 12h17M12 3.5c-5 5-5 12 0 17M12 3.5c5 5 5 12 0 17" />
        {dot(12, 12)}
      </>
    ),
    shield: draw('M12 3.5 19 6v5.500c0 4.5-3 7.5-7 9-4-1.500-7-4.500-7-9V6l7-2.500ZM9 12l2 2 4-4', [12, 3.5]),
    help: (
      <>
        <Circle cx={12} cy={12} r={8.5} {...stroke} />
        <Path {...stroke} d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .900-1 1.700" />
        {dot(12, 16.6, 1.2)}
      </>
    ),
    logout: draw('M10 4.500H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h4M14.500 8l4 4-4 4M18.500 12H9.500', [5, 12]),
    phone: draw('M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A15.500 15.500 0 0 1 4.500 6.200 2 2 0 0 1 6.500 4Z', [16.500, 6.500]),
    tips: draw('M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.700.600-1 1.300-1 2h-5c0-.700-.300-1.400-1-2Z', [12, 9]),
    clock: (
      <>
        <Circle cx={12} cy={12} r={8.5} {...stroke} />
        <Path {...stroke} d="M12 7.500V12l3 2" />
        {dot(12, 12)}
      </>
    ),
    photos: (
      <>
        <Rect x={3.5} y={5} width={17} height={14} rx={2} {...stroke} />
        <Path {...stroke} d="m4 16.500 5-4.500 4 3.500 3-2.500 4.500 4" />
        {dot(15.5, 9.5, 1.3)}
      </>
    ),
    price: draw('M16.500 6.500a6.500 6.500 0 1 0 0 11M4.500 10h8M4.500 14h8', [18.500, 12]),
    home: draw('M4 11.5 12 4l8 7.5M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9', [12, 14.500]),
    map: draw('M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2v-13ZM9 4.5v13M15 6.5v13', [12, 11.5]),
    train: draw('M7 3.500h10a2 2 0 0 1 2 2V15a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5.500a2 2 0 0 1 2-2ZM5 10.500h14M8 21l2-3M16 21l-2-3', [8.500, 14]),
    directions: draw('M12 3.500 20.500 12 12 20.500 3.500 12 12 3.500ZM9.500 15v-3a1.500 1.500 0 0 1 1.500-1.500h3.500M13 8l2.500 2.500L13 13', [12, 3.500]),
    ticket: draw('M4 8a1.500 1.500 0 0 0 0 8v1.500h16V16a1.500 1.500 0 0 0 0-8V6.500H4V8ZM14.500 6.500v2M14.500 11v2M14.500 15.500v2', [8.500, 12]),
    bus: draw('M6 4.500h12a1 1 0 0 1 1 1V17H5V5.500a1 1 0 0 1 1-1ZM5 11.500h14M7.500 17v2.500M16.500 17v2.500', [8.500, 14.300]),
  };
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {paths[name]}
    </Svg>
  );
}
