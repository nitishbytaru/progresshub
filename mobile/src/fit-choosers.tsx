import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, FlatList, Image, Pressable, ScrollView, Text, TextInput, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { EXERCISE_PHOTOS } from './exercise-photos';
import { Check, Drumstick, Dumbbell, Egg, Leaf, Milk, Minus, Moon, Plus } from './icons';
import type { Diet } from '../../src/lib/fit-foods';
import { DIET_LABEL } from '../../src/lib/fit-foods';
import { ACTIVITY, type Activity } from '../../src/lib/fit-nutrition';
import type { FitLog } from '../../src/lib/fit-stats';
import { MUSCLES, muscleLabel, type Muscle } from '../../src/lib/fit-units';
import { addDays } from '../../src/lib/progress';
import { fmtDateShort } from '../../src/lib/format';
import { useTheme } from './theme';

/**
 * Fit's choosers (FIT-DESIGN.md, "The Loaded Bar"). Each kind of choice has its own piece of gym kit.
 * Chalk marks what's chosen; plate colours only ever mean a muscle.
 */

/** Muscle data colours (IWF plates). */
export const PLATE: Record<Muscle, { fill: string; ink: string }> = {
  chest: { fill: '#d7262e', ink: '#ffffff' },
  back: { fill: '#1e5bc6', ink: '#ffffff' },
  shoulders: { fill: '#2f8f4e', ink: '#141414' },
  biceps: { fill: '#f2711c', ink: '#141414' },
  triceps: { fill: '#8b4fd8', ink: '#ffffff' },
  legs: { fill: '#f2c230', ink: '#141414' },
};
const STEEL = '#9aa3ad';

type IconType = typeof Dumbbell;

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** Follows `to` with a short overshoot, like a plate hitting the collar. Jumps when motion is reduced. */
function useClank(to: number, from = to) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(from));
  useEffect(() => {
    if (reduce) {
      v.setValue(to);
      return;
    }
    const run = Animated.spring(v, { toValue: to, stiffness: 260, damping: 17, mass: 1, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [to, reduce, v]);
  return v;
}

/** A choice that dips under the thumb. */
function Tap({ on, role = 'radio', label, onPress, style, children }: { on: boolean; role?: 'radio' | 'checkbox'; label: string; onPress: () => void; style?: ViewStyle; children: ReactNode }) {
  const [down, setDown] = useState(false);
  const scale = useClank(down ? 0.94 : 1);
  return (
    <Pressable accessibilityRole={role} accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} onPressIn={() => setDown(true)} onPressOut={() => setDown(false)} style={style}>
      <Animated.View style={{ flex: 1, transform: [{ scale }] }}>{children}</Animated.View>
    </Pressable>
  );
}

const Group = ({ label, style, children }: { label: string; style?: ViewStyle; children: ReactNode }) => (
  <View accessibilityRole="radiogroup" accessibilityLabel={label} style={style}>{children}</View>
);

/** Stamped capitals, the way a plate is marked. No lineHeight: it would outgrow the capped font at large text sizes. */
function Stamp({ children, size = 22, color, center }: { children: ReactNode; size?: number; color?: string; center?: boolean }) {
  const t = useTheme();
  return <Text maxFontSizeMultiplier={1.3} style={{ color: color ?? t.text, fontFamily: t.display, fontSize: size, includeFontPadding: false, textTransform: 'uppercase', textAlign: center ? 'center' : 'left' }}>{children}</Text>;
}

/** Section title: a rim label on the left, the current answer stamped on the right. */
export function Rim({ label, value }: { label: string; value?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12 }}>
      <Text accessibilityRole="header" style={{ color: t.muted, fontFamily: t.bold, fontSize: 12, letterSpacing: 1.7, textTransform: 'uppercase' }}>{label}</Text>
      {value ? <Stamp>{value}</Stamp> : null}
    </View>
  );
}

