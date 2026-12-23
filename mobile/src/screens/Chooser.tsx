import React, { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, StatusBar, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fmtCompact } from '../../../src/lib/format';
import { muscleLabel } from '../../../src/lib/fit-units';
import { HUB_BEST, HUB_GAIN, HUB_GYM, HUB_WEEK } from '../../../src/lib/hub-week';
import { Mark } from '../brand';
import { PLATE } from '../fit-kit';
import { ArrowRight, Moon } from '../icons';
import { useReduceMotion } from '../motion';
import { useProduct } from '../product';
import { CarIcon } from '../race-icons';
import { LAP, STEEL, race, plates, type Theme } from '../theme';
import { useLayout } from '../ui';

/** One day's row on a phone. Everything in a row is drawn to this scale. */
const ROW = 40;
const SPINE = 44;

/** 0 to 1 as its day comes round. The week fills in one day at a time, out from the middle. */
function useDay(i: number) {
  const reduce = useReduceMotion();
  const [on] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const run = Animated.timing(on, { toValue: 1, duration: reduce ? 0 : 600, delay: reduce ? 0 : 150 + i * 110, easing: Easing.out(Easing.exp), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [on, i, reduce]);
  return on;
}

function GainRow({ i, k }: { i: number; k: number }) {
  const d = HUB_WEEK[i];
  const on = useDay(i);
  return (
    <View style={{ height: ROW * k, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
      <Animated.Text allowFontScaling={false} style={{ opacity: on, color: race.text, fontFamily: race.num, fontSize: 18 * Math.max(k, 0.9), includeFontPadding: false }}>{fmtCompact(d.gain)}</Animated.Text>
      <Animated.View style={{ width: `${(d.gain / HUB_BEST) * 66}%`, height: 27 * k, justifyContent: 'center', backgroundColor: LAP[d.lap], transformOrigin: 'right', transform: [{ skewX: '-12deg' }, { scaleX: on }] }}>
        {i === HUB_WEEK.length - 1 ? <View style={{ alignSelf: 'flex-start', marginLeft: 4, transform: [{ skewX: '12deg' }, { scaleX: -1 }] }}><CarIcon size={24 * k} color={race.bg} /></View> : null}
      </Animated.View>
    </View>
  );
}

function GymRow({ i, k }: { i: number; k: number }) {
  const { muscles } = HUB_WEEK[i];
  const on = useDay(i);
  const text = { color: plates.text, fontFamily: plates.bold, fontSize: Math.max(13, 13 * k), lineHeight: Math.max(15, 15 * k), includeFontPadding: false } as const;
  if (!muscles.length) {
    return (
      <Animated.View style={{ height: ROW * k, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: on }}>
        <Moon size={16} color={STEEL} />
        <Text allowFontScaling={false} style={[text, { color: plates.muted, fontFamily: plates.body }]}>Rest</Text>
      </Animated.View>
    );
  }
  return (
    <View style={{ height: ROW * k, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 6 * k, height: 20 * k, borderRadius: 2, backgroundColor: STEEL }} />
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center', opacity: on, transform: [{ translateX: on.interpolate({ inputRange: [0, 1], outputRange: [90, 0] }) }] }}>
        {muscles.map(m => <View key={m} style={{ marginLeft: 2, width: 17 * k, height: 34 * k, borderRadius: 5, borderWidth: 2, borderColor: 'rgba(0,0,0,0.25)', backgroundColor: PLATE[m].fill }} />)}
      </Animated.View>
      <View style={{ width: 10 * k, height: 6 * k, borderTopRightRadius: 2, borderBottomRightRadius: 2, backgroundColor: STEEL }} />
      <Animated.View style={{ marginLeft: 8, opacity: on }}>
        {k < 1 ? <Text allowFontScaling={false} numberOfLines={1} style={text}>{muscles.map(muscleLabel).join(', ')}</Text> : muscles.map(m => <Text key={m} allowFontScaling={false} style={text}>{muscleLabel(m)}</Text>)}
      </Animated.View>
    </View>
  );
}

type SideProps = { theme: Theme; label: string; onPress: () => void; total: string; unit: string; note: string; button: string; children: ReactNode; pad: object; k: number; head: number };
/** One side of the week. The whole side opens its product. */
function Side({ theme: t, label, onPress, total, unit, note, button, children, pad, k, head }: SideProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={note} onPress={onPress} style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.6 : 1 }, pad]}>
      <View style={{ height: head, flexDirection: k < 1 ? 'row' : 'column', alignItems: k < 1 ? 'center' : 'flex-start', gap: k < 1 ? 8 : 0 }}>
        <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.num, fontSize: k < 1 ? 30 : 44 * k, lineHeight: k < 1 ? 34 : 48 * k, includeFontPadding: false }}>{total}</Text>
        <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.body, fontSize: 14 }}>{unit}</Text>
      </View>
      {children}
      {k < 1 ? <View style={{ height: 12 }} /> : <Text maxFontSizeMultiplier={1.3} style={{ flexGrow: 1, marginTop: 14, marginBottom: 18, color: t.muted, fontFamily: t.body, fontSize: 14, lineHeight: 19 }}>{note}</Text>}
      <View style={{ minHeight: k < 1 ? 46 : 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: t.pill, backgroundColor: t.accent }}>
        <Text maxFontSizeMultiplier={1.3} style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 16 }}>{button}</Text>
        <ArrowRight size={17} color={t.accentInk} />
      </View>
    </Pressable>
  );
}

