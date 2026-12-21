import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from 'react-native';
import type { ChatTurn } from '../../../src/lib/fit-coach-chat';
import { fallbackPlan, mergeWeek, musclesText, type MergedDay, type WeekPlanRow } from '../../../src/lib/fit-coach-plan';
import type { Mood } from '../../../src/lib/fit-mascot';
import { weekStart } from '../../../src/lib/fit-stats';
import { muscleLabel } from '../../../src/lib/fit-units';
import { askCoach } from '../api';
import { OFFLINE, localToday, must, report, useLoad } from '../data';
import { Dumbo } from '../dumbo';
import { loadFitProfile, loadWeights } from '../fit-data';
import { PLATE, SectionHead, Slab, WeekBarbell, type BarbellDay } from '../fit-kit';
import { ArrowUp, Flag, RefreshCw } from '../icons';
import { supabase } from '../supabase';
import { useTheme } from '../theme';
import { Btn, IconBtn, Muted, Notice, Num, Screen, Txt, type Note, Cols } from '../ui';
import { Hero, Offline } from './fit-home';

type Turn = Pick<ChatTurn, 'role' | 'text'> & { mood?: Mood };

function says(d: MergedDay, planned: boolean) {
  if (d.status === 'done') return `${d.muscles.length ? musclesText(d.muscles) : 'Gym'} done`;
  if (d.status === 'rest-logged') return 'rested';
  if (d.status === 'off') return 'day off';
  if (d.status === 'missed') return d.planned && !d.planned.rest ? `${musclesText(d.planned.muscles)} not logged` : 'not logged';
  if (!planned) return 'not planned yet';
  return d.rest ? 'rest' : `${musclesText(d.muscles)} planned`;
}

