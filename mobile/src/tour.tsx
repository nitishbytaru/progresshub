import React, { useEffect, useState, type ReactNode } from 'react';
import { Animated, DeviceEventEmitter, Easing, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from './auth';
import { Circuit } from './circuit';
import { PlateFace } from './log-plate';
import { useReduceMotion } from './motion';
import { ProductSwitch } from './product';
import { Lane } from './screens/analytics';
import { ShareCard } from './share-card';
import { supabase } from './supabase';
import { PODIUM, SUBJECT, race as t } from './theme';
import { Bar, Btn, Muted, useLayout } from './ui';
import { ArrowLeftRight, ChartSpline, Plus, Share2, Trophy, UserRound } from './icons';

export const TOUR_EVENT = 'progresshub:tour';
/** How long a new creator uses the app before the tour is offered. */
const OFFER_AFTER_MS = 10_000;
/** Contrast highlight, for the tutorial only (DESIGN.md exception). */
const TOUR = '#ff2e93';

/** Breathes, to point at the one thing a step is about. */
function Pulse({ children }: { children: ReactNode }) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce) return;
    const leg = (toValue: number) => Animated.timing(v, { toValue, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const run = Animated.loop(Animated.sequence([leg(1), leg(0)]));
    run.start();
    return () => run.stop();
  }, [v, reduce]);
  return <Animated.View style={{ padding: 6, borderWidth: 2, borderColor: TOUR, borderRadius: 16, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }] }}>{children}</Animated.View>;
}
/** The value a demo grows to, shortly after its step opens. */
function useGrow(from: number, to: number) {
  const [v, setV] = useState(from);
  useEffect(() => {
    const id = setTimeout(() => setV(to), 450);
    return () => clearTimeout(id);
  }, [to]);
  return v;
}
function Road() {
  const reduce = useReduceMotion();
  const [pct, setPct] = useState(reduce ? 62 : 8);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setPct(p => (p >= 62 ? 62 : p + 1)), 28);
    return () => clearInterval(id);
  }, [reduce]);
  return <Circuit pct={pct} height={140} />;
}
const Deadline = () => <View style={{ alignSelf: 'stretch' }}><Lane big label="Your pace" perDay={5200} share={useGrow(0.2, 0.86)} tag="4 days early" color={SUBJECT.distance} /></View>;
const Ranks = () => (
  <View style={{ alignSelf: 'stretch', gap: 14 }}>
    {[92, 74, 51].map((pct, i) => (
      <View key={pct} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: PODIUM[i], alignItems: 'center', justifyContent: 'center' }}><Text allowFontScaling={false} style={{ color: t.bg, fontFamily: t.bold, fontSize: 13 }}>{i + 1}</Text></View>
        <View style={{ flex: 1 }}><Bar height={8} pct={pct} color={i === 1 ? SUBJECT.distance : SUBJECT.distanceDim} /></View>
      </View>
    ))}
  </View>
);
const Post = () => (
  <View style={{ width: 268, borderWidth: 1, borderColor: t.line, borderRadius: 8, overflow: 'hidden' }}>
    <ShareCard label="A sample share card" p={{ headline: 'My race to 500K', handle: 'you', avatarUrl: null, dateLabel: 'Today', hero: '310K', heroUnit: 'impressions', accent: SUBJECT.distance, stats: [], lap: { pct: 62, plates: [{ value: '62%', unit: 'of 500K' }, { value: '36', unit: 'days' }] }, racers: [], grid: '', site: 'progresshub.space' }} />
  </View>
);
const Chat = () => (
  <View style={{ alignSelf: 'stretch', gap: 10 }}>
    <View style={{ alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 16, backgroundColor: t.accent }}><Text style={{ color: t.accentInk, fontFamily: t.bold, fontSize: 16 }}>31200</Text></View>
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 16, borderWidth: 1, borderColor: t.line }}><Text style={{ color: t.text, fontFamily: t.body, fontSize: 16 }}>Logged. +1,400 today</Text></View>
  </View>
);

type Place = 'name' | 'photo' | 'log' | 'analytics' | 'ranks' | 'share';
const TABS = [{ at: 'analytics', Icon: ChartSpline, label: 'Analytics' }, { at: 'ranks', Icon: Trophy, label: 'Ranks' }, { at: 'share', Icon: Share2, label: 'Share' }] as const;
/** The app as a small map, with the place this step is about lit up: it says where to tap. */
function Where({ at }: { at: Place }) {
  const spot = (on: boolean) => ({ borderWidth: 2, borderRadius: 8, borderColor: on ? TOUR : 'transparent', opacity: on ? 1 : 0.35, padding: 4 }) as const;
  return (
    <View style={{ alignSelf: 'center', width: 200, borderWidth: 1, borderColor: t.line, borderRadius: 16, padding: 8, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={[spot(at === 'name'), { flexDirection: 'row', alignItems: 'center', gap: 5 }]}><Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.bold, fontSize: 11 }}>progresshub X</Text><ArrowLeftRight size={11} color={t.text} /></View>
        <View style={spot(at === 'photo')}><UserRound size={16} color={t.text} /></View>
      </View>
      <View style={[spot(at === 'log'), { alignSelf: 'flex-end' }]}><Plus size={18} color={t.text} strokeWidth={3} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: t.line, paddingTop: 8 }}>
        {TABS.map(({ at: tab, Icon, label }) => <View key={tab} style={[spot(at === tab), { width: 58, alignItems: 'center' }]}><Icon size={16} color={t.text} /><Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.body, fontSize: 9 }}>{label}</Text></View>)}
      </View>
    </View>
  );
}

