// La freccia della manovra: stessa griglia 24, tratto e punto Sole delle icone dell'app (`@/ui` Icon),
// che non ha le svolte. Disegnate per la destra; a sinistra si specchiano.
import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme';

import type { Maneuver } from '../engine';

const UP = 'M12 20V5M7 10l5-5 5 5';
const SHAPES = {
  straight: UP,
  depart: UP,
  slight: 'M9 20v-7l7-7M9.5 6H16v6.5',
  turn: 'M7 20v-6a4 4 0 0 1 4-4h7M14 6l4 4-4 4',
  sharp: 'M8 20V8a2 2 0 0 1 3.4-1.4L17 12M17 6.5V12h-5.5',
  uturn: 'M7 20V10a5 5 0 0 1 10 0v8M13 14l4 4 4-4',
  // La tappa: un segnaposto.
  arrive: 'M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z',
} as const;

function shapeOf(maneuver: Maneuver): { d: string; mirrored: boolean } {
  const mirrored = maneuver.endsWith('left') || maneuver === 'uturn';
  if (maneuver.startsWith('slight')) return { d: SHAPES.slight, mirrored };
  if (maneuver.startsWith('sharp')) return { d: SHAPES.sharp, mirrored };
  if (maneuver === 'left' || maneuver === 'right') return { d: SHAPES.turn, mirrored };
  return { d: SHAPES[maneuver as 'straight' | 'depart' | 'uturn' | 'arrive'], mirrored };
}

export function TurnArrow({ maneuver, size = 56, color = colors.calcePuro }: { maneuver: Maneuver; size?: number; color?: string }) {
  const { d, mirrored } = shapeOf(maneuver);
  return (
    <Svg testID={`turn-arrow:${maneuver}`} width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <G transform={mirrored ? 'translate(24 0) scale(-1 1)' : undefined}>
        <Path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {maneuver === 'arrive' ? <Circle cx={12} cy={10.5} r={2} fill={colors.sole} /> : null}
      </G>
    </Svg>
  );
}
