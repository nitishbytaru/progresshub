import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { saveEntryFor } from '../../../src/lib/entries';
import { fmtCompact, fmtDate } from '../../../src/lib/format';
import { GOAL, MAX_TARGET_YEARS, addDays, forecast, isActive, nearestRacers, paceOver, pickTarget, streak, withDeltas, type DayRow, type Entry } from '../../../src/lib/progress';
import { buildRichCard, type RichCardProps } from '../../../src/lib/rich-card';
import { SHARE_KINDS, buildShareCard, reachedMilestones, type ShareCard as ShareCardData, type ShareData, type ShareKind } from '../../../src/lib/share-cards';
import { parseImpressions, validateDisplayName, validateEntry, validateHandle } from '../../../src/lib/validation';
import { MonthPicker } from '../calendar';
import { useUid } from '../auth';
import { OFFLINE, localToday, must, useLoad } from '../data';
import { API_URL } from '../env';
import { CalendarDays, Flag, Lock, UserRound, ChartSpline, Globe, Target, Flame, Trophy, ChartNoAxesColumn } from '../icons';
import { useReduceMotion } from '../motion';
import type { SettingIcon } from '../setting-row';
import { ShareCard } from '../share-card';
import { supabase } from '../supabase';
import { useTheme, SUBJECT } from '../theme';
import { Btn, Pair, Card, Field, H, Muted, Notice, Pick, Screen, Sheet, type Note, Cols, useLayout, NotLoaded, OfflineTag } from '../ui';
import { Empty, Facts, DayBoxes } from '../visual';

export async function loadRows(uid: string): Promise<DayRow[]> {
  const data = must(await supabase.from('progress_entries').select('entry_date, total').eq('user_id', uid).order('entry_date'));
  return withDeltas((data ?? []).map((r): Entry => ({ date: r.entry_date, total: Number(r.total) })));
}

export const Offline = OfflineTag;

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const uid = useUid();
  const [form, setForm] = useState({ handle: '', name: '', total: '' });
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const h = validateHandle(form.handle);
    const n = validateDisplayName(form.name);
    const total = parseImpressions(form.total);
    const today = localToday();
    // All three are checked before anything is saved: a saved handle ends onboarding, with or without a log.
    const problem = h.error ?? n.error ?? total.error ?? (total.value === null ? 'Enter your total impressions from X analytics.' : validateEntry({ date: today, total: total.value, today, before: null, after: null }));
    if (problem || total.value === null) return setNote({ text: problem ?? '' });
    setBusy(true);
    setNote(null);
    const { error } = await supabase.from('profiles').update({ handle: h.handle, display_name: n.name }).eq('id', uid);
    if (error) {
      setBusy(false);
      return setNote({ text: error.code === '23505' ? `@${h.handle} is already on progresshub. Is that you? Sign in with that account instead.` : OFFLINE });
    }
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
      <Facts say="Your handle, name and totals are public on the leaderboard. You can hide them later in Profile." items={[{ Icon: UserRound, label: 'Handle, name' }, { Icon: ChartSpline, label: 'Totals' }, { Icon: Globe, label: 'All public' }]} />
      <Muted>Hide them any time in Profile.</Muted>
      <Field label="X handle" value={form.handle} onChangeText={handle => setForm({ ...form, handle })} placeholder="@handle" autoCorrect={false} />
      <Field label="Display name" value={form.name} onChangeText={name => setForm({ ...form, name })} autoCapitalize="words" maxLength={50} />
      <Field label="Total impressions (X analytics)" value={form.total} onChangeText={total => setForm({ ...form, total })} placeholder="26800" keyboardType="number-pad" />
      <Notice note={note} />
      <Btn label="Start the race" onPress={save} busy={busy} />
    </Screen>
  );
}

export const loadProfile = async (uid: string) => must(await supabase.from('profiles').select('handle, display_name, avatar_url, is_public').eq('id', uid).single()) as { handle: string | null; display_name: string; avatar_url: string | null; is_public: boolean };

export type Racing = { user_id: string; handle: string; avatar_url: string | null; total: number };
/** Creators still racing, closest to 500K first. Same rule as the Ranks tab. */
export const loadBoard = async (today: string): Promise<Racing[]> =>
  (must(await supabase.from('leaderboard').select('user_id, handle, avatar_url, total, last_logged_on').order('total', { ascending: false }).limit(500)) ?? [])
    .map(r => ({ ...r, total: Number(r.total) }))
    .filter(r => r.total < GOAL && isActive(r.last_logged_on, today));

/** The deadline picked on Analytics or Share, kept on the phone. `cache:` keys go on sign-out, so the next account never sees it. */
export function useTarget(uid: string) {
  const key = `cache:${uid}:target`;
  const [saved, setSaved] = useState<string>();
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(key).then(v => setSaved(v ?? undefined)).catch(() => undefined);
    }, [key]),
  );
  const pick = (day: string) => {
    setSaved(day);
    AsyncStorage.setItem(key, day).catch(() => undefined);
  };
  return [saved, pick] as const;
}

