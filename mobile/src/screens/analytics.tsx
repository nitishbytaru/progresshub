import React, { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Line, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtPct, fmtSigned } from '../../../src/lib/format';
import { GOAL, addDays, daysBetween, forecast, laps, paceOver, pickTarget, targetPlan, targetRange, type DayRow, type Forecast } from '../../../src/lib/progress';
import { MonthPicker } from '../calendar';
import { Circuit } from '../circuit';
import { DailyGains } from '../daily-gains';
import { localToday, useLoad } from '../data';
import { CalendarDays, Share2 } from '../icons';
import { useReduceMotion } from '../motion';
import { CarIcon, Finish } from '../race-icons';
import { LAP, SUBJECT, race as t } from '../theme';
import { Btn, Card, H, IconBtn, LapKey, Muted, Num, Rule, Screen, Scrub, Cols, useWide } from '../ui';
import { Offline, loadRows, useTarget } from './x';

export function AnalyticsScreen() {
  const navigation = useNavigation<any>();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('rows', loadRows);
  const rows = data ?? [];
  const last = rows.at(-1);
  if (!last || rows.length < 2) {
    return (
      <Screen onRefresh={reload}>
        <Offline stale={stale} />
        {last ? <LapHero total={last.total} rows={rows} today={today} /> : null}
        {data ? (
          <Card>
            <H>{last ? 'One more day unlocks your forecast' : 'Nothing to analyse yet'}</H>
            <Muted>Your pace needs two days of logs.</Muted>
            {last?.date === today ? null : <Btn label="Log today" onPress={() => navigation.navigate('LogTotal', {})} />}
          </Card>
        ) : stale ? null : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}
      </Screen>
    );
  }
  const pace7 = paceOver(rows, 7);
  const pace28 = paceOver(rows, 28);
  const eta = forecast(last.total, pace7, last.date);
  const etaSlow = forecast(last.total, pace28, last.date);
  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <LapHero total={last.total} rows={rows} today={today} />
      <Cols>
        <Card style={{ gap: 18 }}>
          <H>When you'll reach 500K</H>
          <PaceDials best={Math.max(1, pace7, pace28, ...rows.map(r => r.delta ?? 0))} paces={[{ label: 'Last 7 days', perDay: pace7, eta }, { label: 'Last 28 days', perDay: pace28, eta: etaSlow }]} />
          <Trajectory rows={rows} eta={eta} pace={pace7} etaSlow={etaSlow} paceSlow={pace28} />
          <Muted style={{ fontSize: 13 }}>Estimates at your current pace, not promises.</Muted>
        </Card>
        <Card style={{ gap: 18 }}>
          <H>Daily gains</H>
          <DailyGains rows={rows} today={today} />
        </Card>
      </Cols>
      <Deadline uid={uid} total={last.total} from={last.date} today={today} pace={pace7} onShare={() => navigation.navigate('Share')} />
    </Screen>
  );
}

