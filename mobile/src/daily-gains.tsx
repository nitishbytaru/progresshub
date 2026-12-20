import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fmt, fmtCompact, fmtDateShort } from '../../src/lib/format';
import { WEEKDAYS, gainWeeks, weekLabel } from '../../src/lib/gain-weeks';
import { laps, type DayRow } from '../../src/lib/progress';
import { ArrowDown, ArrowUp, Crown } from './icons';
import { LAP, useTheme } from './theme';
import { Bar, LAP_NAMES, LapKey, Muted, Num, Rule } from './ui';

const BARS = 130;

function Change({ pct, size = 18 }: { pct: number | null; size?: number }) {
  const t = useTheme();
  if (!pct) return <Num size={size} color={t.muted}>{pct === null ? '—' : '0%'}</Num>;
  const Icon = pct > 0 ? ArrowUp : ArrowDown;
  const color = pct > 0 ? LAP.faster : LAP.slower;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 }}>
      <Icon size={14} color={color} strokeWidth={3} />
      <Num size={size} color={color}>{`${fmt(Math.abs(pct))}%`}</Num>
    </View>
  );
}
const says = (pct: number | null) => (pct === null ? '' : pct === 0 ? ', same as the week before' : `, ${pct > 0 ? 'up' : 'down'} ${Math.abs(pct)}% on the week before`);

/** One week of daily gains as tall bars with the exact number above each, and the last weeks to pick from. Same as the website's. */
export function DailyGains({ rows, today }: { rows: DayRow[]; today: string }) {
  const t = useTheme();
  const list = gainWeeks(rows, today);
  const [picked, setPicked] = useState('');
  const week = list.find(w => w.start === picked) ?? list[0];
  const byDate = new Map(rows.map(r => [r.date, r]));
  const lap = laps(rows);
  const gain = (d: string) => Math.max(0, byDate.get(d)?.delta ?? 0);
  const max = Math.max(1, ...week.days.map(gain));
  const bestWeek = Math.max(1, ...list.map(w => w.total));

  return (
    <View style={{ gap: 16 }}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${weekLabel(week.start)}: +${fmt(week.total)}, ${fmt(week.perDay)} a day${says(week.change)}`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <View style={{ flex: 1.5 }}>
          <Muted lines={1} style={{ fontSize: 13 }}>{weekLabel(week.start)}</Muted>
          <Num size={40}>{`+${fmt(week.total)}`}</Num>
        </View>
        <View style={{ flex: 1, paddingBottom: 6 }}>
          <Muted lines={1} style={{ fontSize: 13 }}>A day</Muted>
          <Num size={22} color={t.muted}>{fmt(week.perDay)}</Num>
        </View>
        <View style={{ flex: 1, paddingBottom: 6 }}>
          <Muted lines={1} style={{ fontSize: 13 }}>Change</Muted>
          <Change pct={week.change} size={22} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 4 }}>
        {week.days.map((d, i) => {
          const row = byDate.get(d);
          const timing = lap.get(d);
          const future = d > today;
          const Icon = timing === 'best' ? Crown : timing === 'faster' ? ArrowUp : ArrowDown;
          const label = future ? 'still to come' : !row ? 'no log' : !timing ? 'first log' : `+${fmt(gain(d))}, ${LAP_NAMES[timing]}`;
          return (
            <View key={d} accessible accessibilityLabel={`${fmtDateShort(d)}: ${label}`} style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: '100%', height: BARS + 46, alignItems: 'center', justifyContent: 'flex-end', borderBottomWidth: 1, borderBottomColor: t.line }}>
                {timing ? (
                  <>
                    <Icon size={14} color={LAP[timing]} strokeWidth={2.75} />
                    <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{ color: t.text, fontFamily: t.num, fontSize: 17, lineHeight: 22, marginBottom: 3 }}>
                      {gain(d) >= 100_000 ? fmtCompact(gain(d)) : fmt(gain(d))}
                    </Text>
                    <View style={{ width: '100%', maxWidth: 56, height: Math.max(3, (gain(d) / max) * BARS), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: LAP[timing] }} />
                  </>
                ) : future ? null : (
                  <Text maxFontSizeMultiplier={1.1} style={{ color: t.muted, fontFamily: t.body, fontSize: 11, lineHeight: 14, textAlign: 'center', marginBottom: 6 }}>{label}</Text>
                )}
              </View>
              <Text maxFontSizeMultiplier={1.2} style={{ marginTop: 8, color: d === today ? t.text : t.muted, fontFamily: d === today ? t.bold : t.body, fontSize: 12, lineHeight: 16 }}>{WEEKDAYS[i]}</Text>
              <View style={{ minWidth: 24, height: 24, marginTop: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: d === today ? t.accent : 'transparent' }}>
                <Text maxFontSizeMultiplier={1.2} style={{ color: d === today ? t.accentInk : t.muted, fontFamily: d === today ? t.bold : t.body, fontSize: 12, lineHeight: 16 }}>{Number(d.slice(8))}</Text>
              </View>
            </View>
          );
        })}
      </View>
      <LapKey />
      <Rule />

      <View accessibilityRole="radiogroup" accessibilityLabel="Weeks" style={{ gap: 4 }}>
        {list.map(w => {
          const on = w.start === week.start;
          return (
            <Pressable
              key={w.start}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${weekLabel(w.start)}, +${fmt(w.total)}${says(w.change)}`}
              onPress={() => setPicked(w.start)}
              android_ripple={{ color: 'rgba(127,127,127,0.35)' }}
              style={{ minHeight: 56, justifyContent: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: t.radius, borderWidth: 1, borderColor: on ? t.accent : 'transparent', overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}><Muted lines={1} style={on ? { color: t.text } : undefined}>{weekLabel(w.start)}</Muted></View>
                <Num size={20} color={on ? t.text : t.muted}>{`+${fmtCompact(w.total)}`}</Num>
                <View style={{ minWidth: 56, alignItems: 'flex-end' }}><Change pct={w.change} /></View>
              </View>
              <Bar height={4} pct={(w.total / bestWeek) * 100} color={on ? t.accent : t.muted} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