export function ShareScreen() {
  const t = useTheme();
  const { rail, tall, wide } = useLayout();
  const navigation = useNavigation<any>();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('share', async id => {
    const [profile, rows, board] = await Promise.all([loadProfile(id), loadRows(id), loadBoard(today)]);
    return { profile, rows, board };
  });
  const [saved, pickDate] = useTarget(uid);
  const [milestone, setMilestone] = useState<number>();
  const [kind, setKind] = useState<ShareKind>('progress');
  // A page can send you here for one card, such as the deadline on Analytics.
  const wanted: ShareKind | undefined = useRoute<any>().params?.kind;
  useEffect(() => {
    if (!wanted) return;
    setKind(wanted);
    navigation.setParams({ kind: undefined });
  }, [wanted, navigation]);
  const [open, setOpen] = useState<'post' | 'date' | 'milestone' | null>(null);
  // Post text typed so far, kept by link, so closing the window never loses it.
  const [drafts, setDrafts] = useState<Record<string, string[]>>({});

  const last = data?.rows.at(-1);
  const handle = data?.profile.handle;
  if (!data && stale) return <Screen onRefresh={reload}><NotLoaded onRetry={reload} /></Screen>;
  if (!data || !last || !handle || !data.profile.is_public) {
    return (
      <Screen onRefresh={reload}>
        <Offline stale={stale} />
        <Card>
          {!data ? <ActivityIndicator accessibilityLabel="Loading your cards" color={t.accent} style={{ marginVertical: 60 }} /> : <Empty Icon={last ? Lock : CalendarDays} title={last ? 'Private profile' : 'Log a day first'} say={last ? 'Your profile is private. Cards link to your public page, so sharing needs a public profile.' : 'Log a day first. Your cards are made from your latest total.'} />}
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
  const garage = SHARE_KINDS.map(k => {
    const card = buildShareCard(k, share, { target, milestone });
    return { kind: k, card, rich: buildRichCard(card, share, SITE) };
  });
  const at = SHARE_KINDS.indexOf(kind);
  const { card, rich } = garage[at];
  const shown = milestone ?? passed.at(-1)?.target;
  const close = () => setOpen(null);
  return (
    <Screen onRefresh={reload} gap={24}>
      <Offline stale={stale} />
      <Cols top gap={24} stack={tall} split={wide ? [2, 1] : undefined}>
        <Stage logs={rows.length} run={share.streak} garage={garage} at={at} onSwipe={i => setKind(SHARE_KINDS[i])} bleed={!rail} />
        <>
          <Plates garage={garage} kind={kind} onPick={setKind} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {rich && kind === 'target' ? <Setting icon={CalendarDays} color={rich.accent} value={fmtDate(target)} label={`Change the day for 500K, now ${fmtDate(target)}`} onPress={() => setOpen('date')} /> : null}
            {rich && kind === 'milestone' && shown && passed.length > 1 ? <Setting icon={Flag} color={rich.accent} value={fmtCompact(shown)} label={`Change the milestone, now ${fmtCompact(shown)}`} onPress={() => setOpen('milestone')} /> : null}
            <View style={{ flex: 1 }}><Btn label="Share" accessibilityLabel={`Share your ${card.name.toLowerCase()} card`} disabled={!rich} onPress={() => setOpen('post')} /></View>
          </View>
        </>
      </Cols>
      {open === 'post' && rich ? (
        <Sheet title="Your post" onClose={close}>
          {/* Keyed by its link, so a new date or milestone brings fresh post text. */}
          <PostBox key={card.sharePath} drafts={drafts[card.sharePath] ?? card.hooks} onDrafts={d => setDrafts({ ...drafts, [card.sharePath]: d })} url={`${API_URL}${card.sharePath}`} />
        </Sheet>
      ) : null}
      {open === 'date' ? (
        <Sheet title="500K by" onClose={close}>
          <MonthPicker value={target} min={addDays(today > last.date ? today : last.date, 1)} max={addDays(last.date, MAX_TARGET_YEARS * 365)} onPick={d => { pickDate(d); close(); }} />
        </Sheet>
      ) : null}
      {open === 'milestone' ? (
        <Sheet title="Milestone" onClose={close}>
          <Pick label="Milestone to share" options={[...passed].reverse().map(m => ({ value: String(m.target), label: fmtCompact(m.target) }))} isOn={v => Number(v) === shown} onPick={v => { setMilestone(Number(v)); close(); }} />
        </Sheet>
      ) : null}
    </Screen>
  );
}

const SITE = API_URL.replace(/^https?:\/\//, '');
const KIND_ICON: Record<ShareKind, SettingIcon> = { progress: ChartSpline, target: Target, streak: Flame, rank: Trophy, gain: ChartNoAxesColumn, milestone: Flag };
type Garage = { kind: ShareKind; card: ShareCardData; rich: RichCardProps | null }[];

/** The picked card, as large as the screen allows. A sideways swipe brings the next one. */
function Stage({ garage, at, onSwipe, bleed, logs, run }: { logs: number; run: number; garage: Garage; at: number; onSwipe: (i: number) => void; bleed: boolean }) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const road = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (width) road.current?.scrollTo({ x: at * width, animated: !reduce });
  }, [at, width, reduce]);
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ marginHorizontal: bleed ? -16 : 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.line }}>
      <ScrollView ref={road} onContentSizeChange={() => road.current?.scrollTo({ x: at * width, animated: false })} horizontal pagingEnabled showsHorizontalScrollIndicator={false} overScrollMode="never" onMomentumScrollEnd={e => width && onSwipe(Math.max(0, Math.min(garage.length - 1, Math.round(e.nativeEvent.contentOffset.x / width))))}>
        {garage.map(({ kind, card, rich }, i) => (
          <View key={kind} style={{ width }} importantForAccessibility={i === at ? 'auto' : 'no-hide-descendants'}>
            {rich ? <ShareCard p={rich} label={card.title} /> : (
              <View accessible accessibilityLabel={`${card.name} card, locked: ${card.lock}`} style={{ width: '100%', aspectRatio: 1200 / 630, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                {kind === 'streak' || kind === 'gain' ? <DayBoxes done={Math.min(1, kind === 'gain' ? logs : run)} of={2} color={SUBJECT.days}><Lock size={30} color={t.muted} /></DayBoxes> : <Lock size={40} color={t.muted} />}
                <Muted style={{ fontSize: 14 }}>{card.lock}</Muted>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/** The six cards as race plates, each in its card's own colour. The filled one is on show. */
function Plates({ garage, kind, onPick }: { garage: Garage; kind: ShareKind; onPick: (k: ShareKind) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Card to share" style={{ gap: 10, paddingHorizontal: 5 }}>
      {[garage.slice(0, 3), garage.slice(3)].map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          {row.map(({ kind: k, card, rich }) => {
            const on = k === kind;
            const color = rich?.accent ?? t.line;
            const ink = !rich ? t.muted : on ? t.bg : t.text;
            const Icon = KIND_ICON[k];
            return (
              <Pressable key={k} accessibilityRole="radio" accessibilityLabel={rich ? card.name : `${card.name}, locked`} accessibilityState={{ checked: on }} onPress={() => onPick(k)} style={{ flex: 1, height: 84, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on && !rich ? t.muted : color, backgroundColor: on && rich ? color : 'transparent', transform: [{ skewX: '-12deg' }] }}>
                <View style={{ alignItems: 'center', gap: 6, transform: [{ skewX: '12deg' }] }}>
                  <View><Icon size={26} color={ink} />{rich ? null : <View style={{ position: 'absolute', right: -9, bottom: -4, backgroundColor: t.bg, borderRadius: 7, padding: 1 }}><Lock size={13} color={t.muted} /></View>}</View>
                  <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{ color: ink, fontFamily: t.bold, fontSize: 13 }}>{card.name}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** The one thing you can change about a card, beside its Share button. */
function Setting({ icon: Icon, color, value, label, onPress }: { icon: SettingIcon; color: string; value: string; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.35)' }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: t.line, borderRadius: t.pill, overflow: 'hidden' }}>
      <Icon size={18} color={color} />
      <Text maxFontSizeMultiplier={1.3} style={{ color: t.text, fontFamily: t.bold, fontSize: 15 }}>{value}</Text>
    </Pressable>
  );
}

/** The post text: three hooks to switch between, editable, then out to X. Each hook keeps its own edits. */
function PostBox({ drafts, onDrafts, url }: { drafts: string[]; onDrafts: (d: string[]) => void; url: string }) {
  const t = useTheme();
  const [picked, setPicked] = useState(0);
  const text = drafts[picked];
  // X counts every link as 23 characters, plus the space before it.
  const length = text.length + 24;
  return (
    <>
      <TextInput disableFullscreenUI accessibilityLabel="Post text" multiline value={text} onChangeText={v => onDrafts(drafts.map((d, i) => (i === picked ? v : d)))} selectionColor={t.accent} cursorColor={t.accent} style={{ minHeight: 150, textAlignVertical: 'top', borderWidth: 1, borderColor: t.line, borderRadius: t.radius, padding: 14, color: t.text, fontFamily: t.body, fontSize: 16, lineHeight: 23 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Muted style={{ fontSize: 13 }}>{length > 280 ? `${length - 280} over` : `${length}/280`}</Muted>
        <Btn kind="outline" label={`Another text  ${picked + 1}/${drafts.length}`} onPress={() => setPicked((picked + 1) % drafts.length)} />
      </View>
      <Pair>
        <Btn kind="outline" label="Other apps" accessibilityLabel="Share another way" onPress={() => Share.share({ message: `${text}\n${url}` })} />
        <Btn label="Post on X" disabled={length > 280 || !text.trim()} onPress={() => Linking.openURL(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`)} />
      </Pair>
    </>
  );
}
