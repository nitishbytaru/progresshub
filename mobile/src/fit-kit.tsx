import React, { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { worksOn } from '../../src/lib/fit-next';
import Svg, { Circle, Path } from 'react-native-svg';
import { EXERCISE_PHOTOS } from './exercise-photos';
import { EXERCISES, borrowed, type Exercise, type CustomExerciseRow, customKey } from '../../src/lib/fit-exercises';
import type { WorkoutSet } from '../../src/lib/fit-sheet';
import { muscleLabel, type Muscle } from '../../src/lib/fit-units';
import { Dumbbell, Moon, Plus, X } from './icons';
import { useReduceMotion } from './motion';
import { STEEL, VIZ, useTheme } from './theme';
import { useLayout } from './ui';

/** Fit's shared pieces: plates, the barbell, section titles. Plate colours only ever mean a muscle. */
export const PLATE: Record<Muscle, { fill: string; ink: string }> = {
  chest: { fill: '#d7262e', ink: '#ffffff' },
  back: { fill: '#1e5bc6', ink: '#ffffff' },
  shoulders: { fill: '#2f8f4e', ink: '#141414' },
  biceps: { fill: '#f2711c', ink: '#141414' },
  triceps: { fill: '#8b4fd8', ink: '#ffffff' },
  arms: { fill: '#22c1c9', ink: '#141414' },
  legs: { fill: '#f2c230', ink: '#141414' },
  abs: { fill: '#f06ba8', ink: '#141414' },
};

/** Follows `to` with a short overshoot, like a plate hitting the collar. Jumps when motion is reduced. */
export function useClank(to: number, from = to, delay = 0, dead = false) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(from));
  useEffect(() => {
    if (reduce) {
      v.setValue(to);
      return;
    }
    const run = Animated.spring(v, { toValue: to, stiffness: 260, damping: 17, mass: 1, delay, overshootClamping: dead, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [to, reduce, v, delay, dead]);
  return v;
}

/** A choice that dips under the thumb. */
export function Tap({ on, role = 'radio', label, onPress, style, children, disabled }: { on?: boolean; role?: 'radio' | 'checkbox' | 'button'; label: string; onPress: () => void; style?: ViewStyle; children: ReactNode; disabled?: boolean }) {
  const [down, setDown] = useState(false);
  const scale = useClank(down ? 0.94 : 1);
  return (
    <Pressable accessibilityRole={role} accessibilityState={{ ...(role === 'button' ? {} : { checked: on }), disabled }} accessibilityLabel={label} disabled={disabled} onPress={onPress} onPressIn={() => setDown(true)} onPressOut={() => setDown(false)} style={style}>
      <Animated.View style={{ flex: 1, transform: [{ scale }] }}>{children}</Animated.View>
    </Pressable>
  );
}

/** Stamped capitals, the way a plate is marked. No lineHeight: it would outgrow the capped font at large text sizes. */
export function Stamp({ children, size = 22, color, center, lines, header }: { children: ReactNode; size?: number; color?: string; center?: boolean; lines?: number; header?: boolean }) {
  const t = useTheme();
  return <Text accessibilityRole={header ? 'header' : undefined} numberOfLines={lines} maxFontSizeMultiplier={1.3} style={{ color: color ?? t.text, fontFamily: t.display, fontSize: size, includeFontPadding: false, textTransform: 'uppercase', textAlign: center ? 'center' : 'left' }}>{children}</Text>;
}

/** A number in the display face, as written (units stay lower case). */
export function Big({ children, size = 24, color, unit }: { children: ReactNode; size?: number; color?: string; unit?: string }) {
  const t = useTheme();
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={{ color: color ?? t.text, fontFamily: t.num, fontSize: size, includeFontPadding: false, fontVariant: ['tabular-nums'] }}>
      {children}
      {unit ? <Text style={{ color: t.muted, fontSize: Math.max(14, size * 0.36) }}>{` ${unit}`}</Text> : null}
    </Text>
  );
}

export type Fact = { value: string; unit?: string; word: string; when: string; say: string; tone?: string };
/** A window's numbers side by side, each with the words that say what it is: "0.6 kg, lost, this week". */
export function WordFacts({ facts }: { facts: Fact[] }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', paddingTop: 16, paddingBottom: 4 }}>
      {facts.map((f, i) => (
        <View key={f.when} accessible accessibilityLabel={f.say} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: t.line }}>
          <Big size={36} unit={f.unit}>{f.value}</Big>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: f.tone ?? t.text, fontFamily: t.bold, fontSize: 15, marginTop: 4 }}>{f.word}</Text>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: t.muted, fontFamily: t.body, fontSize: 13, lineHeight: 20 }}>{f.when}</Text>
        </View>
      ))}
    </View>
  );
}

