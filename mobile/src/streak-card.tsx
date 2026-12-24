import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import type { StreakStats } from '../../src/lib/fit-insights';
import { addDays, weekStart, type FitLog } from '../../src/lib/fit-stats';
import { muscleLabel } from '../../src/lib/fit-units';
import { fmtDateShort } from '../../src/lib/format';
import { Big, SectionHead, Slices, Stamp } from './fit-kit';
import { ChevronLeft, ChevronRight, Check } from './icons';
import { STEEL, useTheme } from './theme';
import { IconBtn, More, Muted, Rule, Sheet, Stat, TapCard } from './ui';

/** The gym streak as a lifting chain, and every gym day of the year behind it. */

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const MAX_LINKS = 12;
const PITCH = 26;
const LINK = { w: 35, h: 22, r: 11, y: 4 };

/** One steel link per week in a row. This week's is chalk, or dashed until you train. */
function Chain({ s }: { s: StreakStats }) {
  const t = useTheme();
  const done = Math.min(s.weekStreak, s.thisWeek ? MAX_LINKS : MAX_LINKS - 1);
  const links = [...Array.from({ length: done }, (_, i) => (s.thisWeek && i === done - 1 ? t.accent : STEEL)), ...(s.thisWeek ? [] : [null])];
  const at = (i: number) => 4 + i * PITCH;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width="100%" height={34} viewBox={`0 0 ${at(MAX_LINKS - 1) + LINK.w + 4} 30`} preserveAspectRatio="xMinYMid meet">
        {links.map((c, i) => {
          const box = { x: at(i), y: LINK.y, width: LINK.w, height: LINK.h, rx: LINK.r, fill: 'none' };
          // The link before passes over this one at the bottom, so the two are really hooked together.
          const over = i ? `M${at(i - 1) + LINK.w - LINK.r - 3} ${LINK.y + LINK.h}h3A${LINK.r} ${LINK.r} 0 0 0 ${at(i - 1) + LINK.w} ${LINK.y + LINK.r}` : '';
          return (
            <React.Fragment key={i}>
              {c ? <Rect {...box} stroke={t.bg} strokeWidth={9} /> : null}
              <Rect {...box} stroke={c ?? t.accent} strokeWidth={c ? 5.5 : 2} strokeDasharray={c ? undefined : '5 4'} />
              {over && c ? <Path d={over} fill="none" stroke={t.bg} strokeWidth={9} /> : null}
              {over && c ? <Path d={over} fill="none" stroke={links[i - 1]!} strokeWidth={5.5} strokeLinecap="round" /> : null}
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });
const shift = (month: string, by: number) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + by, 1)).toISOString().slice(0, 7);

/** A month on the wall: every gym day is its plate, cut by muscle like the week on Home. Tap a day to open it. */
function MonthPlates({ month, byDay, today, onDay }: { month: string; byDay: Map<string, FitLog>; today: string; onDay: (day: string) => void }) {
  const t = useTheme();
  const first = `${month}-01`;
  const weeks: string[][] = [];
  for (let w = weekStart(first); w.slice(0, 7) <= month; w = addDays(w, 7)) weeks.push([0, 1, 2, 3, 4, 5, 6].map(i => addDays(w, i)));
  return (
    // Always six weeks tall, so the arrows stay under the thumb from month to month.
    <View style={{ gap: 2, minHeight: 16 + 6 * 46 }}>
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
                {l?.gym ? <View style={{ position: 'absolute' }}><Slices muscles={l.muscles} size={38} hole={5.8} /></View> : null}
                {day === today && !l?.gym ? <View style={{ position: 'absolute', width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: t.accent }} /> : null}
                <Text allowFontScaling={false} style={{ color: l?.gym || day === today ? t.text : t.muted, opacity: day > today ? 0.45 : 1, fontFamily: t.num, fontSize: 14, includeFontPadding: false }}>{Number(day.slice(8))}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Twelve stacks of plates, one plate per gym day. Tap a stack to see its month. */
function YearStacks({ s, year, month, onMonth }: { s: StreakStats; year: string; month: string; onMonth: (m: string) => void }) {
  const t = useTheme();
  const most = Math.max(1, ...s.perMonth.map(v => v ?? 0));
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {s.perMonth.map((v, m) => {
        const key = `${year}-${String(m + 1).padStart(2, '0')}`;
        const on = key === month;
        return (
          <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${monthName.format(new Date(`${key}-01T00:00:00Z`))}: ${v === null ? 'coming up' : plural(v, 'gym day')}`} disabled={v === null} onPress={() => onMonth(key)} style={{ flex: 1, minHeight: 48, justifyContent: 'flex-end', gap: 4 }}>
            {v ? <Text allowFontScaling={false} style={{ color: on ? t.text : t.muted, fontFamily: t.num, fontSize: 14, textAlign: 'center', includeFontPadding: false }}>{v}</Text> : null}
            <View style={{ gap: 1, height: v ? undefined : 2, maxHeight: most * 3 }}>
              {Array.from({ length: v ?? 0 }, (_, i) => <View key={i} style={{ height: 2, borderRadius: 1, backgroundColor: on ? t.accent : STEEL }} />)}
            </View>
            <View style={{ height: 2, borderRadius: 1, backgroundColor: t.track }} />
            <Text allowFontScaling={false} style={{ color: on ? t.text : t.muted, fontFamily: t.body, fontSize: 11, textAlign: 'center' }}>{'JFMAMJJASOND'[m]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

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
    <Sheet title="Gym days" onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -12 }}>
        {arrow('Earlier month', -1, month <= oldest, ChevronLeft)}
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${name}: ${plural(count, 'gym day')}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 10 }}>
          <Stamp size={26} lines={1}>{name}</Stamp>
          <Big size={22} color={t.muted}>{plural(count, 'day')}</Big>
        </View>
        {arrow('Later month', 1, month >= now, ChevronRight)}
      </View>
      <MonthPlates month={month} byDay={byDay} today={today} onDay={onDay} />
      <Rule />
      <Stat label="This year" value={plural(s.year, 'day')} />
      <YearStacks s={s} year={today.slice(0, 4)} month={month} onMonth={setMonth} />
      <Rule />
      <Stat label="Logged in a row" value={plural(s.dayStreak, 'day')} />
    </Sheet>
  );
}

export function StreakCard({ s, logs, today, onDay }: { s: StreakStats; logs: FitLog[]; today: string; onDay: (day: string) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const n = s.weekStreak;
  const since = fmtDateShort(addDays(weekStart(today), -7 * (s.thisWeek ? n - 1 : n)));
  const nudge = s.thisWeek ? 'This week done' : n ? 'Train this week to keep it' : 'Train this week to start';
  return (
    <>
      <TapCard label={`Gym streak: ${plural(n, 'week')}. ${n ? `Since ${since}. ` : ''}${nudge}. Show all gym days`} onPress={() => setOpen(true)} style={{ flexGrow: 1 }}>
        <SectionHead title="Gym streak"><More /></SectionHead>
        <Big size={50} unit={n === 1 ? 'week' : 'weeks'}>{n}</Big>
        <Chain s={s} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          {n ? <Muted lines={1}>{`Since ${since}`}</Muted> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{s.thisWeek ? <Check size={16} color={t.text} strokeWidth={3} /> : <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.muted }} />}<Muted lines={1}>This week</Muted></View>
        </View>
      </TapCard>
      {open ? <GymDays s={s} logs={logs} today={today} onClose={() => setOpen(false)} onDay={day => { setOpen(false); onDay(day); }} /> : null}
    </>
  );
}
