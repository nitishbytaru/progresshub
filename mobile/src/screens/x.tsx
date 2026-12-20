import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Linking, Share, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Flag } from '../icons';
import { saveEntryFor } from '../../../src/lib/entries';
import { fmt, fmtAgo, fmtCompact, fmtDate, fmtDateShort, fmtPct, fmtSigned } from '../../../src/lib/format';
import { GOAL, MAX_TARGET_YEARS, addDays, daysBetween, forecast, isActive, laps, milestones, nearestRacers, paceOver, pickTarget, streak, withDeltas, type DayRow, type Entry } from '../../../src/lib/progress';
import { buildRichCard } from '../../../src/lib/rich-card';
import { SHARE_KINDS, buildShareCard, reachedMilestones, type ShareCard as ShareCardData, type ShareData } from '../../../src/lib/share-cards';
import { DELETE_CONFIRM_WORD, parseImpressions, validateDisplayName, validateHandle } from '../../../src/lib/validation';
import { MonthPicker } from '../calendar';
import { Circuit } from '../circuit';
import { DailyGains } from '../daily-gains';
import { linkTelegram } from '../api';
import { useUid } from '../auth';
import { OFFLINE, localToday, must, report, signOut, useLoad } from '../data';
import { API_URL } from '../env';
import { ShareCard } from '../share-card';
import { supabase } from '../supabase';
import { DANGER, LAP, PODIUM, useTheme } from '../theme';
import { Bar, Btn, COLUMN, Card, DayPicker, Field, H, IconBtn, LAP_NAMES, LapKey, LineChart, Muted, Notice, Num, Pick, Rule, Screen, Stat, Txt, usePull, type Note } from '../ui';

async function loadRows(uid: string): Promise<DayRow[]> {
  const data = must(await supabase.from('progress_entries').select('entry_date, total').eq('user_id', uid).order('entry_date'));
  return withDeltas((data ?? []).map((r): Entry => ({ date: r.entry_date, total: Number(r.total) })));
}

const lapColor = (lap: ReturnType<typeof laps>, day: string, none: string) => {
  const l = lap.get(day);
  return l ? LAP[l] : none;
};

const Offline = ({ stale }: { stale: boolean }) => (stale ? <Notice note={{ text: 'Offline. Showing the last loaded numbers.' }} /> : null);

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const uid = useUid();
  const [form, setForm] = useState({ handle: '', name: '', total: '' });
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const h = validateHandle(form.handle);
    const n = validateDisplayName(form.name);
    const total = parseImpressions(form.total);
    const problem = h.error ?? n.error ?? total.error ?? (total.value === null ? 'Enter your total impressions from X analytics.' : null);
    if (problem || total.value === null) return setNote({ text: problem ?? '' });
    setBusy(true);
    setNote(null);
    const { error } = await supabase.from('profiles').update({ handle: h.handle, display_name: n.name }).eq('id', uid);
    if (error) {
      setBusy(false);
      return setNote({ text: error.code === '23505' ? `@${h.handle} is already on progresshub. Is that you? Sign in with that account instead.` : OFFLINE });
    }
    const today = localToday();
    const saved = await saveEntryFor(supabase, uid, today, total.value, addDays(today, 1));
    if (!saved.ok) {
      setBusy(false);
      return setNote({ text: saved.error });
    }
    // The website reads the handle from the login token to know onboarding is done.
    await supabase.auth.updateUser({ data: { handle: h.handle } });
    setBusy(false);
    onDone();
  }

  return (
    <Screen>
      <H style={{ fontSize: 28, lineHeight: 34 }}>Join the race</H>
      <Muted>Your handle, name and totals are public on the leaderboard. You can hide them later in Profile.</Muted>
      <Field label="X handle" value={form.handle} onChangeText={handle => setForm({ ...form, handle })} placeholder="@handle" autoCorrect={false} />
      <Field label="Display name" value={form.name} onChangeText={name => setForm({ ...form, name })} autoCapitalize="words" maxLength={50} />
      <Field label="Total impressions, from X analytics" value={form.total} onChangeText={total => setForm({ ...form, total })} placeholder="26800" keyboardType="number-pad" />
      <Notice note={note} />
      <Btn label="Start the race" onPress={save} busy={busy} />
    </Screen>
  );
}