const STEPS: { title: string; /** Where it is in the app. */ at: Place; /** For screen readers: the picture and the map say it. */ meaning: string; Demo: () => ReactNode }[] = [
  { title: 'Log daily', at: 'log', meaning: 'This button saves your X analytics total, once a day. It shows a tick when today is logged.', Demo: () => <Pulse><PlateFace on="X" done={false} /></Pulse> },
  { title: 'Watch your road', at: 'analytics', meaning: 'Analytics shows how far you are on the road to 500K, and your gain each day.', Demo: Road },
  { title: 'Beat a deadline', at: 'analytics', meaning: 'Pick a day at the end of Analytics. Your pace races the pace that day needs.', Demo: Deadline },
  { title: 'Climb the ranks', at: 'ranks', meaning: 'Every creator racing to 500K is on Ranks.', Demo: Ranks },
  { title: 'Post on X', at: 'share', meaning: 'Pick a card on Share and post it to X.', Demo: Post },
  { title: 'Switch to Fit', at: 'name', meaning: 'Tap the name at the top for your training and food. Tap it again to come back.', Demo: () => <Pulse><View pointerEvents="none"><ProductSwitch on="X" theme={t} onPick={() => undefined} /></View></Pulse> },
  { title: 'Log by chat', at: 'photo', meaning: 'Link Telegram in your profile to log by message and get reminders.', Demo: Chat },
];

/** The guided tour. Offered once after ten seconds in the X app; Profile replays it any time. */
export function Tour({ offer }: { offer: boolean }) {
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  const { rail } = useLayout();
  const uid = session?.user.id ?? '';
  const done = session?.user.user_metadata?.tutorial_done === true;
  const [step, setStep] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const key = `tour:${uid}`;

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(TOUR_EVENT, () => setStep(0));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!uid || done || !offer) return;
    const timer = setTimeout(() => AsyncStorage.getItem(key).then(v => v || setAsking(true)).catch(() => undefined), OFFER_AFTER_MS);
    return () => clearTimeout(timer);
  }, [uid, done, offer, key]);

  /** Taken or declined, it is never offered again, here or on the website. */
  const finish = () => {
    setStep(null);
    setAsking(false);
    AsyncStorage.setItem(key, '1').catch(() => undefined);
    if (!done) supabase.auth.updateUser({ data: { tutorial_done: true } }).catch(() => undefined);
  };
  const at = step === null ? null : STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <>
      {asking && offer && step === null ? (
        <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: rail ? 100 + insets.left : 16, right: 16 + insets.right, bottom: 16 + (rail ? insets.bottom : 0), maxWidth: 440, gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: TOUR, backgroundColor: t.bg }}>
          <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 17 }}>Want a quick tour?</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Btn label="Show me" onPress={() => { setAsking(false); setStep(0); }} /></View>
            <Btn kind="outline" label="Skip" onPress={finish} />
          </View>
        </View>
      ) : null}
      <Modal visible={at !== null} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={finish}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 16, paddingTop: 16 + insets.top, paddingBottom: 16 + insets.bottom, backgroundColor: 'rgba(0,0,0,0.88)' }}>
          {at ? (
            <ScrollView showsVerticalScrollIndicator={false} style={{ flexGrow: 0, width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: 16, borderWidth: 1, borderColor: t.line, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View accessible accessibilityLabel={`Step ${step! + 1} of ${STEPS.length}`} style={{ flexDirection: 'row', gap: 6 }}>
                  {STEPS.map((s, i) => <View key={s.title} style={{ width: i === step ? 20 : 6, height: 6, borderRadius: 3, backgroundColor: i === step ? TOUR : i < step! ? t.text : t.track }} />)}
                </View>
                <Pressable accessibilityRole="button" onPress={finish} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, marginRight: -12 }}><Muted>Skip</Muted></Pressable>
              </View>
              <View key={step} importantForAccessibility="no-hide-descendants" style={{ height: 176, alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}><at.Demo /></View>
              <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${at.title}. ${at.meaning}`} style={{ gap: 12 }}>
                <Text accessibilityRole="header" style={{ color: t.text, fontFamily: t.bold, fontSize: 20 }}>{at.title}</Text>
                <Where at={at.at} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {step ? <Btn kind="outline" label="Back" onPress={() => setStep(step - 1)} /> : null}
                <View style={{ flex: 1 }}><Btn label={last ? 'Done' : 'Next'} onPress={() => (last ? finish() : setStep(step! + 1))} /></View>
              </View>
            </ScrollView>
          ) : null}
        </View>
      </Modal>
    </>
  );
}
