import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { addDays, daysBetween, type FitStats } from '../../src/lib/fit-stats';
import { fmtWeight, fromKg, muscleLabel, overlaps, type Muscle, type Unit } from '../../src/lib/fit-units';
import { fmtDateShort } from '../../src/lib/format';
import { Big, PLATE, SectionHead, Slices, Stamp, goalDir, toneColor, type GoalDir } from './fit-kit';
import { Pencil } from './icons';
import { STEEL, useTheme } from './theme';
import { Bar, More, Muted, Rule, Scrub, Sheet, Stat, TapCard, useLayout } from './ui';

/** Home's calm cards (the streak has its own file). Each shows one fact as a piece of gym kit; a tap opens the rest. */

type Split = FitStats['muscles'];
const wait = (m: Split[number]) => m.daysAgo ?? 9999;
/**
 * What to train next first, then the longest wait. Next is the group that has rested longest, counting groups that work
 * the same muscles: Arms is not next the day after biceps, even if it was never ticked. A tie goes to fewer days in 30.
 */
export function rankMuscles(muscles: Split): { next: Muscle | null; ranked: Split } {
  const rest = (m: Split[number]) => Math.min(...muscles.filter(o => overlaps([o.muscle], m.muscle)).map(wait));
  const byWait = [...muscles].sort((a, b) => wait(b) - wait(a) || a.count30 - b.count30);
  if (!muscles.some(m => m.lastDay)) return { next: null, ranked: byWait };
  const first = [...byWait].sort((a, b) => rest(b) - rest(a))[0];
  return { next: first.muscle, ranked: [first, ...byWait.filter(m => m !== first)] };
}

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const agoText = (n: number | null) => (n === null ? 'Never trained' : n === 0 ? 'Trained today' : n === 1 ? 'Trained yesterday' : `${n} days ago`);

const sinceText = (n: number | null) => (n === null ? 'Never' : n === 0 ? 'Today' : n === 1 ? 'Yesterday' : `${n} days ago`);

/** A plate seen from the front: its steel hole, or a number stamped in the middle. No days yet: only the rim. */
function Face({ muscle, size, count }: { muscle: Muscle | null; size: number; count?: number }) {
  const t = useTheme();
  const c = muscle ? PLATE[muscle] : { fill: STEEL, ink: '#000000' };
  const hollow = !muscle || count === 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 40 40" style={{ position: 'absolute' }}>
        <Circle cx={20} cy={20} r={18.5} fill={hollow ? t.bg : c.fill} stroke={c.fill} strokeWidth={3} />
        {hollow ? null : <Circle cx={20} cy={20} r={16} fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth={2} />}
        {count === undefined ? <Circle cx={20} cy={20} r={5} fill={t.bg} stroke={STEEL} strokeWidth={2} /> : null}
      </Svg>
      {count === undefined ? null : <Text allowFontScaling={false} style={{ color: hollow ? t.muted : c.ink, fontFamily: t.num, fontSize: size * 0.48, includeFontPadding: false }}>{count}</Text>}
    </View>
  );
}

