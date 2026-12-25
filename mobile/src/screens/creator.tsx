import React, { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtPct, fmtSigned } from '../../../src/lib/format';
import { GOAL, MILESTONE_STEP, addDays, daysBetween, forecast, milestones, paceOver, streak, type DayRow } from '../../../src/lib/progress';
import { DailyGains } from '../daily-gains';
import { localToday, must, useLoad } from '../data';
import { ArrowUpRight, Crown, Flame, EyeOff, Lock, ChartSpline, UserRound, Image, Eye } from '../icons';
import { CarIcon, Finish, FinishIcon, StoppedIcon } from '../race-icons';
import { supabase } from '../supabase';
import { LAP, SUBJECT, race as t } from '../theme';
import { Blocks, Track } from '../track';
import { Btn, Card, More, Muted, Num, Rule, Screen, Sheet, Stat, TapCard, Cols, useLayout, NotLoaded } from '../ui';
import { fmtSoon } from '../pace';
import { ReportSheet } from '../report-sheet';
import { Trajectory } from './analytics';
import { PlacePlate, SlantPhoto, nameSize } from './profile';
import { Offline, loadBoard, loadRows } from './x';
import { Empty } from '../visual';

export type CreatorParams = { id: string; handle: string; name: string; photo: string | null };
type Rival = { handle: string; gap: number } | null;
type Place = { rank: number; of: number; ahead: Rival; behind: Rival };

const big = { color: t.text, fontFamily: t.num, includeFontPadding: false } as const;

/** Another creator's public page, the same one the website shows at /u/handle. */
export function CreatorScreen() {
  const seen = useRoute<any>().params as CreatorParams;
  const navigation = useNavigation<any>();
  const { tall } = useLayout();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad(`creator:${seen.id}`, async () => {
    const [profile, rows, board] = await Promise.all([
      supabase.from('profiles').select('handle, display_name, avatar_url').eq('id', seen.id).eq('is_public', true).maybeSingle().then(must),
      loadRows(seen.id),
      loadBoard(today),
    ]);
    const at = board.findIndex(r => r.user_id === seen.id);
    const place: Place | null = at < 0 ? null : {
      rank: at + 1,
      of: board.length,
      ahead: at ? { handle: board[at - 1].handle, gap: board[at - 1].total - board[at].total } : null,
      behind: board[at + 1] ? { handle: board[at + 1].handle, gap: board[at].total - board[at + 1].total } : null,
    };
    return { profile: profile as { handle: string; display_name: string; avatar_url: string | null } | null, rows, place };
  });

  if (data && !data.profile) {
    return (
      <Screen onRefresh={reload}>
        <Card>
          <Empty Icon={seen.id === uid ? EyeOff : Lock} title={seen.id === uid ? 'Only you see this' : `@${seen.handle} is private`} say={seen.id === uid ? 'Your profile is private. Nobody else sees this page or your place.' : 'This creator made their profile private or deleted it.'} />
          {seen.id === uid ? <Btn kind="outline" label="Open Profile" onPress={() => navigation.navigate('Profile')} /> : null}
        </Card>
      </Screen>
    );
  }
  // The board already knows who was tapped, so the top of the page never waits.
  const handle = data?.profile?.handle ?? seen.handle;
  const name = data?.profile?.display_name || seen.name;
  const photo = data?.profile ? data.profile.avatar_url : seen.photo;
  const rows = data?.rows ?? [];
  const last = rows.at(-1);
  return (
    <Screen onRefresh={reload} gap={24}>
      {data ? <Offline stale={stale} /> : null}
      <Cols top gap={24} stack={!last || tall}>
      <>
      <Intro name={name} handle={handle} photo={photo} place={data?.place ?? null} />
      {data && last ? <Road rows={rows} total={last.total} /> : null}
      </>
      {!data ? (
        stale ? (
          <NotLoaded onRetry={reload} />
        ) : <ActivityIndicator color={t.accent} style={{ marginTop: 60 }} />
      ) : !last ? (
        <Empty Icon={ChartSpline} title="No logs yet" say={`@${handle} hasn't logged any impressions yet.`} />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: -8 }}>
            <View style={{ flex: 1 }}><Grid place={data.place} finished={last.total >= GOAL} lastLogged={last.date} /></View>
            <View style={{ flex: 1 }}><Form rows={rows} today={today} /></View>
          </View>
          {rows.length > 1 ? <DailyGains rows={rows} today={today} /> : null}
        </>
      )}
      </Cols>
      {data && seen.id !== uid ? <Report id={seen.id} handle={handle} name={name} /> : null}
    </Screen>
  );
}

