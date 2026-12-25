import React, { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Line, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtPct, fmtSigned } from '../../../src/lib/format';
import { GOAL, MILESTONES, MILESTONE_STEP, addDays, daysBetween, forecast, laps, paceOver, pickTarget, targetPlan, targetRange, type DayRow, type Forecast } from '../../../src/lib/progress';
import { MonthPicker } from '../calendar';
import { Circuit } from '../circuit';
import { DailyGains } from '../daily-gains';
import { localToday, useLoad, useSaved } from '../data';
import { CalendarDays, Eye } from '../icons';
import { useReduceMotion } from '../motion';
import { PaceDials, fmtSoon } from '../pace';
import { CarIcon, Finish, FinishIcon } from '../race-icons';
import { RangeSwitch, ShiftLights } from '../range-switch';
import { LAP, SUBJECT, race as t } from '../theme';
import { Btn, Card, H, More, Muted, Num, Rule, Screen, Scrub, Sheet, TapCard, Cols, useLayout, NotLoaded } from '../ui';
import { Offline, loadRows, useTarget } from './x';
import { Empty, DayBoxes } from '../visual';

export function AnalyticsScreen() {
  const navigation = useNavigation<any>();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('rows', loadRows);
  useSaved(reload);
  const rows = data ?? [];
  const last = rows.at(-1);
  if (!last || rows.length < 2) {
    return (
      <Screen onRefresh={reload}>
        {data ? <Offline stale={stale} /> : stale ? <NotLoaded onRetry={reload} /> : null}
        {last ? <LapHero total={last.total} rows={rows} today={today} /> : null}
        {data ? (
          <Card>
            <Empty
              title={last ? '1 more day' : 'Log 2 days'}
              say={last ? 'One more day of logs unlocks your forecast.' : 'Nothing to analyse yet. Your pace needs two days of logs.'}
              art={<DayBoxes done={rows.length} of={2} color={SUBJECT.days}><FinishIcon size={34} color={t.muted} /></DayBoxes>}
            />
            {last?.date === today ? null : <Btn label="Log today" onPress={() => navigation.navigate('LogTotal', {})} />}
          </Card>
        ) : stale ? null : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}
      </Screen>
    );
  }
  const pace7 = paceOver(rows, 7);
  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <LapHero total={last.total} rows={rows} today={today} />
      <Cols>
        <Forecasts rows={rows} />
        <>
          <DailyGains rows={rows} today={today} />
          <Deadline uid={uid} total={last.total} from={last.date} today={today} pace={pace7} onShare={() => navigation.navigate('Share', { kind: 'target' })} />
        </>
      </Cols>
    </Screen>
  );
}