export function ProgressScreen() {
  const t = useTheme();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('rows', loadRows);
  const rows = data ?? [];
  const [day, setDay] = useState(today);
  const [total, setTotal] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const latest = rows.at(-1);
  const lap = useMemo(() => laps(data ?? []), [data]);
  const { fontScale } = useWindowDimensions();
  const big = fontScale > 1.3;
  const best = Math.max(1, ...rows.slice(-10).map(r => r.delta ?? 0));
  const logged = useMemo(() => new Set((data ?? []).map(r => r.date)), [data]);
  const current = rows.find(r => r.date === day);

  async function save() {
    const parsed = parseImpressions(total);
    if (parsed.error || parsed.value === null) return setNote({ text: parsed.error ?? 'Enter your total impressions from X analytics.' });
    setBusy(true);
    const saved = await saveEntryFor(supabase, uid, day, parsed.value, today);
    setBusy(false);
    if (!saved.ok) return setNote({ text: `Not saved. ${saved.error}` });
    setNote({ ok: true, text: `Saved ${fmt(parsed.value)} for ${day === today ? 'today' : fmtDateShort(day)}.` });
    setTotal('');
    reload();
  }

  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <View style={{ gap: 4 }}>
        <Circuit pct={((latest?.total ?? 0) / GOAL) * 100} height={160} />
        <Num size={80}>{latest ? fmt(latest.total) : data ? '0' : '—'}</Num>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, justifyContent: 'space-between' }}>
          <Muted>{fmtPct(((latest?.total ?? 0) / GOAL) * 100)} of 500K</Muted>
          <Muted>{latest ? `Logged ${fmtAgo(latest.date, today)}` : 'No logs yet'}</Muted>
        </View>
      </View>
      <Card>
        <H>Log your total</H>
        <DayPicker today={today} day={day} onPick={d => { setDay(d); setNote(null); }} logged={logged} laps={lap} />
        <Field label={`Total impressions ${day === today ? 'today' : `on ${fmtDateShort(day)}`}`} value={total} onChangeText={setTotal} placeholder={current ? `Saved: ${fmt(current.total)}` : 'From X analytics'} keyboardType="number-pad" returnKeyType="done" onSubmitEditing={save} style={{ fontFamily: t.num, fontSize: 30, minHeight: 64 }} />
        <Notice note={note} />
        <Btn label={current ? 'Update log' : 'Save log'} onPress={save} busy={busy} />
      </Card>
      {rows.length ? (
        <Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
            <H>Recent logs</H>
            <LapKey />
          </View>
          {rows.slice(-10).reverse().map((r, i) => (
            <View key={r.date} style={{ gap: 12 }}>
              {i ? <Rule /> : null}
              <View accessible accessibilityLabel={[fmtDateShort(r.date), r.delta === null ? '' : `${fmtSigned(r.delta)} a day`, lap.has(r.date) ? LAP_NAMES[lap.get(r.date)!] : '', `total ${fmt(r.total)}`].filter(Boolean).join(', ')} style={{ flexDirection: 'row', flexWrap: big ? 'wrap' : 'nowrap', columnGap: 12, alignItems: 'center' }}>
                <Muted style={{ width: 52 * fontScale }}>{fmtDateShort(r.date)}</Muted>
                {/* Large system text: the bar goes and the total takes its own line. */}
                <View style={{ flex: 1 }}>
                  {r.delta === null || big ? null : <View style={{ height: 10, borderRadius: 2, width: `${Math.max(2, (Math.max(0, r.delta) / best) * 100)}%`, backgroundColor: lapColor(lap, r.date, t.muted) }} />}
                </View>
                <View style={{ width: 62 * fontScale, alignItems: 'flex-end' }}>{r.delta === null ? null : <Num size={20} color={lapColor(lap, r.date, t.muted)}>{fmtSigned(r.delta)}</Num>}</View>
                <View style={{ width: big ? '100%' : 66 * fontScale, alignItems: 'flex-end' }}><Num size={20}>{fmt(r.total)}</Num></View>
              </View>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

export function AnalyticsScreen() {
  const today = localToday();
  const { data, stale, reload } = useLoad('rows', loadRows);
  const [span, setSpan] = useState<'7' | '28'>('7');
  const rows = data ?? [];
  const last = rows.at(-1);
  if (!last || rows.length < 2) {
    return (
      <Screen onRefresh={reload}>
        <Offline stale={stale} />
        <Card>
          <H>{!data ? 'Loading your logs' : last ? 'One more day unlocks your forecast' : 'Nothing to analyse yet'}</H>
          <Muted>Your pace needs two days of logs.</Muted>
        </Card>
      </Screen>
    );
  }
  const pace = paceOver(rows, Number(span));
  const eta = forecast(last.total, pace, last.date);
  const x = (d: string) => daysBetween(rows[0].date, d);
  const points = rows.map(r => ({ x: x(r.date), y: r.total }));
  // The dashed line runs a fixed way ahead so a far-off date doesn't flatten the real line.
  const ahead = Math.min(eta?.daysLeft ?? 0, Math.max(14, x(last.date)));
  const next = milestones(rows, pace).find(m => !m.reachedOn);
  const logged30 = rows.filter(r => daysBetween(r.date, today) < 30).length;

  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <Card>
        <View>
          <Muted>{last.total >= GOAL ? 'Finished' : "You'll reach 500K"}</Muted>
          <Num size={48}>{eta ? fmtDate(eta.etaDate) : '—'}</Num>
          <Muted>{eta ? `An estimate. ${fmt(eta.daysLeft)} days at ${fmtSigned(pace)} a day.` : 'Your total has to grow for a date to show.'}</Muted>
        </View>
        <Pick label="Pace window" options={[{ value: '7', label: '7-day pace' }, { value: '28', label: '28-day pace' }]} isOn={v => v === span} onPick={setSpan} />
        <LineChart label={`Total impressions from ${fmt(rows[0].total)} to ${fmt(last.total)}, with your projected pace dashed.`} points={points} dashed={ahead ? [points.at(-1)!, { x: x(last.date) + ahead, y: Math.min(GOAL, last.total + pace * ahead) }] : []} />
      </Card>
      <Card>
        <Stat label="Streak" value={`${streak(rows, today)} d`} strong />
        <Rule />
        <Stat label="Logged, last 30 days" value={`${logged30}/30`} pct={(logged30 / 30) * 100} />
        <Rule />
        <Stat label="Left to 500K" value={fmt(Math.max(0, GOAL - last.total))} pct={(last.total / GOAL) * 100} />
        {next ? (
          <>
            <Rule />
            <Stat label={`Next: ${fmtCompact(next.target)}`} value={next.estimatedOn ? fmtDateShort(next.estimatedOn) : '—'} />
          </>
        ) : null}
      </Card>
      <Card>
        <H>Daily gains</H>
        <DailyGains rows={rows} today={today} />
      </Card>
    </Screen>
  );
}

type Racer = { user_id: string; handle: string; display_name: string; total: number; pace7: number; streak: number; last_logged_on: string };
const SORTS = { total: 'Closest', pace7: 'Fastest', streak: 'Streak' } as const;
const HIDDEN_KEY = 'hidden-creators';

export function LeaderboardScreen() {
  const t = useTheme();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('board', async () => {
    const rows = must(await supabase.from('leaderboard').select('user_id, handle, display_name, total, pace7, streak, last_logged_on').order('total', { ascending: false }).limit(500));
    return (rows ?? []).map((r): Racer => ({ ...r, total: Number(r.total), pace7: Number(r.pace7), streak: Number(r.streak ?? 0) }) as Racer);
  });
  const pull = usePull(reload);
  const { left, right } = useSafeAreaInsets();
  const [sort, setSort] = useState<keyof typeof SORTS>('total');
  const [query, setQuery] = useState('');
  // shortcut: hidden creators are remembered on this phone only, move to a table if people ask for it everywhere.
  const [hidden, setHidden] = useState<string[]>([]);
  const [note, setNote] = useState<Note>(null);
  useEffect(() => {
    AsyncStorage.getItem(HIDDEN_KEY).then(v => setHidden(v ? JSON.parse(v) : [])).catch(() => undefined);
  }, []);

  function hide(ids: string[]) {
    setHidden(ids);
    AsyncStorage.setItem(HIDDEN_KEY, JSON.stringify(ids)).catch(() => undefined);
  }

  const racing = (data ?? []).filter(r => r.total < GOAL && isActive(r.last_logged_on, today)).sort((a, b) => b[sort] - a[sort]).map((r, i) => ({ ...r, rank: i + 1 }));
  const finished = (data ?? []).filter(r => r.total >= GOAL && !hidden.includes(r.user_id));
  const q = query.trim().toLowerCase().replace(/^@/, '');
  const shown = racing.filter(r => !hidden.includes(r.user_id) && (!q || r.handle.toLowerCase().includes(q) || r.display_name.toLowerCase().includes(q)));
  const me = racing.find(r => r.user_id === uid);

  function flag(r: Racer) {
    Alert.alert(`@${r.handle}`, 'Report an offensive name, or hide this creator from your leaderboard.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Hide', onPress: () => { hide([...hidden, r.user_id]); setNote({ ok: true, text: `@${r.handle} is hidden on this phone.` }); } },
      { text: 'Report', onPress: async () => { const problem = await report('creator', `@${r.handle} · ${r.display_name}`, r.user_id); Alert.alert(problem ? 'Not reported' : 'Reported', problem ?? `We'll review @${r.handle}.`); } },
    ]);
  }

  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 16, paddingLeft: 16 + left, paddingRight: 16 + right, paddingBottom: 40, gap: 10, width: '100%', maxWidth: COLUMN + left + right, alignSelf: 'center' }}
      data={shown}
      keyExtractor={r => r.user_id}
      keyboardShouldPersistTaps="handled"
      {...pull}
      ListHeaderComponent={
        <View style={{ gap: 12, paddingBottom: 6 }}>
          <Offline stale={stale} />
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <Num size={72}>{me ? `#${me.rank}` : '—'}</Num>
            <Muted>{me ? `of ${racing.length} racing` : data ? 'Log a day to join the race' : 'Loading the race'}</Muted>
          </View>
          <Pick label="Rank by" options={(Object.keys(SORTS) as (keyof typeof SORTS)[]).map(value => ({ value, label: SORTS[value] }))} isOn={v => v === sort} onPick={setSort} />
          <TextInput accessibilityLabel="Search creators" value={query} onChangeText={setQuery} placeholder="Search @handle or name" placeholderTextColor={t.muted} selectionColor={t.accent} autoCapitalize="none" autoCorrect={false} style={{ minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: t.radius, paddingHorizontal: 14, color: t.text, fontFamily: t.body, fontSize: 15 }} />
          <Notice note={note} />
        </View>
      }
      ListEmptyComponent={data ? <Muted>{q ? 'No creator matches that search.' : 'No one has logged in the last 3 days.'}</Muted> : undefined}
      ListFooterComponent={
        <View style={{ gap: 12, paddingTop: 6 }}>
          {finished.length ? (
            <Card>
              <H>Finished at 500K</H>
              {finished.map(r => <Txt key={r.user_id}>{`${r.display_name || r.handle}  @${r.handle}`}</Txt>)}
            </Card>
          ) : null}
          {hidden.length ? <Btn kind="outline" label={`Show ${hidden.length} hidden`} onPress={() => hide([])} /> : null}
        </View>
      }
      renderItem={({ item: r }) => {
        const you = r.user_id === uid;
        const medal = PODIUM[r.rank - 1];
        return (
          <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderWidth: 1, borderRadius: t.radius + 4, borderColor: you ? t.accent : t.line, backgroundColor: you ? t.soft : medal ? `${medal}1a` : 'transparent' }}>
            <View style={{ width: 34, height: 34, borderRadius: t.radius, alignItems: 'center', justifyContent: 'center', backgroundColor: medal ?? t.track }}>
              <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: t.num, fontSize: 20, color: medal ? t.bg : t.text }}>{r.rank}</Text>
            </View>
            <View style={{ flex: 1, gap: 8 }}>
              <View accessible>
                <Txt lines={1} style={{ fontFamily: t.bold }}>{`${r.display_name || r.handle}${you ? ' (you)' : ''}`}</Txt>
                <Muted lines={1}>{`@${r.handle}`}</Muted>
              </View>
              <Bar pct={(r.total / GOAL) * 100} color={you ? t.accent : t.muted} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 8 }}>
                <Num size={22}>{fmt(r.total)}</Num>
                <Muted style={{ fontSize: 13 }}>{`${fmtSigned(r.pace7)}/day   ${r.streak} d streak`}</Muted>
              </View>
            </View>
            {you ? null : <IconBtn label={`Report or hide @${r.handle}`} onPress={() => flag(r)}><Flag size={18} color={t.muted} /></IconBtn>}
          </View>
        );
      }}
    />
  );
}