/** The next session in Coach's week that isn't done yet. */
export type Session = { muscles: Muscle[]; when: string };
/** What to train next (Coach's session if there is a plan) and how long it has rested. Every muscle's 30 days are behind the tap. */
export function NextCard({ muscles, session, onPick }: { muscles: Split; session: Session | null; onPick: (m: Muscle) => void }) {
  const [open, setOpen] = useState(false);
  const t = useTheme();
  const { wide } = useLayout();
  const face = wide ? 116 : 76;
  const split = rankMuscles(muscles);
  const nextUp = session?.muscles ?? (split.next ? [split.next] : []);
  const ranked = [...split.ranked].sort((a, b) => Number(nextUp.includes(b.muscle)) - Number(nextUp.includes(a.muscle)));
  const next = nextUp.length > 0 && ranked[0];
  const why = muscles.filter(m => nextUp.includes(m.muscle));
  const name = nextUp.length ? nextUp.map(muscleLabel).join(' + ') : 'Your pick';
  const line = session ? session.when : next ? 'Rested the longest' : 'No muscles logged yet';
  const spoken = why.map(m => `${muscleLabel(m.muscle)}: ${agoText(m.daysAgo).toLowerCase()}`).join(', ');
  return (
    <>
      <TapCard label={`Train next: ${name}. ${line}. ${spoken ? `${spoken}. ` : ''}Show all muscles`} onPress={() => setOpen(true)} style={{ flexGrow: 1, gap: 16, justifyContent: 'space-between' }}>
        <SectionHead title="Train next"><More /></SectionHead>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          {nextUp.length > 1 ? <Slices muscles={nextUp} size={face} /> : <Face muscle={nextUp[0] ?? null} size={face} />}
          <View style={{ flex: 1 }}>
            <Stamp size={(nextUp.length > 1 ? 34 : 50) * (wide ? 1.2 : 1)} lines={2}>{name}</Stamp>
            <Muted lines={1}>{line}</Muted>
          </View>
        </View>
        {/* Why this one: how long it has rested. */}
        {why.length ? (
          <View style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 12, gap: 8 }}>
            {why.map(m => (
              <View key={m.muscle} style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <View style={{ flexGrow: 1, flexShrink: 1 }}><Muted lines={1}>{why.length > 1 ? muscleLabel(m.muscle) : 'Last trained'}</Muted></View>
                <Big size={22}>{sinceText(m.daysAgo)}</Big>
              </View>
            ))}
          </View>
        ) : null}
      </TapCard>
      {open ? (
        <Sheet title="Muscles" onClose={() => setOpen(false)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Muted style={{ fontSize: 13 }}>Times in 30 days</Muted>
            <Muted style={{ fontSize: 13 }}>Last trained</Muted>
          </View>
          <View style={{ marginVertical: -8 }}>
            {ranked.map((m, i) => {
              const isNext = nextUp.includes(m.muscle);
              return (
                <Pressable
                  key={m.muscle}
                  accessibilityRole="button"
                  accessibilityLabel={`${muscleLabel(m.muscle)}: ${plural(m.count30, 'day')} in 30, ${agoText(m.daysAgo).toLowerCase()}${isNext ? ', train next' : ''}. Show on the bar`}
                  onPress={() => {
                    setOpen(false);
                    onPick(m.muscle);
                  }}
                  android_ripple={{ color: t.soft }}
                  style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
                  <Face muscle={m.muscle} size={40} count={m.count30} />
                  <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ flexShrink: 1, color: t.text, fontFamily: t.bold, fontSize: 16 }}>{muscleLabel(m.muscle)}</Text>
                  {isNext ? <View style={{ borderRadius: 10, paddingHorizontal: 9, backgroundColor: t.accent }}><Text maxFontSizeMultiplier={1.2} style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 12, lineHeight: 20 }}>next</Text></View> : null}
                  <View style={{ flex: 1, minWidth: 56, alignItems: 'flex-end' }}><Big size={20} color={isNext ? t.text : t.muted}>{sinceText(m.daysAgo)}</Big></View>
                </Pressable>
              );
            })}
          </View>
          <Muted style={{ fontSize: 13, textAlign: 'center' }}>Tap one to light it up on the bar</Muted>
        </Sheet>
      ) : null}
    </>
  );
}

type Points = { day: string; kg: number }[];
/** Where each weigh-in sits in a plot. The scale never zooms in past 0.6 kg, so a flat month looks flat. */
function plot(points: Points, width: number, height: number) {
  const kgs = points.map(p => p.kg);
  const lo = Math.min(...kgs);
  const spread = Math.max(...kgs) - lo;
  const pad = Math.max(0, 0.6 - spread) / 2;
  const days = Math.max(1, daysBetween(points[0].day, points[points.length - 1].day));
  return {
    x: (day: string) => (points.length > 1 ? 10 + (daysBetween(points[0].day, day) / days) * (width - 20) : width / 2),
    y: (kg: number) => height * (0.88 - ((kg - lo + pad) / Math.max(spread, 0.6)) * 0.76),
  };
}
function Curve({ points, width, height, at, line }: { points: Points; width: number; height: number; at: number; line?: boolean }) {
  const t = useTheme();
  const { x, y } = plot(points, width, height);
  const p = points[at];
  return (
    <Svg width={width} height={height}>
      <Line x1={0} x2={width} y1={height - 1} y2={height - 1} stroke={t.line} />
      <Polyline points={points.map(q => `${x(q.day)},${y(q.kg)}`).join(' ')} fill="none" stroke={STEEL} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {line ? <Line x1={x(p.day)} x2={x(p.day)} y1={0} y2={height} stroke={t.muted} /> : null}
      <Circle cx={x(p.day)} cy={y(p.kg)} r={9} fill={t.accent} stroke={t.bg} strokeWidth={4} />
    </Svg>
  );
}

