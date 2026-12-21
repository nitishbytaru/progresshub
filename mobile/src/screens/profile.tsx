import React, { useState } from 'react';
import { DeviceEventEmitter, Linking, Pressable, Switch, Text, View } from 'react-native';
import { fmt, fmtCompact, fmtDate, fmtPct } from '../../../src/lib/format';
import { GOAL, streak, type DayRow } from '../../../src/lib/progress';
import { DELETE_CONFIRM_WORD, validateDisplayName } from '../../../src/lib/validation';
import { Avatar, forgetMe } from '../avatar';
import { OFFLINE, localToday, signOut, useLoad } from '../data';
import { API_URL } from '../env';
import { ArrowUpRight, Flame } from '../icons';
import { CarIcon, Finish } from '../race-icons';
import { supabase } from '../supabase';
import { DANGER, SUBJECT, race as t } from '../theme';
import { TOUR_EVENT } from '../tour';
import { Btn, Card, Field, H, Muted, Notice, Screen, type Note, Cols } from '../ui';
import { Offline, TelegramCard, loadBoard, loadProfile, loadRows } from './x';

type Profile = Awaited<ReturnType<typeof loadProfile>>;
/** Race names are large, so the longest word sets the size. */
export const nameSize = (name: string) => {
  const longest = Math.max(...name.split(/\s+/).map(w => w.length));
  return longest > 13 ? 26 : longest > 8 ? 32 : 42;
};
export const SlantPhoto = ({ src, name, size }: { src: string | null; name: string; size: number }) => (
  <View style={{ marginLeft: size / 10, width: size, height: size, overflow: 'hidden', transform: [{ skewX: '-12deg' }] }}>
    <View style={{ transform: [{ skewX: '12deg' }, { scale: 1.25 }] }}><Avatar square src={src} name={name} size={size} theme={t} /></View>
  </View>
);
export const PlacePlate = ({ position, of }: { position: number; of: number }) => (
  <View accessible accessibilityLabel={`Place ${position} of ${of} on the leaderboard`} style={{ marginLeft: 6, height: 42, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: SUBJECT.rank, transform: [{ skewX: '-12deg' }] }}>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, transform: [{ skewX: '12deg' }] }}>
      <Text allowFontScaling={false} style={{ color: t.bg, fontFamily: t.num, fontSize: 30, includeFontPadding: false }}>{`P${position}`}</Text>
      <Text allowFontScaling={false} style={{ color: t.bg, fontFamily: t.bold, fontSize: 13 }}>{`of ${of}`}</Text>
    </View>
  </View>
);

/** Who you are, as a driver's licence: photo, name, place, and your car on the straight to 500K. */
function Licence({ p, rows, place, today }: { p: Profile; rows: DayRow[]; place: { position: number; of: number } | null; today: string }) {
  const [width, setWidth] = useState(0);
  const name = p.display_name || p.handle || 'You';
  const size = nameSize(name);
  const total = rows.at(-1)?.total ?? 0;
  const pct = Math.min(100, (total / GOAL) * 100);
  const days = streak(rows, today);
  return (
    <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: 'hidden' }}>
      <View style={{ padding: 16, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}>
          <SlantPhoto src={p.avatar_url} name={name} size={84} />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.1} style={{ color: t.text, fontFamily: t.display, fontSize: size, lineHeight: size + 2, includeFontPadding: false, textTransform: 'uppercase' }}>{name}</Text>
            {p.handle ? (
              <Pressable accessibilityRole="link" accessibilityLabel={`@${p.handle}${p.is_public ? '. Open your public page' : ', private'}`} disabled={!p.is_public} onPress={() => Linking.openURL(`${API_URL}/u/${p.handle}`)} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text numberOfLines={1} style={{ flexShrink: 1, color: t.text, fontFamily: t.body, fontSize: 15, textDecorationLine: p.is_public ? 'underline' : 'none' }}>{`@${p.handle}`}</Text>
                {p.is_public ? <ArrowUpRight size={15} color={t.text} /> : null}
              </Pressable>
            ) : null}
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          {place ? <PlacePlate {...place} /> : null}
          {rows.length ? <Muted style={{ fontSize: 13 }}>{`since ${fmtDate(rows[0].date)}`}</Muted> : null}
        </View>
      </View>
      <View accessible accessibilityLabel={`${fmtCompact(total)} of 500K`} onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 42, backgroundColor: t.track }}>
        <View style={{ height: 42, width: Math.max(44, (width - 24) * (pct / 100)), alignItems: 'flex-end', justifyContent: 'center', paddingRight: 8, backgroundColor: SUBJECT.distance }}><CarIcon size={28} color={t.bg} /></View>
        <Finish height={42} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {[['Logs', fmt(rows.length)], ['Streak', `${fmt(days)}d`], ['To 500K', fmtPct(pct)]].map(([label, value], i) => (
          <View key={label} accessible style={{ flex: 1, gap: 2, padding: 14, borderLeftWidth: i ? 1 : 0, borderColor: t.line }}>
            <Muted lines={1} style={{ fontSize: 13 }}>{label}</Muted>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={{ flexShrink: 1, color: t.text, fontFamily: t.num, fontSize: 30, includeFontPadding: false }}>{value}</Text>
              {label === 'Streak' && days ? <Flame size={20} color={SUBJECT.days} /> : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export function ProfileScreen() {
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('licence', async id => {
    const [profile, rows, board] = await Promise.all([loadProfile(id), loadRows(id), loadBoard(today)]);
    const at = board.findIndex(r => r.user_id === id);
    return { profile, rows, place: at < 0 ? null : { position: at + 1, of: board.length } };
  });
  const p = data?.profile;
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
    if (!error) forgetMe();
    reload();
  }
  function saveName() {
    const v = validateDisplayName(name ?? p?.display_name ?? '');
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
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <Cols top>
        <>
          {data && p?.handle ? <Licence p={data.profile} rows={data.rows} place={data.place} today={today} /> : null}
          <Card>
            <Field label="Display name" value={name ?? p?.display_name ?? ''} onChangeText={setName} maxLength={50} autoCapitalize="words" />
            <Notice note={noteAt('name')} />
            <Btn kind="outline" label="Save name" onPress={saveName} disabled={!p || (name ?? p.display_name) === p.display_name} />
          </Card>
        </>
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <H>Public profile</H>
                <Muted>Shows your page and puts you on the leaderboard.</Muted>
              </View>
              <Switch accessibilityLabel="Public profile" disabled={!p} value={p?.is_public ?? true} onValueChange={v => update('public', { is_public: v }, v ? 'Your profile is public.' : 'Your profile is private.')} trackColor={{ false: t.track, true: t.muted }} thumbColor={p?.is_public ? t.accent : t.muted} />
            </View>
            <Notice note={noteAt('public')} />
          </Card>
          <TelegramCard product="x" />
          {p?.handle ? <Btn kind="outline" label="Replay tutorial" onPress={() => DeviceEventEmitter.emit(TOUR_EVENT)} /> : null}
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
        </>
      </Cols>
    </Screen>
  );
}
