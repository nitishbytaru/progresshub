import React, { useCallback, useState } from 'react';
import { Linking, Share, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { saveEntryFor } from '../../../src/lib/entries';
import { fmtCompact, fmtDate } from '../../../src/lib/format';
import { GOAL, MAX_TARGET_YEARS, addDays, forecast, isActive, nearestRacers, paceOver, pickTarget, streak, withDeltas, type DayRow, type Entry } from '../../../src/lib/progress';
import { buildRichCard } from '../../../src/lib/rich-card';
import { SHARE_KINDS, buildShareCard, reachedMilestones, type ShareCard as ShareCardData, type ShareData } from '../../../src/lib/share-cards';
import { parseImpressions, validateDisplayName, validateHandle } from '../../../src/lib/validation';
import { MonthPicker } from '../calendar';
import { linkTelegram } from '../api';
import { useUid } from '../auth';
import { OFFLINE, localToday, must, useLoad } from '../data';
import { API_URL } from '../env';
import { ShareCard } from '../share-card';
import { supabase } from '../supabase';
import { useTheme } from '../theme';
import { Btn, Card, Field, H, Muted, Notice, Pick, Screen, type Note, useWide } from '../ui';

export async function loadRows(uid: string): Promise<DayRow[]> {
  const data = must(await supabase.from('progress_entries').select('entry_date, total').eq('user_id', uid).order('entry_date'));
  return withDeltas((data ?? []).map((r): Entry => ({ date: r.entry_date, total: Number(r.total) })));
}

export const Offline = ({ stale }: { stale: boolean }) => (stale ? <Notice note={{ text: 'Offline. Showing the last loaded numbers.' }} /> : null);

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
  const wide = useWide();
  const navigation = useNavigation<any>();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('share', async id => {
    const [profile, rows, board] = await Promise.all([loadProfile(id), loadRows(id), loadBoard(today)]);
    return { profile, rows, board };
  });
  const [saved, pickDate] = useTarget(uid);
  const [milestone, setMilestone] = useState<number>();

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
  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
      {SHARE_KINDS.map(kind => {
        const card = buildShareCard(kind, share, { target, milestone });
        return (
          <View key={kind} style={{ width: wide ? '48%' : '100%', flexGrow: 1 }}>
          <ShareTile card={card} data={share}>
            {kind === 'target' && card.available ? <TargetDate value={target} min={addDays(today > last.date ? today : last.date, 1)} max={addDays(last.date, MAX_TARGET_YEARS * 365)} onPick={pickDate} /> : null}
            {kind === 'milestone' && passed.length > 1 ? (
              <Pick label="Milestone to share" options={[...passed].reverse().map(m => ({ value: String(m.target), label: fmtCompact(m.target) }))} isOn={v => Number(v) === (milestone ?? passed[passed.length - 1].target)} onPick={v => setMilestone(Number(v))} />
            ) : null}
          </ShareTile>
          </View>
        );
      })}
      </View>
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
    <View style={{ flexGrow: 1, borderWidth: 1, borderColor: t.line, borderRadius: t.radius + 4, overflow: 'hidden' }}>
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
