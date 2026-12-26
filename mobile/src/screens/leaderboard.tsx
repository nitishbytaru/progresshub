import React, { useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, FlatList, ScrollView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fmt, fmtAgo, fmtSigned } from '../../../src/lib/format';
import { GOAL, isActive } from '../../../src/lib/progress';
import { Avatar } from '../avatar';
import { localToday, must, useLoad } from '../data';
import { Flag, Search, X, EyeOff, Trophy } from '../icons';
import { useReduceMotion } from '../motion';
import { StoppedIcon } from '../race-icons';
import { supabase } from '../supabase';
import { DANGER, PODIUM, SUBJECT, race as t } from '../theme';
import { ReportSheet } from '../report-sheet';
import { Track } from '../track';
import { BAR, PageBar, Btn, IconBtn, Muted, Notice, PlateSpace, usePull, type Note, useLayout, NotLoaded } from '../ui';
import { Offline, loadProfile } from './x';
import { Empty, Tag } from '../visual';

type Racer = { user_id: string; handle: string; display_name: string; avatar_url: string | null; total: number; pace7: number; streak: number; last_logged_on: string };
type Group = 'racing' | 'finished' | 'inactive';
/** Every row is this tall, hairline included, so the list can go straight to any place. */
const ROW = 72;
const PAD = 16;
const HIDDEN_KEY = 'hidden-creators';
const GROUPS: { value: Group; short: string; label: string; empty: string }[] = [
  { value: 'racing', short: 'Racing', label: 'racing', empty: 'Be the first' },
  { value: 'finished', short: '500K', label: 'at 500K', empty: 'No one yet' },
  { value: 'inactive', short: 'Inactive', label: 'inactive', empty: 'Everyone is logging' },
];

