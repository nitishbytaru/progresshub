import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StreakStats } from '../../src/lib/fit-insights';
import { addDays, weekStart, type FitLog } from '../../src/lib/fit-stats';
import { muscleLabel } from '../../src/lib/fit-units';
import { fmtDateShort } from '../../src/lib/format';
import { Big, SectionHead, Slices, Stamp } from './fit-kit';
import { ChevronLeft, ChevronRight, Check } from './icons';
import { StreakBell, StreakTally } from './streak-bell';
import { useTheme } from './theme';
import { IconBtn, More, Muted, Sheet, TapCard } from './ui';

/** The gym streak as a kettlebell on a chain, and every gym day of the year behind it. */

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });
const shift = (month: string, by: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1)).toISOString().slice(0, 7);

/** A month on the wall: every gym day is its plate, cut by muscle like the week on Home, every other day a dot. No dates: they were too much text. Tap a day to open it. */
function MonthPlates({ month, byDay, today, onDay }: { month: string; byDay: Map<string, FitLog>; today: string; onDay: (day: string) => void }) {
  const t = useTheme();
  const first = `${month}-01`;
  const weeks: string[][] = [];
  for (let w = weekStart(first); w.slice(0, 7) <= month; w = addDays(w, 7)) weeks.push([0, 1, 2, 3, 4, 5, 6].map(i => addDays(w, i)));
  return (
    // At least five weeks tall, so the arrows stay under the thumb from month to month.
    <View style={{ gap: 4, minHeight: 20 + 5 * 48 }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ flexDirection: 'row' }}>
        {[...'MTWTFSS'].map((d, i) => <Text key={i} allowFontScaling={false} style={{ flex: 1, textAlign: 'center', color: t.muted, fontFamily: t.body, fontSize: 12 }}>{d}</Text>)}
      </View>
      {weeks.map(days => (
        <View key={days[0]} style={{ flexDirection: 'row' }}>
          {days.map(day => {
            if (day.slice(0, 7) !== month) return <View key={day} style={{ flex: 1, height: 44 }} />;
            const l = byDay.get(day);
            const what = !l ? (day > today ? 'coming up' : 'not logged') : !l.gym ? 'rest day' : l.muscles.map(muscleLabel).join(' + ') || 'gym';
            return (
              <Pressable key={day} accessibilityRole="button" accessibilityLabel={`${fmtDateShort(day)}: ${what}`} disabled={day > today} onPress={() => onDay(day)} android_ripple={{ color: t.soft, borderless: true, radius: 22 }} style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                {l?.gym ? <Slices muscles={l.muscles} size={38} /> : day === today ? <View style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: t.accent }} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.muted, opacity: day > today ? 0.3 : 0.7 }} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Behind the bell: the streak as the title over a month of plates, nothing else. */
function GymDays({ s, logs, today, onClose, onDay }: { s: StreakStats; logs: FitLog[]; today: string; onClose: () => void; onDay: (day: string) => void }) {
  const t = useTheme();
  const now = today.slice(0, 7);
  const [month, setMonth] = useState(now);
  const byDay = useMemo(() => new Map(logs.map(l => [l.day, l])), [logs]);
  const oldest = logs.reduce((a, l) => (l.day < a ? l.day : a), today).slice(0, 7);
  const count = logs.filter(l => l.gym && l.day.startsWith(month)).length;
  const name = monthName.format(new Date(`${month}-01T00:00:00Z`));
  const arrow = (label: string, by: number, off: boolean, Icon: typeof ChevronLeft) => (
    <View style={{ opacity: off ? 0.3 : 1 }}><IconBtn label={label} disabled={off} onPress={() => setMonth(shift(month, by))}><Icon size={20} color={t.text} /></IconBtn></View>
  );
  return (
    <Sheet title={s.weekStreak ? `${plural(s.weekStreak, 'week')} in a row` : 'Gym streak'} mark={s.weekStreak ? <StreakTally s={s} /> : undefined} onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -12 }}>
        {arrow('Earlier month', -1, month <= oldest, ChevronLeft)}
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${name}: ${plural(count, 'gym day')}`} style={{ flex: 1, alignItems: 'center' }}>
          <Stamp size={24} lines={1}>{name}</Stamp>
        </View>
        {arrow('Later month', 1, month >= now, ChevronRight)}
      </View>
      <MonthPlates month={month} byDay={byDay} today={today} onDay={onDay} />
    </Sheet>
  );
}

export function StreakCard({ s, logs, today, onDay }: { s: StreakStats; logs: FitLog[]; today: string; onDay: (day: string) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const n = s.weekStreak;
  const since = fmtDateShort(addDays(weekStart(today), -7 * (s.thisWeek ? n - 1 : n)));
  const nudge = s.thisWeek ? 'This week done' : n ? 'Train this week to keep it' : 'Train this week to start';
  return (
    <>
      <TapCard label={`Gym streak: ${plural(n, 'week')}. ${n ? `Since ${since}. ` : ''}${nudge}. Show all gym days`} onPress={() => setOpen(true)} style={{ flexGrow: 1 }}>
        <SectionHead title="Gym streak"><More /></SectionHead>
        {/* The chain runs off both edges of the card; the dates sit in the free corners beside the bell. */}
        <View style={{ marginHorizontal: -16 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
          <View style={{ alignSelf: 'center' }}>{width ? <StreakBell s={s} width={Math.min(width, 460)} /> : null}</View>
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View>{n ? <><Muted lines={1}>Since</Muted><Big size={20}>{since}</Big></> : null}</View>
            <View style={{ alignItems: 'flex-end' }}>
              <Muted lines={1}>This week</Muted>
              <View style={{ height: 24, justifyContent: 'center' }}>{s.thisWeek ? <Check size={20} color={t.text} strokeWidth={3} /> : <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.muted }} />}</View>
            </View>
          </View>
        </View>
      </TapCard>
      {open ? <GymDays s={s} logs={logs} today={today} onClose={() => setOpen(false)} onDay={day => { setOpen(false); onDay(day); }} /> : null}
    </>
  );
}