/** What the graph can show. It starts on the last one. */
const VIEWS: { days?: number; short: string; label: string }[] = [{ days: 7, short: '7D', label: 'Last 7 days' }, { days: 30, short: '30D', label: 'Last 30 days' }, { short: 'All', label: 'All days' }];
/** How long the old graph takes to drop. */
const DROP_MS = 200;
/** Two cards: the meters say when, the graph and its switch show the road there. */
export function Forecasts({ rows }: { rows: DayRow[] }) {
  const reduce = useReduceMotion();
  const [at, setAt] = useState(VIEWS.length - 1);
  const [open, setOpen] = useState(false);
  // The graph changes a moment after the switch, once the old one has dropped.
  const [shown, setShown] = useState(at);
  const [rev] = useState(() => new Animated.Value(1));
  const [kick] = useState(() => new Animated.Value(0));
  const [lights] = useState(() => new Animated.Value(0));
  const last = rows[rows.length - 1];
  const pace = paceOver(rows, 7);
  const paceSlow = paceOver(rows, 28);
  const pick = (to: number) => {
    if (to === at) return;
    setAt(to);
    if (reduce) return setShown(to);
    lights.setValue(0);
    Animated.timing(lights, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }).start();
    Animated.timing(rev, { toValue: 0, duration: DROP_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(({ finished }) => {
      // Tapped again before this one was in: the newer tap takes over.
      if (!finished) return;
      setShown(to);
      kick.setValue(0);
      Animated.parallel([
        Animated.timing(rev, { toValue: 1, delay: 40, duration: 620, easing: Easing.out(Easing.back(0.8)), useNativeDriver: true }),
        Animated.timing(kick, { toValue: 1, delay: 40, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]).start();
    });
  };
  return (
    <>
      <Card style={{ gap: 14, flexGrow: 0 }}>
        <View accessible accessibilityRole="header" accessibilityLabel="When you'll reach 500K" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><FinishIcon size={20} color={t.text} /><H>500K around</H></View>
        <PaceDials rows={rows} />
      </Card>
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Your road. Show details" onPress={() => setOpen(true)} android_ripple={{ color: 'rgba(127,127,127,0.35)' }} style={{ flexShrink: 1, minHeight: 48, marginVertical: -7, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <H style={{ flexShrink: 1 }}>Your road</H>
            <More />
          </Pressable>
          <RangeSwitch options={VIEWS} at={at} onPick={pick} />
          <ShiftLights run={lights} />
        </View>
        <Trajectory
          rows={rows}
          days={VIEWS[shown].days}
          motion={{ transformOrigin: 'bottom', transform: [{ translateX: kick.interpolate({ inputRange: [0, 0.25, 0.6, 1], outputRange: [0, 12, -4, 0] }) }, { scaleY: rev }] }}
          eta={forecast(last.total, pace, last.date)}
          pace={pace}
          etaSlow={forecast(last.total, paceSlow, last.date)}
          paceSlow={paceSlow}
        />
      </Card>
      {open ? <RoadDetails rows={rows} pace={pace} paceSlow={paceSlow} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const STEPS = GOAL / MILESTONE_STEP;
/** The road in numbers: the next 25K, where it began, where both paces land. Each row is also the key to its mark on the graph. */
function RoadDetails({ rows, pace, paceSlow, onClose }: { rows: DayRow[]; pace: number; paceSlow: number; onClose: () => void }) {
  const first = rows[0];
  const last = rows[rows.length - 1];
  const next = MILESTONES.find(m => m > last.total);
  const eta = next ? forecast(last.total, pace, last.date, next) : null;
  const best = rows.reduce((a, r) => ((r.delta ?? 0) > (a.delta ?? 0) ? r : a), first);
  const timing = [...laps(rows).values()];
  const lands = (p: number) => {
    const f = forecast(last.total, p, last.date);
    return f ? fmtDate(f.etaDate) : '—';
  };
  const row = (label: string, value: string, mark: ReactNode) => (
    <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 24 }}>{mark}</View>
      <View style={{ flex: 1 }}><Muted lines={1}>{label}</Muted></View>
      <Num size={20}>{value}</Num>
    </View>
  );
  const line = (color: string) => <View style={{ width: 22, height: 3, borderRadius: 2, backgroundColor: color }} />;
  return (
    <Sheet title="Your road" onClose={onClose}>
      <View accessible accessibilityLabel={next ? `Next stop ${fmt(next)}, ${fmt(next - last.total)} to go${eta ? `, around ${fmtDate(eta.etaDate)}` : ''}` : '500K reached'} style={{ gap: 8 }}>
        <Muted style={{ fontSize: 13 }}>{next ? 'Next stop' : 'Finished'}</Muted>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <Num size={52}>{fmtCompact(next ?? GOAL)}</Num>
          {next ? <View style={{ flexShrink: 1, alignItems: 'flex-end' }}><Num size={22}>{eta ? fmtSoon(eta.etaDate, last.date) : '—'}</Num><Muted lines={1} style={{ fontSize: 13 }}>{`${fmt(next - last.total)} to go`}</Muted></View> : null}
        </View>
        {/* One block is 25K. */}
        <View style={{ flexDirection: 'row', gap: 3, paddingHorizontal: 2 }}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 14, backgroundColor: t.track, transform: [{ skewX: '-12deg' }] }}>
              <View style={{ height: 14, width: `${Math.min(1, Math.max(0, last.total / MILESTONE_STEP - i)) * 100}%`, backgroundColor: SUBJECT.distance }} />
            </View>
          ))}
        </View>
      </View>
      <Rule />
      {row(`Start, ${fmtDateShort(first.date)}`, fmt(first.total), null)}
      {row(`Latest, ${fmtDateShort(last.date)}`, fmt(last.total), line(SUBJECT.distance))}
      <Rule />
      <Muted style={{ fontSize: 13 }}>500K around</Muted>
      {row('7-day pace', lands(pace), <Dashes color={SUBJECT.distance} />)}
      {row('28-day pace', lands(paceSlow), <Dashes color={SUBJECT.distanceDim} />)}
      <Rule />
      <Muted style={{ fontSize: 13 }}>Daily gains</Muted>
      {best.delta ? row(`Best day, ${fmtDateShort(best.date)}`, fmtSigned(best.delta), <Swatch color={LAP.best} />) : null}
      {([['faster', 'Good: your average or better, or up on the log before'], ['slower', 'Slow']] as const).map(([k, label]) => {
        const n = timing.filter(x => x === k).length;
        return row(label, `${fmt(n)} ${n === 1 ? 'day' : 'days'}`, <Swatch color={LAP[k]} />);
      })}
    </Sheet>
  );
}
const Dashes = ({ color }: { color: string }) => <View style={{ flexDirection: 'row', gap: 4 }}>{[0, 1].map(i => <View key={i} style={{ width: 9, height: 3, backgroundColor: color }} />)}</View>;
const Swatch = ({ color }: { color: string }) => <View style={{ width: 14, height: 14, borderRadius: 2, backgroundColor: color }} />;

