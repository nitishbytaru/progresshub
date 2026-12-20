import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useReduceMotion } from './motion';
import type { Product } from './product';
import Sounds from './specs/NativeSounds';
import { race, plates } from './theme';

/**
 * The trip between X and Fit. Each side covers the screen in its own language, swaps underneath, then clears.
 * To Fit: plates slam onto a bar from both ends. To X: a chequered flag climbs the screen.
 * About a second in all. Only transforms and opacity move, on the native thread, so loading the next app can't stutter it.
 */
const COVER = 300;
const CLEAR = 320;
/** Time for the new app to draw behind the cover. */
const HOLD = 150;

const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const SLAM = Easing.bezier(0.2, 0.9, 0.25, 1);
const IN = Easing.bezier(0.7, 0, 0.84, 0);

const move = (v: Animated.Value, toValue: number, duration: number, easing: (n: number) => number, delay = 0) => Animated.timing(v, { toValue, duration, delay, easing, useNativeDriver: true });
const values = (n: number, at = 0) => Array.from({ length: n }, () => new Animated.Value(at));

type Trip = { onCovered: () => void; onDone: () => void };

/**
 * Plays in, swaps the app as soon as nothing shows through (`coveredAt`, ms), plays out.
 * Runs on timers, not on the animation finishing, so its slow last pixels don't hold anyone up and the cover can't get stuck.
 */
function useTrip({ onCovered, onDone }: Trip, coveredAt: number, enter: () => Animated.CompositeAnimation, leave: () => Animated.CompositeAnimation) {
  const run = useRef({ onCovered, onDone, coveredAt, enter, leave });
  useEffect(() => {
    const { current: trip } = run;
    let gone = false;
    let coming: Animated.CompositeAnimation | undefined;
    const going = trip.enter();
    going.start();
    let timer = setTimeout(() => {
      trip.onCovered();
      timer = setTimeout(() => {
        coming = trip.leave();
        coming.start(() => !gone && trip.onDone());
      }, HOLD);
    }, trip.coveredAt);
    return () => {
      gone = true;
      clearTimeout(timer);
      going.stop();
      coming?.stop();
    };
  }, []);
}

/** From the collar out, heaviest first, the way a bar is loaded. */
const STACK = ['#d7262e', '#1e5bc6', '#f2c230', '#2f8f4e', '#f2711c', '#8b4fd8'];
const STEEL = '#9aa3ad';
const DISC = 188;

function ToFit(trip: Trip) {
  const { width, height } = useWindowDimensions();
  const [a] = useState(() => ({ bar: new Animated.Value(0), slabs: values(STACK.length), disc: new Animated.Value(0), shake: new Animated.Value(0), off: values(STACK.length), discOff: new Animated.Value(0) }));
  const half = width / 2;
  const w = half / STACK.length;
  useTrip(
    trip,
    440,
    () =>
      Animated.parallel([
        move(a.bar, 1, 180, OUT),
        ...a.slabs.map((v, i) => move(v, 1, COVER, SLAM, 50 + i * 28)),
        move(a.disc, 1, 260, SLAM, 210),
        // The clank, as the last plate lands.
        Animated.sequence([
          Animated.delay(330),
          ...[1, -0.7, 0.35, 0].map(to => move(a.shake, to, 38, Easing.linear)),
        ]),
      ]),
    () => Animated.parallel([...a.off.map((v, i) => move(v, 1, CLEAR, IN, (STACK.length - 1 - i) * 22)), move(a.discOff, 1, CLEAR, IN, 40)]),
  );
  const side = (dir: 1 | -1) =>
    STACK.map((color, i) => {
      const away = dir * (half + w);
      return (
        <Animated.View
          key={`${dir}${color}`}
          style={[
            styles.slab,
            {
              width: w + 1,
              left: dir > 0 ? half + i * w : half - (i + 1) * w,
              backgroundColor: color,
              transform: [{ translateX: Animated.add(a.slabs[i].interpolate({ inputRange: [0, 1], outputRange: [away, 0] }), a.off[i].interpolate({ inputRange: [0, 1], outputRange: [0, away] })) }],
            },
          ]}>
          <View style={styles.rim} />
        </Animated.View>
      );
    });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: a.shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] }) }, { scale: 1.06 }] }]}>
      <Animated.View style={[styles.bar, { top: height / 2 - 9, transform: [{ scaleX: a.bar }], opacity: a.discOff.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} />
      {side(-1)}
      {side(1)}
      <Animated.View
        style={[
          styles.disc,
          {
            left: half - DISC / 2,
            top: height / 2 - DISC / 2,
            opacity: Animated.multiply(a.disc.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }), a.discOff.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] })),
            transform: [{ scale: Animated.add(a.disc.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }), a.discOff.interpolate({ inputRange: [0, 1], outputRange: [0, -0.7] })) }],
          },
        ]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: Animated.add(a.disc, a.discOff).interpolate({ inputRange: [0, 1, 2], outputRange: ['-120deg', '0deg', '180deg'] }) }] }]}>
          <Svg width={DISC} height={DISC} viewBox="0 0 100 100">
            <Circle cx={50} cy={50} r={50} fill={plates.bg} />
            <Circle cx={50} cy={50} r={46} fill="none" stroke={STEEL} strokeWidth={3} />
            <Circle cx={50} cy={50} r={38} fill="none" stroke={plates.track} strokeWidth={2} />
            <Rect x={48} y={7} width={4} height={8} rx={2} fill={plates.text} />
            <Rect x={48} y={85} width={4} height={8} rx={2} fill={plates.text} />
          </Svg>
        </Animated.View>
        <Text allowFontScaling={false} style={{ color: plates.text, fontFamily: plates.display, fontSize: 84, includeFontPadding: false }}>FIT</Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Two squares wide. The columns arrive one after another, so the flag ripples. */
