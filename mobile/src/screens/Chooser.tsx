import React, { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, Text, View } from 'react-native';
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
import { useWide } from '../ui';

const ROW = 40;
const TOTAL = 78;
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

function GainRow({ i }: { i: number }) {
  const d = HUB_WEEK[i];
  const on = useDay(i);
  return (
    <View style={{ height: ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
      <Animated.Text allowFontScaling={false} style={{ opacity: on, color: race.text, fontFamily: race.num, fontSize: 18, includeFontPadding: false }}>{fmtCompact(d.gain)}</Animated.Text>
      <Animated.View style={{ width: `${(d.gain / HUB_BEST) * 66}%`, height: 27, justifyContent: 'center', backgroundColor: LAP[d.lap], transformOrigin: 'right', transform: [{ skewX: '-12deg' }, { scaleX: on }] }}>
        {i === HUB_WEEK.length - 1 ? <View style={{ alignSelf: 'flex-start', marginLeft: 4, transform: [{ skewX: '12deg' }, { scaleX: -1 }] }}><CarIcon size={24} color={race.bg} /></View> : null}
      </Animated.View>
    </View>
  );
}

function GymRow({ i }: { i: number }) {
  const { muscles } = HUB_WEEK[i];
  const on = useDay(i);
  const text = { color: plates.text, fontFamily: plates.bold, fontSize: 13, lineHeight: 15, includeFontPadding: false } as const;
  if (!muscles.length) {
    return (
      <Animated.View style={{ height: ROW, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: on }}>
        <Moon size={16} color={STEEL} />
        <Text allowFontScaling={false} style={[text, { color: plates.muted, fontFamily: plates.body }]}>Rest</Text>
      </Animated.View>
    );
  }
  return (
    <View style={{ height: ROW, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 6, height: 20, borderRadius: 2, backgroundColor: STEEL }} />
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center', opacity: on, transform: [{ translateX: on.interpolate({ inputRange: [0, 1], outputRange: [90, 0] }) }] }}>
        {muscles.map(m => <View key={m} style={{ marginLeft: 2, width: 17, height: 34, borderRadius: 5, borderWidth: 2, borderColor: 'rgba(0,0,0,0.25)', backgroundColor: PLATE[m].fill }} />)}
      </Animated.View>
      <View style={{ width: 10, height: 6, borderTopRightRadius: 2, borderBottomRightRadius: 2, backgroundColor: STEEL }} />
      <Animated.View style={{ marginLeft: 8, opacity: on }}>
        {muscles.map(m => <Text key={m} allowFontScaling={false} style={text}>{muscleLabel(m)}</Text>)}
      </Animated.View>
    </View>
  );
}

type SideProps = { theme: Theme; label: string; onPress: () => void; total: string; unit: string; note: string; button: string; children: ReactNode; pad: object };
/** One side of the week. The whole side opens its product. */
function Side({ theme: t, label, onPress, total, unit, note, button, children, pad }: SideProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={note} onPress={onPress} style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.6 : 1 }, pad]}>
      <View style={{ height: TOTAL }}>
        <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.num, fontSize: 44, lineHeight: 48, includeFontPadding: false }}>{total}</Text>
        <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.body, fontSize: 14 }}>{unit}</Text>
      </View>
      {children}
      <Text maxFontSizeMultiplier={1.3} style={{ flexGrow: 1, marginTop: 14, marginBottom: 18, color: t.muted, fontFamily: t.body, fontSize: 14, lineHeight: 19 }}>{note}</Text>
      <View style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: t.pill, backgroundColor: t.accent }}>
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
  const wide = useWide();
  const title = { fontSize: 72, lineHeight: 72, includeFontPadding: false, textTransform: 'uppercase' } as const;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: race.bg }} contentContainerStyle={{ flexGrow: 1, paddingTop: 20 + top, paddingBottom: 24 + bottom, paddingLeft: 16 + left, paddingRight: 16 + right }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Mark size={32} />
        <Text allowFontScaling={false} style={{ color: race.text, fontFamily: race.bold, fontSize: 18 }}>progresshub</Text>
      </View>
      <View style={{ flexGrow: 1, justifyContent: 'center', paddingTop: 24 }}>
        <View accessible accessibilityRole="header" accessibilityLabel="Grow on X. Get fit." style={{ flexDirection: wide ? 'row' : 'column', columnGap: 24 }}>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[title, { color: race.text, fontFamily: race.display }]}>Grow on X.</Text>
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[title, { color: plates.text, fontFamily: plates.display }]}>Get fit.</Text>
        </View>
        <Text maxFontSizeMultiplier={1.3} style={{ marginTop: 12, marginBottom: 24, color: race.muted, fontFamily: race.body, fontSize: 15 }}>Two daily logs, one account. A sample week:</Text>
        <View style={{ flexDirection: 'row' }}>
          <Side theme={race} label="Open the X impressions tracker" onPress={() => choose('X')} total={`+${fmtCompact(HUB_GAIN)}`} unit="impressions" note="Daily gains, 500K date and leaderboard." button="Open X" pad={{ paddingRight: SPINE / 2 + 4 }}>
            {HUB_WEEK.map((d, i) => <GainRow key={d.day} i={i} />)}
          </Side>
          <Side theme={plates} label="Open progresshub fit" onPress={() => choose('Fit')} total={String(HUB_GYM)} unit="gym days" note="Weight, sets, food and Dumbo, your AI coach." button="Open Fit" pad={{ paddingLeft: SPINE / 2 + 4 }}>
            {HUB_WEEK.map((d, i) => <GymRow key={d.day} i={i} />)}
          </Side>
          <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: TOTAL, left: '50%', marginLeft: -SPINE / 2, width: SPINE }}>
            {HUB_WEEK.map(d => (
              <View key={d.day} style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
                <Text allowFontScaling={false} style={{ color: race.muted, fontFamily: race.bold, fontSize: 14 }}>{d.day}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
