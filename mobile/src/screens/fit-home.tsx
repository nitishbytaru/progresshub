import React, { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { streakStats } from '../../../src/lib/fit-insights';
import { mergeWeek, type WeekPlanRow } from '../../../src/lib/fit-coach-plan';
import { addDays, analyze, weekStart, type FitLog, type FitStats } from '../../../src/lib/fit-stats';
import { fmtWeight, muscleLabel, type Muscle, type Unit } from '../../../src/lib/fit-units';
import { localToday, must, useLoad, useSaved } from '../data';
import { loadFitProfile, loadWeights, useUnit } from '../fit-data';
import { NextCard, OnlyMuscle, WeightCard } from '../fit-home-cards';
import { StreakCard } from '../streak-card';
import { gymTarget, livePlan } from '../week-plan';
import { Slab, Stamp, WeekBarbell, worksOn, type BarbellDay } from '../fit-kit';
import { supabase } from '../supabase';
import { useTheme } from '../theme';
import { Btn, Muted, Screen, Cols, useLayout, NotLoaded, OfflineTag } from '../ui';
import { Scale, Dumbbell } from '../icons';
import { Facts } from '../visual';

const fullDay = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const Offline = OfflineTag;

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

/** The page title on one line, its second half quiet, over the week card. Shared by Home and Coach. */
export function Hero({ title, line, children }: { title: [string, string]; line?: string; children: ReactNode }) {
  const t = useTheme();
  const { rail, short } = useLayout();
  return (
    <View style={{ flexGrow: 1, gap: short ? 8 : 14 }}>
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" accessibilityLabel={title.join(' ')} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} maxFontSizeMultiplier={1.3} style={{ color: t.text, fontFamily: t.display, fontSize: short ? 36 : rail ? 60 : 46, includeFontPadding: false, textTransform: 'uppercase' }}>
          {title[0]} <Text style={{ color: t.muted }}>{title[1]}</Text>
        </Text>
        {line ? <Muted>{line}</Muted> : null}
      </View>
      {children}
    </View>
  );
}

export function FitHomeScreen() {
  const t = useTheme();
  const { tall } = useLayout();
  const navigation = useNavigation<any>();
  const today = localToday();
  const [unit] = useUnit();
  const { data, stale, reload } = useLoad('home', async id => {
    const [w, profile, plan] = await Promise.all([loadWeights(id), loadFitProfile(id), supabase.from('coach_week_plans').select('week_start, days, generated_at').eq('user_id', id).eq('week_start', weekStart(today)).maybeSingle()]);
    return { ...w, profile, plan: must(plan) as WeekPlanRow | null };
  });
  useSaved(reload);
  const [highlight, setHighlight] = useState<Muscle | null>(null);
  const logs = useMemo(() => data?.logs ?? [], [data]);
  const s = useMemo(() => {
    const all = analyze(logs, today, data?.gymBefore);
    // Arms is worked by biceps and triceps days as well, so it counts those.
    const arms = analyze(logs.map(l => (worksOn(l.muscles, 'arms') ? { ...l, muscles: ['arms' as const] } : l)), today).muscles.find(m => m.muscle === 'arms')!;
    return { ...all, muscles: all.muscles.map(m => (m.muscle === 'arms' ? arms : m)) };
  }, [logs, today, data]);
  const open = (day?: string) => navigation.navigate('LogDay', { day });

  if (!data) return <Screen onRefresh={reload}>{stale ? <NotLoaded onRetry={reload} /> : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}</Screen>;
  if (!logs.length) {
    return (
      <Screen onRefresh={reload}>
        <Offline stale={stale} />
        <View style={{ alignItems: 'center', gap: 20, paddingTop: 32 }}>
          <View style={{ alignItems: 'center' }}>
            <Stamp header size={46}>The bar</Stamp>
            <Stamp size={46} color={t.muted}>is empty</Stamp>
          </View>
          <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{ alignSelf: 'stretch' }}><WeekBarbell days={[]} onDay={() => undefined} /></View>
          <View style={{ alignSelf: 'stretch' }}><Facts say="Log a weigh-in and your gym days to start loading it." items={[{ Icon: Scale, label: 'Weigh in' }, { Icon: Dumbbell, label: 'Gym days' }]} /></View>
          <View style={{ alignSelf: 'stretch' }}><Btn label="Log today" onPress={() => open()} /></View>
        </View>
      </Screen>
    );
  }

  const n = s.gymWeekCount;
  const target = data.profile?.gym_days_target ?? null;
  // Home and Coach give one answer: the plan's next session, else the group that has rested longest.
  const week = data.plan ? mergeWeek(livePlan(data.plan, logs, today, gymTarget(target)).plan, logs, today).days : [];
  const restToday = week.some(d => d.day === today && d.rest);
  const due = week.find(d => (d.status === 'today' || d.status === 'planned') && !d.rest && d.muscles.length);
  const session = due ? { muscles: due.muscles, when: due.day === today ? 'Today' : due.day === addDays(today, 1) ? 'Tomorrow' : fullDay.format(new Date(`${due.day}T00:00:00Z`)).split(',')[0] } : null;
  if (session && restToday) session.when += '. Today is rest';

  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <Cols split={[3, 2]} stack={tall}>
          <Hero
            title={!n ? ['Load', 'the bar'] : target ? [`${n} of ${target}`, 'gym days'] : [String(n), n === 1 ? 'gym day' : 'gym days']}>
            <Slab label="This week">
              {highlight ? <OnlyMuscle muscle={highlight} days={s.gymWeek.filter(d => worksOn(d.muscles, highlight)).length} onClear={() => setHighlight(null)} /> : null}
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
          <NextCard muscles={s.muscles} session={session} onPick={setHighlight} />
      </Cols>
      <Cols>
          <WeightCard s={s} today={today} unit={unit} goal={data.profile?.goal ?? null} targetKg={data.profile?.target_kg ?? null} onEdit={open} />
          <StreakCard s={streakStats(logs, today)} logs={logs} today={today} onDay={open} />
      </Cols>
    </Screen>
  );
}
