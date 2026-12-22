// Gli sfondi dei quattro pulsanti del megamenù della home (Palermo, Eventi, Soggiorni, Profilo): stesso
// linguaggio delle tavole dei mondi della Guida (`WorldArt`), illustrazioni piatte da manifesto
// disegnate nel codice, senza foto né file da scaricare. Una tavola 320×200 per voce, ritagliata
// con «slice» in qualunque riquadro; il soggetto sta al centro (x 40-280, y 30-170). Colori: solo il
// tema, con Sole come punto di luce in ogni tavola; i quattro campi sono distinti tra loro.
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors } from '@/theme';

const W = 320;
const H = 200;

export type MenuEntry = 'stays' | 'events' | 'guide' | 'profile';

/**
 * Campo pieno della tavola e accento della fascia del titolo (testo calce puro sopra: ogni accento
 * passa 4,5:1, lo controlla `__tests__/explore-menu-art.test.tsx`).
 */
export const MENU_ART_FIELD: Record<MenuEntry, { field: string; accent: string }> = {
  // Pomeriggio dorato sui vicoli: il giallo pieno, fascia nel giallo leggibile.
  stays: { field: colors.sole, accent: colors.soleScuro },
  // La sera della festa: il fondo è la notte, la fascia il corallo scuro dei fuochi.
  events: { field: colors.ombra, accent: colors.coralloFondo },
  // Il cielo di Palermo dietro le cupole rosse.
  guide: { field: colors.cielo, accent: colors.cielo },
  // Il verde del fico d'India: sobrio, per lo spazio personale.
  profile: { field: colors.verde, accent: colors.verde },
};

/** Arco a tutto sesto appena acuto (porte e finestre), base in basso. */
function arch(x: number, base: number, height: number, half: number): string {
  return `M${x - half} ${base} V${base - height + half} Q${x - half} ${base - height} ${x} ${base - height - half * 0.6} Q${x + half} ${base - height} ${x + half} ${base - height + half} V${base}Z`;
}

/** Soggiorni: la facciata di un palazzetto con il balcone in ferro battuto e la lente sul vicolo. */
function Stays(): ReactNode {
  const bars = [128, 138, 148, 158, 168, 178, 188];
  return (
    <>
      <Circle cx={270} cy={44} r={16} fill={colors.calcePuro} opacity={0.65} />
      {/* I tetti dietro: terrazze, un campanile, una cupoletta */}
      <Path
        d="M0 124 V100 H26 V92 H58 V106 H82 V80 H96 V70 H104 V80 H118 V112 H214 V96 Q228 80 242 96 V104 H272 V90 H320 V124Z"
        fill={colors.ombra}
        opacity={0.18}
      />
      {/* Le case accanto */}
      <Rect x={22} y={108} width={94} height={92} fill={colors.calce} />
      <Rect x={44} y={130} width={18} height={26} fill={colors.ombra} opacity={0.6} />
      <Rect x={36} y={130} width={8} height={26} fill={colors.verde} />
      <Rect x={62} y={130} width={8} height={26} fill={colors.verde} />
      <Rect x={204} y={122} width={104} height={78} fill={colors.calce} />
      <Rect x={262} y={140} width={18} height={24} fill={colors.ombra} opacity={0.6} />
      {/* Il palazzetto al centro */}
      <Rect x={112} y={56} width={96} height={144} fill={colors.calcePuro} />
      <Rect x={108} y={52} width={104} height={8} fill={colors.ombra} opacity={0.16} />
      <Path d={arch(160, 128, 46, 15)} fill={colors.ombra} opacity={0.75} />
      <Rect x={131} y={86} width={12} height={42} fill={colors.verde} />
      <Rect x={177} y={86} width={12} height={42} fill={colors.verde} />
      {/* Il balcone: soletta, ringhiera e una pianta */}
      <Rect x={120} y={128} width={80} height={5} fill={colors.ombra} />
      <Path d="M122 112 H198" stroke={colors.ombra} strokeWidth={2.5} strokeLinecap="round" />
      {bars.map((x) => (
        <Path key={x} d={`M${x} 112 V128`} stroke={colors.ombra} strokeWidth={2} />
      ))}
      <Circle cx={126} cy={102} r={9} fill={colors.verde} />
      <Rect x={120} y={104} width={12} height={8} fill={colors.corallo} />
      <Path d={arch(160, 200, 34, 12)} fill={colors.ombra} opacity={0.75} />
      {/* La lente sul vicolo */}
      <Circle cx={240} cy={92} r={26} fill={colors.calcePuro} opacity={0.35} />
      <Circle cx={240} cy={92} r={26} fill="none" stroke={colors.ombra} strokeWidth={7} />
      <Path d="M259 111 L280 132" stroke={colors.ombra} strokeWidth={11} strokeLinecap="round" />
    </>
  );
}