const PLOT = 200;
const BLOCKS = 10;
/** Where you are on the lap to 500K. */
function LapHero({ total, rows, today }: { total: number; rows: DayRow[]; today: string }) {
  const { rail, short, tall } = useLayout();
  const pct = (total / GOAL) * 100;
  const done = new Set(rows.map(r => r.date));
  const recent = Array.from({ length: BLOCKS }, (_, i) => addDays(today, i - BLOCKS + 1));
  return (
    <View accessible accessibilityLabel={`${fmt(total)} of 500,000 impressions, ${rows.length} ${rows.length === 1 ? 'day' : 'days'} logged since ${fmtDate(rows[0].date)}`} style={{ gap: 6, paddingBottom: 6 }}>
      <Cols gap={rail ? 24 : 6} stack={tall}>
        <Circuit pct={pct} height={short ? 180 : tall ? 290 : rail ? 220 : 156} />
        <Cols gap={rail ? 24 : 6} stack={!tall} split={[2, 3]}>
        <View>
          <Num size={86}>{fmt(total)}</Num>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2, marginTop: -8 }}><Eye size={16} color={t.muted} /><Muted>impressions</Muted></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 20, paddingHorizontal: 6 }}>
          {/* One block is 50K. */}
          <Slant solid color={SUBJECT.distance} value={fmtPct(pct)} icon={<FinishIcon size={24} color={t.bg} />}>
            {recent.map((d, i) => <Block key={d}><View style={{ height: 10, width: `${Math.min(100, Math.max(0, pct * BLOCKS - i * 100))}%`, backgroundColor: SUBJECT.distance }} /></Block>)}
          </Slant>
          {/* One block is a day; the last one is today. */}
          <Slant color={SUBJECT.days} value={fmt(rows.length)} icon={<CalendarDays size={22} color={t.text} />} unit={rows.length === 1 ? 'day' : 'days'}>
            {recent.map(d => <Block key={d} ring={d === today && !done.has(d)}>{done.has(d) ? <View style={{ height: 10, backgroundColor: SUBJECT.days }} /> : null}</Block>)}
          </Slant>
        </View>
        </Cols>
      </Cols>
    </View>
  );
}
function Slant({ value, icon, unit, solid, color, children }: { value: string; icon: ReactNode; unit?: string; solid?: boolean; color: string; children: ReactNode }) {
  const ink = solid ? t.bg : t.text;
  return (
    <View style={{ flex: 1, gap: 6, transform: [{ skewX: '-12deg' }] }}>
      <View style={{ height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color, backgroundColor: solid ? color : t.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, transform: [{ skewX: '12deg' }] }}>
          {icon}
          <Text allowFontScaling={false} style={{ color: ink, fontFamily: t.num, fontSize: 34, includeFontPadding: false }}>{value}</Text>
          {unit ? <Text allowFontScaling={false} style={{ marginLeft: -4, color: ink, fontFamily: t.bold, fontSize: 13 }}>{unit}</Text> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>{children}</View>
    </View>
  );
}
const Block = ({ ring, children }: { ring?: boolean; children?: ReactNode }) => <View style={{ flex: 1, height: 10, overflow: 'hidden', backgroundColor: t.track, borderWidth: ring ? 1 : 0, borderColor: SUBJECT.days }}>{children}</View>;

/** Rounds up to a readable axis maximum. */
function niceCeil(v: number) {
  if (v <= 0) return 1000;
  const exp = 10 ** Math.floor(Math.log10(v));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(s => s * exp >= v)! * exp;
}
/** Logged totals as the blue line, each day's gain as a bar in its timing colour, and both paces dashed ahead. Slide along it to read a day. `days` zooms in on the last few; `motion` moves the plot while it changes. */
export function Trajectory({ rows: all, days, motion, eta, pace, etaSlow, paceSlow }: { rows: DayRow[]; days?: number; motion?: React.ComponentProps<typeof Animated.View>['style']; eta: Forecast; pace: number; etaSlow: Forecast; paceSlow: number }) {
  const [width, setWidth] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => setPick(null), [days]);
  const last = all[all.length - 1];
  const recent = days ? all.filter(r => r.date > addDays(last.date, -days)) : all;
  // A line needs two logs, however far apart they are.
  const rows = recent.length > 1 ? recent : all.slice(-2);
  const first = rows[0];
  const history = Math.max(1, daysBetween(first.date, last.date));
  // Look ahead 60% of the history, at least a week (3 days when zoomed in). If 500K lands near that, show it.
  const ahead = Math.max(days ? 3 : 7, Math.ceil(history * 0.6));
  const goalInView = Boolean(eta && daysBetween(last.date, eta.etaDate) <= (days ? ahead : ahead * 2));
  const end = goalInView && eta ? eta.etaDate : addDays(last.date, ahead);
  const span = Math.max(1, daysBetween(first.date, end));
  const projectAt = (p: number) => Math.min(GOAL, last.total + p * daysBetween(last.date, end));
  const high = Math.max(projectAt(pace), last.total);
  // Zoomed in, the scale starts just under the first total, with room for the bars; otherwise a week looks flat.
  const low = Math.min(...rows.map(r => r.total));
  const yMin = days ? Math.max(0, low - Math.max(1, high - low) * 0.4) : 0;
  const yMax = goalInView ? GOAL * 1.09 : days ? high + Math.max(1, high - yMin) * 0.1 : niceCeil(high * 1.1);
  const pad = days ? 12 : 8;
  const x = (d: string) => pad + (daysBetween(first.date, d) / span) * (width - pad * 2);
  const y = (v: number) => PLOT - ((Math.min(v, yMax) - yMin) / (yMax - yMin)) * PLOT;
  const lap = laps(all);
  const gains = rows.filter(r => (r.delta ?? 0) > 0);
  const maxGain = Math.max(1, ...gains.map(r => r.delta!));
  const barW = Math.max(2, Math.min(((width - pad * 2) / span) * 0.6, days ? 22 : 14));
  const slow = !etaSlow || paceSlow <= 0 ? null : !goalInView ? { date: end, v: projectAt(paceSlow) } : etaSlow.etaDate <= end ? { date: etaSlow.etaDate, v: GOAL } : null;
  const at = Math.min(pick ?? rows.length - 1, rows.length - 1);
  const shown = rows[at];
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
          <Animated.View style={motion}><Svg width={width} height={PLOT}>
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
            <SvgText x={4} y={goalInView ? y(GOAL) - 5 : PLOT * 0.5 - 5} fill={t.muted} fontFamily={t.body} fontSize={12}>{goalInView ? '500K' : fmtCompact((yMin + yMax) / 2)}</SvgText>
          </Svg></Animated.View>
        ) : null}
      </Scrub>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Muted style={{ fontSize: 13 }}>{fmtDateShort(first.date)}</Muted>
        {pace > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Dashes color={SUBJECT.distance} /><Muted style={{ fontSize: 13 }}>7-day pace</Muted></View> : null}
        <Muted style={{ fontSize: 13 }}>{`${fmtDateShort(end)}${goalInView ? ', 500K' : ''}`}</Muted>
      </View>
    </View>
  );
}