const loadProfile = async (uid: string) => must(await supabase.from('profiles').select('handle, display_name, avatar_url, is_public').eq('id', uid).single()) as { handle: string | null; display_name: string; avatar_url: string | null; is_public: boolean };

type Racing = { user_id: string; handle: string; avatar_url: string | null; total: number };
/** Creators still racing, closest to 500K first. Same rule as the Ranks tab. */
const loadBoard = async (today: string): Promise<Racing[]> =>
  (must(await supabase.from('leaderboard').select('user_id, handle, avatar_url, total, last_logged_on').order('total', { ascending: false }).limit(500)) ?? [])
    .map(r => ({ ...r, total: Number(r.total) }))
    .filter(r => r.total < GOAL && isActive(r.last_logged_on, today));

export function ShareScreen() {
  const navigation = useNavigation<any>();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('share', async id => {
    const [profile, rows, board] = await Promise.all([loadProfile(id), loadRows(id), loadBoard(today)]);
    return { profile, rows, board };
  });
  // `cache:` keys are forgotten on sign-out, so the next account never sees this one's date.
  const targetKey = `cache:${uid}:target`;
  const [saved, setSaved] = useState<string>();
  const [milestone, setMilestone] = useState<number>();
  useEffect(() => {
    AsyncStorage.getItem(targetKey).then(v => setSaved(v ?? undefined)).catch(() => undefined);
  }, [targetKey]);

  const last = data?.rows.at(-1);
  const handle = data?.profile.handle;
  if (!data || !last || !handle || !data.profile.is_public) {
    return (
      <Screen onRefresh={reload}>
        <Offline stale={stale} />
        <Card>
          <H>{!data ? 'Loading your cards' : last ? 'Your profile is private' : 'Log a day first'}</H>
          <Muted>{!data ? 'One moment.' : last ? 'Cards link to your public page, so sharing needs a public profile.' : 'Your cards are made from your latest total.'}</Muted>
          {data && last ? <Btn kind="outline" label="Open Profile" onPress={() => navigation.navigate('Profile')} /> : null}
        </Card>
      </Screen>
    );
  }

  const { rows, board, profile } = data;
  const place = board.findIndex(r => r.user_id === uid);
  const share: ShareData = {
    handle,
    rows,
    latest: last,
    streak: streak(rows, today),
    rank: place < 0 ? null : { rank: place + 1, of: board.length },
    eta: forecast(last.total, paceOver(rows, 7), last.date),
    today,
    avatarUrl: profile.avatar_url,
    racers: nearestRacers(board, uid).map(r => ({ handle: r.handle, avatarUrl: r.avatar_url })),
    racing: board.length,
  };
  const target = pickTarget(saved, last.date, today);
  const passed = reachedMilestones(rows);
  const pickDate = (day: string) => {
    setSaved(day);
    AsyncStorage.setItem(targetKey, day).catch(() => undefined);
  };

  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      {SHARE_KINDS.map(kind => {
        const card = buildShareCard(kind, share, { target, milestone });
        return (
          <ShareTile key={kind} card={card} data={share}>
            {kind === 'target' && card.available ? <TargetDate value={target} min={addDays(today > last.date ? today : last.date, 1)} max={addDays(last.date, MAX_TARGET_YEARS * 365)} onPick={pickDate} /> : null}
            {kind === 'milestone' && passed.length > 1 ? (
              <Pick label="Milestone to share" options={[...passed].reverse().map(m => ({ value: String(m.target), label: fmtCompact(m.target) }))} isOn={v => Number(v) === (milestone ?? passed[passed.length - 1].target)} onPick={v => setMilestone(Number(v))} />
            ) : null}
          </ShareTile>
        );
      })}
    </Screen>
  );
}

