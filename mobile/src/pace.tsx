import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtPct, fmtSigned } from '../../src/lib/format';
import { GOAL, addDays, daysBetween, forecast, laps, paceOver, type DayRow } from '../../src/lib/progress';
import { useReduceMotion } from './motion';
import { LAP, SUBJECT, race as t } from './theme';
import { Track } from './track';
import { Muted, Pick, Rule, Sheet, Stat, More } from './ui';

const LIGHTS = 25;
const spoke = (i: number) => {
  const a = ((150 + (i / (LIGHTS - 1)) * 240) * Math.PI) / 180;
  const at = (r: number) => `${(60 + r * Math.cos(a)).toFixed(2)} ${(58 + r * Math.sin(a)).toFixed(2)}`;
  return `M${at(43)}L${at(55)}`;
};
const spokes = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => spoke(from + i)).join('');
/** Rev lights: lit up to this pace. The last light is the best day ever, so it is always in that timing colour. `small` drops the words. */
function Dial({ perDay, best, color, small }: { perDay: number; best: number; color: string; small?: boolean }) {
  const reduce = useReduceMotion();
  const lit = perDay > 0 ? Math.max(1, Math.round((perDay / best) * LIGHTS)) : 0;
  const [on, setOn] = useState(reduce ? lit : 0);
  useEffect(() => {
    if (reduce) return setOn(lit);
    let n = 0;
    const id = setInterval(() => {
      n = Math.min(lit, n + 1);
      setOn(n);
      if (n >= lit) clearInterval(id);
    }, 35);
    return () => clearInterval(id);
  }, [lit, reduce]);
  const words = { fill: t.muted, fontFamily: t.body, fontSize: 12, textAnchor: 'middle' as const };
  return (
    <Svg width={small ? 84 : 132} height={small ? 63 : 110} viewBox={small ? '0 0 120 90' : '0 0 120 100'}>
      <Path d={spokes(0, LIGHTS - 1)} stroke={t.track} strokeWidth={5} />
      <Path d={spokes(0, Math.min(on, LIGHTS - 1))} stroke={color} strokeWidth={5} />
      <Path d={spoke(LIGHTS - 1)} stroke={LAP.best} strokeWidth={5} />
      <SvgText x={60} y={small ? 72 : 66} textAnchor="middle" fill={t.text} fontFamily={t.num} fontSize={small ? 36 : 30}>{fmtCompact(Math.max(0, perDay))}</SvgText>
      {small ? null : (
        <>
          <SvgText x={60} y={80} {...words}>a day</SvgText>
          <SvgText x={12} y={98} {...words}>0</SvgText>
          <SvgText x={119} y={98} {...words} textAnchor="end">{fmtCompact(best)}</SvgText>
        </>
      )}
    </Svg>
  );
}

/** "Jan 29", or "Mar 2029" when it is so far off that the day alone could mean any year. */
export const fmtSoon = (day: string, from: string) => (Math.abs(daysBetween(from, day)) > 300 ? fmtDate(day).replace(/ \d+,/, '') : fmtDateShort(day));

type Span = '7' | '28';
const SPANS: { value: Span; label: string }[] = [{ value: '7', label: 'Last 7 days' }, { value: '28', label: 'Last 28 days' }];
const COLOR: Record<Span, string> = { 7: SUBJECT.distance, 28: SUBJECT.distanceDim };

