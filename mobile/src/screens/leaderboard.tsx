import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fmt, fmtAgo, fmtPct, fmtSigned } from '../../../src/lib/format';
import { GOAL, isActive } from '../../../src/lib/progress';
import { Avatar } from '../avatar';
import { localToday, must, report, useLoad } from '../data';
import { Flag, Flame, Search } from '../icons';
import { CarIcon, FinishIcon, StoppedIcon } from '../race-icons';
import { supabase } from '../supabase';
import { DANGER, PODIUM, SUBJECT, race as t } from '../theme';
import { Bar, Btn, Muted, Notice, Num, PlateSpace, usePull, type Note, useWide } from '../ui';
import { Offline } from './x';

type Racer = { user_id: string; handle: string; display_name: string; avatar_url: string | null; total: number; pace7: number; streak: number; last_logged_on: string };
type Group = 'racing' | 'finished' | 'inactive';
const HIDDEN_KEY = 'hidden-creators';
const GROUPS: { value: Group; label: string; Icon: typeof CarIcon; empty: string }[] = [
  { value: 'racing', label: 'racing', Icon: CarIcon, empty: 'No one is on the board yet. Log your first day and you will be.' },
  { value: 'finished', label: 'at 500K', Icon: FinishIcon, empty: 'No one has reached 500K yet.' },
  { value: 'inactive', label: 'inactive', Icon: StoppedIcon, empty: 'Everyone is logging.' },
];

