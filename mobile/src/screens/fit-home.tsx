import React, { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { streakStats, type StreakStats } from '../../../src/lib/fit-insights';
import type { Mood } from '../../../src/lib/fit-mascot';
import { addDays, analyze, daysBetween, type FitLog, type FitStats } from '../../../src/lib/fit-stats';
import { MUSCLES, fmtWeight, fromKg, muscleLabel, type Muscle, type Unit } from '../../../src/lib/fit-units';
import { fmtDateShort } from '../../../src/lib/format';
import { localToday, useLoad } from '../data';
import { Dumbo } from '../dumbo';
import { loadFitProfile, loadWeights, useUnit } from '../fit-data';
import { Big, PLATE, SectionHead, Slab, Stamp, WeekBarbell, goalDir, toneColor, type BarbellDay } from '../fit-kit';
import { Pencil } from '../icons';
import { STEEL, useTheme } from '../theme';
import { Btn, Muted, Notice, Screen, Scrub, Cols } from '../ui';

const fullDay = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const Offline = ({ stale }: { stale: boolean }) => (stale ? <Notice note={{ text: 'Offline. Showing the last loaded logs.' }} /> : null);

type Says = { mood: Mood; line: string; muscle: Muscle | null };
/** Dumbo's one line: about the muscle picked in the split, else about today, else what to train next. As on the website. */
function dumboSays({ today, highlight, muscles, due, left }: { today: FitLog | null; highlight: Muscle | null; muscles: FitStats['muscles']; due: Muscle[]; left: number | null }): Says {
  if (highlight) {
    const ago = muscles.find(m => m.muscle === highlight)?.daysAgo ?? null;
    if (ago === null) return { mood: 'curious', line: 'Never tried', muscle: highlight };
    if (ago === 0) return { mood: 'proud', line: 'Done today', muscle: highlight };
    if (ago === 1) return { mood: 'sore', line: 'Still sore', muscle: highlight };
    if (due.includes(highlight)) return { mood: 'flex', line: `${muscleLabel(highlight)} next!`, muscle: highlight };
    return { mood: 'happy', line: `${ago} days rest`, muscle: highlight };
  }
  if (today?.gym) return { mood: left !== null && left <= 0 ? 'flex' : 'proud', line: today.muscles.length === 1 ? `${muscleLabel(today.muscles[0])} done` : 'Gym done', muscle: today.muscles[0] ?? null };
  if (today) return { mood: 'sleepy', line: 'Rest day', muscle: null };
  if (due.length) return { mood: 'curious', line: `${muscleLabel(due[0])} today?`, muscle: due[0] };
  return { mood: 'happy', line: 'Load me up', muscle: null };
}

function barbellDays(s: FitStats, logs: FitLog[], today: string, unit: Unit): BarbellDay[] {
  const byDay = new Map(logs.map(l => [l.day, l]));
  return s.gymWeek.map(({ day }) => {
    const l = byDay.get(day);
    const isToday = day === today;
    const name = isToday ? 'Today' : fullDay.format(new Date(`${day}T00:00:00Z`));
    if (!l) return { day, muscles: [], state: day > today ? 'future' : 'open', isToday, text: `${name}: ${day > today ? 'coming up' : 'not logged, tap to log'}` };
    const what = l.gym ? l.muscles.map(muscleLabel).join(' + ') || 'gym, no muscles tagged' : 'rest day';
    const kg = fmtWeight(l.kg, unit);
    return { day, muscles: l.muscles, state: l.gym ? 'done' : 'rest', isToday, sub: kg, text: `${name}: ${what}, ${kg} ${unit}, tap to edit` };
  });
}

/** The page title in two lines, with Dumbo standing on the card under it. Shared by Home and Coach. */
export function Hero({ title, line, dumbo, children }: { title: [string, string]; line?: string; dumbo: ReactNode; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexGrow: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1, gap: 10, paddingBottom: 20 }}>
          <View accessible accessibilityRole="header" accessibilityLabel={title.join(' ')}>
            <Stamp size={46}>{title[0]}</Stamp>
            <Stamp size={46} color={t.muted}>{title[1]}</Stamp>
          </View>
          {line ? <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={{ color: t.muted, fontFamily: t.bold, fontSize: 14, lineHeight: 20 }}>{line}</Text> : null}
        </View>
        {dumbo}
      </View>
      {children}
    </View>
  );
}