/** A bumper plate seen face on. Off, it's the bare rim. */
function PlateFace({ color, on, size }: { color: string; on: boolean; size: number }) {
  const t = useTheme();
  const turn = useClank(on ? 1 : 0);
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }, { scale: turn.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }] }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        {on ? (
          <>
            <Circle cx={32} cy={32} r={32} fill={color} />
            <Circle cx={32} cy={32} r={29.5} fill="none" stroke="#000000" strokeOpacity={0.3} strokeWidth={5} />
            <Circle cx={32} cy={32} r={17} fill="none" stroke="#000000" strokeOpacity={0.18} strokeWidth={2} />
            <Rect x={29.5} y={8} width={5} height={8} rx={2.5} fill="#000000" fillOpacity={0.4} />
          </>
        ) : (
          <>
            <Circle cx={32} cy={32} r={29} fill={t.bg} stroke={color} strokeWidth={5} />
            <Rect x={29.5} y={50} width={5} height={7} rx={2.5} fill={color} />
          </>
        )}
        <Circle cx={32} cy={32} r={9} fill={t.bg} stroke={STEEL} strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
}

function BarPlate({ color, from }: { color: string; from: number }) {
  const x = useClank(0, from);
  return <Animated.View style={{ width: 13, height: 60, borderRadius: 3, marginHorizontal: 1.5, backgroundColor: color, borderWidth: 2, borderColor: 'rgba(0,0,0,0.28)', transform: [{ translateX: x }] }} />;
}

/** The signature: each muscle picked slides a plate onto both sleeves. */
function LoadedBar({ muscles }: { muscles: Muscle[] }) {
  const collar = <View style={{ width: 8, height: 26, borderRadius: 2, backgroundColor: STEEL }} />;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ height: 72, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: STEEL }} />
      <View style={{ flex: 1, flexDirection: 'row-reverse' }}>{muscles.map(m => <BarPlate key={m} color={PLATE[m].fill} from={-120} />)}</View>
      {collar}
      <View style={{ width: 52 }} />
      {collar}
      <View style={{ flex: 1, flexDirection: 'row' }}>{muscles.map(m => <BarPlate key={m} color={PLATE[m].fill} from={120} />)}</View>
    </View>
  );
}

/** Every muscle trained today: plates to pick, and the bar they load. */
export function MuscleRack({ picked, onToggle }: { picked: Muscle[]; onToggle: (m: Muscle) => void }) {
  const t = useTheme();
  return (
    <View style={{ gap: 12 }}>
      <Rim label="What did you hit?" value={`${picked.length} / ${MUSCLES.length}`} />
      <LoadedBar muscles={picked} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MUSCLES.map(m => {
          const on = picked.includes(m);
          return (
            <Tap key={m} role="checkbox" on={on} label={muscleLabel(m)} onPress={() => onToggle(m)} style={{ flexBasis: '30%', flexGrow: 1, height: 118 }}>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.soft : 'transparent' }}>
                <PlateFace color={PLATE[m].fill} on={on} size={64} />
                <Text maxFontSizeMultiplier={1.2} style={{ color: on ? t.text : t.muted, fontFamily: t.bold, fontSize: 14 }}>{muscleLabel(m)}</Text>
              </View>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

/** One muscle at a time: a row of plates with the answer stamped above. */
export function MuscleRow({ value, onPick }: { value: Muscle; onPick: (m: Muscle) => void }) {
  return (
    <View style={{ gap: 10 }}>
      <Rim label="Muscle" value={muscleLabel(value)} />
      <Group label="Muscle for the set" style={{ flexDirection: 'row' }}>
        {MUSCLES.map(m => (
          <Tap key={m} on={m === value} label={muscleLabel(m)} onPress={() => onPick(m)} style={{ flex: 1, height: 52 }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><PlateFace color={PLATE[m].fill} on={m === value} size={44} /></View>
          </Tap>
        ))}
      </Group>
    </View>
  );
}

/** Gym or rest, as two cards you can hit with a tired thumb. */
export function GymOrRest({ gym, onPick }: { gym: boolean; onPick: (gym: boolean) => void }) {
  const t = useTheme();
  const cards = [
    { v: true, name: 'Hit the gym', sub: 'Load the bar', Icon: Dumbbell },
    { v: false, name: 'Rest day', sub: 'Just the weight', Icon: Moon },
  ];
  return (
    <Group label="Gym today" style={{ flexDirection: 'row', gap: 10 }}>
      {cards.map(({ v, name, sub, Icon }) => {
        const on = v === gym;
        const ink = on ? t.accentInk : t.text;
        return (
          <Tap key={name} on={on} label={name} onPress={() => onPick(v)} style={{ flex: 1, minHeight: 136 }}>
            <View style={{ flex: 1, justifyContent: 'space-between', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Icon size={34} color={ink} />
                <Hub on={on} ink={t.accentInk} />
              </View>
              <View>
                <Stamp size={26} color={ink}>{name}</Stamp>
                <Text maxFontSizeMultiplier={1.3} style={{ color: on ? t.accentInk : t.muted, fontFamily: t.body, fontSize: 13 }}>{sub}</Text>
              </View>
            </View>
          </Tap>
        );
      })}
    </Group>
  );
}

/** Radio button drawn as a plate: steel rim, and a hub that drops in. */
function Hub({ on, ink }: { on: boolean; ink?: string }) {
  const t = useTheme();
  const scale = useClank(on ? 1 : 0);
  return (
    <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 3, alignItems: 'center', justifyContent: 'center', borderColor: on ? ink ?? t.accent : STEEL }}>
      <Animated.View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: ink ?? t.accent, transform: [{ scale }] }} />
    </View>
  );
}

const DIETS: { value: Diet; hint: string; Icon: IconType }[] = [
  { value: 'vegan', hint: 'Plants only', Icon: Leaf },
  { value: 'veg', hint: 'Plants and dairy', Icon: Milk },
  { value: 'egg', hint: 'Plants, dairy and eggs', Icon: Egg },
  { value: 'nonveg', hint: 'Everything, meat and fish too', Icon: Drumstick },
];
export function DietList({ value, onPick }: { value: Diet; onPick: (d: Diet) => void }) {
  const t = useTheme();
  return (
    <Group label="Diet" style={{ gap: 8 }}>
      {DIETS.map(({ value: d, hint, Icon }) => {
        const on = d === value;
        return (
          <Tap key={d} on={on} label={`${DIET_LABEL[d]}. ${hint}`} onPress={() => onPick(d)} style={{ minHeight: 64 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.soft : 'transparent' }}>
              <Hub on={on} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontFamily: t.bold, fontSize: 16 }}>{DIET_LABEL[d]}</Text>
                <Text style={{ color: t.muted, fontFamily: t.body, fontSize: 13 }}>{hint}</Text>
              </View>
              <Icon size={26} color={on ? t.text : t.muted} />
            </View>
          </Tap>
        );
      })}
    </Group>
  );
}