function TargetDate({ value, min, max, onPick }: { value: string; min: string; max: string; onPick: (day: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Btn kind="outline" label={open ? 'Keep this date' : `Change date: ${fmtDate(value)}`} onPress={() => setOpen(!open)} />
      {open ? <MonthPicker value={value} min={min} max={max} onPick={d => { onPick(d); setOpen(false); }} /> : null}
    </>
  );
}

const SITE = API_URL.replace(/^https?:\/\//, '');

/** One card, its Share button, and the post text to choose and edit once Share is pressed. */
function ShareTile({ card, data, children }: { card: ShareCardData; data: ShareData; children?: React.ReactNode }) {
  const t = useTheme();
  const rich = buildRichCard(card, data, SITE);
  const [open, setOpen] = useState(false);
  if (!rich) {
    return (
      <Card>
        <H>{card.name}</H>
        <Muted>{`Locked: ${card.lock}`}</Muted>
      </Card>
    );
  }
  return (
    <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: t.radius + 4, overflow: 'hidden' }}>
      <ShareCard p={rich} label={card.title} />
      <View style={{ padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: t.line }}>
        {children}
        {open ? (
          <>
            {/* Keyed by its link, so a new date or milestone brings fresh post text. */}
            <PostBox key={card.sharePath} hooks={card.hooks} url={`${API_URL}${card.sharePath}`} />
            <Btn kind="outline" label="Close" onPress={() => setOpen(false)} />
          </>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <H>{card.name}</H>
            <Btn kind="outline" label="Share" accessibilityLabel={`Share your ${card.name.toLowerCase()}`} onPress={() => setOpen(true)} />
          </View>
        )}
      </View>
    </View>
  );
}

