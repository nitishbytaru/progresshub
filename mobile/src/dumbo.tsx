import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import type { Mood } from '../../src/lib/fit-mascot';
import { useReduceMotion } from './motion';
import { STEEL, plates } from './theme';

/**
 * Dumbo the dumbbell, the same drawing and moods as the website's (src/components/fit/dumbo.tsx).
 * The two plates and the body are separate layers, so his poses run on the native thread.
 * `tint` colours the plates with the muscle being talked about.
 */
const INK = '#000000';
const CHALK = plates.text;
const [W, H] = [220, 168];

type Part = { y: number; rotate: number };
const POSE: Record<Mood, { body: Part & { scaleY: number }; left: Part; right: Part }> = {
  idle: { body: { y: 0, rotate: 0, scaleY: 1 }, left: { y: 0, rotate: 0 }, right: { y: 0, rotate: 0 } },
  curious: { body: { y: 0, rotate: -6, scaleY: 1 }, left: { y: -4, rotate: -8 }, right: { y: 2, rotate: 4 } },
  thinking: { body: { y: 0, rotate: 4, scaleY: 1 }, left: { y: 0, rotate: 0 }, right: { y: -10, rotate: 18 } },
  happy: { body: { y: -4, rotate: 0, scaleY: 1.02 }, left: { y: -10, rotate: -16 }, right: { y: -10, rotate: 16 } },
  proud: { body: { y: -2, rotate: 0, scaleY: 1 }, left: { y: 0, rotate: 0 }, right: { y: -26, rotate: 34 } },
  flex: { body: { y: -6, rotate: 0, scaleY: 1.03 }, left: { y: -24, rotate: -32 }, right: { y: -24, rotate: 32 } },
  sad: { body: { y: 8, rotate: 0, scaleY: 0.94 }, left: { y: 10, rotate: 14 }, right: { y: 10, rotate: -14 } },
  sore: { body: { y: 4, rotate: 5, scaleY: 0.97 }, left: { y: 2, rotate: -4 }, right: { y: 12, rotate: 22 } },
  sleepy: { body: { y: 6, rotate: -4, scaleY: 0.96 }, left: { y: 6, rotate: 8 }, right: { y: 6, rotate: -8 } },
  shocked: { body: { y: -8, rotate: 0, scaleY: 1.05 }, left: { y: -14, rotate: -24 }, right: { y: -14, rotate: 24 } },
};
/** Looping life on top of the pose: how far he moves and how long one round takes. */
const LOOP: Record<Mood, { y?: number; x?: number; rotate?: number; ms: number }> = {
  idle: { y: -3, ms: 2600 },
  curious: { rotate: 4, ms: 2000 },
  thinking: { rotate: -6, ms: 1400 },
  happy: { y: -14, ms: 750 },
  proud: { y: -6, ms: 1100 },
  flex: { y: -8, ms: 600 },
  sad: { y: 2, ms: 2600 },
  sore: { x: 3, ms: 500 },
  sleepy: { y: 3, ms: 3200 },
  shocked: { y: -6, ms: 400 },
};
const MOUTH: Partial<Record<Mood, string>> = {
  idle: 'M100 101 Q110 108 120 101',
  curious: 'M104 103 Q110 106 116 103',
  thinking: 'M103 104 L117 101',
  happy: 'M97 99 Q110 116 123 99 Z',
  proud: 'M99 100 Q110 113 121 100',
  flex: 'M96 98 Q110 118 124 98 Z',
  sad: 'M100 108 Q110 99 120 108',
  sore: 'M99 105 Q104 100 110 105 Q116 110 121 104',
  sleepy: 'M105 104 Q110 106 115 104',
};
const ARCS: Partial<Record<Mood, string>> = {
  happy: 'M90 86 Q96 78 102 86 M118 86 Q124 78 130 86',
  proud: 'M90 86 Q96 78 102 86 M118 86 Q124 78 130 86',
  flex: 'M90 86 Q96 78 102 86 M118 86 Q124 78 130 86',
  sleepy: 'M90 84 Q96 90 102 84 M118 84 Q124 90 130 84',
  sore: 'M90 80 L101 85 L90 90 M130 80 L119 85 L130 90',
};