/** Three or four equal tiles with an icon each. */
export function IconTiles<T extends string>({ label, options, value, onPick, height = 92 }: { label: string; options: { value: T; label: string; Icon: IconType }[]; value: T; onPick: (v: T) => void; height?: number }) {
  const t = useTheme();
  return (
    <Group label={label} style={{ flexDirection: 'row', gap: 8 }}>
      {options.map(({ value: v, label: name, Icon }) => {
        const on = v === value;
        const ink = on ? t.accentInk : t.text;
        return (
          <Tap key={v} on={on} label={name} onPress={() => onPick(v)} style={{ flex: 1, minHeight: height }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 2, borderRadius: 16, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
              <Icon size={28} color={ink} />
              <Text numberOfLines={2} maxFontSizeMultiplier={1} style={{ color: ink, fontFamily: t.bold, fontSize: 13, textAlign: 'center' }}>{name}</Text>
            </View>
          </Tap>
        );
      })}
    </Group>
  );
}

/** Two ways, one chalk block that slides between them. */
export function SlideSwitch<T extends string>({ label, options, value, onPick }: { label: string; options: [{ value: T; label: string; Icon?: IconType }, { value: T; label: string; Icon?: IconType }]; value: T | undefined; onPick: (v: T) => void }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const at = useClank(value === options[1].value ? 1 : 0);
  const half = width / 2;
  return (
    <Group label={label} style={{ height: 64, borderRadius: 18, borderWidth: 1, borderColor: t.line, padding: 4, backgroundColor: t.bg }}>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, flexDirection: 'row' }}>
        {value ? <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: half, borderRadius: 14, backgroundColor: t.accent, transform: [{ translateX: Animated.multiply(at, half) }] }} /> : null}
        {options.map(({ value: v, label: name, Icon }) => {
          const ink = v === value ? t.accentInk : t.muted;
          return (
            <Tap key={v} on={v === value} label={name} onPress={() => onPick(v)} style={{ flex: 1 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {Icon ? <Icon size={22} color={ink} /> : null}
                <Stamp size={24} color={ink}>{name}</Stamp>
              </View>
            </Tap>
          );
        })}
      </View>
    </Group>
  );
}

