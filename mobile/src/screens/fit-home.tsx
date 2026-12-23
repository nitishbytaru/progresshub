import React, { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { streakStats } from '../../../src/lib/fit-insights';
import { mergeWeek, type WeekPlanRow } from '../../../src/lib/fit-coach-plan';
import type { Mood } from '../../../src/lib/fit-mascot';
import { addDays, analyze, weekStart, type FitLog, type FitStats } from '../../../src/lib/fit-stats';
import { fmtWeight, muscleLabel, type Muscle, type Unit } from '../../../src/lib/fit-units';
import { localToday, must, useLoad } from '../data';
import { Dumbo } from '../dumbo';
import { loadFitProfile, loadWeights, useUnit } from '../fit-data';
import { NextCard, OnlyMuscle, WeightCard, rankMuscles } from '../fit-home-cards';
import { StreakCard } from '../streak-card';
import { Big, PLATE, Slab, Stamp, WeekBarbell, type BarbellDay } from '../fit-kit';
import { supabase } from '../supabase';
import { useTheme } from '../theme';
import { Btn, Muted, Notice, Screen, Cols } from '../ui';

const fullDay = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const Offline = ({ stale }: { stale: boolean }) => (stale ? <Notice note={{ text: 'Offline. Showing the last loaded logs.' }} /> : null);

type Says = { mood: Mood; line: string; muscle: Muscle | null };
/**
 * Dumbo's one line: about the muscle picked in the window, else about today, else how many gym days the week still needs.
 * What to train next is the card's to say; he only wears its colour.
 */
export function dumboSays({ today, highlight, muscles, next, left }: { today: FitLog | null; highlight: Muscle | null; muscles: FitStats['muscles']; next: Muscle | null; left: number | null }): Says {
  if (highlight) {
    const ago = muscles.find(m => m.muscle === highlight)?.daysAgo ?? null;
    if (ago === null) return { mood: 'curious', line: 'Never tried', muscle: highlight };
    if (ago === 0) return { mood: 'proud', line: 'Done today', muscle: highlight };
    if (ago === 1) return { mood: 'sore', line: 'Still sore', muscle: highlight };
    if (highlight === next) return { mood: 'flex', line: `${muscleLabel(highlight)} next!`, muscle: highlight };
    return { mood: 'happy', line: `${ago} days rest`, muscle: highlight };
  }
  const hit = left !== null && left <= 0;
  if (today?.gym) return { mood: hit ? 'flex' : 'proud', line: hit ? 'Week target hit' : left ? `Done, ${left} to go` : 'Done today', muscle: today.muscles[0] ?? null };
  if (today) return { mood: 'sleepy', line: hit ? 'Rest, target hit' : left ? `Rest, ${left} to go` : 'Rest day', muscle: null };
  if (hit) return { mood: 'flex', line: 'Week target hit', muscle: next };
  if (left) return { mood: 'curious', line: `${left} to go`, muscle: next };
  return { mood: 'happy', line: 'Load me up', muscle: next };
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
    return { day, muscles: l.muscles, state: l.gym ? 'done' : 'rest', isToday, text: `${name}: ${what}, ${kg} ${unit}, tap to edit` };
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
    const [w, profile, plan] = await Promise.all([loadWeights(id), loadFitProfile(id), supabase.from('coach_week_plans').select('week_start, days, generated_at').eq('user_id', id).eq('week_start', weekStart(today)).maybeSingle()]);
    return { ...w, profile, plan: must(plan) as WeekPlanRow | null };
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
  // Home and Coach give one answer: the plan's next session, else the group that has rested longest.
  const due = data.plan ? mergeWeek(data.plan, logs, today).days.find(d => (d.status === 'today' || d.status === 'planned') && !d.rest && d.muscles.length) : undefined;
  const session = due ? { muscles: due.muscles, when: due.day === today ? 'Today' : due.day === addDays(today, 1) ? 'Tomorrow' : fullDay.format(new Date(`${due.day}T00:00:00Z`)).split(',')[0] } : null;
  const next = session?.muscles[0] ?? rankMuscles(s.muscles).next;
  const say = dumboSays({ today: logs.find(l => l.day === today) ?? null, highlight, muscles: s.muscles, next, left });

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
                  <Big size={22}>{say.line}</Big>
                </View>
                {/* The drawing keeps empty floor under his plates; the negative margin stands him on the card. */}
                <View style={{ marginBottom: -20 }}><Dumbo mood={say.mood} tint={say.muscle ? PLATE[say.muscle].fill : undefined} size={132} /></View>
              </View>
            }>
            <Slab label="This week">
              {highlight ? <OnlyMuscle muscle={highlight} days={s.gymWeek.filter(d => d.muscles.includes(highlight)).length} onClear={() => setHighlight(null)} /> : null}
              <View style={{ marginBottom: -4 }}>
                <WeekBarbell
                  days={barbellDays(s, logs, today, unit)}
                  highlight={highlight}
                  onDay={open}
                  empty={<View style={{ borderWidth: 8, borderColor: t.bg, borderRadius: 40 }}><Btn label="Load the first plate" onPress={() => open()} /></View>}
                />
              </View>
            </Slab>
          </Hero>
        </>
        <>
          <NextCard muscles={s.muscles} session={session} onPick={setHighlight} />
          <WeightCard s={s} today={today} unit={unit} goal={data.profile?.goal ?? null} targetKg={data.profile?.target_kg ?? null} onEdit={open} />
          <StreakCard s={streakStats(logs, today)} logs={logs} today={today} onDay={open} />
        </>
      </Cols>
    </Screen>
  );
}
