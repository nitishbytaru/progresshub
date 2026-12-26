import React, { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, StatusBar, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HUB_R, HUB_SEAM, PLATES, TYRE, type HubShape } from '../../../src/lib/hub-wheel';
import { Mark } from '../brand';
import { Apple, ArrowRight, ChartNoAxesColumn, Dumbbell, Flag, MessageSquare, Trophy } from '../icons';
import { useReduceMotion } from '../motion';
import { useProduct } from '../product';
import { race, plates, type Theme } from '../theme';
import { useLayout } from '../ui';
import { Facts, type Fact } from '../visual';

const GAP = 5;

/**
 * Half a wheel, cut along the leaning seam. The cut is a leaning box that hides what is past its edge; the wheel is leaned
 * back inside it. `on` runs 0 to 1: the tyre rolls in from the left, the plates drop from the top.
 */
function Half({ art, side, r, on, from }: { art: HubShape[]; side: -1 | 1; r: number; on: Animated.Value; from: number }) {
  const left = side < 0;
  const gap = (GAP / HUB_R) * r;
  const box = r * 1.1;
  const come = on.interpolate({ inputRange: [0, 1], outputRange: [-from, 0] });
  const turn = on.interpolate({ inputRange: [0, 1], outputRange: [`${-HUB_SEAM - (left ? 200 : 0)}deg`, `${-HUB_SEAM}deg`] });
  return (
    <Animated.View style={{ width: r, height: r * 2, transform: [left ? { translateX: come } : { translateY: come }] }}>
      <View style={{ position: 'absolute', top: r - box, left: left ? r - gap - box : gap, width: box, height: box * 2, overflow: 'hidden', transformOrigin: left ? 'right center' : 'left center', transform: [{ rotate: `${HUB_SEAM}deg` }] }}>
        <Animated.View style={{ position: 'absolute', top: box - r, left: (left ? box + gap : -gap) - r, transform: [{ rotate: turn }] }}>
          <Svg width={r * 2} height={r * 2} viewBox={`${-HUB_R} ${-HUB_R} ${HUB_R * 2} ${HUB_R * 2}`}>
            {art.map(s => <Path key={s.d} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.w} />)}
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const X_FACTS: Fact[] = [{ Icon: ChartNoAxesColumn, label: 'Gains' }, { Icon: Flag, label: '500K' }, { Icon: Trophy, label: 'Ranks' }];
const FIT_FACTS: Fact[] = [{ Icon: Dumbbell, label: 'Gym' }, { Icon: Apple, label: 'Food' }, { Icon: MessageSquare, label: 'Coach' }];

type DoorProps = { theme: Theme; side: -1 | 1; label: string; title: string; note: string; /** The note as pictures. */ facts: Fact[]; button: string; onPress: () => void; /** Words beside the wheel instead of above and below it. */ row: boolean; words: number; size: number; tight: boolean; children: ReactNode };
/** One product: its words, its half of the wheel and its button. All of it opens the product. */
function Door({ theme: t, side, label, title, note, facts, button, onPress, row, words, size, tight, children }: DoorProps) {
  const left = side < 0;
  const head = <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.display, fontSize: size, lineHeight: size * 0.96, includeFontPadding: false, textTransform: 'uppercase', textAlign: left || row ? 'left' : 'right' }}>{title}</Text>;
  const foot = (
    <View style={{ gap: tight ? 10 : 18, marginLeft: !row && !left ? 6 : 0, marginRight: !row && left ? 6 : 0 }}>
      <Facts small say={note} items={facts} />
      <View style={{ minHeight: tight ? 46 : 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: t.pill, backgroundColor: t.accent }}>
        <Text maxFontSizeMultiplier={1.3} style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 16 }}>{button}</Text>
        <ArrowRight size={17} color={t.accentInk} />
      </View>
    </View>
  );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={note} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, flexDirection: row ? (left ? 'row' : 'row-reverse') : 'column', alignItems: row ? 'center' : 'stretch', gap: row ? 28 : 18 })}>
      {row ? <View style={{ width: words, gap: tight ? 12 : 24 }}>{head}{foot}</View> : head}
      {children}
      {row ? null : foot}
    </Pressable>
  );
}

/**
 * First launch only; after that the app opens on the last one used and the header switches. The same page as
 * progresshub.space: one big wheel cut in two, half racing tyre (X) and half bumper plates (Fit).
 */
export function ChooserScreen() {
  const { choose } = useProduct();
  const { top, bottom, left, right } = useSafeAreaInsets();
  const { width, height, rail, short } = useLayout();
  const reduce = useReduceMotion();
  const [roll] = useState(() => new Animated.Value(0));
  const [drop] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const run = Animated.parallel([
      Animated.timing(roll, { toValue: 1, duration: reduce ? 0 : 900, easing: Easing.out(Easing.exp), useNativeDriver: true }),
      Animated.timing(drop, { toValue: 1, duration: reduce ? 0 : 850, delay: reduce ? 0 : 250, easing: Easing.bounce, useNativeDriver: true }),
    ]);
    run.start();
    return () => run.stop();
  }, [roll, drop, reduce]);

  const across = width - left - right - 32;
  const row = rail && width > height;
  const r = Math.floor(row ? Math.min(across * 0.23, height * (short ? 0.4 : 0.38), 384) : Math.min(across / 2, height * 0.24, 352));
  const words = Math.min(256, across * 0.21);
  const size = row ? Math.min(96, words * 0.42) : Math.min(96, Math.max(44, r * 0.36));
  const door = { row, words, size, tight: short || height < 660 };
  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: race.bg }} contentContainerStyle={{ flexGrow: 1, paddingTop: (short ? 8 : 20) + top, paddingBottom: (short ? 8 : 24) + bottom, paddingLeft: 16 + left, paddingRight: 16 + right }}>
      <StatusBar hidden={short} />
      <View accessible accessibilityRole="header" accessibilityLabel="progresshub" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Mark size={32} />
        <Text allowFontScaling={false} style={{ color: race.text, fontFamily: race.bold, fontSize: 18 }}>progresshub</Text>
      </View>
      <View style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingTop: short ? 0 : 20 }}>
        <Door {...door} theme={race} side={-1} label="Open the X impressions tracker" title={'Grow\non X.'} note="Daily gains, the road to 500K and the leaderboard." facts={X_FACTS} button="Open X" onPress={() => choose('X')}>
          <Half art={TYRE} side={-1} r={r} on={roll} from={width * 0.7} />
        </Door>
        <Door {...door} theme={plates} side={1} label="Open progresshub fit" title={'Get\nfit.'} note="Workouts, food and an AI coach." facts={FIT_FACTS} button="Open Fit" onPress={() => choose('Fit')}>
          <Half art={PLATES} side={1} r={r} on={drop} from={height} />
        </Door>
      </View>
    </ScrollView>
  );
}