/** One slim slanted plate with the three groups and how many are in each. The white part slides to the open one. */
function GroupSwitch({ counts, at, onPick }: { counts: Record<Group, number>; at: Group; onPick: (g: Group) => void }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const index = GROUPS.findIndex(g => g.value === at);
  const [x] = useState(() => new Animated.Value(index));
  useEffect(() => {
    const run = Animated.timing(x, { toValue: index, duration: reduce ? 0 : 280, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [index, reduce, x]);
  const w = width / GROUPS.length;
  return (
    // 36dp to look at, 48dp to touch.
    <View accessibilityRole="radiogroup" accessibilityLabel="Show" onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, height: 48, marginLeft: 5, flexDirection: 'row', transform: [{ skewX: '-12deg' }] }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 6, height: 36, backgroundColor: t.track }} />
      <Animated.View style={{ position: 'absolute', left: 0, top: 6, width: w, height: 36, backgroundColor: t.accent, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, w] }) }] }} />
      {GROUPS.map(({ value, short, label }) => {
        const ink = value === at ? t.accentInk : t.text;
        return (
          <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: value === at }} accessibilityLabel={`${counts[value]} ${label}`} onPress={() => onPick(value)} style={{ flex: 1, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' }}>
            <Text numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false} style={{ color: ink, fontFamily: t.body, fontSize: 14, includeFontPadding: false, transform: [{ skewX: '12deg' }] }}>
              {short} <Text style={{ fontFamily: t.num, fontSize: 18 }}>{fmt(counts[value])}</Text>
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const ordinal = (n: number) => (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

export function LeaderboardScreen() {
  const navigation = useNavigation<any>();
  const reduce = useReduceMotion();
  const plate = React.useContext(PlateSpace);
  const today = localToday();
  const { uid, data, stale, reload } = useLoad('board', async () => {
    const rows = must(await supabase.from('leaderboard').select('user_id, handle, display_name, avatar_url, total, pace7, streak, last_logged_on').order('total', { ascending: false }).limit(500));
    return (rows ?? []).map(r => ({ ...r, total: Number(r.total), pace7: Math.round(Number(r.pace7)), streak: Number(r.streak ?? 0) }) as Racer);
  });
  // Null until known, so nobody is called private by mistake.
  const { data: me } = useLoad('board-me', loadProfile);
  const alone = me?.is_public === false;
  const pull = usePull(reload);
  const bar = useContext(PageBar);
  const insets = useSafeAreaInsets();
  const { rail, short, wide } = useLayout();
  const side = short || wide;
  const [group, setGroup] = useState<Group>('racing');
  const [searching, setSearching] = useState(false);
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
  const clean = (text: string) => text.trim().toLowerCase().replace(/^@/, '');
  const q = clean(query);
  const matches = (g: Group, find = q) => sets[g].map((r, i) => ({ ...r, rank: i + 1, you: r.user_id === uid })).filter(r => !hidden.includes(r.user_id) && (!find || r.handle.toLowerCase().includes(find) || r.display_name.toLowerCase().includes(find)));
  const shown = matches(group);
  // While searching, the counts are of matches, so you see which group someone is in.
  const count = (g: Group) => (q ? matches(g) : sets[g]).length;
  const off = sets.inactive.find(r => r.user_id === uid);
  const place = sets.racing.findIndex(r => r.user_id === uid) + 1;

  // The place plate drives the list to your row, which lights up for a moment.
  const list = useRef<FlatList<(typeof shown)[number]>>(null);
  const [lit] = useState(() => new Animated.Value(0));
  const [seen, setSeen] = useState(true);
  const [onView] = useState(() => ({ viewableItems }: { viewableItems: { item: (typeof shown)[number] }[] }) => setSeen(viewableItems.some(v => v.item.you)));
  const [seeking, setSeeking] = useState(false);
  const [flash, setFlash] = useState(false);
  // The height of everything above the first row.
  const [top, setTop] = useState(0);
  const mine = shown.findIndex(r => r.you);
  useEffect(() => {
    if (!seeking || mine < 0) return;
    setSeeking(false);
    // A long drive would pass rows that aren't drawn yet, so far places are a straight jump.
    list.current?.scrollToIndex({ index: mine, viewPosition: 0.4, animated: !reduce && mine < 20 });
    setFlash(true);
  }, [seeking, mine, reduce]);
  // Lights up once the row is really on the screen.
  useEffect(() => {
    if (!flash || !seen) return;
    setFlash(false);
    Animated.sequence([Animated.timing(lit, { toValue: 1, duration: 150, useNativeDriver: true }), Animated.delay(250), Animated.timing(lit, { toValue: 0, duration: 900, useNativeDriver: true })]).start();
  }, [flash, seen, lit]);
  function findMe() {
    setGroup('racing');
    closeSearch();
    setSeeking(true);
  }
  function search(text: string) {
    setQuery(text);
    // Nobody here by that name: go to the group they are in.
    const other = GROUPS.find(g => matches(g.value, clean(text)).length);
    if (other && !matches(group, clean(text)).length) setGroup(other.value);
  }
  const [flagged, setFlagged] = useState<Racer | null>(null);
  function closeSearch() {
    setSearching(false);
    setQuery('');
  }


  // Beside the list when there is width, so your place and the switch stay in sight.
  const head = (
        <View onLayout={e => setTop(side ? 0 : e.nativeEvent.layout.height)} style={{ gap: 10, paddingBottom: 10 }}>
          {data ? <Offline stale={stale} /> : stale ? <NotLoaded onRetry={reload} /> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: side ? 'wrap' : 'nowrap', justifyContent: 'space-between', gap: 12 }}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={{ flexShrink: 1, color: t.text, fontFamily: t.display, fontSize: 40, includeFontPadding: false, textTransform: 'uppercase' }}>Race to 500K</Text>
            {place ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`You are number ${place} of ${sets.racing.length}${alone ? '. Your profile is private, so only you see this' : ''}. Go to your row`} onPress={findMe} style={({ pressed }) => ({ height: 48, justifyContent: 'center', marginRight: 6, opacity: pressed ? 0.7 : 1 })}>
                <View style={{ height: 44, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: SUBJECT.rank, transform: [{ skewX: '-12deg' }] }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, transform: [{ skewX: '12deg' }] }}>
                    <Text allowFontScaling={false} style={{ color: t.bg, fontFamily: t.bold, fontSize: 15 }}>You</Text>
                    <Text allowFontScaling={false} style={{ color: t.bg, fontFamily: t.num, fontSize: 30, includeFontPadding: false }}>{`${place}${ordinal(place)}`}</Text>
                  </View>
                </View>
              </Pressable>
            ) : null}
          </View>
          {place && alone ? <Tag Icon={EyeOff} label="Only you see this" say="Your profile is private. Only you see your place." /> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: -8 }}>
            <GroupSwitch counts={{ racing: count('racing'), finished: count('finished'), inactive: count('inactive') }} at={group} onPick={setGroup} />
            <IconBtn label={searching ? 'Close search' : 'Search creators'} onPress={() => (searching ? closeSearch() : setSearching(true))}>
              {searching ? <X size={22} color={t.text} /> : <Search size={22} color={t.text} />}
            </IconBtn>
          </View>
          {searching ? (
            <TextInput disableFullscreenUI autoFocus accessibilityLabel="Name or handle" value={query} onChangeText={search} placeholder="Name or @handle" placeholderTextColor={t.muted} selectionColor="rgba(255,255,255,0.4)" cursorColor={t.accent} autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={{ minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: t.accent, borderRadius: t.radius, color: t.text, fontFamily: t.body, fontSize: 16 }} />
          ) : null}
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
  );
  const padTop = PAD + (rail ? insets.top : 0);
  const barTop = bar ? BAR : 0;
  return (
    <>
    {flagged ? (
      <ReportSheet title={`@${flagged.handle}`} line="Report an offensive name, or hide this creator from your leaderboard." facts={[{ Icon: Flag, label: 'Offensive name' }, { Icon: EyeOff, label: 'Hide from list' }]} label="Report name" kind="creator" detail={`@${flagged.handle} · ${flagged.display_name}`} id={flagged.user_id} onClose={() => setFlagged(null)}>
        <Btn kind="outline" label="Hide" accessibilityLabel="Hide from my list" onPress={() => { hide([...hidden, flagged.user_id]); setNote({ ok: true, text: `@${flagged.handle} hidden` }); setFlagged(null); }} />
      </ReportSheet>
    ) : null}
    <View key={side ? 'side' : 'top'} style={{ flex: 1, flexDirection: side ? 'row' : 'column', backgroundColor: t.bg }}>
    {side ? <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 0, width: short ? 300 : 360 }} contentContainerStyle={{ paddingTop: padTop, paddingLeft: short ? 16 : 24, paddingRight: 8, paddingBottom: 16 + insets.bottom }}>{head}</ScrollView> : null}
    <FlatList showsVerticalScrollIndicator={false}
      ref={list}
      windowSize={5}
      onViewableItemsChanged={onView}
      getItemLayout={(_, index) => ({ length: ROW, offset: barTop + padTop + (side ? 0 : top) + ROW * index, index })}
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{ paddingTop: bar ? 0 : padTop, paddingLeft: PAD + insets.left, paddingRight: PAD + insets.right, paddingBottom: 40 + plate + (rail ? insets.bottom : 0) }}
      data={shown}
      keyExtractor={r => r.user_id}
      keyboardShouldPersistTaps="handled"
      {...pull}
      ListHeaderComponent={side ? undefined : bar ? <><View style={{ marginHorizontal: -PAD, marginBottom: padTop }}>{bar}</View>{head}</> : head}
      ListEmptyComponent={data ? <Empty Icon={q ? Search : sets[group].length ? EyeOff : Trophy} title={q ? 'No match' : sets[group].length ? 'All hidden' : GROUPS.find(g => g.value === group)!.empty} say={q ? `No creators match “${query}”.` : sets[group].length ? 'You hid everyone here.' : undefined} /> : stale ? undefined : <ActivityIndicator color={t.accent} style={{ marginTop: 40 }} />}
      ListFooterComponent={hidden.length ? <View style={{ paddingTop: 16 }}><Btn kind="outline" label={`Show ${hidden.length} hidden`} onPress={() => hide([])} /></View> : undefined}
      renderItem={({ item: r }) => {
        const { you } = r;
        const medal = group === 'racing' ? PODIUM[r.rank - 1] : undefined;
        const badge = medal ?? (you && group === 'racing' ? SUBJECT.rank : undefined);
        const name = r.display_name || r.handle;
        const more = group === 'inactive' ? `last log ${fmtAgo(r.last_logged_on, today)}` : `${fmtSigned(r.pace7)} a day, ${r.streak}-day streak`;
        return (
          <View style={{ height: ROW, borderBottomWidth: 1, borderColor: t.line, backgroundColor: medal ? `${medal}1a` : you ? t.soft : 'transparent' }}>
            {you ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: t.text, opacity: lit.interpolate({ inputRange: [0, 1], outputRange: [0, 0.3] }) }]} /> : null}
            {/* The room on the right is the flag's. Your row keeps it too, so all bars compare. */}
            <Pressable accessibilityRole="button" accessibilityLabel={`${r.rank}. ${name}${you ? ', you' : ''}, ${fmt(r.total)} impressions, ${more}. Open their page`} onPress={() => navigation.navigate('Creator', { id: r.user_id, handle: r.handle, name, photo: r.avatar_url })} android_ripple={{ color: t.soft }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 10, paddingRight: 44 }}>
              <View>
                <Avatar src={r.avatar_url} name={name} size={40} theme={t} />
                {/* The black rim cuts the badge out of the photo. */}
                <View style={{ position: 'absolute', right: -8, bottom: -5, padding: 2, borderRadius: 13, backgroundColor: t.bg }}>
                  <View style={{ minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: badge ? 0 : 1, borderColor: t.line, backgroundColor: badge ?? t.bg }}>
                    <Text allowFontScaling={false} style={{ color: badge ? t.bg : t.text, fontFamily: t.bold, fontSize: 12, includeFontPadding: false }}>{r.rank}</Text>
                  </View>
                </View>
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ flexShrink: 1, color: t.text, fontFamily: t.bold, fontSize: 15 }}>{name}</Text>
                    {you ? <View style={{ paddingHorizontal: 7, borderRadius: 10, backgroundColor: t.accent }}><Text maxFontSizeMultiplier={1.2} style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 12 }}>You</Text></View> : null}
                  </View>
                  <Text maxFontSizeMultiplier={1.3} style={{ color: t.text, fontFamily: t.num, fontSize: 25, lineHeight: 29, includeFontPadding: false }}>{fmt(r.total)}</Text>
                </View>
                <Track pct={(r.total / GOAL) * 100} color={you || r.total >= GOAL ? SUBJECT.distance : SUBJECT.distanceDim} />
              </View>
            </Pressable>
            {you ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel={`Report or hide @${r.handle}`} onPress={() => setFlagged(r)} style={({ pressed }) => ({ position: 'absolute', right: 0, top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'center', paddingLeft: 6, opacity: pressed ? 0.5 : 1 })}>
                <Flag size={12} color={DANGER} />
              </Pressable>
            )}
          </View>
        );
      }}
    />
    </View>
    </>
  );
}
