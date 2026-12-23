import React, { useState } from 'react';
import { AccessibilityInfo, DeviceEventEmitter, Linking, Pressable, Switch, Text, View } from 'react-native';
import { fmt, fmtDate, fmtPct } from '../../../src/lib/format';
import { GOAL, addDays, streak, type DayRow } from '../../../src/lib/progress';
import { validateDisplayName } from '../../../src/lib/validation';
import { Avatar, forgetMe } from '../avatar';
import { OFFLINE, localToday, signOut, useLoad } from '../data';
import { API_URL } from '../env';
import { ArrowUpRight, Check, CirclePlay, Globe, LogOut, Shield, UserRound, X } from '../icons';
import { DeleteRow } from '../delete-row';
import { CarIcon, Finish } from '../race-icons';
import { SettingRow } from '../setting-row';
import { supabase } from '../supabase';
import { TelegramRow } from '../telegram-row';
import { SUBJECT, race as t } from '../theme';
import { TOUR_EVENT } from '../tour';
import { Bar, Btn, Field, More, Muted, Notice, Rule, Screen, Sheet, Stat, type Note, Cols, useLayout } from '../ui';
import { Offline, loadBoard, loadProfile, loadRows } from './x';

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

/** Who you are, as a driver's licence: photo, name, place, and your car on the straight to 500K. A tap on the road opens your race numbers. */
function Licence({ p, rows, place, today }: { p: Profile; rows: DayRow[]; place: { position: number; of: number } | null; today: string }) {
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState(false);
  const name = p.display_name || p.handle || 'You';
  const size = nameSize(name);
  const total = rows.at(-1)?.total ?? 0;
  const pct = Math.min(100, (total / GOAL) * 100);
  return (
    <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22, padding: 16, paddingBottom: 12 }}>
        <SlantPhoto src={p.avatar_url} name={name} size={84} />
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.1} style={{ color: t.text, fontFamily: t.display, fontSize: size, lineHeight: size + 2, includeFontPadding: false, textTransform: 'uppercase' }}>{name}</Text>
          {p.handle ? (
            <Pressable accessibilityRole="link" accessibilityLabel={`@${p.handle}${p.is_public ? '. Open your public page' : ', private'}`} disabled={!p.is_public} onPress={() => Linking.openURL(`${API_URL}/u/${p.handle}`)} hitSlop={{ top: 4, bottom: 4 }} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text numberOfLines={1} style={{ flexShrink: 1, color: t.text, fontFamily: t.body, fontSize: 15, textDecorationLine: p.is_public ? 'underline' : 'none' }}>{`@${p.handle}`}</Text>
              {p.is_public ? <ArrowUpRight size={15} color={t.text} /> : null}
            </Pressable>
          ) : null}
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${place ? `Place ${place.position} of ${place.of}. ` : ''}${fmtPct(pct)} of the way to 500K. Show your race numbers`} onPress={() => setOpen(true)} android_ripple={{ color: 'rgba(127,127,127,0.25)' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingTop: 4 }}>
          {place ? <PlacePlate {...place} /> : null}
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: place ? 'flex-end' : 'flex-start', gap: 6 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ color: t.text, fontFamily: t.num, fontSize: 30, includeFontPadding: false }}>{fmtPct(pct)}</Text>
            <Muted style={{ fontSize: 13 }}>of 500K</Muted>
          </View>
          <More />
        </View>
        <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 42, backgroundColor: t.track }}>
          <View style={{ height: 42, width: Math.max(44, (width - 24) * (pct / 100)), alignItems: 'flex-end', justifyContent: 'center', paddingRight: 8, backgroundColor: SUBJECT.distance }}><CarIcon size={28} color={t.bg} /></View>
          <Finish height={42} />
        </View>
      </Pressable>
      {open ? <RaceNumbers rows={rows} total={total} pct={pct} today={today} onClose={() => setOpen(false)} /> : null}
    </View>
  );
}

const STRIP = 14;
function RaceNumbers({ rows, total, pct, today, onClose }: { rows: DayRow[]; total: number; pct: number; today: string; onClose: () => void }) {
  const logged = new Set(rows.map(r => r.date));
  const days = streak(rows, today);
  const since = rows[0]?.date;
  // Days since the first log, today included.
  const span = since ? Math.max(rows.length, Math.round((Date.parse(today) - Date.parse(since)) / 86_400_000) + 1) : 0;
  return (
    <Sheet title="Your race" onClose={onClose}>
      <Stat label="Impressions" value={fmt(total)} main><Bar pct={pct} color={SUBJECT.distance} /></Stat>
      <Stat label="To go" value={fmt(Math.max(0, GOAL - total))} />
      <Rule />
      <Stat label="Streak" value={`${fmt(days)} ${days === 1 ? 'day' : 'days'}`} main>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: STRIP }, (_, i) => addDays(today, i - STRIP + 1)).map(d => <View key={d} style={{ flex: 1, height: 14, borderRadius: 2, borderWidth: d === today && !logged.has(d) ? 1 : 0, borderColor: t.text, backgroundColor: logged.has(d) ? SUBJECT.days : t.track }} />)}
        </View>
      </Stat>
      {since ? (
        <Stat label="Days logged" value={`${fmt(rows.length)}/${fmt(span)}`}>
          <Bar pct={(rows.length / span) * 100} color={SUBJECT.days} />
          <Muted style={{ fontSize: 13 }}>{`since ${fmtDate(since)}`}</Muted>
        </Stat>
      ) : null}
    </Sheet>
  );
}

/** What a public profile shows, one line each. */
const PUBLIC = ['Your page', 'Your leaderboard place', 'Links on your share cards'];

export function ProfileScreen() {
  const { tall } = useLayout();
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('licence', async id => {
    const [profile, rows, board] = await Promise.all([loadProfile(id), loadRows(id), loadBoard(today)]);
    const at = board.findIndex(r => r.user_id === id);
    return { profile, rows, place: at < 0 ? null : { position: at + 1, of: board.length } };
  });
  const p = data?.profile;
  const isPublic = p?.is_public ?? true;
  const [open, setOpen] = useState<'name' | 'public' | null>(null);
  const [name, setName] = useState('');
  // Shown beside the control it belongs to, so it's never off screen.
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  const show = (what: typeof open) => {
    setNote(null);
    setName(p?.display_name ?? '');
    setOpen(what);
  };
  async function update(change: { display_name?: string; is_public?: boolean }, done: string) {
    setNote(null);
    const { error } = await supabase.from('profiles').update(change).eq('id', uid);
    if (error) setNote({ text: `Not saved. ${OFFLINE}` });
    else {
      forgetMe();
      AccessibilityInfo.announceForAccessibility(done);
    }
    await reload();
    return !error;
  }
  const setPublic = (on: boolean) => update({ is_public: on }, on ? 'Your profile is public.' : 'Your profile is private.');
  async function saveName() {
    const v = validateDisplayName(name);
    if (v.error) return setNote({ text: v.error });
    setBusy(true);
    const ok = await update({ display_name: v.name }, 'Name saved.');
    setBusy(false);
    // The list behind the window already shows the new name.
    if (ok) setOpen(null);
  }

  const publicSwitch = <Switch style={{ height: 56 }} accessibilityLabel="Public profile" disabled={!p} value={isPublic} onValueChange={v => { setPublic(v); }} trackColor={{ false: t.track, true: t.muted }} thumbColor={isPublic ? t.accent : t.muted} />;
  return (
    <Screen onRefresh={reload}>
      <Offline stale={stale} />
      <Cols top stack={tall}>
        {data && p?.handle ? <Licence p={data.profile} rows={data.rows} place={p.is_public ? data.place : null} today={today} /> : null}
        <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: 'hidden' }}>
          <SettingRow icon={UserRound} label="Name" value={p?.display_name} onPress={p ? () => show('name') : undefined} />
          <Rule />
          <SettingRow icon={Globe} label="Public profile" accessibilityLabel="Public profile. What it shows" onPress={() => show('public')} right={publicSwitch} />
          {note && !open ? <View style={{ padding: 16, paddingTop: 0 }}><Notice note={note} /></View> : null}
          <Rule />
          <TelegramRow product="x" />
          <Rule />
          {p?.handle ? (
            <>
              <SettingRow icon={CirclePlay} label="Replay tutorial" end="none" onPress={() => DeviceEventEmitter.emit(TOUR_EVENT)} />
              <Rule />
            </>
          ) : null}
          <SettingRow icon={Shield} label="Privacy policy" end="web" onPress={() => Linking.openURL(`${API_URL}/privacy`)} />
          <Rule />
          <SettingRow icon={LogOut} label="Sign out" end="none" onPress={signOut} />
          <Rule />
          <DeleteRow />
        </View>
      </Cols>
      {open === 'name' ? (
        <Sheet title="Name" onClose={() => show(null)}>
          <Field label="Display name" value={name} onChangeText={setName} maxLength={50} autoCapitalize="words" />
          <Notice note={note} />
          <Btn label="Save name" onPress={saveName} busy={busy} disabled={!p || name === p.display_name} />
        </Sheet>
      ) : null}
      {open === 'public' ? (
        <Sheet title="Public profile" onClose={() => show(null)}>
          {PUBLIC.map(what => (
            <View key={what} accessible accessibilityLabel={`${what}: ${isPublic ? 'shown' : 'hidden'}`} style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {isPublic ? <Check size={20} color={t.text} /> : <X size={20} color={t.muted} />}
              <Text style={{ flex: 1, color: isPublic ? t.text : t.muted, fontFamily: t.body, fontSize: 16 }}>{what}</Text>
            </View>
          ))}
          <Notice note={note} />
          <Btn kind="outline" label={isPublic ? 'Make private' : 'Make public'} disabled={!p} onPress={() => setPublic(!isPublic)} />
        </Sheet>
      ) : null}
    </Screen>
  );
}
