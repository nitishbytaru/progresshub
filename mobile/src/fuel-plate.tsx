import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, Text as SvgText, TextPath } from 'react-native-svg';
import type { Mood } from '../../src/lib/fit-mascot';
import type { Targets } from '../../src/lib/fit-nutrition';
import { fmt } from '../../src/lib/format';
import { Dumbo } from './dumbo';
import { Big } from './fit-kit';
import { useReduceMotion } from './motion';
import { MACRO, PLATE_BODY, useTheme } from './theme';

export type Macros = { kcal: number; protein: number; carbs: number; fiber: number };
type Key = keyof Macros;
/** The rings, outside in. Each sweeps 300°; the gap at the top left carries its name. */
const RINGS: { k: Key; label: string; tile: string; r: number; w: number; unit: string }[] = [
  { k: 'kcal', label: 'KCAL', tile: 'Calories', r: 84, w: 11, unit: '' },
  { k: 'protein', label: 'PROTEIN', tile: 'Protein', r: 68, w: 9, unit: 'g' },
  { k: 'carbs', label: 'CARBS', tile: 'Carbs', r: 55, w: 9, unit: 'g' },
  { k: 'fiber', label: 'FIBER', tile: 'Fiber', r: 42, w: 9, unit: 'g' },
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

/** The day's fuel as a bumper plate: four rings filling toward their targets, what's left in the hub. */
export function FuelPlate({ totals, targets }: { totals: Macros; targets: Targets | null }) {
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
  return (
    <View style={{ gap: 20 }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={targets ? `${fmt(totals.kcal)} of ${fmt(targets.kcal)} kcal, ${over ? `${-left!} over` : `${left} left`}` : `${fmt(totals.kcal)} kcal`}
        style={{ width: 256, height: 256, alignSelf: 'center' }}>
        <Svg width={256} height={256} viewBox="0 0 200 200">
          <Defs>{RINGS.map(g => <Path key={g.k} id={`ring-${g.k}`} d={gap(g.r, g.k === 'kcal' ? 2.8 : 2.4)} />)}</Defs>
          <Circle cx={100} cy={100} r={99} fill={PLATE_BODY} />
          {Array.from({ length: 24 }, (_, i) => i * 15).map(a => <Line key={a} x1={100} y1={3} x2={100} y2={a % 90 ? 6 : 9} stroke={t.line} strokeWidth={a % 90 ? 0.8 : 1.6} transform={`rotate(${a} 100 100)`} />)}
          {RINGS.map(g => {
            const f = frac(g.k);
            const now = Math.min(1, f) * p;
            return (
              <G key={g.k}>
                <Path d={arc(g.r, SWEEP)} fill="none" stroke={t.track} strokeWidth={g.w} strokeLinecap="round" />
                {now > 0 ? <Path d={arc(g.r, Math.max(1, SWEEP * now))} fill="none" stroke={MACRO[g.k]} strokeWidth={g.w} strokeLinecap="round" /> : null}
                {g.k === 'kcal' && over ? <Path d={arc(g.r - 9.5, Math.max(1, SWEEP * Math.min(1, f - 1)))} fill="none" stroke={MACRO.kcal} strokeWidth={2.5} strokeDasharray="3 3" /> : null}
                <SvgText fill={MACRO[g.k]} fontFamily={t.bold} fontSize={g.k === 'kcal' ? 8 : 6.8} letterSpacing={0.5} textAnchor="middle">
                  <TextPath href={`#ring-${g.k}`} startOffset="50%">{g.label}</TextPath>
                </SvgText>
              </G>
            );
          })}
          <Circle cx={100} cy={100} r={31} fill={t.bg} stroke={t.line} />
        </Svg>
        <View style={{ position: 'absolute', left: 88, right: 88, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={{ color: t.text, fontFamily: t.num, fontSize: 32, includeFontPadding: false }}>{fmt(Math.abs(left ?? totals.kcal))}</Text>
          <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.bold, fontSize: 11 }}>{left === null ? 'kcal' : over ? 'kcal over' : 'kcal left'}</Text>
        </View>
        <View style={{ position: 'absolute', right: -18, bottom: -8 }}><Dumbo mood={moodFor(totals, targets)} size={74} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {RINGS.map(g => (
          <View key={g.k} accessible accessibilityLabel={`${g.tile}: ${fmt(totals[g.k])}${targets ? ` of ${fmt(targets[g.k])}` : ''} ${g.unit || 'kcal'}`} style={{ flex: 1, gap: 4, borderTopWidth: 2, borderColor: MACRO[g.k], paddingTop: 10 }}>
            <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ color: t.muted, fontFamily: t.bold, fontSize: 12 }}>{g.tile}</Text>
            <Big size={24}>{fmt(totals[g.k])}</Big>
            <Big size={14} color={t.muted}>{targets ? `/ ${fmt(targets[g.k])}${g.unit}` : g.unit || 'kcal'}</Big>
          </View>
        ))}
      </View>
    </View>
  );
}
