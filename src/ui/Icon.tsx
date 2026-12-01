// Icone disegnate (mai caratteri di testo al posto di un'icona). Quelle di navigazione sono i
// tracciati di site/src/components/NavIcon.tsx: griglia 24, tratto 1,75, un punto Sole.
import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

export type IconName = 'explore' | 'stays' | 'experiences' | 'events' | 'messages' | 'profile' | 'back' | 'close' | 'search';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color = colors.ombra }: IconProps) {
  const stroke = { fill: 'none', stroke: color, strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const dot = (cx: number, cy: number, r = 1.1) => <Circle cx={cx} cy={cy} r={r} fill={colors.sole} />;
  const paths: Record<IconName, ReactNode> = {
    explore: (
      <>
        <Path {...stroke} d="M4 11.5 12 4l8 7.5" />
        <Path {...stroke} d="M6 10v9a1 1 0 0 0 1 1h4v-6h2v6h4a1 1 0 0 0 1-1v-9" />
        {dot(12, 4)}
      </>
    ),
    stays: (
      <>
        <Path {...stroke} d="M3.5 19V6" />
        <Path {...stroke} d="M3.5 15h17v4" />
        <Path {...stroke} d="M20.5 15v-3a2.5 2.5 0 0 0-2.5-2.5h-7V15" />
        {dot(7.2, 11.5)}
      </>
    ),
    experiences: (
      <>
        <Circle cx={12} cy={12} r={8.5} {...stroke} />
        <Path {...stroke} d="M15 9l-4.5 2-1.5 4.5 4.5-2 1.5-4.5Z" />
        {dot(12, 4.2, 1)}
      </>
    ),
    events: (
      <>
        <Rect x={3} y={5} width={18} height={15} rx={2} {...stroke} />
        <Path {...stroke} d="M3 10h18M8 3v4M16 3v4" />
        {dot(16.5, 14.5)}
      </>
    ),
    messages: (
      <>
        <Path {...stroke} d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4.5 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
        <Path {...stroke} d="M8 9.5h8M8 12.5h5" />
        {dot(19, 5)}
      </>
    ),
    profile: (
      <>
        <Circle cx={12} cy={8.5} r={3.5} {...stroke} />
        <Path {...stroke} d="M4.5 20c1.4-4 4-6 7.5-6s6.1 2 7.5 6" />
        {dot(12, 8.5, 1)}
      </>
    ),
    back: <Path {...stroke} d="M14.5 5.5 8 12l6.5 6.5" />,
    close: <Path {...stroke} d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
    search: (
      <>
        <Circle cx={10.5} cy={10.5} r={6} {...stroke} />
        <Path {...stroke} d="m15 15 5 5" />
      </>
    ),
  };
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {paths[name]}
    </Svg>
  );
}
