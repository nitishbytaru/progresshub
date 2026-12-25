import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { muscleLabel, type Muscle } from '../../src/lib/fit-units';
import { PLATE } from './fit-kit';
import { PLATE_BODY, useTheme } from './theme';

/** One body in its own units. Half of it is drawn, from the middle line outwards, and mirrored. */
const TALL = 256;
const WIDE = 108;
/** The row with Front or Back in it. */
const HEAD = 28;
const DELT = 'M21 40C32 38 40 45 41 58C41 64 39 67 37 68C33 65 30 60 29 53C28 47 25 43 21 40Z';
const UPPER = 'M30.5 65C33 69 36 71.5 39.5 71C43 78 43 88 41.5 95C38 98 34 96 33 92C30 84 29.5 74 30.5 65Z';
const FORE = 'M33.5 97C37 100 40 100 42 98C47 107 49 118 49.5 130L44.5 131C39 120 34 109 33.5 97Z';
type Shapes = [Muscle, string[]][];
const FRONT: Shapes = [
  ['shoulders', [DELT]],
  ['chest', ['M1.5 44L20 41.5C25 44 27 49 28 55C28 64 22 71 12 71C7 71 3 69 1.5 67Z']],
  ['biceps', [UPPER]],
  ['arms', [FORE]],
  ['abs', ['M1.5 73C6 75 10 75 14 74L14.5 83H1.5Z', 'M1.5 85H14.5L14 95H1.5Z', 'M1.5 97H14L13 108H1.5Z', 'M1.5 110H12.5L8 126H1.5Z', 'M16 74C20 73 24 70 26.5 66C26 78 23 90 24 107L15 118C14.5 110 16.5 90 16 74Z']],
  ['legs', ['M25 111C31 128 32 152 27 176C24 179 20 178 18 175C14 160 13 142 14 123Z', 'M12 125C12 142 13 160 16 176C12 180 8 179 7 174C4 160 2 145 1.5 130L8 129Z', 'M9 190C13 188 20 188 24 190C28 202 25 222 21 240H14C11 225 7 206 9 190Z']],
];
const BACK: Shapes = [
  ['back', ['M1.5 32L6 34C9 39 15 41 20 42L10 57L1.5 79Z', 'M22.5 43C27 50 29 58 29 66C27 78 23 90 19 98L1.5 104V84L12 59Z', 'M1.5 107L18.5 101L22 111L1.5 118Z']],
  ['shoulders', [DELT]],
  ['triceps', [UPPER]],
  ['arms', [FORE]],
  ['legs', ['M1.5 121L23 114C29 122 29 134 24 140C16 145 6 143 1.5 138Z', 'M4 146C12 148 20 147 28 141C31 155 29 168 25 180C18 183 11 183 8 180C5 168 4 156 4 146Z', 'M8 186C13 189 20 189 26 186C30 198 27 212 22 222C20 232 20 238 20 241H14C13 232 11 224 9 214C6 204 6 194 8 186Z']],
];
/** Black behind the pieces of a muscle, so a tap on the seam between them still counts. */
const SEAMS: Partial<Record<Muscle, string>> = { chest: 'M-1 45H20V70H-1Z', abs: 'M-1 73H24V107L9 126H-1Z', back: 'M-1 34H8L22 45V110H20L-1 118Z' };

/**
 * A name in one of the four empty corners around a body: beside the head (`top`) or beside the shins. `line` runs from the
 * name's rule to a spot on the muscle, clear of the hands. x counts from the body's middle, so it says the side as well.
 */
type Name = { m: Muscle; top: boolean; side: -1 | 1; line: string; x: number; y: number };
const TOP = 25;
const FOOT = 190;
const SIDES: { word: string; shapes: Shapes; names: Name[] }[] = [
  { word: 'Front', shapes: FRONT, names: [
    { m: 'shoulders', top: true, side: -1, line: `M-15 ${TOP}H-52M-35 ${TOP}V52`, x: -35, y: 52 },
    { m: 'chest', top: true, side: 1, line: `M15 ${TOP}H38M24 ${TOP}L15 56`, x: 15, y: 56 },
    { m: 'biceps', top: false, side: -1, line: `M-29 ${FOOT}H-53.5V96L-38 84`, x: -38, y: 84 },
    { m: 'abs', top: false, side: 1, line: `M46 ${FOOT}H35V116L21 98`, x: 21, y: 98 },
  ] },
  { word: 'Back', shapes: BACK, names: [
    { m: 'back', top: true, side: -1, line: `M-15 ${TOP}H-35M-24 ${TOP}L-15 66`, x: -15, y: 66 },
    { m: 'triceps', top: true, side: 1, line: `M15 ${TOP}H47V74L38 84`, x: 38, y: 84 },
    { m: 'arms', top: false, side: -1, line: `M-29 ${FOOT}H-53.5V126L-44 114`, x: -44, y: 114 },
    { m: 'legs', top: false, side: 1, line: `M50 ${FOOT}H34L20 162`, x: 20, y: 162 },
  ] },
];