const Change = ({ d, dir, size }: { d: number | null; dir: GoalDir; size: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
    {d ? <Text allowFontScaling={false} style={{ color: toneColor(d, dir), fontSize: size * 0.6 }}>{d > 0 ? '▲' : '▼'}</Text> : null}
    <Big size={size}>{d === null ? '–' : Math.abs(d).toFixed(1)}</Big>
  </View>
);
const changeText = (d: number | null, unit: Unit) => (d === null ? 'not enough weigh-ins yet' : d === 0 ? 'no change' : `${d > 0 ? 'up' : 'down'} ${Math.abs(d).toFixed(1)} ${unit}`);

type WeightProps = { s: FitStats; today: string; unit: Unit; goal: string | null; targetKg: number | null; onEdit: (day: string) => void };
/** Body weight: the number, which way it goes, and its month as a line. */
export function WeightCard(props: WeightProps) {
  const { s, today, unit, goal } = props;
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const latest = s.latest!;
  const recent = s.trend.filter(p => p.day >= addDays(today, -29));
  const points: Points = recent.length ? recent : [latest];
  const d = s.change30 === null ? null : Math.round(fromKg(s.change30, unit) * 10) / 10;
  return (
    <>
      <TapCard label={`Weight: ${fmtWeight(latest.kg, unit)} ${unit}. 30 days: ${changeText(d, unit)}. Show details`} onPress={() => setOpen(true)} style={{ flexGrow: 1 }}>
        <SectionHead title="Weight"><More /></SectionHead>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ flex: 1 }}>
            <Big size={62} unit={unit}>{fmtWeight(latest.kg, unit)}</Big>
            {d === null ? null : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Change d={d} dir={goalDir(goal)} size={20} /><Muted lines={1}>30 days</Muted></View>}
          </View>
          <View style={{ flex: 1, height: 84 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
            {width ? <Curve points={points} width={width} height={84} at={points.length - 1} /> : null}
          </View>
        </View>
      </TapCard>
      {open ? <WeightSheet {...props} points={points} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const PLOT = 160;
/** Slide along the line and the number becomes that day's; the pencil opens that day. */
function WeightSheet({ s, today, unit, goal, targetKg, onEdit, points, onClose }: WeightProps & { points: Points; onClose: () => void }) {
  const t = useTheme();
  const last = points.length - 1;
  const [pick, setPick] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const at = Math.min(pick ?? last, last);
  const shown = points[at];
  const { x } = plot(points, width, PLOT);
  const dir = goalDir(goal);
  const round = (kg: number) => Math.round(fromKg(kg, unit) * 10) / 10;
  const toGoal = targetKg === null || !dir ? null : Math.max(0, (round(targetKg) - round(s.latest!.kg)) * dir);
  // The road to the goal starts at the first weigh-in of the last 90 days.
  const start = (s.trend[0] ?? s.latest!).kg;
  const road = targetKg === null ? 0 : (targetKg - start) * dir;
  const name = shown.day === today ? 'Today' : fmtDateShort(shown.day);
  return (
    <Sheet title="Weight" onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}><Big size={72} unit={unit}>{fmtWeight(shown.kg, unit)}</Big></View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit ${name}`}
          onPress={() => {
            onClose();
            onEdit(shown.day);
          }}
          android_ripple={{ color: t.soft }}
          style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
          <Big size={18}>{name}</Big>
          <Pencil size={14} color={t.text} />
        </Pressable>
      </View>
      <Scrub
        label="Weight over the last 30 days"
        value={`${name}, ${fmtWeight(shown.kg, unit)} ${unit}`}
        height={PLOT}
        onWidth={setWidth}
        onStep={by => setPick(Math.min(last, Math.max(0, at + by)))}
        onX={px => setPick(points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0))}>
        {width ? <Curve points={points} width={width} height={PLOT} at={at} line={pick !== null} /> : null}
      </Scrub>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[{ label: 'This week', kg: s.changeWeek }, { label: '30 days', kg: s.change30 }].map(({ label, kg }) => {
          const d = kg === null ? null : round(kg);
          return <View key={label} accessible accessibilityLabel={`${label}: ${changeText(d, unit)}`} style={{ flex: 1, gap: 4 }}><Muted>{label}</Muted><Change d={d} dir={dir} size={28} /></View>;
        })}
      </View>
      {toGoal === null ? null : (
        <>
          <Rule />
          <Stat label="To goal" value={`${toGoal.toFixed(1)} ${unit}`} main>
            <Bar height={8} pct={toGoal === 0 ? 100 : road > 0 ? (((s.latest!.kg - start) * dir) / road) * 100 : 0} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Muted style={{ fontSize: 13 }}>{fmtWeight(start, unit)}</Muted>
              <Muted style={{ fontSize: 13 }}>{fmtWeight(targetKg!, unit)}</Muted>
            </View>
          </Stat>
        </>
      )}
    </Sheet>
  );
}

/** The bar shows one muscle: which one, how often this week, and the way back. */
export function OnlyMuscle({ muscle, days, onClear }: { muscle: Muscle; days: number; onClear: () => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Face muscle={muscle} size={36} count={days} />
      <View style={{ flex: 1 }}><Stamp size={24} lines={1}>{muscleLabel(muscle)}</Stamp><Muted lines={1} style={{ fontSize: 13, lineHeight: 17 }}>This week</Muted></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Show all muscles on the bar" onPress={onClear} android_ripple={{ color: t.soft }} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 24, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
        <Text maxFontSizeMultiplier={1.3} style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>Show all</Text>
      </Pressable>
    </View>
  );
}