/** The two paces, one row each: the meter, the days it looks at and its finish day. A tap opens everything behind that pace. */
export function PaceDials({ rows }: { rows: DayRow[] }) {
  const [open, setOpen] = useState<Span | null>(null);
  const last = rows[rows.length - 1];
  const best = Math.max(1, ...rows.map(r => r.delta ?? 0), paceOver(rows, 7), paceOver(rows, 28));
  return (
    <View>
      {SPANS.map(({ value, label }, i) => {
        const pace = paceOver(rows, Number(value));
        const eta = forecast(last.total, pace, last.date);
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${fmtSigned(pace)} a day, ${eta ? `500K around ${fmtDate(eta.etaDate)}` : 'no estimate yet'}. Show details`}
            onPress={() => setOpen(value)}
            android_ripple={{ color: 'rgba(127,127,127,0.35)' }}
            style={{ minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 16, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
            <Dial small perDay={pace} best={best} color={COLOR[value]} />
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}><Text maxFontSizeMultiplier={1.2} style={{ color: t.muted, fontFamily: t.num, fontSize: 20 }}>{value}</Text><Muted style={{ fontSize: 13 }}>days</Muted></View>
            <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{ flex: 1, textAlign: 'right', color: t.text, fontFamily: t.num, fontSize: 38, includeFontPadding: false, textTransform: 'uppercase' }}>{eta ? fmtSoon(eta.etaDate, last.date) : '—'}</Text>
            <More />
          </Pressable>
        );
      })}
      {open ? <PaceDetails rows={rows} best={best} span={open} onSpan={setOpen} onClose={() => setOpen(null)} /> : null}
    </View>
  );
}

function PaceDetails({ rows, best, span, onSpan, onClose }: { rows: DayRow[]; best: number; span: Span; onSpan: (s: Span) => void; onClose: () => void }) {
  const last = rows[rows.length - 1];
  const n = Number(span);
  const paces: Record<Span, number> = { 7: paceOver(rows, 7), 28: paceOver(rows, 28) };
  const pace = paces[span];
  const eta = forecast(last.total, pace, last.date);
  const byDay = new Map(rows.map(r => [r.date, r]));
  const lap = laps(rows);
  const days = Array.from({ length: n }, (_, i) => addDays(last.date, i - n + 1));
  const gain = (d: string) => byDay.get(d)?.delta ?? 0;
  // From the totals, as paceOver does: the gain of a log after a gap is a daily average, so gains don't add up.
  const before = addDays(last.date, -n);
  const gained = last.total - (rows.filter(r => r.date <= before).pop() ?? rows[0]).total;
  const top = Math.max(1, ...days.map(gain));
  const logged = days.filter(d => byDay.has(d)).length;
  const fastest = Math.max(1, paces[7], paces[28]);
  const toGo = Math.max(0, GOAL - last.total);
  const gap = n > 7 ? 2 : 6;
  return (
    <Sheet title="Your pace" onClose={onClose}>
      <Pick label="Pace over" options={SPANS} isOn={v => v === span} onPick={onSpan} />
      <View accessible accessibilityLabel={`${fmtSigned(pace)} a day, ${eta ? `500K around ${fmtDate(eta.etaDate)}, ${fmt(eta.daysLeft)} days to go` : 'no estimate yet'}. Your best day was ${fmt(best)}.`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Dial perDay={pace} best={best} color={COLOR[span]} />
        <View style={{ flex: 1 }}>
          <Muted style={{ fontSize: 13 }}>500K around</Muted>
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{ color: t.text, fontFamily: t.num, fontSize: 46, lineHeight: 52, includeFontPadding: false, textTransform: 'uppercase' }}>{eta ? fmtSoon(eta.etaDate, last.date) : '—'}</Text>
          <Muted style={{ fontSize: 13 }}>{eta ? `${fmt(eta.daysLeft)} ${eta.daysLeft === 1 ? 'day' : 'days'} to go, ${eta.etaDate.slice(0, 4)}` : 'No pace yet'}</Muted>
        </View>
      </View>
      <Rule />
      <Stat label="Gained" value={fmtSigned(gained)} main>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap, height: 40 }}>
          {days.map(d => <View key={d} style={{ flex: 1, height: Math.max(2, (Math.max(0, gain(d)) / top) * 40), borderRadius: 2, backgroundColor: gain(d) > 0 ? LAP[lap.get(d) ?? 'slower'] : t.track }} />)}
        </View>
      </Stat>
      <Stat label="Logged" value={`${logged}/${n}`}>
        <View style={{ flexDirection: 'row', gap }}>
          {days.map(d => <View key={d} style={{ flex: 1, height: 10, borderRadius: 2, backgroundColor: byDay.has(d) ? SUBJECT.days : t.track }} />)}
        </View>
      </Stat>
      <Rule />
      {SPANS.map(s => <Stat key={s.value} label={s.label} value={`${fmtSigned(paces[s.value])} a day`} main={s.value === span}><Track finish={false} pct={(paces[s.value] / fastest) * 100} color={COLOR[s.value]} /></Stat>)}
      <Rule />
      <Stat label="To go" value={fmt(toGo)}><Track height={26} pct={(last.total / GOAL) * 100} color={SUBJECT.distance} /></Stat>
      <Muted style={{ fontSize: 13 }}>{`${fmtPct((last.total / GOAL) * 100)} done. Estimated dates.`}</Muted>
    </Sheet>
  );
}