/**
 * First launch only; after that the app opens on the last one used and the header switches. The same page as
 * progresshub.space: one sample week, its impressions growing towards X and its gym plates hung towards Fit.
 */
export function ChooserScreen() {
  const { choose } = useProduct();
  const { top, bottom, left, right } = useSafeAreaInsets();
  const { rail, short, tall } = useLayout();
  const k = short ? 0.6 : tall ? 1.4 : rail ? 1.1 : 1;
  const total = short ? 38 : 78 * k;
  const title = { fontSize: short ? 40 : rail ? 88 : 72, lineHeight: short ? 42 : rail ? 92 : 72, includeFontPadding: false, textTransform: 'uppercase' } as const;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: race.bg }} contentContainerStyle={{ flexGrow: 1, width: '100%', maxWidth: 960, alignSelf: 'center', paddingTop: (short ? 8 : 20) + top, paddingBottom: (short ? 8 : 24) + bottom, paddingLeft: 16 + left, paddingRight: 16 + right }}>
      <StatusBar hidden={short} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Mark size={32} />
        <Text allowFontScaling={false} style={{ color: race.text, fontFamily: race.bold, fontSize: 18 }}>progresshub</Text>
      </View>
      <View style={{ flexGrow: 1, justifyContent: 'center', paddingTop: short ? 0 : 24 }}>
        <View accessible accessibilityRole="header" accessibilityLabel="Grow on X. Get fit." style={{ flexDirection: rail ? 'row' : 'column' }}>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[title, { width: rail ? '50%' : '100%', paddingLeft: 0, color: race.text, fontFamily: race.display }]}>Grow on X.</Text>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[title, { width: rail ? '50%' : '100%', paddingLeft: rail ? SPINE / 2 + 4 : 0, color: plates.text, fontFamily: plates.display }]}>Get fit.</Text>
        </View>
        {short ? null : <Text maxFontSizeMultiplier={1.3} style={{ marginTop: 12, marginBottom: 24, color: race.muted, fontFamily: race.body, fontSize: 15 }}>Two daily logs, one account. A sample week:</Text>}
        <View style={{ flexDirection: 'row' }}>
          <Side k={k} head={total} theme={race} label="Open the X impressions tracker" onPress={() => choose('X')} total={`+${fmtCompact(HUB_GAIN)}`} unit="impressions" note="Daily gains, 500K date and leaderboard." button="Open X" pad={{ paddingRight: SPINE / 2 + 4 }}>
            {HUB_WEEK.map((d, i) => <GainRow key={d.day} i={i} k={k} />)}
          </Side>
          <Side k={k} head={total} theme={plates} label="Open progresshub fit" onPress={() => choose('Fit')} total={String(HUB_GYM)} unit="gym days" note="Weight, sets, food and an AI coach." button="Open Fit" pad={{ paddingLeft: SPINE / 2 + 4 }}>
            {HUB_WEEK.map((d, i) => <GymRow key={d.day} i={i} k={k} />)}
          </Side>
          <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: total, left: '50%', marginLeft: -SPINE / 2, width: SPINE }}>
            {HUB_WEEK.map(d => (
              <View key={d.day} style={{ height: ROW * k, alignItems: 'center', justifyContent: 'center' }}>
                <Text allowFontScaling={false} style={{ color: race.muted, fontFamily: race.bold, fontSize: 14 }}>{d.day}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