export function FitHomeScreen() {
  const t = useTheme();
  const navigation = useNavigation<any>();
  const today = localToday();
  const [unit] = useUnit();
  const { data, stale, reload } = useLoad('home', async id => {
    const [w, profile] = await Promise.all([loadWeights(id), loadFitProfile(id)]);
    return { ...w, profile };
  });
  const [highlight, setHighlight] = useState<Muscle | null>(null);
  const logs = useMemo(() => data?.logs ?? [], [data]);
  const s = useMemo(() => analyze(logs, today, data?.gymBefore), [logs, today, data]);
  const open = (day?: string) => navigation.navigate('LogDay', { day });

  if (!data) return <Screen onRefresh={reload}>{stale ? <Offline stale /> : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}</Screen>;
  if (!logs.length) {
    return (
      <Screen onRefresh={reload}>
        <Offline stale={stale} />
        <View style={{ alignItems: 'center', gap: 20, paddingTop: 32 }}>
          <Dumbo mood="curious" size={190} />
          <View style={{ alignItems: 'center' }}>
            <Stamp header size={46}>The bar</Stamp>
            <Stamp size={46} color={t.muted}>is empty</Stamp>
          </View>
          <Muted style={{ textAlign: 'center' }}>Log a weigh-in and your gym days to start loading it.</Muted>
          <View style={{ alignSelf: 'stretch' }}><Btn label="Log today" onPress={() => open()} /></View>
        </View>
      </Screen>
    );
  }

  const n = s.gymWeekCount;
  const target = data.profile?.gym_days_target ?? null;
  const left = target ? target - n : null;
  const trained = s.muscles.some(m => m.lastDay);
  // Due: every group never trained; if all have been, the one that has waited longest.
  const longest = Math.max(...s.muscles.map(m => m.daysAgo ?? -1));
  const never = s.muscles.some(m => m.daysAgo === null);
  const due = trained ? s.muscles.filter(m => (never ? m.daysAgo === null : m.daysAgo === longest)).map(m => m.muscle) : [];
  const say = dumboSays({ today: logs.find(l => l.day === today) ?? null, highlight, muscles: s.muscles, due, left });

  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <Cols>
        <>
          <Hero
            title={n ? [`${n} ${n === 1 ? 'day' : 'days'}`, 'on the bar'] : ['Load', 'the bar']}
            dumbo={
              <View style={{ width: 132, alignItems: 'center' }}>
                <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', marginBottom: 2 }}>
                  <Big size={20}>{say.line}</Big>
                  {left === null ? null : <Muted lines={2} style={{ fontSize: 13, textAlign: 'center' }}>{left > 0 ? `${left} to go this week` : 'Week target hit'}</Muted>}
                </View>
                {/* The drawing keeps empty floor under his plates; the negative margin stands him on the card. */}
                <View style={{ marginBottom: -20 }}><Dumbo mood={say.mood} tint={say.muscle ? PLATE[say.muscle].fill : undefined} size={132} /></View>
              </View>
            }>
            <Slab label="This week">
              <WeekBarbell
                days={barbellDays(s, logs, today, unit)}
                highlight={highlight}
                onDay={open}
                empty={<View style={{ borderWidth: 8, borderColor: t.bg, borderRadius: 40 }}><Btn label="Load the first plate" onPress={() => open()} /></View>}
              />
            </Slab>
          </Hero>

          <Slab label="Muscle split, last 30 days">
            <SectionHead title="Split">
              {highlight ? (
                <Pressable accessibilityRole="button" onPress={() => setHighlight(null)} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: t.line }}><Muted>Show all</Muted></Pressable>
              ) : (
                '30 days'
              )}
            </SectionHead>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 22 }}>
              {MUSCLES.map(m => {
                const stat = s.muscles.find(x => x.muscle === m)!;
                const on = highlight === m;
                const ago = stat.daysAgo === null ? 'never' : stat.daysAgo === 0 ? 'today' : `${stat.daysAgo}d ago`;
                const isDue = due.includes(m);
                return (
                  <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${muscleLabel(m)}: ${stat.count30} ${stat.count30 === 1 ? 'day' : 'days'} in 30, last trained ${ago}${isDue ? ', due' : ''}`} onPress={() => setHighlight(on ? null : m)} style={{ width: '25%', alignItems: 'center', gap: 6, opacity: highlight && !on ? 0.45 : 1 }}>
                    <View style={{ padding: 3, borderRadius: 38, borderWidth: 2, borderColor: on ? t.text : 'transparent' }}>
                      {/* Zero days: an empty ring in the group's colour, the number still readable. */}
                      <View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: stat.count30 ? PLATE[m].fill : 'transparent', borderWidth: 4, borderColor: stat.count30 ? 'rgba(0,0,0,0.3)' : PLATE[m].fill }}>
                        <Text allowFontScaling={false} style={{ color: stat.count30 ? PLATE[m].ink : t.muted, fontFamily: t.num, fontSize: 28, includeFontPadding: false }}>{stat.count30}</Text>
                      </View>
                    </View>
                    <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ color: t.text, fontFamily: t.bold, fontSize: 13 }}>{muscleLabel(m)}</Text>
                    <View style={{ borderRadius: 10, paddingHorizontal: 8, backgroundColor: isDue ? t.accent : 'transparent' }}>
                      <Text maxFontSizeMultiplier={1.15} style={{ color: isDue ? t.accentInk : t.muted, fontFamily: isDue ? t.bold : t.body, fontSize: 12, lineHeight: 18 }}>{isDue ? 'due' : ago}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Slab>

        </>
        <>
          <WeightCard s={s} today={today} unit={unit} goal={data.profile?.goal ?? null} targetKg={data.profile?.target_kg ?? null} onEdit={open} />
          <Streaks s={streakStats(logs, today)} today={today} />
        </>
      </Cols>
    </Screen>
  );
}

const PLOT = 128;
/** Body weight: one number and 30 days as a line. Slide along it and the number becomes that day's; the pencil opens it. */
function WeightCard({ s, today, unit, goal, targetKg, onEdit }: { s: FitStats; today: string; unit: Unit; goal: string | null; targetKg: number | null; onEdit: (day: string) => void }) {
  const t = useTheme();
  const recent = s.trend.filter(p => p.day >= addDays(today, -29));
  const points = recent.length ? recent : [{ day: s.latest!.day, kg: s.latest!.kg }];
  const last = points.length - 1;
  const [pick, setPick] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const at = Math.min(pick ?? last, last);
  const shown = points[at];
  const kgs = points.map(p => p.kg);
  const lo = Math.min(...kgs);
  const spread = Math.max(...kgs) - lo;
  const pad = Math.max(0, 0.6 - spread) / 2;
  const days = Math.max(1, daysBetween(points[0].day, points[last].day));
  const x = (day: string) => (last ? 10 + (daysBetween(points[0].day, day) / days) * (width - 20) : width / 2);
  const y = (kg: number) => PLOT * (0.88 - ((kg - lo + pad) / Math.max(spread, 0.6)) * 0.76);
  const dir = goalDir(goal);
  const round = (kg: number) => Math.round(fromKg(kg, unit) * 10) / 10;
  const toGoal = targetKg === null || !dir ? null : Math.max(0, (round(targetKg) - round(s.latest!.kg)) * dir);
  const name = shown.day === today ? 'Today' : fmtDateShort(shown.day);
  return (
    <Slab label="Body weight">
      <SectionHead title="Weight">
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${name}`} onPress={() => onEdit(shown.day)} style={{ minHeight: 48, marginVertical: -8, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12 }}>
          <Big size={18} color={t.muted}>{name}</Big>
          <Pencil size={14} color={t.muted} />
        </Pressable>
      </SectionHead>
      <Big size={84} unit={unit}>{fmtWeight(shown.kg, unit)}</Big>
      <Scrub
        label="Weight over the last 30 days"
        value={`${name}, ${fmtWeight(shown.kg, unit)} ${unit}`}
        height={PLOT}
        onWidth={setWidth}
        onStep={by => setPick(Math.min(last, Math.max(0, at + by)))}
        onX={px => setPick(points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0))}>
        {width ? (
          <Svg width={width} height={PLOT}>
            <Line x1={0} x2={width} y1={PLOT - 1} y2={PLOT - 1} stroke={t.line} />
            <Polyline points={points.map(p => `${x(p.day)},${y(p.kg)}`).join(' ')} fill="none" stroke={STEEL} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            {pick === null ? null : <Line x1={x(shown.day)} x2={x(shown.day)} y1={0} y2={PLOT} stroke={t.muted} />}
            <Circle cx={x(shown.day)} cy={y(shown.kg)} r={10} fill={t.accent} stroke={t.bg} strokeWidth={4} />
          </Svg>
        ) : null}
      </Scrub>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 12 }}>
        {[{ label: 'This week', kg: s.changeWeek }, { label: '30 days', kg: s.change30 }].map(({ label, kg }) => {
          const d = kg === null ? null : round(kg);
          return (
            <View key={label} accessible accessibilityLabel={`${label}: ${d === null ? 'not enough weigh-ins yet' : `${d > 0 ? 'up' : d < 0 ? 'down' : ''} ${Math.abs(d).toFixed(1)} ${unit}`}`} style={{ gap: 4 }}>
              <Muted>{label}</Muted>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                {d ? <Text allowFontScaling={false} style={{ color: toneColor(d, dir), fontSize: 14 }}>{d > 0 ? '▲' : '▼'}</Text> : null}
                <Big size={24}>{d === null ? '–' : Math.abs(d).toFixed(1)}</Big>
              </View>
            </View>
          );
        })}
        {toGoal === null ? null : (
          <View accessible style={{ gap: 4 }}>
            <Muted>To goal</Muted>
            <Big size={24}>{toGoal.toFixed(1)}</Big>
          </View>
        )}
      </View>
    </Slab>
  );
}

