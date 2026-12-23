import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fmt, fmtCompact, fmtDateShort } from '../../src/lib/format';
import { WEEKDAYS, gainWeeks, weekLabel } from '../../src/lib/gain-weeks';
import { laps, type DayRow } from '../../src/lib/progress';
import { ArrowDown, ArrowUp, Crown } from './icons';
import { PitBoard } from './pit-board';
import { CarIcon } from './race-icons';
import { LAP, useTheme } from './theme';
import { H, LAP_NAMES, LapKey, More, Muted, Num, Rule, Sheet, TapCard, useLayout } from './ui';

const BARS = 96;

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

type Props = { rows: DayRow[]; today: string };

/** The whole "Daily gains" card: the newest week's total, how it compares, and its seven days. A tap opens the exact numbers and the weeks before. */
export function DailyGains({ rows, today }: Props) {
  const { tall } = useLayout();
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const week = gainWeeks(rows, today, 5, true)[0];
  const byDate = new Map(rows.map(r => [r.date, r]));
  const lap = laps(rows);
  const gain = (d: string) => Math.max(0, byDate.get(d)?.delta ?? 0);
  const max = Math.max(1, ...week.days.map(gain));
  return (
    <>
      <TapCard label={`Daily gains, ${weekLabel(week.start)}: +${fmt(week.total)}${says(week.change)}. Show each day`} onPress={() => setOpen(true)} style={{ flexGrow: 1, gap: 16, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <H>Daily gains</H>
          <View style={{ flex: 1 }}><Muted lines={1} style={{ fontSize: 13 }}>{weekLabel(week.start)}</Muted></View>
          <More />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 8 }}>
          <PitBoard total={week.total} turn={week.start} card={week.total >= 100_000 || tall ? 28 : 34} />
          {week.change === null ? null : <View style={{ alignItems: 'flex-end' }}><Change pct={week.change} size={26} /><Muted style={{ fontSize: 13, lineHeight: 17 }}>vs week before</Muted></View>}
        </View>
        {/* A slot a day: how full says how much, the colour says how it went. Empty is a day without a gain. */}
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 4 }}>
          {week.days.map((d, i) => {
            const timing = lap.get(d);
            return (
              <View key={d} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View style={{ width: '100%', height: 36, justifyContent: 'flex-end', backgroundColor: d > today ? 'transparent' : t.track, borderWidth: d > today ? 1 : 0, borderColor: t.track, transform: [{ skewX: '-12deg' }] }}>
                  {timing ? <View style={{ height: Math.max(4, (gain(d) / max) * 36), backgroundColor: LAP[timing] }} /> : null}
                </View>
                <Text maxFontSizeMultiplier={1.2} style={{ color: d === today ? t.text : t.muted, fontFamily: d === today ? t.bold : t.body, fontSize: 12, lineHeight: 16 }}>{WEEKDAYS[i][0]}</Text>
              </View>
            );
          })}
        </View>
      </TapCard>
      {open ? <GainDetails rows={rows} today={today} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** One week as tall bars with the exact number above each, and the last weeks to pick from. Same as the website's. */
function GainDetails({ rows, today, onClose }: Props & { onClose: () => void }) {
  const t = useTheme();
  const list = gainWeeks(rows, today, 5, true);
  const [picked, setPicked] = useState('');
  const week = list.find(w => w.start === picked) ?? list[0];
  const byDate = new Map(rows.map(r => [r.date, r]));
  const lap = laps(rows);
  const gain = (d: string) => Math.max(0, byDate.get(d)?.delta ?? 0);
  const max = Math.max(1, ...week.days.map(gain));
  const bestWeek = Math.max(1, ...list.map(w => w.total));

  return (
    <Sheet title="Daily gains" onClose={onClose}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${weekLabel(week.start)}: +${fmt(week.total)}`} style={{ gap: 8 }}>
        <Muted lines={1} style={{ fontSize: 13 }}>{weekLabel(week.start)}</Muted>
        <PitBoard total={week.total} turn={week.start} />
      </View>
      <View style={{ flexDirection: 'row', gap: 28 }}>
        <View accessible accessibilityLabel={`A day: ${fmt(week.perDay)}`}>
          <Muted style={{ fontSize: 13 }}>A day</Muted>
          <Num size={22}>{fmt(week.perDay)}</Num>
        </View>
        <View accessible accessibilityLabel={`Against the week before${says(week.change) || ': nothing to compare'}`}>
          <Muted style={{ fontSize: 13 }}>vs week before</Muted>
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

      <View accessibilityRole="radiogroup" accessibilityLabel="Weeks">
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
              style={{ minHeight: 56, justifyContent: 'center', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {on ? <CarIcon size={20} /> : null}
                <View style={{ flex: 1 }}><Muted lines={1} style={on ? { color: t.text } : undefined}>{weekLabel(w.start)}</Muted></View>
                <Num size={20} color={on ? t.text : t.muted}>{`+${fmtCompact(w.total)}`}</Num>
                <View style={{ minWidth: 56, alignItems: 'flex-end' }}><Change pct={w.change} /></View>
              </View>
              {/* Built from its days, each in its timing colour. */}
              <View style={{ height: on ? 14 : 8, flexDirection: 'row', gap: 1, borderRadius: 3, overflow: 'hidden', backgroundColor: t.track, opacity: on ? 1 : 0.55 }}>
                {w.days.map(d => (lap.get(d) && gain(d) > 0 ? <View key={d} style={{ width: `${(gain(d) / bestWeek) * 97}%`, backgroundColor: LAP[lap.get(d)!] }} /> : null))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}