/** Every section opens the same way: a stamped title, its one number or control on the right. */
export function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <Stamp header size={28}>{title}</Stamp>
      {typeof children === 'string' ? <Big size={18} color={t.muted}>{children}</Big> : children}
    </View>
  );
}

/** One of Fit's cards: black, told apart by its border. */
export function Slab({ children, label, gap = 20 }: { children: ReactNode; label?: string; gap?: number }) {
  const t = useTheme();
  return <View accessibilityLabel={label} style={{ flexGrow: 1, borderWidth: 1, borderColor: t.line, borderRadius: 16, padding: 16, gap }}>{children}</View>;
}

/** ▲/▼ for a change: toward your goal green, away coral; with no goal to aim for, blue down and violet up. */
export type GoalDir = -1 | 0 | 1;
export const goalDir = (goal: string | null | undefined): GoalDir => (goal === 'lose' ? -1 : goal === 'gain' ? 1 : 0);
export const toneColor = (d: number, dir: GoalDir) => (Math.abs(d) < 0.05 ? STEEL : !dir ? (d < 0 ? VIZ.down : VIZ.up) : Math.sign(d) === dir ? VIZ.good : VIZ.bad);

/** A plate face on, cut into one slice per muscle. `ring`: only the rim, for a session still to do. `hole`: its radius out of 10, wider when a date sits in it. */
export function Slices({ muscles, size, ring, hole = 3 }: { muscles: Muscle[]; size: number; ring?: boolean; hole?: number }) {
  const t = useTheme();
  const cs = muscles.length ? muscles.map(m => PLATE[m].fill) : [STEEL];
  const at = (a: number) => `${(10 + 10 * Math.sin(a)).toFixed(2)} ${(10 - 10 * Math.cos(a)).toFixed(2)}`;
  const step = (Math.PI * 2) / cs.length;
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      {cs.length === 1 ? <Circle cx={10} cy={10} r={10} fill={cs[0]} /> : cs.map((c, i) => <Path key={c} fill={c} d={`M10 10L${at(i * step)}A10 10 0 ${step > Math.PI ? 1 : 0} 1 ${at((i + 1) * step)}Z`} />)}
      <Circle cx={10} cy={10} r={ring ? 7 : hole} fill={t.bg} />
    </Svg>
  );
}

export type BarbellDay = {
  day: string;
  muscles: Muscle[];
  /** done loads a plate, and so does a session planned for today; the rest only show in the row of days. */
  state: 'done' | 'planned' | 'missed' | 'rest' | 'open' | 'future';
  isToday: boolean;
  text: string;
};

export { worksOn };

const BAR_H = 148;
/** A gym day still to do: an empty outline, thinner than a loaded plate. */
const GHOST = 10;
export const SLAM_MS = 500;
const GRIP = 0.16;

/** A plate from the side: one band per muscle with its name stamped down it. Outlined while it's still to do. */
function SidePlate({ d, width, tall, from, delay, dim, onPress }: { d: BarbellDay; width: number; tall: number; from: number; delay: number; dim: boolean; onPress: () => void }) {
  const t = useTheme();
  // The plate that slams on stops dead against the others, never through them.
  const x = useClank(0, from, delay, delay === SLAM_MS);
  const bands: (Muscle | null)[] = d.muscles.length ? d.muscles : [null];
  const h = (tall - (bands.length - 1) * 2) / bands.length;
  const solid = d.state === 'done';
  return (
    <Animated.View style={{ zIndex: 1, width, height: tall, gap: solid ? 0 : 2, opacity: dim ? 0.2 : 1, borderRadius: 6, overflow: 'hidden', backgroundColor: t.bg, transform: [{ translateX: x }] }}>
      {bands.map(m => {
        const c = m ? PLATE[m] : { fill: STEEL, ink: '#000000' };
        const name = m ? muscleLabel(m) : 'Gym';
        const size = Math.min((17 * tall) / BAR_H, width * 0.62, (h - 10) / (name.length * 0.56));
        return (
          <View key={name} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: solid ? 0 : 6, backgroundColor: solid ? c.fill : t.bg, borderWidth: solid ? 0 : 3, borderColor: c.fill }}>
            {size >= 9 && bands.length < 4 ? <Text allowFontScaling={false} numberOfLines={1} style={{ position: 'absolute', width: h, textAlign: 'center', color: solid ? c.ink : t.text, fontFamily: t.display, fontSize: size, includeFontPadding: false, textTransform: 'uppercase', transform: [{ rotate: '-90deg' }] }}>{name}</Text> : null}
          </View>
        );
      })}
      {solid ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 6, borderWidth: 3, borderColor: 'rgba(0,0,0,0.25)' }} /> : null}
      {/* Screen readers use the row of days under the bar, which says the same. */}
      <Pressable testID={`plate-${d.day}`} accessible={false} onPress={onPress} style={({ pressed }) => [StyleSheet.absoluteFill, { backgroundColor: pressed ? 'rgba(0,0,0,0.3)' : 'transparent' }]} />
    </Animated.View>
  );
}