function Intro({ name, handle, photo, place }: { name: string; handle: string; photo: string | null; place: Place | null }) {
  const size = nameSize(name) + 6;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 22 }}>
        <SlantPhoto src={photo} name={name} size={104} />
        {place ? <PlacePlate position={place.rank} of={place.of} /> : null}
      </View>
      <View>
        <Text accessibilityRole="header" numberOfLines={3} maxFontSizeMultiplier={1.1} style={{ color: t.text, fontFamily: t.display, fontSize: size, lineHeight: size + 2, includeFontPadding: false, textTransform: 'uppercase' }}>{name}</Text>
        <Pressable accessibilityRole="link" accessibilityLabel={`Open @${handle} on X`} onPress={() => Linking.openURL(`https://x.com/${handle}`)} style={{ minHeight: 48, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, color: t.text, fontFamily: t.body, fontSize: 16, textDecorationLine: 'underline' }}>{`@${handle}`}</Text>
          <ArrowUpRight size={16} color={t.text} />
        </Pressable>
      </View>
    </View>
  );
}

const ROAD = 44;
const SKEW = [{ skewX: '-12deg' }];
/** The total, when 500K lands, and one slanted block per 25K milestone with the car at the head of the blue. A tap opens the numbers and the graph behind it. */
function Road({ rows, total }: { rows: DayRow[]; total: number }) {
  const [open, setOpen] = useState(false);
  const last = rows[rows.length - 1];
  const pace = paceOver(rows, 7);
  const steps = milestones(rows, pace);
  const pct = Math.min((total / GOAL) * 100, 100);
  const goal = steps[steps.length - 1];
  const [when, day] = goal.reachedOn ? ['500K reached', goal.reachedOn] : goal.estimatedOn ? ['500K around', goal.estimatedOn] : ['Last logged', last.date];
  // Near the line there is no open road left for the car, so it stands on the blue instead.
  const ahead = pct <= 85;
  const reached = steps.filter(m => m.reachedOn);
  const latest = reached.at(-1);
  const next = steps.find(m => !m.reachedOn);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${fmt(total)} of 500,000 impressions, ${fmtPct(pct)} of the way. ${when} ${fmtDate(day)}. Show milestones and graph`} onPress={() => setOpen(true)} style={({ pressed }) => ({ gap: 14, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', columnGap: 20, rowGap: 8 }}>
          <View style={{ flexShrink: 1 }}><Num size={68}>{fmt(total)}</Num></View>
          <View style={{ paddingBottom: 10 }}>
            <Muted style={{ fontSize: 13 }}>{when}</Muted>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Text maxFontSizeMultiplier={1.2} style={[big, { fontSize: 32, textTransform: 'uppercase' }]}>{fmtDateShort(day)}</Text>
              <Muted style={{ fontSize: 13 }}>{day.slice(0, 4)}</Muted>
            </View>
          </View>
        </View>
        <View style={{ height: ROAD, marginHorizontal: 5, transform: SKEW }}>
          <View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
            {steps.map(m => {
              const fill = Math.min(Math.max((total - (m.target - MILESTONE_STEP)) / MILESTONE_STEP, 0), 1) * 100;
              return (
                <View key={m.target} style={{ flex: 1, overflow: 'hidden', backgroundColor: t.track }}>
                  {m.target === GOAL ? <Finish height={ROAD} /> : <View style={{ width: `${fill}%`, height: ROAD, backgroundColor: SUBJECT.distance }} />}
                </View>
              );
            })}
          </View>
          <View style={{ position: 'absolute', top: (ROAD - 32) / 2, left: `${Math.min(pct, 94.5)}%`, marginLeft: ahead ? 4 : -36, transform: [{ skewX: '12deg' }] }}>
            <CarIcon size={32} color={ahead ? t.text : t.bg} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
            <Num size={22}>{fmtPct(pct)}</Num>
            <Muted style={{ fontSize: 13 }}>of 500K</Muted>
          </View>
          <More />
        </View>
      </Pressable>
      {open ? (
        <Sheet title="Road to 500K" onClose={() => setOpen(false)}>
          {rows.length > 1 ? (
            <>
              <Trajectory rows={rows} eta={forecast(total, pace, last.date)} pace={pace} etaSlow={null} paceSlow={0} />
              <Rule />
            </>
          ) : null}
          <Stat label="7-day pace" value={`${fmtSigned(pace)} a day`} main />
          <Stat label="Milestones" value={`${reached.length}/${steps.length}`}>
            <View style={{ flexDirection: 'row', gap: 3, marginHorizontal: 2, transform: SKEW }}>
              {steps.map(m => <View key={m.target} style={{ flex: 1, height: 10, backgroundColor: m.reachedOn ? SUBJECT.distance : t.track }} />)}
            </View>
          </Stat>
          {latest ? <Stat label={`${fmtCompact(latest.target)} reached`} value={fmtSoon(latest.reachedOn!, last.date)} /> : null}
          {next ? <Stat label={`${fmtCompact(next.target)} next${next.estimatedOn ? ', around' : ''}`} value={next.estimatedOn ? fmtSoon(next.estimatedOn, last.date) : `${fmt(next.target - total)} to go`} /> : null}
          <Muted style={{ fontSize: 13 }}>Self-reported</Muted>
        </Sheet>
      ) : null}
    </>
  );
}

const half = { flexGrow: 1, padding: 14, gap: 8 } as const;
/** The title row of a small card. */
const Head = ({ title, more }: { title: string; more?: boolean }) => (
  <View style={{ minHeight: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
    <Muted lines={1}>{title}</Muted>
    {more ? <More /> : null}
  </View>
);

const SLOTS = 5;
/** A starting grid seen from above, the leader out in front on the right. `small` drops the place numbers. */
function Slots({ rank, of, small }: { rank: number; of: number; small?: boolean }) {
  const n = Math.min(of, SLOTS);
  // `n` places that include this creator, as close to the front as possible.
  const first = Math.min(Math.max(rank - Math.floor(n / 2), 1), Math.max(1, of - n + 1));
  const step = small ? 8 : 24;
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: small ? 4 : 6, paddingBottom: n > 1 ? step : 0 }}>
      {Array.from({ length: n }, (_, i) => first + n - 1 - i).map(p => {
        const on = p === rank;
        return (
          // Two staggered files, as on a real grid: even places stand a row back.
          <View key={p} style={{ flex: 1, gap: 6, transform: [{ translateY: p % 2 ? 0 : step }] }}>
            <View style={{ height: small ? 24 : 60, alignItems: 'center', justifyContent: 'center', borderWidth: small ? 1 : 2, borderLeftWidth: 0, borderColor: on ? SUBJECT.rank : t.line, backgroundColor: on ? SUBJECT.rank : t.bg }}>
              <CarIcon size={small ? 18 : 38} color={on ? t.bg : 'rgba(255,255,255,0.45)'} />
            </View>
            {small ? null : <Text allowFontScaling={false} style={[big, { fontSize: 18, textAlign: 'right', color: on ? t.text : t.muted }]}>{`P${p}`}</Text>}
          </View>
        );
      })}
    </View>
  );
}

/** How far to the next place. The whole grid and both rivals open on a tap. */
function Grid({ place, finished, lastLogged }: { place: Place | null; finished: boolean; lastLogged: string }) {
  const [open, setOpen] = useState(false);
  if (finished || !place) {
    const Icon = finished ? FinishIcon : StoppedIcon;
    return (
      <View accessible accessibilityLabel={finished ? 'Race finished' : `Off track. Last log ${fmtDate(lastLogged)}`} style={{ flexGrow: 1 }}>
        <Card style={half}>
          <Head title="Race" />
          <Num size={34}>{finished ? 'FINISHED' : 'OFF TRACK'}</Num>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon size={28} />
            {finished ? null : <Muted lines={1} style={{ fontSize: 13 }}>{`Last log ${fmtDateShort(lastLogged)}`}</Muted>}
          </View>
        </Card>
      </View>
    );
  }
  const { rank, of, ahead, behind } = place;
  const near = ahead ?? behind;
  const says = `On the grid: place ${rank} of ${of}${!near ? '' : ahead ? `, ${fmt(near.gap)} to place ${rank - 1}` : `, leads by ${fmt(near.gap)}`}`;
  const widest = Math.max(1, ahead?.gap ?? 0, behind?.gap ?? 0);
  return (
    <>
      <TapCard label={`${says}. Show the grid`} onPress={() => setOpen(true)} style={half}>
        <Head title={!near ? 'On the grid' : ahead ? `To P${rank - 1}` : 'Leads by'} more />
        <Num size={34}>{near ? fmtCompact(near.gap) : `P${rank}`}</Num>
        <Slots small rank={rank} of={of} />
      </TapCard>
      {open ? (
        <Sheet title="On the grid" onClose={() => setOpen(false)}>
          <View accessible accessibilityLabel={says}><Slots rank={rank} of={of} /></View>
          <Rule />
          <Stat label="Place" value={`${rank} of ${of}`} main />
          {ahead ? <Stat label={`To P${rank - 1}, @${ahead.handle}`} value={fmt(ahead.gap)}><Track finish={false} pct={(ahead.gap / widest) * 100} color={SUBJECT.rank} /></Stat> : null}
          {behind ? <Stat label={`Ahead of P${rank + 1}, @${behind.handle}`} value={fmt(behind.gap)}><Track finish={false} pct={(behind.gap / widest) * 100} color={SUBJECT.rank} /></Stat> : null}
        </Sheet>
      ) : null}
    </>
  );
}

/** The last `n` days as slanted blocks: orange = logged, today ringed while it is open. */
function Days({ done, today, n, height }: { done: Set<string>; today: string; n: number; height: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3, marginHorizontal: 3, transform: SKEW }}>
      {Array.from({ length: n }, (_, i) => addDays(today, i - n + 1)).map(d => <View key={d} style={{ flex: 1, height, backgroundColor: done.has(d) ? SUBJECT.days : t.track, borderWidth: d === today && !done.has(d) ? 1 : 0, borderColor: SUBJECT.days }} />)}
    </View>
  );
}

/** The streak. A tap adds the last four weeks, every log and the best day on its purple plate. */
function Form({ rows, today }: { rows: DayRow[]; today: string }) {
  const [open, setOpen] = useState(false);
  const best = rows.reduce<{ gain: number; date: string } | null>((b, r) => ((r.delta ?? 0) > (b?.gain ?? 0) ? { gain: r.delta!, date: r.date } : b), null);
  const days = streak(rows, today);
  const done = new Set(rows.map(r => r.date));
  const logged = (n: number) => rows.filter(r => r.date > addDays(today, -n) && r.date <= today).length;
  // Someone ahead of this phone's clock may have logged tomorrow already.
  const since = Math.max(rows.length, daysBetween(rows[0].date, today) + 1);
  return (
    <>
      <TapCard label={`${days}-day streak. Logged ${logged(7)} of the last 7 days. Show days logged and best day`} onPress={() => setOpen(true)} style={half}>
        <Head title="Streak" more />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Num size={34}>{`${fmt(days)}d`}</Num>
          {days ? <Flame size={22} color={SUBJECT.days} /> : null}
        </View>
        <View style={{ height: 32, justifyContent: 'center' }}><Days done={done} today={today} n={7} height={24} /></View>
      </TapCard>
      {open ? (
        <Sheet title="Streak and best day" onClose={() => setOpen(false)}>
          <Stat label="Streak" value={`${fmt(days)}d`} main />
          <Stat label="Last 28 days" value={`${logged(28)}/28`}><Days done={done} today={today} n={28} height={16} /></Stat>
          <Stat label={`Logged since ${fmtDateShort(rows[0].date)}`} value={`${fmt(rows.length)}/${fmt(since)}`}><Blocks pct={(rows.length / since) * 100} color={SUBJECT.days} /></Stat>
          {/* One log has no gain yet, so there is no best day to show. */}
          {best ? (
            <>
              <Rule />
              <View accessible accessibilityLabel={`Best day: ${fmtSigned(best.gain)} on ${fmtDate(best.date)}`} style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <Muted>Best day</Muted>
                  <Muted>{fmtDateShort(best.date)}</Muted>
                </View>
                <View style={{ height: 58, marginHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: LAP.best, transform: SKEW }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, transform: [{ skewX: '12deg' }] }}>
                    <Crown size={22} color={t.bg} strokeWidth={2.5} />
                    <Text allowFontScaling={false} style={[big, { color: t.bg, fontSize: 40 }]}>{fmtSigned(best.gain)}</Text>
                  </View>
                </View>
              </View>
            </>
          ) : null}
        </Sheet>
      ) : null}
    </>
  );
}

/** One quiet line at the foot of the page. */
function Report({ id, handle, name }: { id: string; handle: string; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={({ pressed }) => ({ minHeight: 48, alignSelf: 'center', paddingHorizontal: 16, justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
        <Text style={{ color: t.muted, fontFamily: t.body, fontSize: 14, textDecorationLine: 'underline' }}>Report creator</Text>
      </Pressable>
      {open ? <ReportSheet title={`Report @${handle}`} line="We review the name and photo." facts={[{ Icon: UserRound, label: 'Name' }, { Icon: Image, label: 'Photo' }, { Icon: Eye, label: 'We review' }]} kind="creator" detail={`@${handle} · ${name}`} id={id} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