const BLOCKS = 10;
/** Where you are on the lap to 500K. */
function LapHero({ total, rows, today }: { total: number; rows: DayRow[]; today: string }) {
  const wide = useWide();
  const pct = (total / GOAL) * 100;
  const done = new Set(rows.map(r => r.date));
  const recent = Array.from({ length: BLOCKS }, (_, i) => addDays(today, i - BLOCKS + 1));
  return (
    <View accessible accessibilityLabel={`${fmt(total)} of 500,000 impressions, ${rows.length} ${rows.length === 1 ? 'day' : 'days'} logged since ${fmtDate(rows[0].date)}`} style={{ gap: 6, paddingBottom: 6 }}>
      <Cols gap={wide ? 28 : 6}>
        <Circuit pct={pct} height={wide ? 190 : 156} />
        <View style={{ gap: 6 }}>
        <Num size={86}>{fmt(total)}</Num>
        <View style={{ flexDirection: 'row', gap: 20, paddingHorizontal: 6 }}>
          {/* One block is 50K. */}
          <Slant solid color={SUBJECT.distance} value={fmtPct(pct)} unit="of 500K">
            {recent.map((d, i) => <Block key={d}><View style={{ height: 10, width: `${Math.min(100, Math.max(0, pct * BLOCKS - i * 100))}%`, backgroundColor: SUBJECT.distance }} /></Block>)}
          </Slant>
          {/* One block is a day; the last one is today. */}
          <Slant color={SUBJECT.days} value={fmt(rows.length)} unit={rows.length === 1 ? 'day' : 'days'}>
            {recent.map(d => <Block key={d} ring={d === today && !done.has(d)}>{done.has(d) ? <View style={{ height: 10, backgroundColor: SUBJECT.days }} /> : null}</Block>)}
          </Slant>
        </View>
        </View>
      </Cols>
    </View>
  );
}
function Slant({ value, unit, solid, color, children }: { value: string; unit: string; solid?: boolean; color: string; children: ReactNode }) {
  const ink = solid ? t.bg : t.text;
  return (
    <View style={{ flex: 1, gap: 6, transform: [{ skewX: '-12deg' }] }}>
      <View style={{ height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color, backgroundColor: solid ? color : t.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, transform: [{ skewX: '12deg' }] }}>
          <Text allowFontScaling={false} style={{ color: ink, fontFamily: t.num, fontSize: 34, includeFontPadding: false }}>{value}</Text>
          <Text allowFontScaling={false} style={{ color: ink, fontFamily: t.bold, fontSize: 12 }}>{unit}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>{children}</View>
    </View>
  );
}
const Block = ({ ring, children }: { ring?: boolean; children?: ReactNode }) => <View style={{ flex: 1, height: 10, overflow: 'hidden', backgroundColor: t.track, borderWidth: ring ? 1 : 0, borderColor: SUBJECT.days }}>{children}</View>;

const LIGHTS = 25;
const spoke = (i: number) => {
  const a = ((150 + (i / (LIGHTS - 1)) * 240) * Math.PI) / 180;
  const at = (r: number) => `${(60 + r * Math.cos(a)).toFixed(2)} ${(58 + r * Math.sin(a)).toFixed(2)}`;
  return `M${at(43)}L${at(55)}`;
};
const spokes = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => spoke(from + i)).join('');
/** Rev lights: lit up to this pace. The last light is the best day ever, so it is always in that timing colour. */
function Dial({ perDay, best, main }: { perDay: number; best: number; main?: boolean }) {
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
  const small = { fill: t.muted, fontFamily: t.body, fontSize: 12, textAnchor: 'middle' as const };
  return (
    <Svg width={124} height={104} viewBox="0 0 120 100">
      <Path d={spokes(0, LIGHTS - 1)} stroke={t.track} strokeWidth={5} />
      <Path d={spokes(0, Math.min(on, LIGHTS - 1))} stroke={main ? SUBJECT.distance : SUBJECT.distanceDim} strokeWidth={5} />
      <Path d={spoke(LIGHTS - 1)} stroke={LAP.best} strokeWidth={5} />
      <SvgText x={60} y={66} textAnchor="middle" fill={t.text} fontFamily={t.num} fontSize={30}>{fmtCompact(Math.max(0, perDay))}</SvgText>
      <SvgText x={60} y={80} {...small}>a day</SvgText>
      <SvgText x={12} y={98} {...small}>0</SvgText>
      <SvgText x={119} y={98} {...small} textAnchor="end">{fmtCompact(best)}</SvgText>
    </Svg>
  );
}
function PaceDials({ paces, best }: { paces: { label: string; perDay: number; eta: Forecast }[]; best: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {paces.map((p, i) => (
        <View key={p.label} accessible accessibilityLabel={`${p.label}: ${fmtSigned(p.perDay)} a day, ${p.eta ? `500K around ${fmtDate(p.eta.etaDate)}, ${p.eta.daysLeft} days to go` : 'no estimate yet'}. Your best day was ${fmt(best)}.`} style={{ flex: 1, alignItems: 'center', gap: 4, borderLeftWidth: i, borderColor: t.line, paddingHorizontal: 6 }}>
          <Dial perDay={p.perDay} best={best} main={!i} />
          <Muted style={{ fontSize: 13 }}>{p.label}</Muted>
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{ color: i ? t.muted : t.text, fontFamily: t.num, fontSize: 38, includeFontPadding: false, textTransform: 'uppercase' }}>{p.eta ? fmtDateShort(p.eta.etaDate) : '—'}</Text>
          <Muted lines={1} style={{ fontSize: 13 }}>{p.eta ? `${fmt(p.eta.daysLeft)} ${p.eta.daysLeft === 1 ? 'day' : 'days'}, ${p.eta.etaDate.slice(0, 4)}` : 'No pace yet'}</Muted>
        </View>
      ))}
    </View>
  );
}