/** Activity as a rack that climbs: the further up, the more work. */
export function ActivityLadder({ value, onPick }: { value: Activity; onPick: (a: Activity) => void }) {
  const t = useTheme();
  const steps = Object.keys(ACTIVITY) as Activity[];
  const at = steps.indexOf(value);
  return (
    <View style={{ gap: 10 }}>
      <Rim label="Activity" value={ACTIVITY[value].label} />
      <Group label="Activity" style={{ flexDirection: 'row', gap: 6, height: 96 }}>
        {steps.map((a, i) => (
          <Tap key={a} on={a === value} label={`${ACTIVITY[a].label}. ${ACTIVITY[a].hint}`} onPress={() => onPick(a)} style={{ flex: 1 }}>
            <View style={{ flex: 1, justifyContent: 'flex-end' }}>
              <View style={{ height: 24 + i * 18, borderRadius: 8, backgroundColor: i === at ? t.accent : i < at ? 'rgba(244,244,242,0.45)' : t.track }} />
            </View>
          </Tap>
        ))}
      </Group>
      <Text style={{ color: t.muted, fontFamily: t.body, fontSize: 14 }}>{ACTIVITY[value].hint}</Text>
    </View>
  );
}

/** Gym days a week: seven pegs on a rail. Tap the last loaded peg again to take it off. */
export function DayPegs({ value, onPick }: { value: number; onPick: (n: number) => void }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Rim label="Gym days a week" value={`${value} / 7`} />
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 3, backgroundColor: STEEL }} />
        {[1, 2, 3, 4, 5, 6, 7].map(n => (
          <Tap key={n} on={n === value} label={`${n} ${n === 1 ? 'day' : 'days'} a week`} onPress={() => onPick(n === value ? n - 1 : n)} style={{ flex: 1, height: 56 }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: n <= value ? t.accent : STEEL, backgroundColor: n <= value ? t.accent : t.panel }}>
                <Stamp size={18} color={n <= value ? t.accentInk : t.muted}>{n}</Stamp>
              </View>
            </View>
          </Tap>
        ))}
      </View>
    </View>
  );
}

/** Steps on from what's typed, or from the `start` hint when the field is empty. */
export function nudge(value: string, dir: 1 | -1, { step, start, min, max }: { step: number; start: number; min: number; max: number }) {
  const now = Number(value.replace(',', '.'));
  const next = (value.trim() && Number.isFinite(now) ? now : start) + dir * step;
  return String(Math.round(Math.max(min, Math.min(max, next)) * 10) / 10);
}