function Eyes({ mood, blink }: { mood: Mood; blink: boolean }) {
  const arc = ARCS[mood] ?? (blink ? 'M89 85 H103 M117 85 H131' : null);
  if (arc) return <Path d={arc} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />;
  const big = mood === 'shocked';
  const r = big ? 9 : 7.5;
  const px = mood === 'curious' ? 2 : mood === 'thinking' ? 1 : 0;
  const py = mood === 'thinking' ? -3.5 : mood === 'sad' ? 2.5 : 0;
  return (
    <G>
      {[96, 124].map(cx => (
        <G key={cx}>
          <Ellipse cx={cx} cy={85} rx={r} ry={r + 1} fill={CHALK} />
          <Circle cx={cx + px} cy={85 + py} r={big ? 3.4 : 4} fill={INK} />
          <Circle cx={cx + px + 1.4} cy={83.4 + py} r={1.2} fill={CHALK} />
        </G>
      ))}
      {mood === 'sad' ? <Path d="M88 78 L101 72 M132 78 L119 72" stroke={INK} strokeWidth={3} strokeLinecap="round" /> : null}
      {mood === 'thinking' ? <Path d="M117 73 L131 71" stroke={INK} strokeWidth={3} strokeLinecap="round" /> : null}
    </G>
  );
}

const Plate = ({ x, tint }: { x: number; tint: string }) => (
  <>
    <Rect x={x} y={38} width={44} height={96} rx={16} fill={tint} />
    <Rect x={x} y={38} width={44} height={96} rx={16} fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={4} />
    <Rect x={x + 9} y={50} width={26} height={72} rx={10} fill="none" stroke="#000" strokeOpacity={0.16} strokeWidth={2.5} />
    <Rect x={x + 17} y={78} width={10} height={16} rx={4} fill={STEEL} stroke="#000" strokeOpacity={0.3} strokeWidth={1.5} />
  </>
);

const PARTS = ['bodyY', 'bodyR', 'bodyS', 'leftY', 'leftR', 'rightY', 'rightR'] as const;
const goal = (m: Mood) => {
  const { body, left, right } = POSE[m];
  return [body.y, body.rotate, body.scaleY, left.y, left.rotate, right.y, right.rotate];
};
const turn = (v: Animated.Value) => v.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] });