export function CoachScreen() {
  const t = useTheme();
  const today = localToday();
  const monday = weekStart(today);
  const { uid, data, stale, reload } = useLoad(`coach:${today}`, async id => {
    const [chat, plan, w, profile] = await Promise.all([
      supabase.from('coach_chats').select('turns').eq('user_id', id).eq('day', today).maybeSingle(),
      supabase.from('coach_week_plans').select('week_start, days, generated_at').eq('user_id', id).eq('week_start', monday).maybeSingle(),
      loadWeights(id),
      loadFitProfile(id),
    ]);
    return { turns: (must(chat)?.turns ?? []) as Turn[], plan: must(plan) as WeekPlanRow | null, logs: w.logs, gymDays: Math.max(0, Math.min(6, profile?.gym_days_target ?? 4)) };
  });
  const [planNote, setPlanNote] = useState<Note>(null);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [waiting, setWaiting] = useState<string | null>(null);
  const [planning, setPlanning] = useState(false);
  if (!data) return <Screen onRefresh={reload}>{stale ? <Offline stale /> : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}</Screen>;

  const { plan, turns } = data;
  const week = mergeWeek(plan, data.logs, today);
  const now = week.days.find(d => d.day === today);
  const names = now?.muscles.length ? musclesText(now.muscles) : 'Gym';
  // The title is today's session; Dumbo adds one line about what to do next.
  let title: [string, string] = ['Rest', 'today'];
  let mood: Mood = 'sleepy';
  let line = 'Recover well. Eat, sleep, come back strong.';
  if (now?.status === 'done') {
    title = [names, 'done'];
    mood = 'proud';
    line = 'Good work. Now fuel it.';
  } else if (!plan) {
    title = ['Plan', 'your week'];
    mood = 'curious';
    line = "I'll pick what to train, Monday to Saturday.";
  } else if (now && !now.rest && now.muscles.length) {
    title = [names, 'today'];
    mood = 'flex';
    line = 'Warm up, then go load the bar.';
  }
  if (plan && week.needsUpdate) {
    mood = 'thinking';
    line = 'Your week changed. Update it and I\'ll fit the rest around it.';
  }

  async function makePlan() {
    if (!data) return;
    setPlanning(true);
    const days = fallbackPlan({ today, merged: week.days, logs: data.logs, gymLeft: Math.max(0, data.gymDays - week.completedGym) });
    const { error } = await supabase.from('coach_week_plans').upsert({ user_id: uid, week_start: monday, days, generated_at: new Date().toISOString() }, { onConflict: 'user_id,week_start' });
    setPlanning(false);
    setPlanNote(error ? { text: `Plan not saved. ${OFFLINE}` } : null);
    reload();
  }
  async function send(raw: string) {
    const text = raw.trim();
    if (!text || waiting) return;
    setMessage('');
    setNote(null);
    setWaiting(text);
    try {
      await askCoach(text);
      await reload();
    } catch (e) {
      setMessage(text);
      setNote({ text: e instanceof Error && !/network/i.test(e.message) ? e.message : OFFLINE });
    }
    setWaiting(null);
  }
  function flag(text: string) {
    Alert.alert('Report this reply?', 'It will be sent to us for review.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', onPress: async () => { const problem = await report('coach_reply', text); setNote(problem ? { text: problem } : { ok: true, text: "Reported. We'll review it." }); } },
    ]);
  }

  const act = !plan || week.needsUpdate;
  const bar = week.days.map((d): BarbellDay => {
    const done = d.status === 'done';
    const session = !d.rest && d.muscles.length > 0;
    return {
      day: d.day,
      muscles: d.muscles,
      state: done ? 'done' : d.rest ? 'rest' : d.status === 'missed' ? (session ? 'missed' : 'open') : session ? 'planned' : d.day > today ? 'future' : 'open',
      isToday: d.day === today,
      sub: d.rest ? undefined : <View>{d.muscles.map(m => <Text key={m} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={{ color: done ? t.text : t.muted, fontFamily: t.body, fontSize: 11, textAlign: 'center' }}>{muscleLabel(m)}</Text>)}</View>,
      text: `${d.day === today ? 'Today' : d.weekday}: ${says(d, Boolean(plan))}`,
    };
  });
  const bubble = (text: string, faded?: boolean) => <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: t.accent, borderRadius: 18, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 10, opacity: faded ? 0.7 : 1 }}><Txt style={{ color: t.accentInk, fontFamily: t.bold }}>{text}</Txt></View>;
  return (
    <Screen onRefresh={reload} gap={24}>
      <Offline stale={stale} />
      <Cols gap={24}>
        <Hero title={title} line={line} dumbo={<View style={{ marginBottom: -20 }}><Dumbo coach mood={mood} tint={now?.muscles.length ? PLATE[now.muscles[0]].fill : undefined} size={136} /></View>}>
          <Slab label="This week's training" gap={28}>
            <SectionHead title="This week">
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Num size={18}>{`${week.completedGym}/${data.gymDays} done`}</Num>
                {act ? null : <View style={{ marginVertical: -8, marginRight: -12 }}><IconBtn label="Plan the remaining days again" onPress={() => !planning && makePlan()}>{planning ? <ActivityIndicator color={t.accent} /> : <RefreshCw size={17} color={t.muted} />}</IconBtn></View>}
              </View>
            </SectionHead>
            <View pointerEvents="none"><WeekBarbell key={plan?.generated_at ?? 'none'} days={bar} onDay={() => undefined} /></View>
            <Notice note={planNote} />
            {act ? <Btn label={plan ? 'Update my week' : 'Plan my week'} onPress={makePlan} busy={planning} /> : null}
          </Slab>
        </Hero>

        <Slab label="Talk to Coach Dumbo">
          <SectionHead title="Ask Dumbo" />
          {turns.map((turn, i) =>
            turn.role === 'dumbo' ? (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
                <Dumbo coach mood={turn.mood ?? 'happy'} size={44} />
                <View style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 18, borderBottomLeftRadius: 6, paddingLeft: 14, paddingTop: 12 }}>
                  <View style={{ paddingRight: 14 }}><Txt>{turn.text}</Txt></View>
                  <View style={{ alignSelf: 'flex-end' }}><IconBtn label="Report this reply" onPress={() => flag(turn.text)}><Flag size={15} color={t.muted} /></IconBtn></View>
                </View>
              </View>
            ) : (
              <View key={i}>{bubble(turn.text)}</View>
            ),
          )}
          {waiting ? (
          <>
              {bubble(waiting, true)}
              <View accessible accessibilityLabel="Dumbo is thinking" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Dumbo coach mood="thinking" size={44} />
                <ActivityIndicator color={t.muted} />
              </View>
          </>
          ) : null}
          <Notice note={note} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: t.line, borderRadius: 28, padding: 4, paddingLeft: 16 }}>
            <TextInput accessibilityLabel="Message Coach Dumbo" value={message} onChangeText={setMessage} maxLength={300} multiline placeholder="Why legs today?" placeholderTextColor={t.muted} selectionColor={t.muted} cursorColor={t.accent} style={{ flex: 1, paddingVertical: 8, maxHeight: 140, color: t.text, fontFamily: t.body, fontSize: 16 }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ disabled: !message.trim() || Boolean(waiting) }} disabled={!message.trim() || Boolean(waiting)} onPress={() => send(message)} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: t.accent, opacity: message.trim() && !waiting ? 1 : 0.4 }}><ArrowUp size={20} color={t.accentInk} strokeWidth={2.5} /></Pressable>
          </View>
          {turns.length || waiting ? null : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {['What should I train today?', 'High protein dinner ideas'].map(q => <Pressable key={q} accessibilityRole="button" onPress={() => send(q)} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: t.line }}><Muted>{q}</Muted></Pressable>)}
            </View>
          )}
          <Muted style={{ fontSize: 13 }}>Dumbo is an AI. He can be wrong, and he isn't a doctor.</Muted>
        </Slab>
      </Cols>
    </Screen>
  );
}