/**
 * What are you training: two bodies to tap, the front on the left and the back on the right. Picked muscles fill with their
 * plate colour on both. The eight names stand around them on lines, as on an anatomy chart; they do the same, and are what a
 * screen reader gets. Coach's muscles for today have a chalk edge.
 */
export function BodyMap({ picked, coach, width, height, onToggle }: { picked: Muscle[]; coach: Muscle[]; width: number; height: number; onToggle: (m: Muscle) => void }) {
  const t = useTheme();
  const col = (width - 24) / 2;
  // Never so small that an arm can't be tapped or a name leaves its corner: the page scrolls instead.
  const k = Math.max(1.5, Math.min((height - 40) / TALL, col / WIDE));
  const half = (front: boolean, shapes: Shapes, dir: 1 | -1) => (
    <G transform={`translate(${col / 2} 0) scale(${dir * k} ${k})`}>
      <Path d="M-0.3 2A11 14 0 0 1 -0.3 30Z" fill={PLATE_BODY} />
      <Path d={front ? 'M-0.3 27L6 26V34C9 38 14 39 19 40L-0.3 42Z' : 'M-0.3 27L6 26V32L-0.3 30Z'} fill={PLATE_BODY} />
      <Ellipse cx={48.5} cy={139} rx={4} ry={7} fill={PLATE_BODY} />
      {front ? <Ellipse cx={16.5} cy={183.5} rx={6.5} ry={4} fill={PLATE_BODY} /> : null}
      <Path d="M13 243H21.5L27 252H12Z" fill={PLATE_BODY} />
      {shapes.map(([m, paths]) => (
        <G key={m} onPress={() => onToggle(m)}>
          {SEAMS[m] ? <Path d={SEAMS[m]} fill={t.bg} /> : null}
          {paths.map(d => (
            <React.Fragment key={d}>
              <Path d={d} fill={PLATE_BODY} />
              <Path d={d} fill={PLATE[m].fill} fillOpacity={picked.includes(m) ? 1 : 0.32} stroke={!picked.includes(m) && coach.includes(m) ? t.text : 'none'} strokeWidth={1} />
            </React.Fragment>
          ))}
        </G>
      ))}
    </G>
  );
  return (
    <View style={{ width, flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
      {SIDES.map(({ word, shapes, names }) => (
        <View key={word} style={{ width: col, alignItems: 'center' }}>
          <Text importantForAccessibility="no" allowFontScaling={false} style={{ height: HEAD, color: t.muted, fontFamily: t.body, fontSize: 13, includeFontPadding: false }}>{word}</Text>
          <Svg width={col} height={TALL * k} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {half(word === 'Front', shapes, -1)}
            {half(word === 'Front', shapes, 1)}
            <G pointerEvents="none" transform={`translate(${col / 2} 0) scale(${k})`}>
              {names.map(({ m, line, x, y }) => {
                const on = picked.includes(m);
                return (
                  <React.Fragment key={m}>
                    <Path d={line} fill="none" stroke={t.bg} strokeWidth={2.6} />
                    <Path d={line} fill="none" stroke={PLATE[m].fill} strokeWidth={on ? 1.4 : 0.9} strokeLinejoin="round" />
                    <Circle cx={x} cy={y} r={2.1} fill={on ? t.text : PLATE[m].fill} stroke={t.bg} strokeWidth={0.9} />
                  </React.Fragment>
                );
              })}
            </G>
          </Svg>
          {names.map(({ m, top, side }) => {
            const on = picked.includes(m);
            const plan = !on && coach.includes(m);
            const inner = col / 2 + (top ? 15 : 30) * k;
            return (
              <Pressable
                key={m} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={muscleLabel(m)} accessibilityHint={plan ? "In Coach's plan for today" : undefined}
                onPress={() => onToggle(m)}
                style={{ position: 'absolute', top: HEAD + (top ? TOP * k - 46 : FOOT * k), height: 48, minWidth: 48, [side < 0 ? 'right' : 'left']: inner, justifyContent: top ? 'flex-end' : 'flex-start', alignItems: side < 0 ? 'flex-end' : 'flex-start', paddingVertical: 5 }}>
                <Text allowFontScaling={false} numberOfLines={1} style={{ color: on ? t.text : t.muted, fontFamily: t.display, fontSize: 16, textTransform: 'uppercase', includeFontPadding: false }}>{muscleLabel(m)}</Text>
                {plan ? <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.body, fontSize: 11, includeFontPadding: false }}>Coach</Text> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