/** Rounds up to a readable axis maximum. */
function niceCeil(v: number) {
  if (v <= 0) return 1000;
  const exp = 10 ** Math.floor(Math.log10(v));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(s => s * exp >= v)! * exp;
}
/** Logged totals as the blue line, each day's gain as a bar in its timing colour, and both paces dashed ahead. Slide along it to read a day. */
export function Trajectory({ rows, eta, pace, etaSlow, paceSlow }: { rows: DayRow[]; eta: Forecast; pace: number; etaSlow: Forecast; paceSlow: number }) {
  const [width, setWidth] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  // Beside Daily gains on a wide screen there is height to spare.
  const PLOT = useWide() ? 340 : 240;
  const first = rows[0];
  const last = rows[rows.length - 1];
  const history = Math.max(1, daysBetween(first.date, last.date));
  // Look ahead 60% of the history, at least a week. If 500K lands near that, show it.
  const ahead = Math.max(7, Math.ceil(history * 0.6));
  const goalInView = Boolean(eta && daysBetween(last.date, eta.etaDate) <= ahead * 2);
  const end = goalInView && eta ? eta.etaDate : addDays(last.date, ahead);
  const span = Math.max(1, daysBetween(first.date, end));
  const projectAt = (p: number) => Math.min(GOAL, last.total + p * daysBetween(last.date, end));
  const yMax = goalInView ? GOAL * 1.06 : niceCeil(Math.max(projectAt(pace), last.total) * 1.1);
  const x = (d: string) => 8 + (daysBetween(first.date, d) / span) * (width - 16);
  const y = (v: number) => PLOT - (Math.min(v, yMax) / yMax) * PLOT;
  const lap = laps(rows);
  const gains = rows.filter(r => (r.delta ?? 0) > 0);
  const maxGain = Math.max(1, ...gains.map(r => r.delta!));
  const barW = Math.max(2, Math.min(((width - 16) / span) * 0.6, 14));
  const slow = !etaSlow || paceSlow <= 0 ? null : !goalInView ? { date: end, v: projectAt(paceSlow) } : etaSlow.etaDate <= end ? { date: etaSlow.etaDate, v: GOAL } : null;
  const at = Math.min(pick ?? rows.length - 1, rows.length - 1);
  const shown = rows[at];
  const key = (color: string, words: string, dash?: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {dash ? <View style={{ flexDirection: 'row', gap: 3 }}>{[0, 1].map(i => <View key={i} style={{ width: 7, height: 2, backgroundColor: color }} />)}</View> : <View style={{ width: 16, height: 3, borderRadius: 2, backgroundColor: color }} />}
      <Muted style={{ fontSize: 13 }}>{words}</Muted>
    </View>
  );
  return (
    <View style={{ gap: 10 }}>
      <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12 }}>
        <Num size={26}>{fmt(shown.total)}</Num>
        <Muted>{`${fmtDateShort(shown.date)}${shown.delta === null ? '' : `, ${fmtSigned(shown.delta)}`}`}</Muted>
      </View>
      <Scrub
        label={`Impressions from ${fmt(first.total)} on ${fmtDate(first.date)} to ${fmt(last.total)} on ${fmtDate(last.date)}`}
        value={`${fmtDate(shown.date)}, ${fmt(shown.total)}`}
        height={PLOT}
        onWidth={setWidth}
        onStep={by => setPick(Math.min(rows.length - 1, Math.max(0, at + by)))}
        onX={px => setPick(rows.reduce((b, r, i) => (Math.abs(x(r.date) - px) < Math.abs(x(rows[b].date) - px) ? i : b), 0))}>
        {width ? (
          <Svg width={width} height={PLOT}>
            <Path d={[0.25, 0.5, 0.75].map(f => `M0 ${PLOT * f}H${width}`).join('')} stroke="rgba(255,255,255,0.08)" />
            {goalInView ? <Line x1={0} x2={width} y1={y(GOAL)} y2={y(GOAL)} stroke="rgba(255,255,255,0.35)" strokeDasharray="6 6" /> : null}
            <Line x1={0} x2={width} y1={PLOT - 0.5} y2={PLOT - 0.5} stroke={t.line} />
            {gains.map(r => {
              const h = (r.delta! / maxGain) * PLOT * 0.28;
              return <Rect key={r.date} x={x(r.date) - barW / 2} y={PLOT - h} width={barW} height={h} fill={LAP[lap.get(r.date) ?? 'slower']} fillOpacity={0.85} />;
            })}
            {slow ? <Line x1={x(last.date)} y1={y(last.total)} x2={x(slow.date)} y2={y(slow.v)} stroke={SUBJECT.distanceDim} strokeWidth={2} strokeDasharray="3 6" /> : null}
            {pace > 0 ? <Line x1={x(last.date)} y1={y(last.total)} x2={x(end)} y2={y(goalInView ? GOAL : projectAt(pace))} stroke={SUBJECT.distance} strokeWidth={2} strokeDasharray="7 7" /> : null}
            <Polyline points={rows.map(r => `${x(r.date)},${y(r.total)}`).join(' ')} fill="none" stroke={SUBJECT.distance} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            {pick === null ? null : <Line x1={x(shown.date)} x2={x(shown.date)} y1={0} y2={PLOT} stroke={t.muted} />}
            <Circle cx={x(shown.date)} cy={y(shown.total)} r={6} fill={t.bg} stroke={SUBJECT.distance} strokeWidth={3} />
            <SvgText x={4} y={goalInView ? y(GOAL) - 5 : PLOT * 0.5 - 5} fill={t.muted} fontFamily={t.body} fontSize={12}>{goalInView ? '500K' : fmtCompact(yMax / 2)}</SvgText>
          </Svg>
        ) : null}
      </Scrub>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Muted style={{ fontSize: 13 }}>{fmtDateShort(first.date)}</Muted>
        <Muted style={{ fontSize: 13 }}>{`${fmtDateShort(end)}${goalInView ? ', 500K' : ''}`}</Muted>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }}>
        {key(SUBJECT.distance, 'Total')}
        {pace > 0 ? key(SUBJECT.distance, '7-day pace', true) : null}
        {slow ? key(SUBJECT.distanceDim, '28-day pace', true) : null}
        <LapKey />
      </View>
    </View>
  );
}