/** One lane to the finish line. The coloured road is how far that pace gets by the deadline. `bare` leaves out the words above it. */
export function Lane({ label, perDay, share, tag, color, big, bare }: { label: string; perDay: number; share: number; tag?: string; color: string; big?: boolean; bare?: boolean }) {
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
      {bare ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <Muted>{label}</Muted>
          <Num size={big ? 30 : 22} color={big ? t.text : t.muted}>{fmtSigned(perDay)}</Num>
        </View>
      )}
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

type Plan = { target: string; min: string; max: string; remaining: number; days: number; needed: number; pace: number; result: string };

/** The day you picked, and whether your pace makes it. A tap opens the plan, where the day is changed. */
export function Deadline({ uid, total, from, today, pace, onShare }: { uid: string; total: number; from: string; today: string; pace: number; onShare: () => void }) {
  const [saved, pick] = useTarget(uid);
  const [open, setOpen] = useState(false);
  const target = pickTarget(saved, from, today);
  const { remaining, days, perDay: needed } = targetPlan(total, from, target, today);
  // Half an impression of slack: a pace is a division, so an exact hit can land a hair under.
  const onTime = pace * days >= remaining - 0.5;
  const early = onTime && pace > 0 ? days - Math.ceil((remaining - 0.5) / pace) : 0;
  const result = remaining === 0 ? '500K reached' : !onTime ? `${fmtCompact(remaining - pace * days)} short` : early > 0 ? `${fmt(early)} ${early === 1 ? 'day' : 'days'} early` : 'On time';
  return (
    <>
      <TapCard label={`Beat your deadline, ${fmtDate(target)}, ${days} ${days === 1 ? 'day' : 'days'} left: ${result}. Show the plan or change the day`} onPress={() => setOpen(true)} style={{ flexGrow: 1, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <H style={{ flexShrink: 1 }}>Beat your deadline</H>
          <More />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <DayPage day={target} />
          <View style={{ flexShrink: 1 }}>
            <Num size={52}>{fmt(days)}</Num>
            <Muted>{days === 1 ? 'day left' : 'days left'}</Muted>
          </View>
        </View>
        <Lane bare label="Your pace" perDay={pace} share={onTime || remaining === 0 ? 1 : Math.max(0, pace) / needed} tag={result} color={SUBJECT.distance} />
      </TapCard>
      {open ? <DeadlinePlan plan={{ target, ...targetRange(from, today), remaining, days, needed, pace, result }} onPick={pick} onShare={() => { setOpen(false); onShare(); }} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
/** The day as a page of a tear-off calendar. */
function DayPage({ day }: { day: string }) {
  const [month, date] = fmtDateShort(day).split(' ');
  const word = { includeFontPadding: false, textTransform: 'uppercase' } as const;
  return (
    <View style={{ width: 96, paddingTop: 6 }}>
      <View style={{ borderWidth: 2, borderColor: SUBJECT.deadline, borderRadius: 8, overflow: 'hidden', alignItems: 'center' }}>
        <View style={{ alignSelf: 'stretch', height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: SUBJECT.deadline }}><Text allowFontScaling={false} style={{ ...word, color: t.bg, fontFamily: t.num, fontSize: 20 }}>{month}</Text></View>
        <Text allowFontScaling={false} style={{ ...word, color: t.text, fontFamily: t.num, fontSize: 56, lineHeight: 64 }}>{date}</Text>
        <Text allowFontScaling={false} style={{ color: t.muted, fontFamily: t.body, fontSize: 13, paddingBottom: 6 }}>{day.slice(0, 4)}</Text>
      </View>
      {/* The two rings it hangs on. */}
      {[22, 66].map(left => <View key={left} style={{ position: 'absolute', top: 0, left, width: 8, height: 16, borderRadius: 4, backgroundColor: t.text, borderWidth: 2, borderColor: t.bg }} />)}
    </View>
  );
}
function BigDay({ day }: { day: string }) {
  return (
    <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={{ flexShrink: 1, color: t.text, fontFamily: t.num, fontSize: 60, lineHeight: 66, includeFontPadding: false, textTransform: 'uppercase' }}>{fmtDateShort(day)}</Text>
      <Muted>{day.slice(0, 4)}</Muted>
    </View>
  );
}

/** Pick any day ahead: your pace races the pace that day needs. */
function DeadlinePlan({ plan: { target, min, max, remaining, days, needed, pace, result }, onPick, onShare, onClose }: { plan: Plan; onPick: (day: string) => void; onShare: () => void; onClose: () => void }) {
  const [change, setChange] = useState(false);
  const fastest = Math.max(pace, needed, 1);
  return (
    <Sheet title="Beat your deadline" onClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Target day ${fmtDate(target)}. Change it`} accessibilityState={{ expanded: change }} onPress={() => setChange(!change)} android_ripple={{ color: 'rgba(127,127,127,0.35)' }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <BigDay day={target} />
        <View style={{ width: 48, height: 48, borderRadius: 8, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}><CalendarDays size={22} color={SUBJECT.deadline} strokeWidth={2.25} /></View>
      </Pressable>
      {change ? <MonthPicker value={target} min={min} max={max} onPick={d => { onPick(d); setChange(false); }} /> : remaining === 0 ? <Muted>You've already reached 500K.</Muted> : (
        <>
          <View style={{ flexDirection: 'row', gap: 28 }}>
            {[[days === 1 ? 'Day left' : 'Days left', fmt(days)], ['To go', fmt(remaining)]].map(([label, value]) => <View key={label} accessible accessibilityLabel={`${label}: ${value}`}><Muted style={{ fontSize: 13 }}>{label}</Muted><Num size={26}>{value}</Num></View>)}
          </View>
          <Rule />
          <Lane big label="Needed a day" perDay={needed} share={needed / fastest} color={SUBJECT.deadline} />
          <Lane label="Your pace" perDay={pace} share={Math.max(0, pace) / fastest} tag={result} color={SUBJECT.distance} />
        </>
      )}
      {change ? null : <Btn kind="outline" label="Share your target" onPress={onShare} />}
    </Sheet>
  );
}
