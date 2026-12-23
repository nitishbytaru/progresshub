import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, Text as SvgText, TextPath } from 'react-native-svg';
import type { Mood } from '../../src/lib/fit-mascot';
import type { Targets } from '../../src/lib/fit-nutrition';
import { fmt } from '../../src/lib/format';
import { Dumbo } from './dumbo';
import { Big, Stamp } from './fit-kit';
import { useReduceMotion } from './motion';
import { MACRO, PLATE_BODY, useTheme } from './theme';
import { Bar, Muted, Rule, Sheet } from './ui';

export type Macros = { kcal: number; protein: number; carbs: number; fiber: number };
type Key = keyof Macros;
/** The rings, outside in. Each sweeps 300°; the gap at the top left carries its name. */
const RINGS: { k: Key; label: string; tile: string; r: number; w: number; unit: string }[] = [
  { k: 'kcal', label: 'KCAL', tile: 'Calories', r: 86, w: 9, unit: '' },
  { k: 'protein', label: 'PROTEIN', tile: 'Protein', r: 74.5, w: 8, unit: 'g' },
  { k: 'carbs', label: 'CARBS', tile: 'Carbs', r: 64, w: 8, unit: 'g' },
  { k: 'fiber', label: 'FIBER', tile: 'Fiber', r: 53.5, w: 8, unit: 'g' },
];
const SWEEP = 300;
const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
};
const arc = (r: number, sweep: number) => `M ${pt(r, -90)} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${pt(r, -90 + sweep)}`;
/** SVG text sits on its path, so the name's path runs a little inside the ring to look centred in it. */
const gap = (r: number, drop: number) => `M ${pt(r - drop, -90 + SWEEP + 3)} A ${r - drop} ${r - drop} 0 0 1 ${pt(r - drop, 267)}`;

function moodFor(t: Macros, goal: Targets | null): Mood {
  if (t.kcal <= 0) return 'curious';
  if (!goal) return 'happy';
  if (t.kcal > goal.kcal * 1.15) return 'shocked';
  return t.protein >= goal.protein ? 'proud' : 'happy';
}

const SIZE = 276;
/** The day's fuel as a bumper plate: four rings filling toward their targets, what's left in the hub, protein under it. `loading` keeps the hub blank until the day is known. */
export function FuelPlate({ totals, targets, loading }: { totals: Macros; targets: Targets | null; loading?: boolean }) {
  const t = useTheme();
  const reduce = useReduceMotion();
  // The rings sweep out once when the day opens, then follow the numbers.
  const [grow] = useState(() => new Animated.Value(0));
  const [p, setP] = useState(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return setP(1);
    const id = grow.addListener(({ value }) => setP(value));
    Animated.timing(grow, { toValue: 1, duration: 650, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: false }).start();
    return () => grow.removeListener(id);
  }, [grow, reduce]);
  // No targets: a full ring just means "eaten some".
  const frac = (k: Key) => (targets ? Math.max(0, totals[k] / Math.max(1, targets[k])) : totals[k] > 0 ? 1 : 0);
  const left = targets ? Math.round(targets.kcal - totals.kcal) : null;
  const over = left !== null && left < 0;
  const protein = targets ? Math.round(targets.protein - totals.protein) : null;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ width: SIZE, height: SIZE, alignSelf: 'center' }}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 200 200">
          <Defs>{RINGS.map(g => <Path key={g.k} id={`ring-${g.k}`} d={gap(g.r, g.k === 'kcal' ? 2.6 : 2.4)} />)}</Defs>
          <Circle cx={100} cy={100} r={99} fill={PLATE_BODY} />
          {Array.from({ length: 24 }, (_, i) => i * 15).map(a => <Line key={a} x1={100} y1={3} x2={100} y2={a % 90 ? 6 : 9} stroke={t.line} strokeWidth={a % 90 ? 0.8 : 1.6} transform={`rotate(${a} 100 100)`} />)}
          {RINGS.map(g => {
            const f = frac(g.k);
            const now = Math.min(1, f) * p;
            return (
              <G key={g.k}>
                <Path d={arc(g.r, SWEEP)} fill="none" stroke={t.track} strokeWidth={g.w} strokeLinecap="round" />
                {now > 0 ? <Path d={arc(g.r, Math.max(1, SWEEP * now))} fill="none" stroke={MACRO[g.k]} strokeWidth={g.w} strokeLinecap="round" /> : null}
                {g.k === 'kcal' && over ? <Path d={arc(g.r - 6.2, Math.max(1, SWEEP * Math.min(1, f - 1)))} fill="none" stroke={MACRO.kcal} strokeWidth={2} strokeDasharray="3 3" /> : null}
                <SvgText fill={MACRO[g.k]} fontFamily={t.bold} fontSize={g.k === 'kcal' ? 7.4 : 6.8} letterSpacing={0.5} textAnchor="middle">
                  <TextPath href={`#ring-${g.k}`} startOffset="50%">{g.label}</TextPath>
                </SvgText>
              </G>
            );
          })}
          <Circle cx={100} cy={100} r={46} fill={t.bg} stroke={t.line} />
        </Svg>
        <View style={{ position: 'absolute', left: 84, right: 84, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={{ color: t.text, fontFamily: t.num, fontSize: 48, includeFontPadding: false }}>{loading ? '-' : fmt(Math.abs(left ?? totals.kcal))}</Text>
          <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.bold, fontSize: 14 }}>{loading ? 'kcal' : left === null ? 'kcal eaten' : over ? 'kcal over' : 'kcal left'}</Text>
        </View>
        <View style={{ position: 'absolute', right: -22, bottom: -8 }}><Dumbo mood={moodFor(totals, targets)} size={74} /></View>
      </View>
      <View style={{ minHeight: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: loading ? 0 : 1 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: MACRO.protein }} />
        <Muted>{protein === null ? `${fmt(totals.protein)} g protein` : protein > 0 ? `${fmt(protein)} g protein left` : 'Protein done'}</Muted>
      </View>
    </View>
  );
}