/** One lane to the finish line. The coloured road is how far that pace gets by the deadline. */
export function Lane({ label, perDay, share, tag, color, big }: { label: string; perDay: number; share: number; tag?: string; color: string; big?: boolean }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [v] = useState(() => new Animated.Value(share));
  useEffect(() => {
    const run = Animated.timing(v, { toValue: share, duration: reduce ? 0 : 700, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [share, reduce, v]);
  const road = Math.max(0, width - 24);
  // Room for the tag: on the coloured road behind the car, or on the open road ahead of it.
  const behind = share > 0.55;
  const words = (ink: string) => <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: ink, fontFamily: t.bold, fontSize: 14 }}>{tag}</Text>;
  return (
    <View accessible accessibilityLabel={`${label}: ${fmtSigned(perDay)} a day${tag ? `, ${tag}` : ''}`} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <Muted>{label}</Muted>
        <Num size={big ? 30 : 22} color={big ? t.text : t.muted}>{fmtSigned(perDay)}</Num>
      </View>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 48, borderRadius: 6, overflow: 'hidden', backgroundColor: t.track }}>
        <View style={{ position: 'absolute', top: 23, left: 0, flexDirection: 'row', gap: 14 }}>{Array.from({ length: Math.ceil(width / 28) }, (_, i) => <View key={i} style={{ width: 14, height: 2, backgroundColor: t.muted, opacity: 0.5 }} />)}</View>
        {width ? (
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: road, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', borderTopRightRadius: 6, borderBottomRightRadius: 6, backgroundColor: color, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [Math.min(0, 46 - road), 0] }) }] }}>
            {tag && behind ? <View style={{ marginRight: 8 }}>{words(t.bg)}</View> : null}
            <View style={{ marginRight: 6 }}><CarIcon size={32} color={t.bg} /></View>
          </Animated.View>
        ) : null}
        {tag && !behind && width ? <View style={{ position: 'absolute', left: 46 + (road - 46) * share + 8, top: 0, bottom: 0, justifyContent: 'center' }}><View style={{ backgroundColor: t.track, paddingHorizontal: 6 }}>{words(t.text)}</View></View> : null}
        <Finish height={48} />
      </View>
    </View>
  );
}