export function Dumbo({ mood, tint = STEEL, size, coach }: { mood: Mood; tint?: string; size: number; coach?: boolean }) {
  const reduce = useReduceMotion();
  const k = size / W;
  const [pose] = useState(() => Object.fromEntries(goal(mood).map((v, i) => [PARTS[i], new Animated.Value(v)])) as Record<(typeof PARTS)[number], Animated.Value>);
  const [life] = useState(() => new Animated.Value(0));
  const [blink, setBlink] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    const to = goal(mood);
    if (reduce || first.current) {
      first.current = false;
      PARTS.forEach((p, i) => pose[p].setValue(to[i]));
      return;
    }
    const run = Animated.parallel(PARTS.map((p, i) => Animated.spring(pose[p], { toValue: to[i], stiffness: 240, damping: 15, mass: 1, useNativeDriver: true })));
    run.start();
    return () => run.stop();
  }, [mood, reduce, pose]);

  useEffect(() => {
    life.setValue(0);
    if (reduce) return;
    const leg = (toValue: number) => Animated.timing(life, { toValue, duration: LOOP[mood].ms / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const run = Animated.loop(Animated.sequence([leg(1), leg(0)]));
    run.start();
    return () => run.stop();
  }, [mood, reduce, life]);

  useEffect(() => {
    if (reduce) return;
    let shut: ReturnType<typeof setTimeout>;
    const every = setInterval(() => {
      setBlink(true);
      shut = setTimeout(() => setBlink(false), 140);
    }, 3900);
    return () => {
      clearInterval(every);
      clearTimeout(shut);
    };
  }, [reduce]);

  const loop = LOOP[mood];
  const sway = (to = 0) => life.interpolate({ inputRange: [0, 1], outputRange: [0, to * k] });
  const box = { width: size, height: H * k };
  const mouth = MOUTH[mood];
  const cheeks = mood === 'happy' || mood === 'flex' || mood === 'proud';
  const layer = (children: React.ReactNode) => <Svg width={size} height={H * k} viewBox={`0 0 ${W} ${H}`}>{children}</Svg>;
  const arm = (y: Animated.Value, r: Animated.Value, origin: string, x: number) => (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: origin, transform: [{ translateY: Animated.multiply(y, k) }, { rotate: turn(r) }] }]}>
      {layer(<Plate x={x} tint={tint} />)}
    </Animated.View>
  );

  return (
    <View testID={`dumbo-${mood}`} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={box}>
      <Animated.View style={[box, { transformOrigin: '50% 80%', transform: [{ translateX: sway(loop.x) }, { translateY: sway(loop.y) }, { rotate: life.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${loop.rotate ?? 0}deg`] }) }] }]}>
        <Animated.View style={[box, { transformOrigin: '50% 80%', transform: [{ translateY: Animated.multiply(pose.bodyY, k) }, { rotate: turn(pose.bodyR) }, { scaleY: pose.bodyS }] }]}>
          {arm(pose.leftY, pose.leftR, '24% 51%', 18)}
          {arm(pose.rightY, pose.rightR, '76% 51%', 158)}
          {layer(
            <>
              <Rect x={58} y={68} width={10} height={36} rx={3} fill={STEEL} stroke="#000" strokeOpacity={0.25} strokeWidth={1.5} />
              <Rect x={152} y={68} width={10} height={36} rx={3} fill={STEEL} stroke="#000" strokeOpacity={0.25} strokeWidth={1.5} />
              <Rect x={64} y={58} width={92} height={58} rx={29} fill={STEEL} />
              <Rect x={64} y={58} width={92} height={58} rx={29} fill="none" stroke="#000" strokeOpacity={0.22} strokeWidth={3} />
              {[78, 86, 134, 142].map(x => <Line key={x} x1={x} y1={64} x2={x} y2={110} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />)}
              <Ellipse cx={110} cy={66} rx={30} ry={4} fill="#fff" opacity={0.16} />
              <Eyes mood={mood} blink={blink} />
              {mood === 'shocked' ? <Ellipse cx={110} cy={104} rx={6} ry={7.5} fill={INK} /> : mouth ? <Path d={mouth} fill={mouth.endsWith('Z') ? INK : 'none'} stroke={INK} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" /> : null}
              {cheeks ? [86, 134].map(cx => <Ellipse key={cx} cx={cx} cy={98} rx={6} ry={3.2} fill={CHALK} opacity={0.35} />) : null}
              {coach ? (
                <G>
                  <Path d="M78 67 C78 36 142 36 142 67 Z" fill={CHALK} stroke="#000" strokeOpacity={0.25} strokeWidth={2} />
                  <Path d="M136 63 Q168 59 174 68 Q154 72 136 69 Z" fill={CHALK} stroke="#000" strokeOpacity={0.25} strokeWidth={2} />
                  <Rect x={78} y={62} width={64} height={6} rx={3} fill={INK} opacity={0.85} />
                  <Circle cx={110} cy={39} r={3.2} fill={INK} opacity={0.85} />
                  <Path d="M86 108 Q110 128 134 108" fill="none" stroke={CHALK} strokeWidth={2} strokeLinecap="round" opacity={0.9} />
                  <Rect x={101} y={117} width={17} height={10} rx={5} fill={CHALK} stroke="#000" strokeOpacity={0.3} strokeWidth={1.5} />
                  <Rect x={116} y={119} width={9} height={5} rx={2} fill={CHALK} stroke="#000" strokeOpacity={0.3} strokeWidth={1.5} />
                  <Circle cx={107} cy={122} r={2} fill={INK} opacity={0.7} />
                </G>
              ) : null}
            </>,
          )}
        </Animated.View>
      </Animated.View>
      {/* Sparks when he's pleased, dots while he thinks, z while he sleeps. */}
      {reduce ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: life }]}>
          {layer(
            cheeks ? (
              <Path fill={CHALK} d={[[20, 26], [200, 22], [110, 10], [182, 60]].map(([x, y]) => `M${x} ${y - 7}L${x + 2} ${y - 2}L${x + 7} ${y}L${x + 2} ${y + 2}L${x} ${y + 7}L${x - 2} ${y + 2}L${x - 7} ${y}L${x - 2} ${y - 2}Z`).join('')} />
            ) : mood === 'thinking' ? (
              [0, 1, 2].map(i => <Circle key={i} cx={176 + i * 11} cy={34 - i * 7} r={3 + i * 1.2} fill={CHALK} opacity={0.7} />)
            ) : mood === 'sleepy' ? (
              <Path d="M168 38h11l-11 13h11M186 20h8l-8 10h8" fill="none" stroke={CHALK} strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            ) : null,
          )}
        </Animated.View>
      )}
    </View>
  );
}
