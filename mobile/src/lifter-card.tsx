import React, { useState } from 'react';
import { Animated, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { addDays, type FitLog } from '../../src/lib/fit-stats';
import { MUSCLES, muscleLabel, type Muscle } from '../../src/lib/fit-units';
import { Avatar, type Me } from './avatar';
import { Big, PLATE, useClank, worksOn } from './fit-kit';
import { PLATE_BODY, STEEL, useTheme } from './theme';
import { Bar, More, Muted, Rule, Sheet, useLayout } from './ui';

/** A hexagon lying on a flat side, as a hex dumbbell does, in a 100 by 88 box. */
const hex = (r: number) => `${[0, 60, 120, 180, 240, 300].map((a, i) => `${i ? 'L' : 'M'}${(50 + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(44 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`).join('')}Z`;

/** Your photo in the end of a hex dumbbell: a thick rubber rim with a steel edge. */
export function HexPhoto({ src, name, width }: { src: string | null; name: string; width: number }) {
  const t = useTheme();
  const height = width * 0.88;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      {/* Cut off inside the rim: a sliver of the photo could show under the frame otherwise. */}
      <View style={{ position: 'absolute', left: width * 0.05, top: height * 0.05, height: height * 0.9, justifyContent: 'center', overflow: 'hidden' }}><Avatar square src={src} name={name} size={width * 0.9} theme={t} /></View>
      <Svg pointerEvents="none" width={width} height={height} viewBox="0 0 100 88" style={{ position: 'absolute' }}>
        <Path d={`M-1 -1H101V89H-1Z${hex(44)}`} fillRule="evenodd" fill={t.bg} />
        <Path d={hex(45.6)} fill="none" stroke={t.muted} strokeWidth={7.6} strokeLinejoin="round" />
        <Path d={hex(45.6)} fill="none" stroke={PLATE_BODY} strokeWidth={6.2} strokeLinejoin="round" />
        <Path d={hex(42.4)} fill="none" stroke={STEEL} strokeWidth={1.6} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

const TALL = 104;
/** One plate standing in the rack: the more days its muscle was trained, the bigger the plate. */
function Standing({ m, share, width, i }: { m: Muscle; share: number; width: number; i: number }) {
  const t = useTheme();
  const y = useClank(0, -TALL, i * 45, true);
  const h = Math.round(46 + (TALL - 46) * share);
  const name = muscleLabel(m);
  const size = Math.min(17, width * 0.6, (h - 16) / (name.length * 0.54));
  return (
    <Animated.View style={{ width, height: h, borderRadius: 6, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: PLATE[m].fill, transform: [{ translateY: y }] }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 6, borderWidth: 3, borderColor: 'rgba(0,0,0,0.25)' }} />
      {size >= 9 ? <Text allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', width: h, textAlign: 'center', color: PLATE[m].ink, fontFamily: t.display, fontSize: size, includeFontPadding: false, textTransform: 'uppercase', transform: [{ rotate: '-90deg' }] }}>{name}</Text> : null}
    </Animated.View>
  );
}

/** A steel plate rack with a peg between every two plates. */
function Rack({ split }: { split: { m: Muscle; n: number }[] }) {
  const [width, setWidth] = useState(0);
  const slots = Math.max(split.length, 5);
  const peg = 4;
  const plate = Math.max(0, Math.min(46, (width - 16 - peg * (slots + 1)) / slots - 6));
  const pegs = (n: number) => <View key={`peg${n}`} style={{ width: peg, height: 30, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: STEEL }} />;
  return (
    <View importantForAccessibility="no-hide-descendants" onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: TALL + 16, overflow: 'hidden' }}>
      {width ? (
        <View style={{ position: 'absolute', left: 8, right: 8, bottom: 12, height: TALL, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {pegs(0)}
          {Array.from({ length: slots }, (_, i) => (
            <React.Fragment key={i}>
              {split[i] ? <Standing m={split[i].m} share={split[i].n / split[0].n} width={plate} i={i} /> : <View style={{ width: plate }} />}
              {pegs(i + 1)}
            </React.Fragment>
          ))}
        </View>
      ) : null}
      {/* The rail runs in front, so the plates stand in it. */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 5, height: 11, borderRadius: 3, backgroundColor: STEEL }} />
      <View style={{ position: 'absolute', left: 14, width: 18, bottom: 0, height: 5, backgroundColor: STEEL }} />
      <View style={{ position: 'absolute', right: 14, width: 18, bottom: 0, height: 5, backgroundColor: STEEL }} />
    </View>
  );
}

/** Who you are, and what you trained in 30 days: photo, name and a rack with one plate per muscle. A tap on the rack counts the days. */
export function LifterCard({ me, logs, today }: { me: Me | null; logs: FitLog[]; today: string }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const { short, rail } = useLayout();
  const [room, setRoom] = useState(0);
  const name = me?.display_name || me?.handle || 'Lifter';
  const photo = short ? 112 : rail ? 168 : 136;
  const longest = Math.max(...name.split(/\s+/).map(w => w.length));
  const size = Math.max(20, Math.min(rail && !short ? 56 : 46, room / (longest * 0.5)));
  const recent = logs.filter(l => l.gym && l.day >= addDays(today, -29));
  const split = MUSCLES.map(m => ({ m, n: recent.filter(l => worksOn(l.muscles, m)).length })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const days = recent.length === 1 ? 'gym day' : 'gym days';
  return (
    <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, paddingBottom: 8 }}>
        <HexPhoto src={me?.avatar_url ?? null} name={name} width={photo} />
        <View onLayout={e => setRoom(e.nativeEvent.layout.width)} style={{ flex: 1, gap: 4 }}>
          {room ? <Text accessibilityRole="header" numberOfLines={3} allowFontScaling={false} style={{ color: t.text, fontFamily: t.display, fontSize: size, lineHeight: Math.round(size * 1.02), includeFontPadding: false, textTransform: 'uppercase' }}>{name}</Text> : null}
          {me?.handle ? <Muted lines={1}>{`@${me.handle}`}</Muted> : null}
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${recent.length} ${days} in the last 30 days. ${split.map(x => `${muscleLabel(x.m)} ${x.n}`).join(', ')}${split.length ? '. Show details' : ''}`} disabled={!split.length} onPress={() => setOpen(true)} android_ripple={{ color: t.soft }} style={{ padding: 16, paddingTop: 8, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Big size={30} unit={days}>{recent.length}</Big>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Muted>Last 30 days</Muted>{split.length ? <More /> : null}</View>
        </View>
        <Rack split={split} />
      </Pressable>
      {open ? (
        <Sheet title="Last 30 days" onClose={() => setOpen(false)}>
          <Big size={44} unit={days}>{recent.length}</Big>
          <Rule />
          {split.map(({ m, n }) => (
            <View key={m} accessible accessibilityLabel={`${muscleLabel(m)}: ${n} ${n === 1 ? 'day' : 'days'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 28 }}>
              <View style={{ width: 84 * Math.min(1.5, Math.max(1, fontScale)) }}><Muted lines={1}>{muscleLabel(m)}</Muted></View>
              <View style={{ flex: 1 }}><Bar height={12} pct={(n / split[0].n) * 100} color={PLATE[m].fill} /></View>
              <View style={{ minWidth: 26, alignItems: 'flex-end' }}><Big size={22}>{n}</Big></View>
            </View>
          ))}
        </Sheet>
      ) : null}
    </View>
  );
}
