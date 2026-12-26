import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { FitStats } from '../../src/lib/fit-stats';
import { rankMuscles, type Session, type Split } from '../../src/lib/fit-next';
import { fmtWeight, fromKg, muscleLabel, type Muscle, type Unit } from '../../src/lib/fit-units';
import { fmtDateShort } from '../../src/lib/format';
import { Big, PLATE, SectionHead, Stamp, WordFacts, goalDir, toneColor, type Fact, type GoalDir } from './fit-kit';
import { Pencil } from './icons';
import { MuscleWall, agoText, sinceText } from './muscle-rack';
import { NextPlate, NextRack } from './next-plate';
import { BEAM_H, WeightBeam } from './weight-beam';
import { WeightDial } from './weight-dial';
import { useSkips } from './skips';
import { STEEL, useTheme } from './theme';
import { More, Muted, Sheet, TapCard, useLayout } from './ui';

export { rankMuscles };

/** Home's calm cards (the streak has its own file). Each shows one fact as a piece of gym kit; a tap opens the rest. */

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

/** What to train next (Coach's session if there is a plan) and how long it has rested. Every muscle's 30 days are behind the tap. */
export function NextCard({ muscles, session: plan, onPick }: { muscles: Split; session: Session | null; onPick: (m: Muscle) => void }) {
  const [open, setOpen] = useState(false);
  const t = useTheme();
  const { wide } = useLayout();
  const [row, setRow] = useState(0);
  const size = wide ? Math.min(260, Math.max(180, row * 0.48)) : 160;
  const { skipped, setSkipped } = useSkips(muscles);
  const split = rankMuscles(muscles, skipped);
  // Coach's session without what was skipped. Nothing left of it: the longest rested instead.
  const planned = plan?.muscles.filter(m => !skipped.includes(m)) ?? [];
  const session = plan && planned.length ? { ...plan, muscles: planned } : null;
  const nextUp = session?.muscles ?? (split.next ? [split.next] : []);
  const ranked = [...split.ranked].sort((a, b) => Number(nextUp.includes(b.muscle)) - Number(nextUp.includes(a.muscle)));
  const next = nextUp.length > 0 && ranked[0];
  const why = nextUp.flatMap(m => muscles.find(x => x.muscle === m) ?? []);
  const several = why.length > 1;
  const stamps: [string, string] | null = why.length !== 1 ? null : why[0].daysAgo === null ? ['Not trained', 'yet'] : ['Last trained', sinceText(why[0].daysAgo)];
  const words = next ? [muscleLabel(nextUp[0])] : ['Your', 'pick'];
  const name = nextUp.length ? nextUp.map(muscleLabel).join(' + ') : 'Your pick';
  // One size for every line, small enough for the longest word.
  const type = Math.min(wide ? 84 : 64, Math.max(80, row - size - 12) / (Math.max(...words.map(w => w.length)) * 0.52), size / (words.length * 1.5));
  const line = session ? session.when : next ? 'Longest rest' : skipped.length ? 'All skipped' : 'No muscles logged yet';
  const [when, rest] = line.split('. ');
  const spoken = why.map(m => `${muscleLabel(m.muscle)}: ${agoText(m.daysAgo).toLowerCase()}`).join(', ');
  return (
    <>
      <TapCard label={`Train next: ${name}. ${line}. ${spoken ? `${spoken}. ` : ''}Show all muscles`} onPress={() => setOpen(true)} style={{ flexGrow: 1, gap: 16, justifyContent: 'space-between' }}>
        <SectionHead title="Train next">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{several ? <Big size={22}>{when}</Big> : null}<More /></View>
        </SectionHead>
        {several ? (
          <>
            <NextRack key={nextUp.join()} wide={wide} items={why.map(m => ({ muscle: m.muscle, rested: sinceText(m.daysAgo) }))} />
            {rest ? <Muted lines={1}>{rest}</Muted> : null}
          </>
        ) : (
        <View onLayout={e => setRow(e.nativeEvent.layout.width)} style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <View>{words.map(w => <Text key={w} numberOfLines={1} allowFontScaling={false} style={{ color: t.text, fontFamily: t.display, fontSize: type, includeFontPadding: false, textTransform: 'uppercase' }}>{w}</Text>)}</View>
            <View>
              <Big size={22} color={session ? t.text : t.muted}>{when}</Big>
              {rest ? <Muted lines={1}>{rest}</Muted> : null}
            </View>
          </View>
          <NextPlate key={nextUp.join()} muscle={nextUp[0] ?? null} stamps={stamps} size={size} />
        </View>
        )}
      </TapCard>
      {open ? (
        <Sheet title="Muscles" onClose={() => setOpen(false)}>
          <MuscleWall ranked={ranked} nextUp={nextUp} skipped={skipped} onSkip={setSkipped} onPick={m => { setOpen(false); onPick(m); }} />
        </Sheet>
      ) : null}
    </>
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
/** Body weight: the number, which way it goes, and both on a balance beam. The month's line is behind the tap. */
export function WeightCard(props: WeightProps) {
  const { s, unit, goal, targetKg } = props;
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const latest = s.latest!;
  const d = s.change30 === null ? null : Math.round(fromKg(s.change30, unit) * 10) / 10;
  const now = Math.round(fromKg(latest.kg, unit) * 10) / 10;
  return (
    <>
      <TapCard label={`Weight: ${fmtWeight(latest.kg, unit)} ${unit}. 30 days: ${changeText(d, unit)}. Show details`} onPress={() => setOpen(true)} style={{ flexGrow: 1 }}>
        <SectionHead title="Weight"><More /></SectionHead>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <View style={{ flexShrink: 1 }}><Big size={72} unit={unit}>{fmtWeight(latest.kg, unit)}</Big></View>
          {d === null ? null : <View style={{ alignItems: 'flex-end' }}><Change d={d} dir={goalDir(goal)} size={30} /><Muted lines={1}>30 days</Muted></View>}
        </View>
        <View style={{ height: BEAM_H }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
          {width ? <WeightBeam key={unit} now={now} was={d === null ? null : now - d} goal={targetKg === null ? null : Math.round(fromKg(targetKg, unit) * 10) / 10} tone={toneColor(d ?? 0, goalDir(goal))} width={width} /> : null}
        </View>
      </TapCard>
      {open ? <WeightSheet {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** A gym scale's face with the weight in it, over three numbers in plain words: lost this week, lost in 30 days, left to the goal. The pencil opens the last weigh-in. */
function WeightSheet({ s, today, unit, goal, targetKg, onEdit, onClose }: WeightProps & { onClose: () => void }) {
  const t = useTheme();
  const [width, setWidth] = useState(290);
  const latest = s.latest!;
  const dir = goalDir(goal);
  const round = (kg: number) => Math.round(fromKg(kg, unit) * 10) / 10;
  const toGoal = targetKg === null || !dir ? null : Math.max(0, (round(targetKg) - round(latest.kg)) * dir);
  // The coloured stretch starts at the first weigh-in of the last 90 days.
  const start = round((s.trend[0] ?? latest).kg);
  const name = latest.day === today ? 'Today' : fmtDateShort(latest.day);
  // Said in words, so nobody has to guess what a number is.
  const facts: Fact[] = [{ when: 'this week', label: 'This week', kg: s.changeWeek }, { when: 'in 30 days', label: '30 days', kg: s.change30 }].map(({ when, label, kg }) => {
    const d = kg === null ? null : round(kg);
    return { when, unit, say: `${label}: ${changeText(d, unit)}`, value: d === null ? '–' : Math.abs(d).toFixed(1), word: d === null ? 'no change yet' : d < 0 ? 'lost' : d > 0 ? 'gained' : 'no change', tone: d ? toneColor(d, dir) : undefined };
  });
  if (toGoal !== null) facts.push({ when: 'to your goal', unit, say: `To goal: ${toGoal.toFixed(1)} ${unit}`, value: toGoal.toFixed(1), word: 'left' });
  return (
    <Sheet title="Weight" onClose={onClose}>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        <WeightDial now={round(latest.kg)} start={start} goal={targetKg === null ? null : round(targetKg)} tone={toneColor(round(latest.kg) - start, dir)} size={Math.min(width, 320)}>
          <Big size={76} unit={unit}>{fmtWeight(latest.kg, unit)}</Big>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${name}`}
            onPress={() => {
              onClose();
              onEdit(latest.day);
            }}
            style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, opacity: pressed ? 0.5 : 1 })}>
            <Big size={20} color={t.muted}>{name}</Big>
            <Pencil size={14} color={t.muted} />
          </Pressable>
        </WeightDial>
      </View>
      <WordFacts facts={facts} />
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