function Flag({ width, cell, height }: { width: number; cell: number; height: number }) {
  const rows = Math.round(height / cell);
  const dark = Array.from({ length: rows }, (_, r) => `M${r % 2 ? 0 : cell} ${r * cell}h${cell + 1}v${cell}h${-cell - 1}z`).join('');
  return (
    <Svg width={width} height={height}>
      <Rect width={width} height={height} fill={race.text} />
      <Path d={dark} fill={race.bg} />
    </Svg>
  );
}

const COLUMNS = 7;
function ToX(trip: Trip) {
  const { width, height } = useWindowDimensions();
  const [a] = useState(() => ({ up: values(COLUMNS), off: values(COLUMNS), mark: new Animated.Value(0), line: new Animated.Value(0), markOff: new Animated.Value(0) }));
  const w = width / COLUMNS;
  // Each column is chequered flag, black the height of the screen, then flag again.
  const cell = w / 2;
  const crest = cell * 2 * Math.round((height * 0.5) / w);
  const tail = cell * 2 * Math.round((height * 0.28) / w);
  useTrip(
    trip,
    440,
    () =>
      Animated.parallel([
        ...a.up.map((v, i) => move(v, 1, COVER + 90, OUT, i * 26)),
        move(a.mark, 1, 260, OUT, 230),
        move(a.line, 1, 300, OUT, 250),
      ]),
    () => Animated.parallel([...a.off.map((v, i) => move(v, 1, CLEAR, IN, i * 22)), move(a.markOff, 1, 220, IN)]),
  );
  return (
    <View style={StyleSheet.absoluteFill}>
      {a.up.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: i * w,
            width: w + 1,
            top: -crest,
            height: crest + height + tail,
            transform: [{ translateY: Animated.add(v.interpolate({ inputRange: [0, 1], outputRange: [crest + height, 0] }), a.off[i].interpolate({ inputRange: [0, 1], outputRange: [0, -(height + tail)] })) }],
          }}>
          <Flag width={w + 1} cell={cell} height={crest} />
          <View style={{ height, backgroundColor: race.bg }} />
          <Flag width={w + 1} cell={cell} height={tail} />
        </Animated.View>
      ))}
      <Animated.View style={[StyleSheet.absoluteFill, styles.mark, { opacity: Animated.multiply(a.mark, a.markOff.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })), transform: [{ translateY: Animated.add(a.mark.interpolate({ inputRange: [0, 1], outputRange: [90, 0] }), a.markOff.interpolate({ inputRange: [0, 1], outputRange: [0, -220] })) }] }]}>
        <Text allowFontScaling={false} style={{ color: race.text, fontFamily: race.display, fontSize: 120, includeFontPadding: false }}>500K</Text>
        <View style={styles.track}>
          {/* Slides in from the left end, so the rounded tip keeps its shape. */}
          <Animated.View style={[styles.fill, { transform: [{ translateX: a.line.interpolate({ inputRange: [0, 1], outputRange: [-LINE, 0] }) }] }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const LINE = 232;
const styles = StyleSheet.create({
  slab: { position: 'absolute', top: -40, bottom: -40, borderRadius: 5, overflow: 'hidden' },
  rim: { ...StyleSheet.absoluteFill, borderRadius: 5, borderLeftWidth: 4, borderRightWidth: 4, borderColor: 'rgba(0,0,0,0.26)' },
  bar: { position: 'absolute', left: 0, right: 0, height: 18, backgroundColor: STEEL },
  disc: { position: 'absolute', width: DISC, height: DISC, alignItems: 'center', justifyContent: 'center' },
  mark: { alignItems: 'center', justifyContent: 'center', gap: 14 },
  track: { width: LINE, height: 12, borderRadius: 2, backgroundColor: race.track, overflow: 'hidden' },
  fill: { width: LINE, height: 12, borderRadius: 2, backgroundColor: race.accent },
});

type Cross = (to: Product, go: () => void) => void;
const CrossContext = createContext<Cross>((_to, go) => go());
/** Runs `go` (the navigation) while the animation covers the screen. */
export const useCross = () => useContext(CrossContext);

export function CrossingProvider({ children }: { children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const [trip, setTrip] = useState<{ to: Product; go: () => void } | null>(null);
  const busy = useRef(false);
  const cross = useCallback<Cross>(
    (to, go) => {
      if (reduce) return go();
      if (busy.current) return;
      busy.current = true;
      setTrip({ to, go });
      // Plates for Fit, a passing car for X. No animation means no sound either.
      Sounds?.play(to === 'Fit' ? 'to_fit' : 'to_x');
    },
    [reduce],
  );
  const done = useCallback(() => {
    busy.current = false;
    setTrip(null);
  }, []);
  const Scene = trip?.to === 'Fit' ? ToFit : ToX;
  return (
    <CrossContext.Provider value={cross}>
      {children}
      {trip ? (
        <View testID="crossing" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
          <Scene key={trip.to} onCovered={trip.go} onDone={done} />
        </View>
      ) : null}
    </CrossContext.Provider>
  );
}