/** Pick any day ahead: your pace races the pace that day needs. */
function Deadline({ uid, total, from, today, pace, onShare }: { uid: string; total: number; from: string; today: string; pace: number; onShare: () => void }) {
  const [saved, pick] = useTarget(uid);
  const wide = useWide();
  const [open, setOpen] = useState(false);
  const { min, max } = targetRange(from, today);
  const target = pickTarget(saved, from, today);
  const { remaining, days, perDay: needed } = targetPlan(total, from, target);
  const onTime = pace * days >= remaining;
  const fastest = Math.max(pace, needed, 1);
  const early = onTime && pace > 0 ? days - Math.ceil(remaining / pace) : 0;
  const result = !onTime ? `${fmtCompact(remaining - pace * days)} short` : early > 0 ? `${fmt(early)} ${early === 1 ? 'day' : 'days'} early` : 'On time';
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: -10, marginRight: -10 }}>
        <H>Beat your deadline</H>
        <IconBtn label="Share your target" onPress={onShare}><Share2 size={18} color={t.text} /></IconBtn>
      </View>
      <Cols gap={wide ? 32 : 16}>
        <View style={{ gap: 16 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Target day ${fmtDate(target)}. Change it`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={{ flexShrink: 1, color: t.text, fontFamily: t.num, fontSize: 68, includeFontPadding: false, textTransform: 'uppercase' }}>{fmtDateShort(target)}</Text>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <View style={{ width: 44, height: 44, borderRadius: 8, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}><CalendarDays size={20} color={SUBJECT.deadline} strokeWidth={2.25} /></View>
            <Muted style={{ fontSize: 13 }}>{target.slice(0, 4)}</Muted>
          </View>
        </Pressable>
        {open ? <MonthPicker value={target} min={min} max={max} onPick={d => { pick(d); setOpen(false); }} /> : null}
        {remaining === 0 ? <Muted>You've already reached 500K.</Muted> : (
            <View style={{ flexDirection: 'row', gap: 28 }}>
              {[[days === 1 ? 'Day left' : 'Days left', fmt(days)], ['To go', fmt(remaining)]].map(([label, value]) => <View key={label} accessible><Muted>{label}</Muted><Num size={26}>{value}</Num></View>)}
            </View>
        )}
        </View>
        {remaining === 0 ? null : (
          <View style={{ gap: 16 }}>
            {wide ? null : <Rule />}
            <Lane big label="Needed a day" perDay={needed} share={needed / fastest} color={SUBJECT.deadline} />
            <Lane label="Your pace" perDay={pace} share={Math.max(0, pace) / fastest} tag={result} color={SUBJECT.distance} />
          </View>
        )}
      </Cols>
    </Card>
  );
}
