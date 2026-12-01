// Gli sfondi tematici dei sei mondi: illustrazioni piatte, da manifesto, disegnate nel codice
// (react-native-svg). Nessuna foto, nessun file da scaricare, nessun credito da citare: il peso è
// quello del codice. Una sola tavola 320×200 per mondo, ritagliata con «slice» in qualunque
// riquadro (pulsante 4:3, testata larga); il soggetto sta al centro (x 40-280, y 30-170) così il
// ritaglio non lo taglia. Colori: il tema, con Sole come punto di luce in ogni tavola.
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors } from '@/theme';

import { SEA_TEAL, type GuideWorldId } from '../worlds';

const W = 320;
const H = 200;

/** Il campo di colore su cui poggia ogni tavola (la fascia sotto usa l'accento del mondo). */
export const ART_FIELD: Record<GuideWorldId, string> = {
  aeroporto: colors.cielo,
  spiagge: SEA_TEAL,
  cibo: colors.coralloFondo,
  musei: colors.sole,
  gite: colors.verde,
  numeri: colors.ombra,
};

function Aeroporto(): ReactNode {
  return (
    <>
      <Circle cx={252} cy={58} r={26} fill={colors.sole} />
      {/* La costa a ovest di Palermo: monti lontani e, più vicini, i campi */}
      <Path d="M0 152 L48 118 L92 138 L150 96 L212 140 L262 122 L320 150 V200 H0Z" fill={colors.ombra} opacity={0.22} />
      <Path d="M0 176 Q80 160 160 170 T320 164 V200 H0Z" fill={colors.ombra} opacity={0.34} />
      <Path d="M18 134 L98 112" stroke={colors.calcePuro} strokeWidth={3} strokeLinecap="round" strokeDasharray="2 9" opacity={0.7} />
      <G transform="translate(158 92) rotate(-14)">
        <Path d="M-60 0 Q-60 -6 -50 -6 L50 -6 Q72 -4 78 0 Q72 4 50 6 L-50 6 Q-60 6 -60 0Z" fill={colors.calcePuro} />
        <Path d="M-5 -5 L-30 -50 L-17 -50 L28 -5Z" fill={colors.calcePuro} />
        <Path d="M-5 5 L-30 50 L-17 50 L28 5Z" fill={colors.calcePuro} />
        <Path d="M-52 -4 L-67 -21 L-58 -21 L-40 -4Z" fill={colors.calcePuro} />
        <Path d="M-52 4 L-67 21 L-58 21 L-40 4Z" fill={colors.calcePuro} />
        <Circle cx={62} cy={0} r={2.4} fill={colors.sole} />
      </G>
    </>
  );
}

const UMBRELLA_FEET = [200, 213.3, 226.7, 240, 253.3, 266.7, 280];

function Spiagge(): ReactNode {
  const bow = (x: number) => 240 + (x - 240) * 0.96;
  return (
    <>
      <Circle cx={74} cy={56} r={28} fill={colors.sole} />
      <Path d="M0 108 Q20 98 40 108 T80 108 T120 108 T160 108 T200 108 T240 108 T280 108 T320 108 V132 H0Z" fill={colors.calcePuro} opacity={0.14} />
      <Path d="M0 126 Q20 116 40 126 T80 126 T120 126 T160 126 T200 126 T240 126 T280 126 T320 126 V150 H0Z" fill={colors.calcePuro} opacity={0.2} />
      <Path d="M0 144 Q20 134 40 144 T80 144 T120 144 T160 144 T200 144 T240 144 T280 144 T320 144 V170 H0Z" fill={colors.calcePuro} opacity={0.28} />
      <Path d="M0 170 Q90 150 180 162 T320 154 V200 H0Z" fill={colors.calce} />
      <Path d="M236 88 L232 176" stroke={colors.ombra} strokeWidth={3} strokeLinecap="round" />
      {UMBRELLA_FEET.slice(0, -1).map((foot, index) => {
        const next = UMBRELLA_FEET[index + 1];
        return (
          <Path
            key={foot}
            d={`M240 86 Q ${bow(foot)} 92 ${foot} 118 L${next} 118 Q ${bow(next)} 92 240 86 Z`}
            fill={index % 2 === 0 ? colors.calcePuro : colors.corallo}
          />
        );
      })}
      <Ellipse cx={150} cy={178} rx={46} ry={5} fill={colors.ombra} opacity={0.1} />
    </>
  );
}