/** The post text: three hooks to switch between, editable, then out to X. */
function PostBox({ hooks, url }: { hooks: string[]; url: string }) {
  const t = useTheme();
  // Each hook keeps its own edits, so switching never loses what was typed.
  const [drafts, setDrafts] = useState(hooks);
  const [picked, setPicked] = useState(0);
  const text = drafts[picked];
  // X counts every link as 23 characters, plus the space before it.
  const length = text.length + 24;
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <H>Post text</H>
        <Btn kind="outline" label={`Another hook  ${picked + 1}/${drafts.length}`} onPress={() => setPicked((picked + 1) % drafts.length)} />
      </View>
      <TextInput accessibilityLabel="Post text" multiline value={text} onChangeText={v => setDrafts(drafts.map((d, i) => (i === picked ? v : d)))} selectionColor={t.accent} cursorColor={t.accent} style={{ minHeight: 150, textAlignVertical: 'top', borderWidth: 1, borderColor: t.line, borderRadius: t.radius, padding: 14, color: t.text, fontFamily: t.body, fontSize: 16, lineHeight: 23 }} />
      <Muted style={{ fontSize: 13 }}>{length > 280 ? `${length - 280} characters too long for X` : `${length}/280 with the link`}</Muted>
      <Btn label="Post on X" disabled={length > 280 || !text.trim()} onPress={() => Linking.openURL(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`)} />
      <Btn kind="outline" label="Share another way" onPress={() => Share.share({ message: `${text}\n${url}` })} />
    </>
  );
}

/** Link or unlink a Telegram bot. Shared by both products. */
export function TelegramCard({ product }: { product: 'x' | 'fit' }) {
  const table = product === 'fit' ? 'fit_telegram_links' : 'telegram_links';
  const { uid, data, reload } = useLoad(table, async id => ({ linked: Boolean(must(await supabase.from(table).select('user_id').eq('user_id', id).maybeSingle())) }));
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    setNote(null);
    try {
      const { url } = await linkTelegram(product);
      if (url) await Linking.openURL(url);
    } catch (e) {
      setNote({ text: e instanceof Error && !/network/i.test(e.message) ? e.message : OFFLINE });
    }
    setBusy(false);
  }
  async function disconnect() {
    const { error } = await supabase.from(table).delete().eq('user_id', uid);
    setNote(error ? { text: OFFLINE } : { ok: true, text: 'Telegram is disconnected.' });
    reload();
  }

  return (
    <Card>
      <H>Telegram</H>
      <Muted>{data?.linked ? 'Linked. Send the bot your numbers to log them.' : 'Optional. Log by messaging a bot, and get a nudge on missed days.'}</Muted>
      <Notice note={note} />
      {data?.linked ? <Btn kind="outline" label="Disconnect Telegram" onPress={disconnect} /> : <Btn kind="outline" label="Link Telegram" onPress={connect} busy={busy} />}
    </Card>
  );
}

export function ProfileScreen() {
  const t = useTheme();
  const { uid, data, stale, reload } = useLoad('profile', loadProfile);
  const [name, setName] = useState<string | null>(null);
  // Shown beside the control it belongs to, so it's never off screen.
  const [result, setResult] = useState<{ at: 'name' | 'public' | 'delete'; note: Note } | null>(null);
  const noteAt = (at: string) => (result?.at === at ? result.note : null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');

  async function update(at: 'name' | 'public', change: { display_name?: string; is_public?: boolean }, done: string) {
    const { error } = await supabase.from('profiles').update(change).eq('id', uid);
    setResult({ at, note: error ? { text: `Not saved. ${OFFLINE}` } : { ok: true, text: done } });
    reload();
  }
  function saveName() {
    const v = validateDisplayName(name ?? data?.display_name ?? '');
    if (v.error) return setResult({ at: 'name', note: { text: v.error } });
    update('name', { display_name: v.name }, 'Name saved.');
  }
  async function remove() {
    setBusy(true);
    const { error } = await supabase.rpc('delete_my_account');
    setBusy(false);
    if (error) return setResult({ at: 'delete', note: { text: "Couldn't delete your account. Nothing was removed. Try again in a moment." } });
    await signOut();
  }

  return (
    <Screen>
      <Offline stale={stale} />
      <Card>
        <H>{data?.handle ? `@${data.handle}` : 'Your account'}</H>
        <Field label="Display name" value={name ?? data?.display_name ?? ''} onChangeText={setName} maxLength={50} autoCapitalize="words" />
        <Notice note={noteAt('name')} />
        <Btn kind="outline" label="Save name" onPress={saveName} />
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <H>Public profile</H>
            <Muted>Shows your page and puts you on the leaderboard.</Muted>
          </View>
          <Switch accessibilityLabel="Public profile" disabled={!data} value={data?.is_public ?? true} onValueChange={v => update('public', { is_public: v }, v ? 'Your profile is public.' : 'Your profile is private.')} trackColor={{ false: t.track, true: t.muted }} thumbColor={data?.is_public ? t.accent : t.muted} />
        </View>
        <Notice note={noteAt('public')} />
      </Card>
      <TelegramCard product="x" />
      <Btn kind="outline" label="Privacy policy" onPress={() => Linking.openURL(`${API_URL}/privacy`)} />
      <Btn kind="outline" label="Sign out" onPress={signOut} />
      {deleting ? (
        <Card style={{ borderColor: DANGER }}>
          <H>Delete your account</H>
          <Muted>This erases your profile, impression logs, leaderboard spot and all fit data. It can't be undone.</Muted>
          <Field label={`Type ${DELETE_CONFIRM_WORD} to confirm`} value={typed} onChangeText={setTyped} autoCorrect={false} />
          <Notice note={noteAt('delete')} />
          <Btn kind="danger" label="Delete account" onPress={remove} busy={busy} disabled={typed.trim().toLowerCase() !== DELETE_CONFIRM_WORD} />
          <Btn kind="outline" label="Cancel" onPress={() => { setDeleting(false); setTyped(''); }} />
        </Card>
      ) : (
        <Btn kind="outline" label="Delete account" onPress={() => setDeleting(true)} />
      )}
    </Screen>
  );
}