/** The plate in one sentence, for screen readers. */
export function fuelLabel(totals: Macros, targets: Targets | null) {
  if (!targets) return `${fmt(totals.kcal)} kcal and ${fmt(totals.protein)} g protein eaten`;
  const left = Math.round(targets.kcal - totals.kcal);
  return `${fmt(Math.abs(left))} kcal ${left < 0 ? 'over' : 'left'} of ${fmt(targets.kcal)}. Protein ${fmt(totals.protein)} of ${fmt(targets.protein)} g`;
}

/** Behind the plate: every macro as eaten, target and what's left. */
export function MacroSheet({ totals, targets, onClose }: { totals: Macros; targets: Targets | null; onClose: () => void }) {
  return (
    <Sheet title="Macros" onClose={onClose}>
      {RINGS.map((g, i) => {
        const unit = g.unit || 'kcal';
        const goal = targets?.[g.k];
        const left = goal === undefined ? null : Math.round(goal - totals[g.k]);
        const word = left === null ? 'eaten' : left < 0 ? 'over' : 'left';
        return (
          <React.Fragment key={g.k}>
            {i ? <Rule /> : null}
            <View accessible accessibilityLabel={`${g.tile}: ${fmt(totals[g.k])} ${unit} eaten${goal === undefined ? '' : `, target ${fmt(goal)}, ${fmt(Math.abs(left!))} ${word}`}`} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <Stamp size={20} color={MACRO[g.k]}>{g.tile}</Stamp>
                <Big size={28} unit={`${unit} ${word}`}>{fmt(Math.abs(left ?? totals[g.k]))}</Big>
              </View>
              {goal === undefined ? null : (
                <>
                  <Bar pct={(totals[g.k] / Math.max(1, goal)) * 100} color={MACRO[g.k]} height={8} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Muted style={{ fontSize: 13 }}>{`${fmt(totals[g.k])} eaten`}</Muted>
                    <Muted style={{ fontSize: 13 }}>{`${fmt(goal)} target`}</Muted>
                  </View>
                </>
              )}
            </View>
          </React.Fragment>
        );
      })}
      <Muted style={{ fontSize: 13, textAlign: 'center' }}>{targets ? 'Targets are estimates, not medical advice.' : 'Add your details and a weigh-in to get targets.'}</Muted>
    </Sheet>
  );
}