function Cibo(): ReactNode {
  const stripes = Array.from({ length: 8 }, (_, index) => index * 40);
  return (
    <>
      {stripes.map((x, index) => (
        <Path key={x} d={`M${x} 0 h40 v34 a20 20 0 0 1 -40 0 z`} fill={index % 2 === 0 ? colors.sole : colors.calcePuro} />
      ))}
      <Ellipse cx={160} cy={176} rx={70} ry={9} fill={colors.ombra} opacity={0.25} />
      {/* L'arancina, a punta come a Palermo */}
      <Path d="M160 74 C204 98 218 140 198 162 C184 178 136 178 122 162 C102 140 116 98 160 74Z" fill={colors.sole} />
      <Path d="M160 74 C204 98 218 140 198 162 C190 171 176 175 160 176 C186 160 190 112 160 74Z" fill={colors.soleScuro} opacity={0.35} />
      <Path d="M138 108 C146 94 152 90 156 88" stroke={colors.calcePuro} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.55} />
      {[
        [150, 128],
        [172, 118],
        [182, 144],
        [144, 152],
        [164, 160],
      ].map(([cx, cy]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.6} fill={colors.ombra} opacity={0.3} />
      ))}
    </>
  );
}

function arch(x: number, base: number, height: number, half: number): string {
  return `M${x - half} ${base} V${base - height + half} Q${x - half} ${base - height} ${x} ${base - height - half * 0.7} Q${x + half} ${base - height} ${x + half} ${base - height + half} V${base}Z`;
}

function Musei(): ReactNode {
  const domes: { x: number; r: number }[] = [
    { x: 104, r: 30 },
    { x: 166, r: 38 },
    { x: 228, r: 27 },
  ];
  return (
    <>
      <Circle cx={58} cy={52} r={15} fill={colors.calcePuro} opacity={0.65} />
      <Rect x={0} y={170} width={W} height={30} fill={colors.soleScuro} />
      {domes.map(({ x, r }) => (
        <G key={x}>
          <Rect x={x - r - 2} y={132} width={(r + 2) * 2} height={38} fill={colors.calcePuro} />
          <Path d={`M${x - r} 132 A${r} ${r} 0 0 1 ${x + r} 132Z`} fill={colors.corallo} />
          <Path d={`M${x} ${132 - r} v-9`} stroke={colors.ombra} strokeWidth={2.5} strokeLinecap="round" />
          <Path d={arch(x, 170, 22, 7)} fill={colors.ombra} opacity={0.75} />
        </G>
      ))}
    </>
  );
}

function Gite(): ReactNode {
  return (
    <>
      <Circle cx={44} cy={52} r={16} fill={colors.sole} />
      {[
        [160, 56, 10],
        [172, 40, 13],
        [190, 28, 10],
      ].map(([cx, cy, r]) => (
        <Circle key={`${cx}`} cx={cx} cy={cy} r={r} fill={colors.calcePuro} opacity={0.5} />
      ))}
      <Path d="M52 172 L146 74 L166 82 L262 172Z" fill={colors.ombra} opacity={0.32} />
      <Path d="M146 74 L126 100 L141 94 L152 107 L163 92 L176 100 L166 82Z" fill={colors.calcePuro} />
      <Path d="M0 170 Q60 142 132 164 T262 160 T320 150 V200 H0Z" fill={colors.ombra} opacity={0.3} />
      <Path d="M112 200 C150 190 122 180 160 170" stroke={colors.sole} strokeWidth={5} strokeLinecap="round" strokeDasharray="10 8" fill="none" />
    </>
  );
}

function Numeri(): ReactNode {
  return (
    <>
      {[
        [78, 0.22],
        [54, 0.5],
        [30, 0.95],
      ].map(([r, opacity]) => (
        <Circle key={`${r}`} cx={160} cy={100} r={r} fill="none" stroke={colors.sole} strokeWidth={3} opacity={opacity} />
      ))}
      <Circle cx={160} cy={100} r={26} fill={colors.sole} />
      <G transform="translate(140.8 80.8) scale(1.6)">
        <Path
          d="M6.5 4h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z"
          fill="none"
          stroke={colors.ombra}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      <G opacity={0.9}>
        <Rect x={262} y={44} width={8} height={26} rx={2} fill={colors.calcePuro} />
        <Rect x={253} y={53} width={26} height={8} rx={2} fill={colors.calcePuro} />
      </G>
    </>
  );
}

const SCENES: Record<GuideWorldId, () => ReactNode> = { aeroporto: Aeroporto, spiagge: Spiagge, cibo: Cibo, musei: Musei, gite: Gite, numeri: Numeri };

export interface WorldArtProps {
  world: GuideWorldId;
  style?: StyleProp<ViewStyle>;
}

/** Riempie il suo contenitore (`width`/`height` del genitore). Decorativa: invisibile ai lettori di schermo. */
export function WorldArt({ world, style }: WorldArtProps) {
  const Scene = SCENES[world];
  return (
    <Svg
      testID={`guide-art:${world}`}
      width="100%"
      height="100%"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Rect x={0} y={0} width={W} height={H} fill={ART_FIELD[world]} />
      <Scene />
    </Svg>
  );
}
