import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { COACH, coachText, type ChatTurn } from '../../../src/lib/fit-coach-chat';
import { fallbackPlan, mergeWeek, musclesText, type MergedDay, type WeekPlanRow } from '../../../src/lib/fit-coach-plan';
import { muscleLabel } from '../../../src/lib/fit-units';
import { weekStart } from '../../../src/lib/fit-stats';
import { askCoach } from '../api';
import { OFFLINE, localToday, must, useLoad, useSaved } from '../data';
import { loadFitProfile, loadWeights } from '../fit-data';
import { Big, SectionHead, Slab, Slices, WeekBarbell, type BarbellDay } from '../fit-kit';
import { gymTarget, livePlan } from '../week-plan';
import { ArrowUp, Flag, Moon, X, MessageSquare, Eye, Dumbbell, Drumstick } from '../icons';
import { ReportSheet } from '../report-sheet';
import { supabase } from '../supabase';
import { STEEL, useTheme } from '../theme';
import { Btn, IconBtn, More, Muted, Notice, Num, Screen, Sheet, Txt, type Note, Cols, useLayout, NotLoaded } from '../ui';
import { Hero, Offline } from './fit-home';

type Turn = Pick<ChatTurn, 'role' | 'text'>;
/** The coach's sign: a steel plate. */
const CoachPlate = () => <Slices muscles={[]} size={32} />;

function says(d: MergedDay, planned: boolean) {
  if (d.status === 'done') return `${d.muscles.length ? musclesText(d.muscles) : 'Gym'} done`;
  if (d.status === 'rest-logged') return 'rested';
  if (d.status === 'off') return 'day off';
  if (d.status === 'missed') return d.planned?.rest ? 'rest' : d.planned && !d.planned.rest ? `${musclesText(d.planned.muscles)} not logged` : 'not logged';
  if (!planned) return 'not planned yet';
  return d.rest ? 'rest' : `${musclesText(d.muscles)} planned`;
}

const STATE: Record<MergedDay['status'], string> = { done: 'Done', 'rest-logged': 'Done', missed: 'Missed', today: 'Today', planned: 'Planned', off: '' };

/** One day of the week in the window: its plate, the session, and how it went. */
function DayLine({ d, today, planned, first }: { d: MergedDay; today: string; planned: boolean; first: boolean }) {
  const t = useTheme();
  const session = !d.rest && d.muscles.length > 0;
  const done = d.status === 'done';
  // A planned rest day nobody logged was still a rest.
  const missed = d.status === 'missed' && !d.rest;
  const name = session ? musclesText(d.muscles) : done ? 'Gym' : d.rest ? 'Rest' : missed ? 'Not logged' : 'Open';
  const isToday = d.day === today;
  const small = d.swapped && d.planned ? `Planned ${musclesText(d.planned.muscles)}` : null;
  return (
    <View accessible accessibilityLabel={`${isToday ? 'Today' : d.weekday}: ${says(d, planned)}${small ? `. ${small}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 }}>
      <Text maxFontSizeMultiplier={1.2} style={{ width: 36, color: isToday ? t.text : t.muted, fontFamily: t.bold, fontSize: 14 }}>{d.weekday}</Text>
      <View style={{ width: 42, height: 60, alignItems: 'center', justifyContent: 'center' }}>
        {session && !missed || done ? <Slices muscles={d.muscles} size={42} ring={!done} /> : (
          <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg, borderWidth: 1, borderColor: t.line }}>
            {missed ? <X size={16} color={t.muted} strokeWidth={3} /> : d.rest ? <Moon size={16} color={STEEL} /> : null}
          </View>
        )}
      </View>
      <View style={{ flex: 1, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <View style={{ flex: 1 }}>
        <Txt style={{ color: session && !missed ? t.text : t.muted, fontFamily: session ? t.bold : t.body, fontSize: 17 }}>{name}</Txt>
        {small ? <Muted style={{ fontSize: 13, lineHeight: 18 }}>{small}</Muted> : null}
      </View>
      {STATE[d.status] && (d.status !== 'planned' || session) && (d.status !== 'missed' || missed) ? <Muted style={{ fontSize: 13, ...(isToday ? { color: t.text, fontFamily: t.bold } : {}) }}>{STATE[d.status]}</Muted> : null}
      </View>
    </View>
  );
}