/** Home's closing block: four quiet numbers. All chalk, because colour means a muscle. */
function Streaks({ s, today }: { s: StreakStats; today: string }) {
  const t = useTheme();
  const n = s.weekStreak;
  const plural = (v: number, w: string) => (v === 1 ? w : `${w}s`);
  const maxMonth = Math.max(1, ...s.perMonth.map(v => v ?? 0));
  const strip = (days: { day: string; on: boolean; future?: boolean }[]) => (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 1 }}>
      {days.map(d => <View key={d.day} style={{ flex: 1, height: d.day === today ? 20 : 12, borderRadius: 1.5, backgroundColor: d.on ? t.accent : d.future ? t.line : t.track }} />)}
    </View>
  );
  const box = (label: string, value: number, unit: string, visual: ReactNode) => (
    <View key={label} accessible accessibilityLabel={`${label}: ${value} ${unit}`} style={{ width: '48%', flexGrow: 1, gap: 10, padding: 16, borderWidth: 1, borderColor: t.line, borderRadius: 16 }}>
      <Muted lines={1}>{label}</Muted>
      <Big size={34} unit={unit}>{value}</Big>
      <View style={{ height: 30, flexDirection: 'row', alignItems: 'flex-end' }}>{visual}</View>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {box(!s.thisWeek && n ? 'Train to keep it' : 'Gym streak', n, plural(n, 'week'), (
        <View style={{ flex: 1, height: 30, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 12 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 3, backgroundColor: STEEL }} />
          <View style={{ position: 'absolute', left: 4, width: 4, height: 20, borderRadius: 1, backgroundColor: STEEL }} />
          {Array.from({ length: Math.min(n, 10) }, (_, i) => <View key={i} style={{ width: 8, height: 30, borderRadius: 2, backgroundColor: t.accent }} />)}
          {s.thisWeek ? null : <View style={{ width: 8, height: 30, borderRadius: 2, borderWidth: 1, borderStyle: 'dashed', borderColor: t.accent, backgroundColor: t.bg }} />}
        </View>
      ))}
      {box('This month', s.month, plural(s.month, 'gym day'), strip(s.monthDays.map(d => ({ day: d.day, on: d.gym, future: d.future }))))}
      {box('This year', s.year, plural(s.year, 'gym day'), (
        <View style={{ flex: 1, height: 30, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
          {s.perMonth.map((v, m) => <View key={m} style={{ flex: 1, height: Math.max(3, ((v ?? 0) / maxMonth) * 30), borderRadius: 2, backgroundColor: v === null ? t.line : !v ? t.track : m === s.monthIndex ? t.accent : STEEL }} />)}
        </View>
      ))}
      {box('Logged in a row', s.dayStreak, plural(s.dayStreak, 'day'), strip(s.last14.map(d => ({ day: d.day, on: d.logged }))))}
    </View>
  );
}