export function LeaderboardScreen() {
  const navigation = useNavigation<any>();
  const wide = useWide();
  const plate = React.useContext(PlateSpace);
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('board', async () => {
    const rows = must(await supabase.from('leaderboard').select('user_id, handle, display_name, avatar_url, total, pace7, streak, last_logged_on').order('total', { ascending: false }).limit(500));
    return (rows ?? []).map(r => ({ ...r, total: Number(r.total), pace7: Math.round(Number(r.pace7)), streak: Number(r.streak ?? 0) }) as Racer);
  });
  const pull = usePull(reload);
  const { left, right } = useSafeAreaInsets();
  const [group, setGroup] = useState<Group>('racing');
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

  const groupOf = (r: Racer): Group => (r.total >= GOAL ? 'finished' : isActive(r.last_logged_on, today) ? 'racing' : 'inactive');
  const sets: Record<Group, Racer[]> = { racing: [], finished: [], inactive: [] };
  [...(data ?? [])].sort((a, b) => b.total - a.total).forEach(r => sets[groupOf(r)].push(r));
  const q = query.trim().toLowerCase().replace(/^@/, '');
  const shown = sets[group].map((r, i) => ({ ...r, rank: i + 1 })).filter(r => !hidden.includes(r.user_id) && (!q || r.handle.toLowerCase().includes(q) || r.display_name.toLowerCase().includes(q)));
  const off = sets.inactive.find(r => r.user_id === uid);
  const place = sets.racing.findIndex(r => r.user_id === uid) + 1;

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
      contentContainerStyle={{ padding: 16, paddingLeft: 16 + left, paddingRight: 16 + right, paddingBottom: 40 + plate }}
      data={shown}
      keyExtractor={r => r.user_id}
      keyboardShouldPersistTaps="handled"
      {...pull}
      ListHeaderComponent={
        <View style={{ gap: 14, paddingBottom: 14 }}>
          <Offline stale={stale} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={{ flexShrink: 1, color: t.text, fontFamily: t.display, fontSize: 40, includeFontPadding: false, textTransform: 'uppercase' }}>Race to 500K</Text>
            {place ? (
              <View accessible accessibilityLabel={`You are number ${place} of ${sets.racing.length}`} style={{ marginRight: 6, paddingHorizontal: 14, height: 44, justifyContent: 'center', backgroundColor: SUBJECT.rank, transform: [{ skewX: '-12deg' }] }}>
                <Text allowFontScaling={false} style={{ color: t.bg, fontFamily: t.num, fontSize: 30, includeFontPadding: false, transform: [{ skewX: '12deg' }] }}>{`P${place}`}</Text>
              </View>
            ) : null}
          </View>
          <View accessibilityRole="radiogroup" accessibilityLabel="Show" style={{ flexDirection: 'row', gap: 8 }}>
            {GROUPS.map(({ value, label, Icon }) => {
              const on = value === group;
              const ink = on ? t.accentInk : t.text;
              return (
                <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${sets[value].length} ${label}`} onPress={() => setGroup(value)} style={{ flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
                  <Icon size={24} color={ink} />
                  <View style={{ flex: 1 }}>
                    <Text allowFontScaling={false} style={{ color: ink, fontFamily: t.num, fontSize: 24, includeFontPadding: false }}>{fmt(sets[value].length)}</Text>
                    <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ color: on ? ink : t.muted, fontFamily: t.body, fontSize: 12 }}>{label}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 12 }}>
            <Search size={18} color={t.muted} />
            <TextInput accessibilityLabel="Search creators" value={query} onChangeText={setQuery} placeholder="Search creators" placeholderTextColor={t.muted} selectionColor="rgba(255,255,255,0.4)" cursorColor={t.accent} autoCapitalize="none" autoCorrect={false} style={{ flex: 1, paddingVertical: 8, color: t.text, fontFamily: t.body, fontSize: 16 }} />
          </View>
          {off ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`You're off the race: your last log was ${fmtAgo(off.last_logged_on, today)}. Log to rejoin`} onPress={() => navigation.navigate('LogTotal', {})} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: t.muted }}>
              <StoppedIcon size={22} color={t.muted} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 15 }}>You're inactive</Text>
                <Muted style={{ fontSize: 13 }}>{`Last log ${fmtAgo(off.last_logged_on, today)}`}</Muted>
              </View>
              <View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: t.accent }}><Text style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 14 }}>Log to rejoin</Text></View>
            </Pressable>
          ) : null}
          <Notice note={note} />
        </View>
      }
      ListEmptyComponent={data ? <View style={{ paddingVertical: 32 }}><Muted style={{ textAlign: 'center' }}>{q ? `No creators match “${query}”.` : GROUPS.find(g => g.value === group)!.empty}</Muted></View> : stale ? undefined : <ActivityIndicator color={t.accent} style={{ marginTop: 40 }} />}
      ListFooterComponent={hidden.length ? <View style={{ paddingTop: 16 }}><Btn kind="outline" label={`Show ${hidden.length} hidden`} onPress={() => hide([])} /></View> : undefined}
      renderItem={({ item: r }) => {
        const you = r.user_id === uid;
        const medal = group === 'racing' ? PODIUM[r.rank - 1] : undefined;
        const badge = medal ?? (you && group === 'racing' ? SUBJECT.rank : undefined);
        const pct = (r.total / GOAL) * 100;
        const name = r.display_name || r.handle;
        return (
          <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: t.line, backgroundColor: medal ? `${medal}1a` : you ? t.soft : 'transparent' }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${r.rank}. ${name}${you ? ', you' : ''}, ${fmt(r.total)} impressions, ${fmtSigned(r.pace7)} a day, ${r.streak}-day streak. Open their page`} onPress={() => navigation.navigate('Creator', { id: r.user_id, handle: r.handle, name, photo: r.avatar_url })} android_ripple={{ color: t.soft }} style={{ flex: 1, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch', gap: wide ? 28 : 8, paddingVertical: 14, paddingHorizontal: 12 }}>
              <View style={{ flex: wide ? 1 : undefined, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ marginRight: 4 }}>
                  <Avatar src={r.avatar_url} name={name} size={44} theme={t} />
                  {/* The black rim cuts the badge out of the photo. */}
                  <View style={{ position: 'absolute', right: -7, bottom: -5, padding: 2, borderRadius: 13, backgroundColor: t.bg }}>
                    <View style={{ minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: badge ? 0 : 1, borderColor: t.line, backgroundColor: badge ?? t.bg }}>
                      <Text allowFontScaling={false} style={{ color: badge ? t.bg : t.text, fontFamily: t.bold, fontSize: 12, includeFontPadding: false }}>{r.rank}</Text>
                    </View>
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={1} style={{ flexShrink: 1, color: t.text, fontFamily: t.bold, fontSize: 15 }}>{name}</Text>
                    {you ? <View style={{ paddingHorizontal: 7, borderRadius: 10, backgroundColor: t.accent }}><Text maxFontSizeMultiplier={1.2} style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 12 }}>You</Text></View> : null}
                  </View>
                  <Muted lines={1} style={{ fontSize: 13 }}>{`@${r.handle}`}</Muted>
                </View>
                {group === 'inactive' ? <Muted style={{ fontSize: 13 }}>{fmtAgo(r.last_logged_on, today)}</Muted> : r.streak > 0 ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 24, borderRadius: 12, borderWidth: 1, borderColor: t.line }}>
                    <Flame size={13} color={SUBJECT.days} />
                    <Text maxFontSizeMultiplier={1.2} style={{ color: t.muted, fontFamily: t.bold, fontSize: 12 }}>{`${r.streak}d`}</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ flex: wide ? 1 : undefined, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                <Num size={24}>{fmt(r.total)}</Num>
                <Muted style={{ fontSize: 13 }}>{`${fmtSigned(r.pace7)} a day, ${fmtPct(pct)}`}</Muted>
              </View>
              {/* Every bar stops short of the flag's corner, yours too, so their lengths compare. */}
              <View style={{ marginRight: 28 }}><Bar pct={pct} color={you || r.total >= GOAL ? SUBJECT.distance : SUBJECT.distanceDim} /></View>
              </View>
            </Pressable>
            {you ? null : (
              // A 48dp target in the corner; the padding puts the flag level with the bar.
              <Pressable accessibilityRole="button" accessibilityLabel={`Report or hide @${r.handle}`} onPress={() => flag(r)} style={({ pressed }) => ({ position: 'absolute', right: 0, bottom: 0, width: 48, height: 48, paddingTop: 14, paddingLeft: 8, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
                <Flag size={16} color={DANGER} />
              </Pressable>
            )}
          </View>
        );
      }}
    />
  );
}