export function CoachScreen() {
  const { rail, tall } = useLayout();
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
    return { turns: (must(chat)?.turns ?? []) as Turn[], plan: must(plan) as WeekPlanRow | null, logs: w.logs, gymDays: gymTarget(profile?.gym_days_target) };
  });
  useSaved(reload);
  const [planNote, setPlanNote] = useState<Note>(null);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [waiting, setWaiting] = useState<string | null>(null);
  const asking = useRef(false);
  /** The newest answer, shown from here until the saved talk has been read again. */
  const [fresh, setFresh] = useState<{ after: Turn[] | undefined; turns: Turn[] } | null>(null);
  const saved = useRef<Turn[] | undefined>(undefined);
  saved.current = data?.turns;
  const [planning, setPlanning] = useState(false);
  const [flagged, setFlagged] = useState<string | null>(null);
  const [open, setOpen] = useState<'week' | 'chat' | null>(null);
  if (!data) return <Screen onRefresh={reload}>{stale ? <NotLoaded onRetry={reload} /> : <ActivityIndicator color={t.accent} style={{ marginTop: 120 }} />}</Screen>;

  const turns = fresh && fresh.after === data.turns ? [...data.turns, ...fresh.turns] : data.turns;
  const { plan, changed } = livePlan(data.plan, data.logs, today, data.gymDays);
  const week = mergeWeek(plan, data.logs, today);
  const now = week.days.find(d => d.day === today);
  const names = now?.muscles.length ? musclesText(now.muscles) : 'Gym';
  // The title is today's session.
  // Three names or more would shrink the title: the discs under the bar show the rest.
  const brief = now && now.muscles.length > 2 ? `${muscleLabel(now.muscles[0])} + ${now.muscles.length - 1}` : names;
  const title: [string, string] = now?.status === 'done' ? [brief, 'done'] : !plan ? ['Plan', 'your week'] : now && !now.rest && now.muscles.length ? [brief, 'today'] : ['Rest', 'today'];

  const savePlan = (days: WeekPlanRow['days']) => supabase.from('coach_week_plans').upsert({ user_id: uid, week_start: monday, days, generated_at: new Date().toISOString() }, { onConflict: 'user_id,week_start' });
  async function makePlan() {
    if (!data) return;
    setPlanning(true);
    const days = fallbackPlan({ today, merged: week.days, logs: data.logs, gymLeft: Math.max(0, data.gymDays - week.completedGym) });
    const { error } = await savePlan(days);
    setPlanning(false);
    setPlanNote(error ? { text: `Plan not saved. ${OFFLINE}` } : null);
    reload();
  }
  async function send(raw: string) {
    const text = raw.trim();
    if (!text || asking.current) return;
    asking.current = true;
    setMessage('');
    setNote(null);
    setWaiting(text);
    try {
      // Coach answers from the saved plan: give it the one on screen.
      if (plan && changed) await savePlan(plan.days);
      const { reply: answer } = await askCoach(text);
      if (answer) setFresh({ after: saved.current, turns: [...(fresh && fresh.after === saved.current ? fresh.turns : []), { role: 'user', text }, { role: COACH, text: answer }] });
      setWaiting(null);
      await reload();
    } catch (e) {
      // Not over something typed while waiting.
      setMessage(m => (m.trim() ? m : text));
      setNote({ text: e instanceof Error && !/network/i.test(e.message) ? e.message : OFFLINE });
    }
    setWaiting(null);
    asking.current = false;
  }

  const act = !plan;
  const spoken = (d: MergedDay) => `${d.day === today ? 'Today' : d.weekday}: ${says(d, Boolean(plan))}`;
  const bar = week.days.map((d): BarbellDay => {
    const done = d.status === 'done';
    const session = !d.rest && d.muscles.length > 0;
    return {
      day: d.day,
      muscles: d.muscles,
      state: done ? 'done' : d.rest ? 'rest' : d.status === 'missed' ? (session ? 'missed' : 'open') : session ? 'planned' : d.day > today ? 'future' : 'open',
      isToday: d.day === today,
      text: spoken(d),
    };
  });
  const bubble = (text: string, faded?: boolean) => <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: t.accent, borderRadius: 18, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 10, opacity: faded ? 0.7 : 1 }}><Txt style={{ color: t.accentInk, fontFamily: t.bold }}>{text}</Txt></View>;
  const reply = (turn: Turn, i: number) =>
    turn.role === COACH ? (
      <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <CoachPlate />
        <View style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 18, borderBottomLeftRadius: 6, paddingLeft: 14, flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ flex: 1, paddingVertical: 12 }}><Txt>{coachText(turn.text)}</Txt></View>
          <View><IconBtn label="Report this reply" onPress={() => setFlagged(turn.text)}><Flag size={15} color={t.muted} /></IconBtn></View>
        </View>
      </View>
    ) : (
      <View key={i}>{bubble(turn.text)}</View>
    );
  // The page holds the last question and its answer; the rest of today's talk is one tap away.
  const lastAsk = waiting ? turns.length : Math.max(0, turns.map(x => x.role).lastIndexOf('user'));
  const asked = turns.slice(0, lastAsk).filter(x => x.role === 'user').length;
  return (
    <Screen onRefresh={reload} gap={rail ? 16 : 24}>
      <Offline stale={stale} />
      {flagged ? <ReportSheet title="Report this reply" line="It will be sent to us for review." facts={[{ Icon: MessageSquare, label: 'This reply' }, { Icon: Eye, label: 'We review' }]} kind="coach_reply" detail={flagged} onClose={() => setFlagged(null)} /> : null}
      <Cols gap={rail ? 16 : 24} stack={tall}>
        <Hero title={title}>
          <Slab label="This week's training">
            <Pressable accessibilityRole="button" accessibilityLabel={`This week: ${week.completedGym} of ${data.gymDays} gym days done. ${week.days.map(spoken).join(', ')}. Show the week`} onPress={() => setOpen('week')} android_ripple={{ color: 'rgba(127,127,127,0.25)' }} style={{ margin: -16, padding: 16, paddingBottom: 4, gap: 24, borderRadius: 16, overflow: 'hidden' }}>
              <SectionHead title="This week">
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Num size={18}>{`${week.completedGym}/${data.gymDays} done`}</Num>
                  <More />
                </View>
              </SectionHead>
              <View pointerEvents="none" importantForAccessibility="no-hide-descendants"><WeekBarbell key={plan?.generated_at ?? 'none'} days={bar} onDay={() => undefined} /></View>
            </Pressable>
            {act ? <Notice note={planNote} /> : null}
            {act ? <Btn label="Plan my week" onPress={makePlan} busy={planning} /> : null}
          </Slab>
        </Hero>

        <Slab label="Talk to Coach">
          <SectionHead title="Ask Coach" />
          {asked ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${asked} earlier ${asked === 1 ? 'question' : 'questions'} today. Show the whole talk`} onPress={() => setOpen('chat')} android_ripple={{ color: 'rgba(127,127,127,0.25)' }} style={{ minHeight: 48, marginVertical: -8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Muted>Earlier today</Muted>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Num size={18}>{asked}</Num><More /></View>
            </Pressable>
          ) : null}
          {turns.slice(lastAsk).map(reply)}
          {waiting ? (
            <>
              {bubble(waiting, true)}
              <View accessible accessibilityLabel="Coach is thinking" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CoachPlate />
                <ActivityIndicator color={t.muted} />
              </View>
            </>
          ) : null}
          <Notice note={note} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: t.line, borderRadius: 28, padding: 4, paddingLeft: 16 }}>
            <TextInput disableFullscreenUI accessibilityLabel="Message Coach" value={message} onChangeText={setMessage} maxLength={300} multiline placeholder={now && !now.rest && now.muscles.length ? `Why ${names.toLowerCase()} today?` : 'Ask me anything'} placeholderTextColor={t.muted} selectionColor={t.muted} cursorColor={t.accent} style={{ flex: 1, paddingVertical: 8, maxHeight: 140, color: t.text, fontFamily: t.body, fontSize: 16 }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ disabled: !message.trim() || Boolean(waiting) }} disabled={!message.trim() || Boolean(waiting)} onPress={() => send(message)} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: t.accent, opacity: message.trim() && !waiting ? 1 : 0.4 }}><ArrowUp size={20} color={t.accentInk} strokeWidth={2.5} /></Pressable>
          </View>
          {turns.length || waiting ? null : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
              {([['What should I train today?', 'Today', Dumbbell], ['High protein dinner ideas', 'Dinner', Drumstick]] as const).map(([q, short, Icon]) => <Pressable key={q} accessibilityRole="button" accessibilityLabel={q} onPress={() => send(q)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: t.line }}><Icon size={17} color={t.muted} /><Muted>{short}</Muted></Pressable>)}
            </ScrollView>
          )}
          <Muted style={{ fontSize: 13 }}>AI can be wrong. Not a doctor.</Muted>
        </Slab>
      </Cols>
      {open === 'week' ? (
        <Sheet title="This week" onClose={() => setOpen(null)}>
          <View accessible accessibilityLabel={`${week.completedGym} of ${data.gymDays} gym days done`}><Big size={56} unit={`/ ${data.gymDays} gym days`}>{week.completedGym}</Big></View>
          {/* The week as a bar standing on its end, a plate per day. */}
          <View style={{ paddingVertical: 10 }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 65, top: 0, bottom: 0, width: 8, borderRadius: 4, backgroundColor: STEEL }} />
            {[{ top: 6 }, { bottom: 6 }].map((at, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 57, width: 24, height: 6, borderRadius: 2, backgroundColor: STEEL, ...at }} />)}
            {week.days.map((d, i) => <DayLine key={d.day} first={!i} d={d} today={today} planned={Boolean(plan)} />)}
          </View>
          <Notice note={planNote} />
          <Btn kind={act ? 'primary' : 'outline'} label={act ? 'Plan my week' : 'Plan the rest again'} onPress={makePlan} busy={planning} />
        </Sheet>
      ) : null}
      {open === 'chat' ? (
        <Sheet title="Today with Coach" onClose={() => setOpen(null)}>
          {turns.map(reply)}
          <Notice note={note} />
        </Sheet>
      ) : null}
    </Screen>
  );
}
