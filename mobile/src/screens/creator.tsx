import React, { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtPct, fmtSigned } from '../../../src/lib/format';
import { GOAL, MILESTONE_STEP, addDays, forecast, milestones, paceOver, streak, type DayRow } from '../../../src/lib/progress';
import { DailyGains } from '../daily-gains';
import { OFFLINE, localToday, must, report, useLoad } from '../data';
import { ArrowUpRight, Crown, Flag, Flame } from '../icons';
import { CarIcon, Finish, FinishIcon, StoppedIcon } from '../race-icons';
import { supabase } from '../supabase';
import { LAP, SUBJECT, race as t } from '../theme';
import { Btn, Card, Cols, H, Muted, Notice, Num, Rule, Screen, type Note } from '../ui';
import { Trajectory } from './analytics';
import { PlacePlate, SlantPhoto, nameSize } from './profile';
import { Offline, loadBoard, loadRows } from './x';

export type CreatorParams = { id: string; handle: string; name: string; photo: string | null };
type Place = { rank: number; of: number; toNext: number | null; lead: number | null };

const big = { color: t.text, fontFamily: t.num, includeFontPadding: false } as const;

/** Another creator's public page, the same one the website shows at /u/handle. */
export function CreatorScreen() {
  const seen = useRoute<any>().params as CreatorParams;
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
      toNext: at ? board[at - 1].total - board[at].total : null,
      lead: board[at + 1] ? board[at].total - board[at + 1].total : null,
    };
    return { profile: profile as { handle: string; display_name: string; avatar_url: string | null } | null, rows, place };
  });

  if (data && !data.profile) {
    return (
      <Screen onRefresh={reload}>
        <Card>
          <H>{`@${seen.handle} isn't public`}</H>
          <Muted>This creator made their profile private or deleted it.</Muted>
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
  const pace = paceOver(rows, 7);
  const eta = last ? forecast(last.total, pace, last.date) : null;
  return (
    <Screen onRefresh={reload} gap={24}>
      {data ? <Offline stale={stale} /> : null}
      <Intro name={name} handle={handle} photo={photo} place={data?.place ?? null} />
      {!data ? (
        stale ? (
          <>
            <Muted>{OFFLINE}</Muted>
            <Btn label="Try again" onPress={reload} />
          </>
        ) : <ActivityIndicator color={t.accent} style={{ marginTop: 60 }} />
      ) : !last ? (
        <Card><Muted>{`@${handle} hasn't logged any impressions yet.`}</Muted></Card>
      ) : (
        <>
          <Road rows={rows} total={last.total} pace={pace} />
          <Cols>
            <Grid place={data.place} finished={last.total >= GOAL} lastLogged={last.date} />
            <Form rows={rows} today={today} />
          </Cols>
          {rows.length > 1 ? (
            <Cols>
              <Card style={{ gap: 18 }}>
                <H>Total impressions</H>
                <Trajectory rows={rows} eta={eta} pace={pace} etaSlow={null} paceSlow={0} />
              </Card>
              <Card style={{ gap: 18 }}>
                <H>Daily gains</H>
                <DailyGains rows={rows} today={today} />
              </Card>
            </Cols>
          ) : null}
          <Muted style={{ fontSize: 13, textAlign: 'center' }}>Totals are self-reported from X analytics.</Muted>
        </>
      )}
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
/** The total, when 500K lands, and one slanted block per 25K milestone with the car at the head of the blue. */
function Road({ rows, total, pace }: { rows: DayRow[]; total: number; pace: number }) {
  const steps = milestones(rows, pace);
  const pct = Math.min((total / GOAL) * 100, 100);
  const reached = steps.filter(m => m.reachedOn).length;
  const next = steps.find(m => !m.reachedOn);
  const goal = steps[steps.length - 1];
  const [when, day] = goal.reachedOn ? ['500K reached', goal.reachedOn] : goal.estimatedOn ? ['500K around', goal.estimatedOn] : ['Last logged', rows[rows.length - 1].date];
  // Near the line there is no open road left for the car, so it stands on the blue instead.
  const ahead = pct <= 85;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', columnGap: 20, rowGap: 8 }}>
        <View accessible accessibilityLabel={`${fmt(total)} of 500,000 impressions`} style={{ flexShrink: 1 }}>
          <Num size={68}>{fmt(total)}</Num>
        </View>
        <View accessible accessibilityLabel={`${when} ${fmtDate(day)}`} style={{ paddingBottom: 10 }}>
          <Muted style={{ fontSize: 13 }}>{when}</Muted>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text maxFontSizeMultiplier={1.2} style={[big, { fontSize: 32, textTransform: 'uppercase' }]}>{fmtDateShort(day)}</Text>
            <Muted style={{ fontSize: 13 }}>{day.slice(0, 4)}</Muted>
          </View>
        </View>
      </View>
      <View accessible accessibilityLabel={`${fmtPct(pct)} of the way. ${reached} of ${steps.length} milestones reached${next ? `, next ${fmtCompact(next.target)}${next.estimatedOn ? ` around ${fmtDate(next.estimatedOn)}` : ''}` : ''}`} style={{ gap: 10 }}>
        <View style={{ height: ROAD, marginHorizontal: 5, transform: [{ skewX: '-12deg' }] }}>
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
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
            <Num size={22}>{fmtPct(pct)}</Num>
            <Muted style={{ fontSize: 13 }}>of 500K</Muted>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
            <Num size={22}>{reached}</Num>
            <Muted style={{ fontSize: 13 }}>{`/${steps.length} milestones`}</Muted>
          </View>
          {next ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Flag size={14} color={t.muted} />
              <Num size={22}>{fmtCompact(next.target)}</Num>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const SLOTS = 5;
/** Their place on the board as a starting grid seen from above, the leader out in front on the right. */
function Grid({ place, finished, lastLogged }: { place: Place | null; finished: boolean; lastLogged: string }) {
  if (finished || !place) {
    const Icon = finished ? FinishIcon : StoppedIcon;
    return (
      <Card style={{ gap: 16 }}>
        <H>{finished ? 'Race' : 'On the grid'}</H>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Icon size={52} />
          <Text maxFontSizeMultiplier={1.2} style={[big, { flexShrink: 1, fontSize: 44, textTransform: 'uppercase' }]}>{finished ? 'Finished' : 'Off track'}</Text>
        </View>
        {finished ? null : <Muted style={{ fontSize: 13 }}>{`Last log ${fmtDate(lastLogged)}`}</Muted>}
      </Card>
    );
  }
  const { rank, of, toNext, lead } = place;
  const n = Math.min(of, SLOTS);
  // `n` places that include this creator, as close to the front as possible.
  const first = Math.min(Math.max(rank - Math.floor(n / 2), 1), Math.max(1, of - n + 1));
  const gap = toNext ?? lead;
  return (
    <Card style={{ gap: 16 }}>
      <View accessible accessibilityLabel={`On the grid: place ${rank} of ${of}${gap === null ? '' : toNext === null ? `, leads by ${fmt(gap)}` : `, ${fmt(gap)} to place ${rank - 1}`}`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
        <H>On the grid</H>
        {gap === null ? null : (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            {toNext === null ? <Muted style={{ fontSize: 13 }}>leads by</Muted> : null}
            <Num size={24}>{`+${fmtCompact(gap)}`}</Num>
            {toNext === null ? null : <Muted style={{ fontSize: 13 }}>{`to P${rank - 1}`}</Muted>}
          </View>
        )}
      </View>
      <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 6, paddingBottom: n > 1 ? 24 : 0 }}>
        {Array.from({ length: n }, (_, i) => first + n - 1 - i).map(p => {
          const on = p === rank;
          return (
            // Two staggered files, as on a real grid: even places stand a row back.
            <View key={p} style={{ flex: 1, gap: 6, transform: [{ translateY: p % 2 ? 0 : 24 }] }}>
              <View style={{ height: 60, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderLeftWidth: 0, borderColor: on ? SUBJECT.rank : t.line, backgroundColor: on ? SUBJECT.rank : t.bg }}>
                <CarIcon size={38} color={on ? t.bg : 'rgba(255,255,255,0.45)'} />
              </View>
              <Text allowFontScaling={false} style={[big, { fontSize: 18, textAlign: 'right', color: on ? t.text : t.muted }]}>{`P${p}`}</Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const DAYS = 14;
/** Best day on a purple plate, and the streak over the last two weeks of logs. */
function Form({ rows, today }: { rows: DayRow[]; today: string }) {
  const best = rows.reduce<{ gain: number; date: string } | null>((b, r) => ((r.delta ?? 0) > (b?.gain ?? 0) ? { gain: r.delta!, date: r.date } : b), null);
  const days = streak(rows, today);
  const done = new Set(rows.map(r => r.date));
  const recent = Array.from({ length: DAYS }, (_, i) => addDays(today, i - DAYS + 1));
  return (
    <Card style={{ gap: 16 }}>
      {/* One log has no gain yet, so there is no best day to show. */}
      {best ? (
        <>
          <View accessible accessibilityLabel={`Best day: ${fmtSigned(best.gain)} on ${fmtDate(best.date)}`} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Muted>Best day</Muted>
              <Muted>{fmtDateShort(best.date)}</Muted>
            </View>
            <View style={{ height: 58, marginHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: LAP.best, transform: [{ skewX: '-12deg' }] }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, transform: [{ skewX: '12deg' }] }}>
                <Crown size={22} color={t.bg} strokeWidth={2.5} />
                <Text allowFontScaling={false} style={[big, { color: t.bg, fontSize: 40 }]}>{fmtSigned(best.gain)}</Text>
              </View>
            </View>
          </View>
          <Rule />
        </>
      ) : null}
      <View accessible accessibilityLabel={`${days}-day streak. Logged ${recent.filter(d => done.has(d)).length} of the last ${DAYS} days`} style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Muted>Streak</Muted>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {days ? <Flame size={20} color={SUBJECT.days} /> : null}
            <Num size={34}>{`${fmt(days)}d`}</Num>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 4, marginHorizontal: 3, transform: [{ skewX: '-12deg' }] }}>
          {recent.map(d => <View key={d} style={{ flex: 1, height: 20, backgroundColor: done.has(d) ? SUBJECT.days : t.track, borderWidth: d === today && !done.has(d) ? 1 : 0, borderColor: SUBJECT.days }} />)}
        </View>
      </View>
    </Card>
  );
}

function Report({ id, handle, name }: { id: string; handle: string; name: string }) {
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const problem = await report('creator', `@${handle} · ${name}`, id);
    setNote(problem ? { text: problem } : { ok: true, text: `Reported. We'll review @${handle}.` });
    setBusy(false);
  }
  return (
    <View style={{ gap: 12 }}>
      <Btn kind="outline" label="Report creator" busy={busy} disabled={Boolean(note?.ok)} onPress={() => Alert.alert(`Report @${handle}?`, 'We review the name and photo.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Report', onPress: send }])} />
      <Notice note={note} />
    </View>
  );
}