/** Raggi di un fuoco d'artificio attorno a (cx, cy). */
function burst(cx: number, cy: number, inner: number, outer: number, rays: number): string {
  return Array.from({ length: rays }, (_, index) => {
    const angle = (index / rays) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return `M${(cx + cos * inner).toFixed(1)} ${(cy + sin * inner).toFixed(1)} L${(cx + cos * outer).toFixed(1)} ${(cy + sin * outer).toFixed(1)}`;
  }).join(' ');
}

/** Punti di una curva quadratica (per le lampadine del festone). */
function onCurve(p0: [number, number], c: [number, number], p1: [number, number], t: number): [number, number] {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]];
}

const FESTOON: [number, number][] = [0.2, 0.4, 0.6, 0.8].flatMap((t) => [
  onCurve([0, 14], [80, 50], [160, 20], t),
  onCurve([160, 20], [240, 50], [320, 14], t),
]);

/** Eventi: la sera davanti al Teatro Massimo, festoni, lampioni e fuochi. */
function Events(): ReactNode {
  const columns = [116, 134, 152, 170, 188, 206];
  return (
    <>
      <Path d="M0 14 Q80 50 160 20 Q240 50 320 14" fill="none" stroke={colors.calcePuro} strokeWidth={1.5} opacity={0.4} />
      {FESTOON.map(([cx, cy]) => (
        <Circle key={`${cx.toFixed(0)}-${cy.toFixed(0)}`} cx={cx} cy={cy} r={3.5} fill={colors.sole} />
      ))}
      <Path d={burst(58, 70, 8, 24, 12)} stroke={colors.sole} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={58} cy={70} r={3} fill={colors.sole} />
      <Path d={burst(266, 66, 7, 20, 10)} stroke={colors.corallo} strokeWidth={3} strokeLinecap="round" />
      <Path d={burst(266, 66, 22, 27, 10)} stroke={colors.calcePuro} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
      {/* Il teatro: cupola, timpano, colonne e scalinata */}
      <Path d="M126 104 A34 34 0 0 1 194 104Z" fill={colors.sole} />
      <Rect x={156} y={60} width={8} height={12} fill={colors.sole} />
      <Rect x={100} y={112} width={120} height={46} fill={colors.calcePuro} opacity={0.92} />
      <Path d="M94 114 L160 86 L226 114Z" fill={colors.calcePuro} />
      {columns.map((x) => (
        <Rect key={x} x={x} y={122} width={7} height={36} fill={colors.ombra} opacity={0.7} />
      ))}
      <Rect x={92} y={158} width={136} height={6} fill={colors.calce} opacity={0.75} />
      <Rect x={84} y={164} width={152} height={6} fill={colors.calce} opacity={0.55} />
      {/* La piazza illuminata e i due lampioni */}
      <Rect x={0} y={170} width={W} height={30} fill={colors.sole} opacity={0.14} />
      {[48, 272].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={114} r={14} fill={colors.soleVelo} />
          <Path d={`M${x} 120 V176`} stroke={colors.calcePuro} strokeWidth={3} strokeLinecap="round" opacity={0.75} />
          <Circle cx={x} cy={114} r={6} fill={colors.sole} />
        </G>
      ))}
    </>
  );
}

/** Una fronda di palma, dalla cima del tronco verso sinistra (si ruota per le altre). */
const FROND = 'M0 0 Q-16 -15 -40 -7 Q-18 -3 0 0Z';

const MERLONS = Array.from({ length: 13 }, (_, index) => 88 + index * 7);
const LANCETS = [96, 108, 152, 164];

/**
 * Palermo: lo skyline sotto Monte Pellegrino. La Cattedrale (merli, torrette, cupola), accanto le
 * cupolette rosse di San Giovanni degli Eremiti sui loro tamburi, una palma. Volutamente diversa
 * dalla tavola dei musei della Guida (cubi bianchi con cupole rosse in fila).
 */
