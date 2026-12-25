import React, { type ReactNode } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { useClank } from './fit-kit';
import { PLATE_BODY, STEEL, useTheme } from './theme';

const C = 150;
const RIM = 143;
/** The face runs from half past seven to half past four; the gap at the bottom holds the day. */
const SWEEP = 270;
const xy = (r: number, deg: number): [number, number] => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)];
const p = (r: number, deg: number) => xy(r, deg).map(n => n.toFixed(2)).join(' ');
const arc = (r: number, from: number, to: number) => {
  const [a, b] = from < to ? [from, to] : [to, from];
  return `M${p(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(r, b)}`;
};

/**
 * A gym scale's round face. The needle points at `now`, having swung over from `start`; that stretch of the rim is
 * coloured. The goal is the chalk mark and number. Every weight is in the unit on screen.
 */
export function WeightDial({ now, start, goal, tone, size, children }: { now: number; start: number; goal: number | null; tone: string; size: number; children: ReactNode }) {
  const t = useTheme();
  const fit = [now, start, goal ?? now];
  const lo = Math.min(...fit);
  const hi = Math.max(...fit);
  const span = Math.max(4, (hi - lo) * 1.16);
  const first = (lo + hi - span) / 2;
  const at = (v: number) => ((v - first) / span - 0.5) * SWEEP;
  const step = [1, 2, 5, 10, 20].find(s => span / s <= 9) ?? 50;
  const mark = step / (step === 1 ? 2 : step === 2 ? 4 : 5);
  const marks = Array.from({ length: Math.floor((first + span) / mark) - Math.ceil(first / mark) + 1 }, (_, i) => (Math.ceil(first / mark) + i) * mark);
  const turn = useClank(at(now), at(start), 200);
  const word = { fontFamily: t.num, textAnchor: 'middle' as const };
  const k = size / 300;
  return (
    <View style={{ width: size, height: 270 * k, alignSelf: 'center' }}>
      <Svg width={size} height={270 * k} viewBox="0 0 300 270">
        <Path d={arc(RIM - 13, -SWEEP / 2, SWEEP / 2)} fill="none" stroke={PLATE_BODY} strokeWidth={26} />
        <Path d={arc(RIM, -SWEEP / 2, SWEEP / 2)} fill="none" stroke={STEEL} strokeWidth={5} strokeLinecap="round" />
        {start === now ? null : <Path d={arc(RIM, at(start), at(now))} fill="none" stroke={tone} strokeWidth={9} strokeLinecap="round" />}
        {marks.map(v => {
          const big = v % step === 0;
          const [x1, y1] = xy(RIM - 6, at(v));
          const [x2, y2] = xy(RIM - (big ? 22 : 14), at(v));
          return <Line key={v} x1={x1} y1={y1} x2={x2} y2={y2} stroke={STEEL} strokeWidth={big ? 3 : 1.5} />;
        })}
        {marks.filter(v => v % step === 0 && (goal === null || Math.abs(at(v) - at(goal)) > 20)).map(v => {
          const [x, y] = xy(RIM - 38, at(v));
          return <SvgText key={v} x={x} y={y + 6} fill={t.muted} fontSize={17} {...word}>{v}</SvgText>;
        })}
        {goal === null ? null : (
          <>
            <Line x1={xy(RIM + 3, at(goal))[0]} y1={xy(RIM + 3, at(goal))[1]} x2={xy(RIM - 26, at(goal))[0]} y2={xy(RIM - 26, at(goal))[1]} stroke={t.text} strokeWidth={5} strokeLinecap="round" />
            <SvgText x={xy(RIM - 42, at(goal))[0]} y={xy(RIM - 42, at(goal))[1] + 4} fill={t.text} fontSize={23} {...word}>{goal}</SvgText>
            <SvgText x={xy(RIM - 42, at(goal))[0]} y={xy(RIM - 42, at(goal))[1] + 19} fill={t.muted} fontSize={13} {...word}>goal</SvgText>
          </>
        )}
      </Svg>
      {/* The needle turns with the whole face's square, so it swings round the middle. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, transform: [{ rotate: turn.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] }) }] }}>
        <Svg width={size} height={size} viewBox="0 0 300 300">
          <Polygon points="150,3 141,30 159,30" fill={t.text} stroke={t.bg} strokeWidth={3} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      <View style={{ position: 'absolute', left: 56 * k, right: 56 * k, top: 84 * k, bottom: 0, alignItems: 'center', justifyContent: 'space-between' }}>{children}</View>
    </View>
  );
}