/** A big stamped number with plus and minus. Hold to run; tap the number to type it. */
export function Stepper({ label, unit, value, onChange, step, start, min = 0, max, size = 40 }: { label: string; unit?: string; value: string; onChange: (v: string) => void; step: number; start: number; min?: number; max: number; size?: number }) {
  const t = useTheme();
  const [focus, setFocus] = useState(false);
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const stop = () => clearInterval(timer.current);
  useEffect(() => stop, []);
  const go = (dir: 1 | -1) => latest.current.onChange(nudge(latest.current.value, dir, { step, start, min, max }));
  const button = (dir: 1 | -1, Icon: IconType) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${step} ${dir > 0 ? 'more' : 'less'}`}
      onPress={() => go(dir)}
      onLongPress={() => { stop(); timer.current = setInterval(() => go(dir), 80); }}
      onPressOut={stop}
      style={({ pressed }) => ({ width: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: pressed ? t.accent : t.track })}>
      {({ pressed }) => <Icon size={24} color={pressed ? t.accentInk : t.text} />}
    </Pressable>
  );
  return (
    <View style={{ gap: 8 }}>
      <Rim label={unit ? `${label}, ${unit}` : label} />
      <View style={{ flexDirection: 'row', minHeight: size + 32, padding: 6, gap: 4, borderRadius: 18, borderWidth: focus ? 2 : 1, borderColor: focus ? t.accent : t.line, backgroundColor: t.bg }}>
        {button(-1, Minus)}
        <TextInput
          accessibilityLabel={unit ? `${label}, ${unit}` : label}
          value={value}
          onChangeText={onChange}
          placeholder={String(start)}
          placeholderTextColor="rgba(244,244,242,0.5)"
          keyboardType={step % 1 ? 'decimal-pad' : 'number-pad'}
          selectTextOnFocus
          selectionColor={t.muted}
          cursorColor={t.accent}
          maxFontSizeMultiplier={1.2}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{ flex: 1, minWidth: 0, padding: 0, textAlign: 'center', color: t.text, fontFamily: t.num, fontSize: size, fontVariant: ['tabular-nums'] }}
        />
        {button(1, Plus)}
      </View>
    </View>
  );
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** The last two weeks. Each logged day shows the plates it loaded. */
export function DayRack({ today, day, logs, onPick, count = 14 }: { today: string; day: string; logs: FitLog[]; onPick: (d: string) => void; count?: number }) {
  const t = useTheme();
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ gap: 8 }}>
      {Array.from({ length: count }, (_, i) => addDays(today, i - count + 1)).map(d => {
        const on = d === day;
        const log = logs.find(l => l.day === d);
        const ink = on ? t.accentInk : t.text;
        const did = !log ? 'not logged' : !log.gym ? 'rest day' : log.muscles.map(muscleLabel).join(', ') || 'gym day';
        return (
          <Tap key={d} on={on} label={`${d === today ? 'Today' : fmtDateShort(d)}, ${did}`} onPress={() => onPick(d)} style={{ width: 64, height: 100 }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderStyle: log || on ? 'solid' : 'dashed', borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : t.panel }}>
              <Text maxFontSizeMultiplier={1.2} style={{ color: on ? t.accentInk : t.muted, fontFamily: t.bold, fontSize: 12 }}>{d === today ? 'Today' : WEEKDAYS[new Date(`${d}T00:00:00Z`).getUTCDay()]}</Text>
              <Stamp size={30} color={ink}>{Number(d.slice(8))}</Stamp>
              <View style={{ height: 14, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                {log?.gym ? (
                  (log.muscles.length ? log.muscles.map(m => PLATE[m].fill) : [STEEL]).map(c => <View key={c} style={{ width: 7, height: 14, borderRadius: 2, backgroundColor: c }} />)
                ) : log ? (
                  <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: ink }} />
                ) : null}
              </View>
            </View>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

export type ExerciseChoice = { key: string; name: string; muscle: Muscle };

/** Start and end frames; the picked one moves between them. */
function ExercisePhoto({ ex, move }: { ex: ExerciseChoice; move: boolean }) {
  const reduce = useReduceMotion();
  const [end] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!move || reduce) {
      end.setValue(0);
      return;
    }
    const to = (toValue: number) => Animated.timing(end, { toValue, duration: 260, delay: 620, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, [move, reduce, end]);
  const photos = EXERCISE_PHOTOS[ex.key];
  if (!photos) return <View style={{ height: 104, alignItems: 'center', justifyContent: 'center', backgroundColor: PLATE[ex.muscle].fill }}><Dumbbell size={44} color={PLATE[ex.muscle].ink} /></View>;
  return (
    <View style={{ height: 104, backgroundColor: '#ffffff' }}>
      <Image source={photos[0]} resizeMode="cover" style={{ width: '100%', height: 104 }} />
      {move ? <Animated.Image source={photos[1]} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: 104, opacity: end }} /> : null}
    </View>
  );
}

/** Photo cards for one muscle's exercises. Remount (key) when the muscle changes. */
export function ExerciseCards({ choices, value, onPick }: { choices: ExerciseChoice[]; value: string | null; onPick: (key: string) => void }) {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Rim label="Exercise" value={choices.find(e => e.key === value)?.name} />
      <FlatList
        horizontal
        data={choices}
        extraData={value}
        keyExtractor={e => e.key}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={3}
        accessibilityRole="radiogroup"
        accessibilityLabel="Exercise"
        contentContainerStyle={{ gap: 10 }}
        renderItem={({ item: e }) => {
          const on = e.key === value;
          return (
            <Tap on={on} label={e.name} onPress={() => onPick(e.key)} style={{ width: 144, height: 164 }}>
              <View style={{ flex: 1, overflow: 'hidden', borderRadius: 16, borderWidth: on ? 3 : 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : t.bg }}>
                <ExercisePhoto ex={e} move={on} />
                {on ? <View style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: t.accentInk }}><Check size={16} color={t.accent} /></View> : null}
                <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 10 }}>
                  <Text numberOfLines={2} maxFontSizeMultiplier={1.2} style={{ color: on ? t.accentInk : t.text, fontFamily: t.bold, fontSize: 14 }}>{e.name}</Text>
                </View>
              </View>
            </Tap>
          );
        }}
      />
    </View>
  );
}
