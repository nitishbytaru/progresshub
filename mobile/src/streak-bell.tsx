import React, { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { StreakStats } from '../../src/lib/fit-insights';
import { useReduceMotion } from './motion';
import { STEEL, useTheme } from './theme';
import { useSeen } from './ui';

const W = 330;
const H = 192;
const MID = W / 2;
/** Where the two chains meet, and what the bell swings around. */
const JOINT = 54;
const SIDE = 6;
const PITCH = 28;
const LINK = { w: 37, h: 22 };

/** One side of the chain, from the joint out past the card's edge. Each link passes over the next at the bottom. */
function Links({ colors }: { colors: string[] }) {
  const t = useTheme();
  const at = (i: number) => 2 + i * PITCH;
  const r = LINK.h / 2;
  return (
    <>
      {colors.map((c, i) => {
        const box = { x: at(i), y: -r, width: LINK.w, height: LINK.h, rx: r, fill: 'none' };
        const over = i ? `M${at(i - 1) + LINK.w - r - 3} ${r}h3A${r} ${r} 0 0 0 ${at(i - 1) + LINK.w} 0` : '';
        return (
          <React.Fragment key={i}>
            <Rect {...box} stroke={t.bg} strokeWidth={9.5} />
            <Rect {...box} stroke={c} strokeWidth={6} />
            {over ? <Path d={over} fill="none" stroke={t.bg} strokeWidth={9.5} /> : null}
            {over ? <Path d={over} fill="none" stroke={colors[i - 1]} strokeWidth={6} strokeLinecap="round" /> : null}
          </React.Fragment>
        );
      })}
    </>
  );
}

/**
 * The gym streak as a kettlebell on a chain. The link that holds the bell is this week: chalk once you train, dashed until
 * then. The weeks before it are the steel links, from the bell outwards, twelve at most; the rest of the chain is dark.
 */
export function StreakBell({ s, width }: { s: StreakStats; width: number }) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const { ref, seen, onLayout } = useSeen();
  const [swing] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduce) {
      swing.setValue(0);
      return;
    }
    if (!seen) return;
    const run = Animated.spring(swing, { toValue: 0, stiffness: 45, damping: 3.2, mass: 1, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [swing, reduce, seen]);
  const n = s.weekStreak;
  const before = s.thisWeek ? n - 1 : n;
  // Last week hangs on the right of the bell, the one before it on the left, and so on.
  const side = (k: 0 | 1) => Array.from({ length: SIDE }, (_, i) => (i * 2 + k < before ? STEEL : t.track));
  const k = width / W;
  const holder = { x: MID - 11, y: JOINT - 13, width: 22, height: 54, rx: 11, fill: 'none' };
  return (
    <View ref={ref} onLayout={onLayout} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width, height: H * k }}>
      <Svg width={width} height={H * k} viewBox={`0 0 ${W} ${H}`}>
        <G transform={`translate(${MID} ${JOINT}) rotate(-12)`}><Links colors={side(0)} /></G>
        <G transform={`translate(${MID} ${JOINT}) scale(-1 1) rotate(-12)`}><Links colors={side(1)} /></G>
      </Svg>
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, transformOrigin: [MID * k, JOINT * k, 0], transform: [{ rotate: swing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '11deg'] }) }] }}>
        <Svg width={width} height={H * k} viewBox={`0 0 ${W} ${H}`}>
          <Path d={`M${MID - 30} 122C${MID - 42} 86 ${MID - 28} 79 ${MID} 79C${MID + 28} 79 ${MID + 42} 86 ${MID + 30} 122`} fill="none" stroke={t.bg} strokeWidth={17} />
          <Path d={`M${MID - 30} 122C${MID - 42} 86 ${MID - 28} 79 ${MID} 79C${MID + 28} 79 ${MID + 42} 86 ${MID + 30} 122`} fill="none" stroke={STEEL} strokeWidth={12} />
          <Path d={`M${MID - 24} 189A46 46 0 1 1 ${MID + 24} 189Z`} fill={STEEL} />
          <Circle cx={MID} cy={149.5} r={36} fill={n ? t.text : t.bg} stroke="rgba(0,0,0,0.3)" strokeWidth={4} />
          <SvgText x={MID} y={160} fill={n ? t.bg : t.text} fontFamily={t.display} fontSize={n > 99 ? 34 : 44} textAnchor="middle">{n}</SvgText>
          <SvgText x={MID} y={174} fill={n ? t.bg : t.text} fontFamily={t.display} fontSize={13} letterSpacing={0.6} textAnchor="middle">{n === 1 ? 'WEEK' : 'WEEKS'}</SvgText>
          {s.thisWeek ? <Rect {...holder} stroke={t.bg} strokeWidth={9.5} /> : null}
          <Rect {...holder} stroke={t.accent} strokeWidth={s.thisWeek ? 6 : 2.5} strokeDasharray={s.thisWeek ? undefined : '5 4'} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const MOST = 25;
/** Hand-drawn, so no two strokes stand quite the same: how far each one's top leans. */
const LEAN = [1.5, -0.5, 1, 0];
/** The streak small enough for a window's title: the number and its chalk tally, a stroke a week, every fifth struck across. This week's is faint until you train. */
export function StreakTally({ s }: { s: StreakStats }) {
  const t = useTheme();
  const marks = Math.min(MOST, s.weekStreak + (s.thisWeek ? 0 : 1));
  const left = (i: number) => 4 + Math.floor(i / 5) * 37;
  const stroke = (i: number) => {
    const x = left(i);
    const k = i % 5;
    return k === 4 ? `M${x - 2} 19L${x + 23} 5` : `M${x + k * 7 + LEAN[k]} 2L${x + k * 7} 22`;
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.display, fontSize: 30, lineHeight: 36, includeFontPadding: false }}>{s.weekStreak}</Text>
      <Svg width={left(marks - 1) + 28} height={24}>
        {Array.from({ length: marks }, (_, i) => <Path key={i} d={stroke(i)} stroke={t.text} strokeWidth={2.75} strokeLinecap="round" opacity={i === marks - 1 && !s.thisWeek ? 0.35 : 1} />)}
      </Svg>
    </View>
  );
}
