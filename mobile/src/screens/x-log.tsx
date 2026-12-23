import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { saveEntryFor } from '../../../src/lib/entries';
import { fmt, fmtCompact, fmtDate, fmtDateShort } from '../../../src/lib/format';
import { GOAL, MILESTONE_STEP, addDays, daysBetween, laps, milestoneCrossed, withDeltas, type Entry } from '../../../src/lib/progress';
import { LIMITS, parseImpressions, validateEntry } from '../../../src/lib/validation';
import { MonthPicker } from '../calendar';
import { localToday, useLoad } from '../data';
import { ArrowDown, ArrowUp, CalendarDays, Check, Crown, Flag, X } from '../icons';
import { PitBoard } from '../pit-board';
import { supabase } from '../supabase';
import { LAP, race as t } from '../theme';
import { Btn, IconBtn, Muted, Sheet, Cols, useLayout } from '../ui';
import { loadRows } from './x';

/** The daily log on its own screen: the day, the total, and what that total gained while it is typed. */
export function LogTotalScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { uid, data, stale, reload } = useLoad('rows', loadRows, true);
  const close = () => navigation.goBack();
  const { short } = useLayout();
  // On a phone's side the keyboard leaves room for Save, the number and its gain: the title and the rest step aside.
  const [keys, setKeys] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setKeys(true)), Keyboard.addListener('keyboardDidHide', () => setKeys(false))];
    return () => subs.forEach(sub => sub.remove());
  }, []);
  const tight = short && keys;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
      <View style={{ flex: 1 }}>
        {tight && data ? null : <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 4 }}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: t.text, fontFamily: t.display, fontSize: 32, includeFontPadding: false, textTransform: 'uppercase' }}>Daily log</Text>
          <IconBtn label="Close" onPress={close}><X size={22} color={t.text} /></IconBtn>
        </View>}
        {data ? (
          <LogForm tight={tight} uid={uid} entries={data} bottom={insets.bottom} onDone={close} onChange={reload} onShare={() => navigation.popTo('Main', { screen: 'X', params: { screen: 'Share' } })} />
        ) : stale ? (
          <View style={{ padding: 16, gap: 12 }}>
            <Muted>Couldn't load your logs, and a new one is checked against them. Check your connection.</Muted>
            <Btn label="Try again" onPress={reload} />
          </View>
        ) : (
          <ActivityIndicator color={t.accent} style={{ marginTop: 80 }} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

type FormProps = { tight: boolean; uid: string; entries: Entry[]; bottom: number; onDone: () => void; onChange: () => void; onShare: () => void };
function LogForm({ tight, uid, entries, bottom, onDone, onChange, onShare }: FormProps) {
  const { rail, short } = useLayout();
  const today = localToday();
  const wanted = (useRoute().params as { day?: string } | undefined)?.day;
  const [date, setDate] = useState(wanted ?? today);
  const existing = entries.find(e => e.date === date);
  // Exactly what was typed (bare digits once it parses), so a format mistake can be explained.
  const [text, setText] = useState(existing ? String(existing.total) : '');
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ total: number; gain: number | null; days: number; crossed: number | null } | null>(null);

  const pickDate = (d: string) => {
    const found = entries.find(e => e.date === d);
    setDate(d);
    setText(found ? String(found.total) : '');
    setTouched(false);
    setFailed(null);
    setOpen(false);
  };
  const { value, error: format } = parseImpressions(text);
  const before = [...entries].reverse().find(e => e.date < date) ?? null;
  const after = entries.find(e => e.date > date) ?? null;
  const error = format ?? validateEntry({ date, total: value, today, before, after });
  // Highest total before and after this log: passing a 25K mark is a milestone.
  const bestBefore = Math.max(0, ...entries.filter(e => e.date !== date).map(e => e.total));
  const crossed = value === null || error ? null : milestoneCrossed(bestBefore, Math.max(bestBefore, value));
  // Half a number is always "too low", so that waits until as many digits are in as the last total has.
  const midway = !touched && value !== null && before !== null && value < before.total && String(value).length < String(before.total).length;
  const problem = failed ?? (midway || (value === null && !format && !touched) ? null : error);

  async function save() {
    setTouched(true);
    setFailed(null);
    if (error || value === null) return;
    setBusy(true);
    const result = await saveEntryFor(supabase, uid, date, value, today).catch(() => ({ ok: false as const, error: 'No connection. Your number is still here: try again in a moment.' }));
    setBusy(false);
    if (!result.ok) return setFailed(result.error);
    Keyboard.dismiss();
    setSaved({ total: value, gain: before ? value - before.total : null, days: before ? daysBetween(before.date, date) : 0, crossed });
    onChange();
  }

  const foot = { gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 + bottom, borderTopWidth: 1, borderColor: t.line } as const;
  if (saved) {
    const lap = laps(withDeltas([...entries.filter(e => e.date !== date), { date, total: saved.total }].sort((a, b) => a.date.localeCompare(b.date)))).get(date);
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 16 }}>
          <View style={{ width: 72, height: 72, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: t.accent }}><Check size={40} color={t.accentInk} strokeWidth={3} /></View>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ color: t.text, fontFamily: t.bold, fontSize: 20, textAlign: 'center' }}>{saved.crossed ? `You passed ${fmtCompact(saved.crossed)}!` : `Saved ${date === today ? 'today' : fmtDateShort(date)}`}</Text>
          {saved.gain === null ? (
            <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.num, fontSize: 64 }}>{fmt(saved.total)}</Text>
          ) : (
            <PitBoard total={saved.gain} turn="saved" color={lap ? LAP[lap] : t.text} card={42} />
          )}
          <Muted style={{ textAlign: 'center' }}>{saved.crossed ? (saved.crossed >= GOAL ? 'You reached 500K.' : `Next stop: ${fmtCompact(saved.crossed + MILESTONE_STEP)}.`) : saved.gain === null ? 'Your starting line. Gains show from the next log.' : `${saved.days > 1 ? `In ${saved.days} days, now` : 'Now'} ${fmt(saved.total)} in total`}</Muted>
        </ScrollView>
        <View style={foot}>
          {saved.crossed ? <Btn label="Share it on X" onPress={onShare} /> : null}
          <Btn kind={saved.crossed ? 'outline' : 'primary'} label="Done" onPress={onDone} />
        </View>
      </View>
    );
  }

  const actions = (
    <View style={{ flexDirection: 'row', gap: 8 }}>
        {text !== (existing ? String(existing.total) : '') ? <Btn kind="outline" label="Reset" onPress={() => pickDate(date)} /> : null}
        <View style={{ flex: 1 }}><Btn label={existing ? 'Update log' : 'Save log'} onPress={save} busy={busy} /></View>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      {tight ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 16, paddingRight: 4, paddingTop: 4 }}>
          <View style={{ flex: 1 }}>{actions}</View>
          <IconBtn label="Close" onPress={onDone}><X size={22} color={t.text} /></IconBtn>
        </View>
      ) : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: '100%', maxWidth: 1000, alignSelf: 'center', padding: rail && !short ? 24 : 16, paddingTop: rail && !short ? 28 : 4, paddingBottom: rail ? 16 + bottom : 16 }}>
        <Cols gap={rail && !short ? 48 : 24}>
        <View style={{ gap: short ? 10 : 18 }}>
        {tight ? null : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${date === today ? 'Today, ' : ''}${fmtDate(date)}. Pick another day`} accessibilityState={{ expanded: open }} onPress={() => { Keyboard.dismiss(); setOpen(true); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: t.radius, borderWidth: 1, borderColor: t.line }}>
            <CalendarDays size={18} color={t.muted} />
            <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 15 }}>{`${date === today ? 'Today, ' : ''}${date.slice(0, 4) === today.slice(0, 4) ? fmtDateShort(date) : fmtDate(date)}`}</Text>
          </Pressable>
          {date === today ? null : <Pressable accessibilityRole="button" onPress={() => pickDate(today)} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 }}><Muted>Back to today</Muted></Pressable>}
          {/* Beside the day on a phone's side, where the keyboard would cover it further down. */}
          {short ? <View style={{ flex: 1, minWidth: 150 }}>{actions}</View> : null}
        </View>}
        {open ? <Sheet title="Pick a day" onClose={() => setOpen(false)}><MonthPicker value={date} min={addDays(today, -LIMITS.maxBackfillDays)} max={today} onPick={pickDate} /></Sheet> : null}

        <View>
          {tight ? null : <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12 }}>
            <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 15 }}>Total impressions</Text>
            {before ? <Muted>{`${fmtDateShort(before.date)}: ${fmt(before.total)}`}</Muted> : null}
          </View>}
          {/* No box: the number stands on the start line. */}
          <TextInput disableFullscreenUI
            accessibilityLabel={`Total impressions on ${fmtDate(date)}`}
            autoFocus={!existing && !short}
            value={/^\d+$/.test(text) ? fmt(Number(text)) : text}
            onChangeText={typed => {
              setFailed(null);
              const digits = typed.replace(/[\s,]/g, '');
              setText(/^\d*$/.test(digits) ? digits.slice(0, LIMITS.maxDigits + 1) : typed.slice(0, 24));
            }}
            onBlur={() => text && setTouched(true)}
            onSubmitEditing={save}
            submitBehavior="submit"
            placeholder="0"
            placeholderTextColor={t.muted}
            keyboardType="number-pad"
            returnKeyType="done"
            selectionColor="rgba(255,255,255,0.4)"
            cursorColor={t.accent}
            maxFontSizeMultiplier={1.1}
            style={{ height: 82, padding: 0, borderBottomWidth: 2, borderColor: problem ? t.text : t.muted, color: t.text, fontFamily: t.num, fontSize: 60, includeFontPadding: false }}
          />
          <View style={{ marginTop: 10 }} accessibilityLiveRegion="polite">
            {problem ? <Text accessibilityRole="alert" style={{ color: t.text, fontFamily: t.bold, fontSize: 14, lineHeight: 20 }}>{problem}</Text> : after ? <Muted>{`Up to ${fmt(after.total)}, your total on ${fmtDateShort(after.date)}.`}</Muted> : null}
            {existing || problem || tight ? null : (
              <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://x.com/i/account_analytics')} style={{ minHeight: 40, justifyContent: 'center', alignSelf: 'flex-start' }}>
                <Muted style={{ textDecorationLine: 'underline' }}>Open X analytics</Muted>
              </Pressable>
            )}
          </View>
        </View>
        {rail && !short ? actions : null}
        </View>
        <LogGain tight={tight} entries={entries} date={date} value={error ? null : value} milestone={crossed} />
        </Cols>
      </ScrollView>
      {rail ? null : <View style={foot}>{actions}</View>}
    </View>
  );
}

const BAR = 64;
/** What the number being typed is worth: the gain on a pit board in its timing colour, how it compares, and its bar beside the days before. */
function LogGain({ tight, entries, date, value, milestone }: { tight: boolean; entries: Entry[]; date: string; value: number | null; milestone: number | null }) {
  const { rows, lap } = useMemo(() => {
    const others = entries.filter(e => e.date !== date).map(e => ({ date: e.date, total: e.total }));
    const all = withDeltas((value === null ? others : [...others, { date, total: value }]).sort((a, b) => a.date.localeCompare(b.date)));
    return { rows: all, lap: laps(all) };
  }, [entries, date, value]);
  const past = rows.filter(r => r.date < date);
  const before = past.at(-1);
  if (!before) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Flag size={16} color={t.text} />
        <View style={{ flex: 1 }}><Muted>First log: your starting line. Gains show from the next one.</Muted></View>
      </View>
    );
  }
  const gap = daysBetween(before.date, date);
  const mine = value === null ? null : rows.find(r => r.date === date)?.delta ?? 0;
  const timing = mine === null ? undefined : lap.get(date);
  const Icon = timing === 'best' ? Crown : timing === 'faster' ? ArrowUp : ArrowDown;
  const diff = mine !== null && before.delta !== null ? mine - before.delta : null;
  const verdict = timing === 'best' ? 'Best day ever' : diff === null ? 'Your first gain' : diff === 0 ? `Same as ${fmtDateShort(before.date)}` : `${fmt(Math.abs(diff))} ${gap > 1 ? 'a day ' : ''}${diff > 0 ? 'up' : 'down'} on ${fmtDateShort(before.date)}`;
  const bars = past.filter(r => r.delta !== null).slice(-6);
  const max = Math.max(1, mine ?? 0, ...bars.map(r => r.delta ?? 0));
  const h = (n: number) => Math.max((n / max) * BAR, 2);
  const line = (IconFor: typeof Flag, color: string, words: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <IconFor size={16} color={color} strokeWidth={2.75} />
      <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 14 }}>{words}</Text>
    </View>
  );
  const day = (key: string, bar: React.ReactNode, now?: boolean) => (
    <View key={key} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <View style={{ width: '100%', height: BAR, justifyContent: 'flex-end' }}>{bar}</View>
      <Text allowFontScaling={false} style={{ color: now ? t.text : t.muted, fontFamily: now ? t.bold : t.body, fontSize: 12 }}>{Number(key.slice(8))}</Text>
    </View>
  );
  return (
    <View style={{ gap: 16 }}>
      <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
        {tight ? null : <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12 }}>
          <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 15 }}>Gained</Text>
          <Muted>{gap > 1 ? `in ${gap} days${mine === null ? '' : `, ${fmt(mine)} a day`}` : `since ${fmtDateShort(before.date)}`}</Muted>
        </View>}
        <PitBoard total={value === null ? null : value - before.total} color={timing ? LAP[timing] : value === null ? t.muted : t.text} card={38} />
        <View style={{ minHeight: 22, flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>
          {timing ? line(Icon as typeof Flag, LAP[timing], verdict) : null}
          {milestone === null ? null : line(Flag, t.text, `Passes ${fmtCompact(milestone)}`)}
        </View>
      </View>
      {bars.length && !tight ? (
        <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 6 }}>
          {bars.map(r => day(r.date, <View style={{ height: h(r.delta ?? 0), opacity: 0.45, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: LAP[lap.get(r.date) ?? 'slower'] }} />))}
          {day(date, timing ? <View style={{ height: h(mine ?? 0), borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: LAP[timing] }} /> : <View style={{ height: BAR, borderTopLeftRadius: 3, borderTopRightRadius: 3, borderWidth: 1, borderStyle: 'dashed', borderColor: t.muted }} />, true)}
        </View>
      ) : null}
    </View>
  );
}
