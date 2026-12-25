import React from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { useClank } from './fit-kit';
import { STEEL, useTheme } from './theme';
import { useSeen } from './ui';

const EDGE = 22;
const BEAM = { y: 24, h: 26 };
const POISE = 30;
export const BEAM_H = 84;

/** Marks at least 7 px apart, numbers at least 44, and every number on a mark. */
function steps(px: number) {
  const mark = [0.5, 1, 2, 5, 10].find(s => s * px >= 7) ?? 20;
  return { mark, number: [1, 2, 5, 10, 20, 50].find(s => s * px >= 44 && s % mark === 0) ?? 100 };
}

/**
 * A balance scale's beam. The sliding weight stands on today's body weight, having come from where it was 30 days ago;
 * that stretch is coloured. The goal is marked under the beam. All numbers are in the unit on screen.
 */
export function WeightBeam({ now, was, goal, tone, width }: { now: number; was: number | null; goal: number | null; tone: string; width: number }) {
  const t = useTheme();
  const all = [now, was ?? now, goal ?? now];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = Math.max(4, (hi - lo) * 1.1);
  const first = (lo + hi - span) / 2;
  const px = (width - EDGE * 2) / span;
  const x = (v: number) => EDGE + (v - first) * px;
  const { mark, number } = steps(px);
  const from = Math.ceil((first - EDGE / 2 / px) / mark);
  const marks = Array.from({ length: Math.floor((first + span + EDGE / 2 / px) / mark) - from + 1 }, (_, i) => (from + i) * mark);
  const { ref, seen, onLayout } = useSeen();
  const slide = useClank(x(seen ? now : was ?? now) - POISE / 2, x(was ?? now) - POISE / 2, 250);
  const end = BEAM.y + BEAM.h;
  // The goal's label is wider than a number, and stays inside the card.
  const goalX = goal === null ? 0 : Math.min(width - 32, Math.max(32, x(goal)));
  return (
    <View ref={ref} onLayout={onLayout} style={{ width, height: BEAM_H }}>
      <Svg width={width} height={BEAM_H}>
        <Rect x={0} y={BEAM.y} width={width} height={BEAM.h} rx={5} fill={STEEL} />
        <Rect x={1.5} y={BEAM.y + 1.5} width={width - 3} height={BEAM.h - 3} rx={4} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={3} />
        {marks.map(v => <Line key={v} x1={x(v)} x2={x(v)} y1={BEAM.y + 3} y2={BEAM.y + (v % number === 0 ? 16 : 10)} stroke="#000000" strokeOpacity={0.75} strokeWidth={v % number === 0 ? 2 : 1.25} />)}
        {was === null || was === now ? null : <Line x1={x(was)} x2={x(now)} y1={end - 5} y2={end - 5} stroke={tone} strokeWidth={6} strokeLinecap="round" />}
        {goal === null ? null : <Line x1={x(goal)} x2={x(goal)} y1={BEAM.y} y2={end + 8} stroke={t.text} strokeWidth={3} />}
        {marks
          .filter(v => v % number === 0 && x(v) > 10 && x(v) < width - 10 && (goal === null || Math.abs(x(v) - goalX) > 44))
          .map(v => <SvgText key={v} x={x(v)} y={BEAM_H - 6} fill={t.muted} fontFamily={t.num} fontSize={14} textAnchor="middle">{v}</SvgText>)}
        {goal === null ? null : <SvgText x={goalX} y={BEAM_H - 6} fill={t.text} fontFamily={t.num} fontSize={16} textAnchor="middle">{`Goal ${goal}`}</SvgText>}
      </Svg>
      {/* The sliding weight: its knob, its block, and the slit that reads the beam. */}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: slide }] }}>
        <Svg width={POISE} height={64}>
          <Circle cx={POISE / 2} cy={7} r={5} fill={t.bg} stroke={t.text} strokeWidth={3} />
          <Rect x={1.5} y={13.5} width={POISE - 3} height={47} rx={6} fill={t.text} stroke={t.bg} strokeWidth={3} />
          <Line x1={POISE / 2} x2={POISE / 2} y1={22} y2={52} stroke={t.bg} strokeWidth={3} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}
