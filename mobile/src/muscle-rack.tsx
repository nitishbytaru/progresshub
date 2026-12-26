import React, { useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import type { Split } from '../../src/lib/fit-next';
import { muscleLabel, type Muscle } from '../../src/lib/fit-units';
import { Big, PLATE, useClank } from './fit-kit';
import { NextPlate } from './next-plate';
import { STEEL, useTheme } from './theme';
import { Muted, useLayout, Btn, Pair } from './ui';

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
export const agoText = (n: number | null) => (n === null ? 'Never trained' : n === 0 ? 'Trained today' : n === 1 ? 'Trained yesterday' : `${n} days ago`);

export const sinceText = (n: number | null) => (n === null ? 'Never' : n === 0 ? 'Today' : n === 1 ? 'Yesterday' : `${n} days ago`);

const POST = 14;
const PEG = { h: 38, rod: 6 };
const GAP = 1;
const GROOVE = 'rgba(0,0,0,0.28)';

/** The plates on one peg, one per gym day. They slide on from the open end. */
function Plates({ muscle, count, width, row }: { muscle: Muscle; count: number; width: number; row: number }) {
  const x = useClank(0, 260, 120 + row * 45, true);
  return (
    <Animated.View style={{ flexDirection: 'row', gap: GAP, transform: [{ translateX: x }] }}>
      {Array.from({ length: count }, (_, i) => <View key={i} style={{ width, height: PEG.h, borderRadius: Math.min(3.5, width / 3), backgroundColor: PLATE[muscle].fill, borderWidth: Math.min(2, width / 5), borderColor: GROOVE }} />)}
    </Animated.View>
  );
}

/** One peg of the rack, a plate for every day. `most`: the days on the fullest peg, so every plate is as wide as the next. */
export function Peg({ muscle, count, most, row }: { muscle: Muscle; count: number; most: number; row: number }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const plate = Math.min(12, (width - 16) / most - GAP);
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ height: PEG.h, flexDirection: 'row', alignItems: 'center' }}>
      {/* The bolt that holds the peg, and the peg's flange. */}
      <View style={{ width: POST, alignItems: 'center' }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.6)' }} /></View>
      <View style={{ width: 5, height: 20, borderTopRightRadius: 2, borderBottomRightRadius: 2, backgroundColor: STEEL }} />
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, height: PEG.h, justifyContent: 'center', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, height: PEG.rod, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: STEEL, opacity: count ? 1 : 0.45 }} />
        <View style={{ paddingLeft: 3, flexDirection: 'row', alignItems: 'center' }}>
          {width ? <Plates muscle={muscle} count={count} width={plate} row={row} /> : null}
        </View>
      </View>
      <View style={{ width: 40, alignItems: 'flex-end' }}><Big size={24} color={count ? t.text : t.muted}>{count}</Big></View>
    </View>
  );
}
/** An amount as thin plates on a bar, one per `each`; the last one is as thick as what is left over. */
export function Loaded({ amount, most, each, color }: { amount: number; most: number; each: number; color: string }) {
  const [width, setWidth] = useState(0);
  const step = Math.min(16, (width - 20) / (most / each));
  const count = Math.ceil(amount / each);
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, height: PEG.h, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, height: PEG.rod, borderRadius: 3, backgroundColor: STEEL }} />
      <View style={{ width: 6, height: 22, borderRadius: 2, marginRight: 3, backgroundColor: STEEL }} />
      {width ? Array.from({ length: count }, (_, i) => <View key={i} style={{ width: Math.max(2, step * Math.min(1, amount / each - i) - GAP), marginRight: GAP, height: PEG.h, borderRadius: 3, backgroundColor: color, borderWidth: 1.5, borderColor: GROOVE }} />) : null}
    </View>
  );
}
export const Post = () => <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: POST, borderRadius: 4, backgroundColor: STEEL, borderWidth: 2, borderColor: GROOVE }} />;

const SPACE = 10;
/**
 * Every muscle as a bumper plate: its name stamped along the bottom, the days since it was trained in its hole. The next
 * to train come first, chalked round with NEXT stamped along the top; then the longest rested. Tapping a plate shows that muscle on the week's bar.
 * What is next can be skipped: its plate goes quiet at the end until it is trained again, or is brought back.
 */
export function MuscleWall({ ranked, nextUp, skipped, onSkip, onPick }: { ranked: Split; nextUp: Muscle[]; skipped: Muscle[]; onSkip: (m: Muscle, on: boolean) => void; onPick: (m: Muscle) => void }) {
  const t = useTheme();
  const { width: screen, rail } = useLayout();
  // A good guess until the window is measured, so it never opens empty.
  const [width, setWidth] = useState(Math.min(screen - 32, rail ? 560 : 440) - (rail ? 50 : 34));
  const across = width > 440 ? 4 : 3;
  // Rounded down, or a hair too much would push the last plate to the next line.
  const cell = Math.min(112, Math.floor((width - SPACE * (across - 1)) / across));
  const isNext = (m: Split[number]) => nextUp.includes(m.muscle);
  const isSkipped = (m: Split[number]) => skipped.includes(m.muscle);
  const rest = (m: Split[number]) => m.daysAgo ?? 9999;
  const plates = [...ranked].sort((a, b) => Number(isNext(b)) - Number(isNext(a)) || Number(isSkipped(a)) - Number(isSkipped(b)) || rest(b) - rest(a));
  return (
    <View style={{ gap: 26, paddingTop: 10 }}>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: SPACE, rowGap: 22 }}>
        {plates.map((m, i) => (
          <Pressable
            key={m.muscle}
            accessibilityRole="button"
            accessibilityLabel={`${muscleLabel(m.muscle)}: ${plural(m.count30, 'day')} in 30, ${agoText(m.daysAgo).toLowerCase()}${isNext(m) ? ', train next' : isSkipped(m) ? ', skipped' : ''}. Show on the bar`}
            onPress={() => onPick(m.muscle)}
            style={({ pressed }) => ({ width: cell, alignItems: 'center', opacity: pressed ? 0.6 : isSkipped(m) ? 0.4 : 1 })}>
            <View style={{ padding: 3, borderWidth: 2, borderRadius: cell, borderColor: isNext(m) ? t.text : 'transparent' }}>
              <NextPlate muscle={m.muscle} size={cell - 10} hub={m.daysAgo === null ? '–' : String(m.daysAgo)} type={33} stamps={[isNext(m) ? 'Next' : isSkipped(m) ? 'Skipped' : '', muscleLabel(m.muscle)]} delay={i * 50} />
            </View>
          </Pressable>
        ))}
      </View>
      <Muted style={{ fontSize: 13, textAlign: 'center' }}>Days since trained</Muted>
      {nextUp.length || skipped.length ? (
        <Pair>
          {nextUp.map(m => <Btn key={m} kind="outline" label={`Skip ${muscleLabel(m)}`} accessibilityLabel={`Skip ${muscleLabel(m)} until it is trained again`} onPress={() => onSkip(m, true)} />)}
          {skipped.map(m => <Btn key={m} kind="outline" label={`Unskip ${muscleLabel(m)}`} onPress={() => onSkip(m, false)} />)}
        </Pair>
      ) : null}
    </View>
  );
}