function Mark({ d }: { d: BarbellDay }) {
  const t = useTheme();
  if (d.state === 'done') return <Slices muscles={d.muscles} size={20} />;
  if (d.state === 'planned') return <Slices muscles={d.muscles} size={20} ring />;
  if (d.state === 'rest') return <Moon size={16} color={STEEL} />;
  if (d.state === 'missed') return <X size={16} color={t.muted} strokeWidth={3} />;
  if (d.state === 'future') return <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.track }} />;
  return (
    <View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: d.isToday ? 'solid' : 'dashed', borderColor: d.isToday ? t.text : t.muted }}>
      <Plus size={12} color={d.isToday ? t.text : t.muted} strokeWidth={3} />
    </View>
  );
}

/**
 * The week as a loaded barbell, the same as the website's: one plate per session on each sleeve, then the seven days
 * under it. Tap a plate or a day to open that day's log.
 */
export function WeekBarbell({ days, goal = 0, highlight = null, empty, slam, onDay }: { days: BarbellDay[]; /** Gym days aimed for: the ones still to do wait on the bar as thin outlines. */ goal?: number; /** This day's plate waits, then slams on from off the screen. */ slam?: string; highlight?: Muscle | null; empty?: ReactNode; onDay: (day: string) => void }) {
  const t = useTheme();
  const { rail, short } = useLayout();
  const [width, setWidth] = useState(0);
  const loaded = days.filter(d => d.state === 'done' || (d.state === 'planned' && d.isToday));
  const faded = (d: BarbellDay) => highlight !== null && !worksOn(d.muscles, highlight);
  // On a tablet the whole bar grows with its card. A phone on its side has no height for that.
  const k = rail && !short ? Math.max(1, Math.min(1.7, width / 340)) : 1;
  const tall = Math.round(BAR_H * k);
  // What the end cap and the collar leave free.
  const sleeve = (width * (1 - GRIP)) / 2 - 10 - 8 * k;
  // An empty bar shows its button instead.
  const left = loaded.length ? Math.max(0, goal - loaded.length) : 0;
  const plate = Math.max(0, Math.min(46 * k, (sleeve - left * (GHOST * k + 3) - loaded.length * 3) / Math.max(1, loaded.length)));
  const side = (dir: 1 | -1) => (
    <View style={{ flex: 1, height: tall, gap: 3, alignItems: 'center', overflow: 'hidden', flexDirection: dir < 0 ? 'row-reverse' : 'row' }}>
      <View style={{ width: 8 * k, height: 48 * k, borderRadius: 2, backgroundColor: STEEL }} />
      {width ? loaded.map((d, i) => <SidePlate key={d.day} d={d} width={plate} tall={tall} from={dir * (d.day === slam ? 420 : 160)} delay={d.day === slam ? SLAM_MS : i * 60} dim={faded(d)} onPress={() => onDay(d.day)} />) : null}
      {width ? Array.from({ length: left }, (_, i) => <View key={`left-${i}`} style={{ width: GHOST * k, height: tall, borderRadius: 4, borderWidth: 1.5, borderColor: STEEL, backgroundColor: t.bg, opacity: highlight ? 0.25 : 0.7 }} />) : null}
    </View>
  );
  const cap = <View style={{ width: 6, height: 26, borderRadius: 2, backgroundColor: STEEL }} />;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ height: tall, justifyContent: 'center' }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ position: 'absolute', left: 3, right: 3, height: 10, borderRadius: 5, backgroundColor: STEEL }} />
          {cap}
          {side(-1)}
          {/* The knurled grip between the collars. */}
          <View style={{ width: width * GRIP, height: 10, flexDirection: 'row', gap: 2, overflow: 'hidden', backgroundColor: STEEL }}>
            {Array.from({ length: Math.ceil((width * GRIP) / 4) }, (_, i) => <View key={i} style={{ width: 2, height: 10, backgroundColor: t.track }} />)}
          </View>
          {side(1)}
          {cap}
        </View>
        {!loaded.length && empty ? <View style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center' }}>{empty}</View> : null}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {days.map(d => (
          <Pressable
            key={d.day}
            accessibilityRole="button"
            accessibilityLabel={d.text}
            disabled={d.state === 'future' || (d.state === 'planned' && !d.isToday)}
            onPress={() => onDay(d.day)}
            android_ripple={{ color: t.soft }}
            style={{ flex: 1, minHeight: 52, paddingVertical: 4, alignItems: 'center', gap: 6, borderRadius: 12, overflow: 'hidden', opacity: faded(d) && d.muscles.length ? 0.3 : 1 }}>
            <Text maxFontSizeMultiplier={1.2} style={{ color: d.isToday ? t.text : t.muted, fontFamily: t.bold, fontSize: 12 }}>{'SMTWTFS'[new Date(`${d.day}T00:00:00Z`).getUTCDay()]}</Text>
            <View style={{ height: 20, justifyContent: 'center' }}><Mark d={d} /></View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/**
 * `oklch(L 0.17 h)` as hex: React Native can't read oklch, and the app keeps the website's colour for every exercise.
 */
export function hexOf(oklch: string) {
  const [l, c, h] = oklch.match(/[\d.]+/g)!.map(Number);
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
  return `#${rgb.map(v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))).toString(16).padStart(2, '0')).join('')}`;
}
export const LIBRARY: Exercise[] = EXERCISES.map(e => ({ ...e, color: hexOf(e.color) }));
export const ownExercises = (rows: CustomExerciseRow[]): Exercise[] => rows.map(r => ({ key: customKey(r.id), name: r.name, muscle: r.muscle, kind: 'isolation', bodyweight: r.bodyweight, color: PLATE[r.muscle].fill, ...borrowed(r.name, r.muscle) }));

/** Start and end frames; `move` runs between them. Your own exercises get their muscle's plate colour. */
export function ExercisePic({ ex, width, height, move, round }: { ex: Exercise; width: number; height: number; move?: boolean; round?: boolean }) {
  const reduce = useReduceMotion();
  const [end] = useState(() => new Animated.Value(0));
  useEffect(() => {
    end.setValue(0);
    if (!move || reduce) return;
    const to = (toValue: number) => Animated.timing(end, { toValue, duration: 260, delay: 620, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, [move, reduce, end]);
  // One of your own shows the photos of the built-in exercise with the same name.
  const photos = EXERCISE_PHOTOS[ex.image?.split('/').pop() ?? ex.key];
  const box = { width, height, borderRadius: round ? width / 2 : 8, overflow: 'hidden' as const };
  if (!photos) return <View style={[box, { alignItems: 'center', justifyContent: 'center', backgroundColor: PLATE[ex.muscle].fill }]}><Dumbbell size={height * 0.5} color={PLATE[ex.muscle].ink} /></View>;
  return (
    <View style={[box, { backgroundColor: '#ffffff' }]}>
      <Image source={photos[0]} resizeMode="cover" style={{ width, height }} />
      {move ? <Animated.Image source={photos[1]} resizeMode="cover" style={{ position: 'absolute', width, height, opacity: end }} /> : null}
    </View>
  );
}

function BarSet({ color, h, w, from }: { color: string; h: number; w: number; from: number }) {
  const x = useClank(0, from);
  return <Animated.View style={{ width: w, height: h, borderRadius: 3, backgroundColor: color, borderWidth: 1.5, borderColor: 'rgba(0,0,0,0.28)', transform: [{ translateX: x }] }} />;
}

/** The session filling up: every ticked set is a plate on both sleeves, as tall as it was heavy for you today. */
export function SessionBar({ sets, colorOf }: { sets: WorkoutSet[]; colorOf: (key: string) => string }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...sets.map(s => s.weight_kg));
  const w = Math.min(12, ((width - 40) / 2 - 16) / Math.max(1, sets.length) - 2);
  const side = (dir: 1 | -1) => (
    <View style={{ flex: 1, gap: 2, height: 52, alignItems: 'center', overflow: 'hidden', flexDirection: dir < 0 ? 'row-reverse' : 'row' }}>
      <View style={{ width: 5, height: 24, borderRadius: 1, backgroundColor: STEEL }} />
      {width ? sets.map(s => <BarSet key={s.id} color={colorOf(s.exercise_key)} w={Math.max(1.5, w)} h={52 * (s.weight_kg > 0 ? 0.46 + 0.54 * (s.weight_kg / max) : 0.34)} from={dir * 90} />) : null}
    </View>
  );
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, height: 7, borderRadius: 4, backgroundColor: STEEL }} />
      {side(-1)}
      <View style={{ width: 40 }} />
      {side(1)}
    </View>
  );
}
