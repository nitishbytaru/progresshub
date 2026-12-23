import React, { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { useReduceMotion } from './motion';
import { SUBJECT, race as t } from './theme';

const W = 48;
const H = 34;

/** A slim race plate that picks what a graph shows. The white plate slides to the choice. */
export function RangeSwitch({ options, at, onPick }: { options: { short: string; label: string }[]; at: number; onPick: (i: number) => void }) {
  const reduce = useReduceMotion();
  const [x] = useState(() => new Animated.Value(at * W));
  useEffect(() => {
    const run = Animated.timing(x, { toValue: at * W, duration: reduce ? 0 : 320, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [at, reduce, x]);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Graph shows" style={{ flexDirection: 'row', height: H, marginRight: 4, backgroundColor: t.track, transform: [{ skewX: '-12deg' }] }}>
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundColor: t.text, transform: [{ translateX: x }] }} />
      {options.map((o, i) => (
        <Pressable key={o.short} accessibilityRole="radio" accessibilityLabel={o.label} accessibilityState={{ checked: i === at }} onPress={() => onPick(i)} hitSlop={{ top: 8, bottom: 8 }} style={{ width: W, height: H, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={{ color: i === at ? t.bg : t.text, fontFamily: t.bold, fontSize: 14, includeFontPadding: false, transform: [{ skewX: '12deg' }] }}>{o.short}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const LIGHTS = 24;
/** Shift lights: they fill from the left as `run` goes from 0 to 1, then go out. Nothing is drawn at rest. */
export function ShiftLights({ run }: { run: Animated.Value }) {
  return (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, bottom: -10, flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: LIGHTS }, (_, i) => {
        const on = 0.02 + (i / LIGHTS) * 0.6;
        return <Animated.View key={i} style={{ flex: 1, height: 5, backgroundColor: SUBJECT.distance, transform: [{ skewX: '-12deg' }], opacity: run.interpolate({ inputRange: [0, on, on + 0.02, 0.76, 0.8, 0.86, 0.9, 1], outputRange: [0, 0, 1, 1, 0.15, 1, 1, 0] }) }} />;
      })}
    </View>
  );
}