function Palermo(): ReactNode {
  return (
    <>
      <Circle cx={262} cy={48} r={22} fill={colors.sole} />
      {/* Il profilo di Monte Pellegrino sul mare */}
      <Path d="M0 150 V92 Q24 62 64 58 Q96 56 108 76 L130 100 Q150 110 176 120 L196 150Z" fill={colors.ombra} opacity={0.3} />
      <Rect x={0} y={146} width={W} height={10} fill={colors.calcePuro} opacity={0.18} />
      {/* La città bassa */}
      <Path d="M0 172 V150 H22 V142 H44 V152 H60 V146 H236 V140 H262 V148 H290 V138 H320 V172Z" fill={colors.ombra} opacity={0.16} />
      {/* La Cattedrale: corpo merlato, due torrette a punta, la cupola sul tamburo */}
      <Rect x={114} y={104} width={32} height={20} fill={colors.calce} />
      <Path d="M112 104 A18 18 0 0 1 148 104Z" fill={colors.calce} />
      <Rect x={127} y={80} width={6} height={8} fill={colors.calce} />
      <Rect x={84} y={124} width={92} height={48} fill={colors.calcePuro} />
      {MERLONS.map((x) => (
        <Rect key={x} x={x} y={118} width={4} height={6} fill={colors.calcePuro} />
      ))}
      {[70, 176].map((x) => (
        <G key={x}>
          <Rect x={x} y={98} width={14} height={74} fill={colors.calcePuro} />
          <Path d={`M${x} 98 L${x + 7} 80 L${x + 14} 98Z`} fill={colors.calcePuro} />
          <Rect x={x + 5} y={108} width={4} height={12} rx={2} fill={colors.ombra} opacity={0.55} />
        </G>
      ))}
      {LANCETS.map((x) => (
        <Rect key={x} x={x} y={134} width={4} height={16} rx={2} fill={colors.ombra} opacity={0.55} />
      ))}
      {/* San Giovanni degli Eremiti: piccola, tre cupole rosse rialzate sui tamburi */}
      <Rect x={198} y={150} width={38} height={22} fill={colors.calce} />
      {[
        [206, 140],
        [218, 134],
        [229, 142],
      ].map(([cx, base]) => (
        <G key={cx}>
          <Rect x={cx - 4} y={base} width={8} height={150 - base} fill={colors.calce} />
          <Path d={`M${cx - 6} ${base} A6 6 0 0 1 ${cx + 6} ${base}Z`} fill={colors.corallo} />
        </G>
      ))}
      {/* La palma */}
      <Path d="M262 178 Q270 140 266 100" stroke={colors.ombra} strokeWidth={5} strokeLinecap="round" fill="none" />
      <G transform="translate(266 100)">
        {[-10, 30, 75, 130, 175, 215].map((angle) => (
          <Path key={angle} d={FROND} fill={colors.verde} transform={`rotate(${angle})`} />
        ))}
      </G>
      <Path d="M0 172 Q160 162 320 172 V200 H0Z" fill={colors.sole} />
    </>
  );
}

/** Profilo: un viaggiatore con il trolley e la chiave di casa. */
function Profile(): ReactNode {
  return (
    <>
      <Circle cx={56} cy={50} r={18} fill={colors.sole} />
      <Path d="M0 178 Q160 166 320 178 V200 H0Z" fill={colors.ombra} opacity={0.22} />
      <Ellipse cx={142} cy={180} rx={58} ry={5} fill={colors.ombra} opacity={0.2} />
      {/* La figura: testa, busto, gambe, il braccio verso la maniglia */}
      <Circle cx={118} cy={68} r={15} fill={colors.calcePuro} />
      <Path d="M94 150 V108 Q94 88 118 88 Q142 88 142 108 V150Z" fill={colors.calcePuro} />
      <Rect x={101} y={148} width={13} height={32} rx={3} fill={colors.ombra} />
      <Rect x={122} y={148} width={13} height={32} rx={3} fill={colors.ombra} />
      <Path d="M138 104 L164 98" stroke={colors.calcePuro} strokeWidth={9} strokeLinecap="round" />
      {/* Il trolley */}
      <Path d="M162 118 V96 H178 V118" fill="none" stroke={colors.ombra} strokeWidth={4} strokeLinejoin="round" />
      <Rect x={150} y={116} width={40} height={56} rx={6} fill={colors.corallo} />
      <Path d="M163 122 V166 M177 122 V166" stroke={colors.calcePuro} strokeWidth={3} strokeLinecap="round" opacity={0.4} />
      <Circle cx={158} cy={176} r={4} fill={colors.ombra} />
      <Circle cx={182} cy={176} r={4} fill={colors.ombra} />
      {/* La chiave dell'ospite */}
      <G transform="rotate(-18 232 84)">
        <Circle cx={212} cy={84} r={15} fill="none" stroke={colors.sole} strokeWidth={8} />
        <Path d="M227 84 H272 M260 84 V97 M271 84 V94" stroke={colors.sole} strokeWidth={8} strokeLinecap="round" />
      </G>
    </>
  );
}

const SCENES: Record<MenuEntry, () => ReactNode> = { stays: Stays, events: Events, guide: Palermo, profile: Profile };

export interface MenuArtProps {
  entry: MenuEntry;
  style?: StyleProp<ViewStyle>;
}

/** Riempie il suo contenitore (`width`/`height` del genitore). Decorativa: invisibile ai lettori di schermo. */
export function MenuArt({ entry, style }: MenuArtProps) {
  const Scene = SCENES[entry];
  return (
    <Svg
      testID={`menu-art:${entry}`}
      width="100%"
      height="100%"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Rect x={0} y={0} width={W} height={H} fill={MENU_ART_FIELD[entry].field} />
      <Scene />
    </Svg>
  );
}
