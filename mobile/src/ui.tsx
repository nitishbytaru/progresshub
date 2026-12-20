import React, { useContext, useEffect, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { HeaderHeightContext } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline } from 'react-native-svg';
import { addDays } from '../../src/lib/progress';
import { fmtDateShort } from '../../src/lib/format';
import type { Lap } from '../../src/lib/progress';
import { DANGER, LAP, useTheme } from './theme';

/** Widest a column gets on tablets and sideways phones. */
export const COLUMN = 640;

/** Shows the refresh spinner only while the person is pulling, not each time a screen reloads on focus. */
export function usePull(reload?: () => unknown) {
  const [refreshing, setRefreshing] = React.useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await reload?.();
    setRefreshing(false);
  };
  return { refreshing, onRefresh };
}

export function Screen({ children, onRefresh: reload }: { children: ReactNode; onRefresh?: () => unknown }) {
  const t = useTheme();
  const { top, left, right } = useSafeAreaInsets();
  const { refreshing, onRefresh } = usePull(reload);
  const header = useContext(HeaderHeightContext) ?? top;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const content = useRef<React.ComponentRef<typeof View>>(null);
  // Lift the field being typed in to the top, so its results and button show above the keyboard.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      const input = TextInput.State.currentlyFocusedInput();
      if (input && content.current) input.measureLayout(content.current, (_x, y) => scroll.current?.scrollTo({ y: Math.max(0, y - 40) }), () => undefined);
    });
    return () => sub.remove();
  }, []);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg }} keyboardVerticalOffset={header}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={reload ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.accent} colors={[t.accentInk]} progressBackgroundColor={t.accent} /> : undefined}>
        <View ref={content} style={{ padding: 16, paddingLeft: 16 + left, paddingRight: 16 + right, paddingBottom: 40, gap: 16, width: '100%', maxWidth: COLUMN + left + right, alignSelf: 'center' }}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[{ borderWidth: 1, borderColor: t.line, borderRadius: t.radius + 4, backgroundColor: t.panel, padding: 16, gap: 12 }, style]}>{children}</View>;
}

type TProps = { children: ReactNode; style?: TextStyle; lines?: number };
export function H({ children, style }: TProps) {
  const t = useTheme();
  return (
    <Text accessibilityRole="header" style={[{ color: t.text, fontFamily: t.bold, fontSize: 18, lineHeight: 24 }, style]}>
      {children}
    </Text>
  );
}
export function Txt({ children, style, lines }: TProps) {
  const t = useTheme();
  return <Text numberOfLines={lines} style={[{ color: t.text, fontFamily: t.body, fontSize: 15, lineHeight: 22 }, style]}>{children}</Text>;
}
export function Muted({ children, style, lines }: TProps) {
  const t = useTheme();
  return <Txt lines={lines} style={{ color: t.muted, fontSize: 14, lineHeight: 20, ...style }}>{children}</Txt>;
}
/** Big number. Scales down rather than wrapping when the system font is large. */
export function Num({ children, size = 18, color }: { children: ReactNode; size?: number; color?: string }) {
  const t = useTheme();
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: color ?? t.text, fontFamily: t.num, fontSize: size, lineHeight: size * 1.2, fontVariant: ['tabular-nums'] }}>
      {children}
    </Text>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  const [focus, setFocus] = React.useState(false);
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      <Muted>{label}</Muted>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.muted}
        selectionColor={t.accent}
        cursorColor={t.accent}
        autoCapitalize="none"
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[{ minHeight: 52, borderWidth: 1, borderColor: focus ? t.accent : t.line, borderRadius: t.radius, paddingHorizontal: 14, color: t.text, fontFamily: t.body, fontSize: 16 }, style]}
        {...props}
      />
    </View>
  );
}

export function Btn({ label, accessibilityLabel, onPress, busy, disabled, kind = 'primary' }: { label: string; accessibilityLabel?: string; onPress: () => void; busy?: boolean; disabled?: boolean; kind?: 'primary' | 'outline' | 'danger' }) {
  const t = useTheme();
  const ink = kind === 'primary' ? t.accentInk : kind === 'danger' ? '#ffffff' : t.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
      onPress={onPress}
      disabled={busy || disabled}
      android_ripple={{ color: 'rgba(127,127,127,0.35)' }}
      style={[
        { minHeight: 50, borderRadius: t.radius, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, overflow: 'hidden', opacity: disabled ? 0.4 : 1 },
        kind === 'outline' ? { borderWidth: 1, borderColor: t.line } : { backgroundColor: kind === 'danger' ? DANGER : t.accent },
      ]}>
      {busy ? <ActivityIndicator color={ink} /> : <Text style={{ color: ink, fontFamily: t.bold, fontSize: 16 }}>{label}</Text>}
    </Pressable>
  );
}

/** 48dp icon-only button. */
export function IconBtn({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.35)', borderless: true, radius: 22 }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </Pressable>
  );
}

/** One choice from a few. `colors` fills a selected option with its own data colour (muscle plates). */
export function Pick<T extends string>({ options, isOn, onPick, label, colors, multi }: { options: { value: T; label: string }[]; isOn: (v: T) => boolean; onPick: (v: T) => void; label: string; colors?: Record<string, { fill: string; ink: string }>; multi?: boolean }) {
  const t = useTheme();
  return (
    <View accessibilityLabel={label} accessibilityRole={multi ? undefined : 'radiogroup'} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(o => {
        const on = isOn(o.value);
        const c = colors?.[o.value] ?? { fill: t.accent, ink: t.accentInk };
        return (
          <Pressable
            key={o.value}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            onPress={() => onPick(o.value)}
            style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: t.radius, borderWidth: 1, borderColor: on ? c.fill : t.line, backgroundColor: on ? c.fill : 'transparent' }}>
            <Text style={{ color: on ? c.ink : t.text, fontFamily: t.bold, fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Label on the left, big number on the right, optional thin bar under it. */
export function Stat({ label, value, pct, strong, color }: { label: string; value: string; pct?: number; strong?: boolean; color?: string }) {
  const t = useTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Muted>{label}</Muted>
        <View style={{ flexShrink: 1 }}>
          <Num size={20} color={strong ? t.accent : t.text}>{value}</Num>
        </View>
      </View>
      {pct === undefined ? null : <Bar pct={pct} color={color} />}
    </View>
  );
}

export function Bar({ pct, color, height = 6 }: { pct: number; color?: string; height?: number }) {
  const t = useTheme();
  return (
    <View style={{ height, borderRadius: 2, backgroundColor: t.track, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height, borderRadius: 2, backgroundColor: color ?? t.accent }} />
    </View>
  );
}

export const Rule = () => <View style={{ height: 1, backgroundColor: useTheme().line }} />;

export type Note = { text: string; ok?: boolean } | null;
/** Result of an action, announced to screen readers. */
export function Notice({ note }: { note: Note }) {
  const t = useTheme();
  if (!note) return null;
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ borderWidth: 1, borderColor: note.ok ? t.accent : t.muted, borderRadius: t.radius, padding: 12 }}>
      <Txt style={{ fontSize: 14, lineHeight: 20 }}>{note.text}</Txt>
    </View>
  );
}

export const LAP_NAMES: Record<Lap, string> = { best: 'best day', faster: 'faster', slower: 'slower' };

/** Says what the three lap colours mean. */
export function LapKey() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 }}>
      {(['best', 'faster', 'slower'] as const).map(k => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 12, height: 8, borderRadius: 2, backgroundColor: LAP[k] }} />
          <Muted style={{ fontSize: 13 }}>{{ best: 'Best', faster: 'Faster', slower: 'Slower' }[k]}</Muted>
        </View>
      ))}
    </View>
  );
}

/** The last `count` days, newest on the right. A kerb in its lap colour marks days that already have a log. */
export function DayPicker({ today, day, onPick, logged, laps, count = 14 }: { today: string; day: string; onPick: (d: string) => void; logged: Set<string>; laps: Map<string, Lap>; count?: number }) {
  const t = useTheme();
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ gap: 8 }}>
      {Array.from({ length: count }, (_, i) => addDays(today, i - count + 1)).map(d => {
        const on = d === day;
        const lap = laps.get(d);
        const name = d === today ? 'Today' : fmtDateShort(d);
        return (
          <Pressable
            key={d}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${name}${logged.has(d) ? `, logged${lap ? `, ${LAP_NAMES[lap]}` : ''}` : ''}`}
            onPress={() => onPick(d)}
            style={{ minWidth: 68, minHeight: 64, paddingHorizontal: 12, paddingBottom: 7, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderRadius: t.radius, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent' }}>
            <Text style={{ color: on ? t.accentInk : t.text, fontFamily: t.bold, fontSize: 14 }}>{name}</Text>
            {logged.has(d) ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 7, backgroundColor: lap ? LAP[lap] : t.muted }} /> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Line of values by day, with an optional dashed second line. Decorative: `label` carries the meaning. */
export function LineChart({ points, dashed = [], label, height = 160, min, max }: { points: { x: number; y: number }[]; dashed?: { x: number; y: number }[]; label: string; height?: number; min?: number; max?: number }) {
  const t = useTheme();
  const [width, setWidth] = React.useState(0);
  const all = [...points, ...dashed];
  const xs = all.map(p => p.x);
  const lo = min ?? Math.min(...all.map(p => p.y));
  const hi = max ?? Math.max(...all.map(p => p.y));
  const x0 = Math.min(...xs);
  const px = (x: number) => 4 + ((x - x0) / Math.max(1, Math.max(...xs) - x0)) * (width - 8);
  const py = (y: number) => 6 + (1 - (y - lo) / (hi - lo || 1)) * (height - 12);
  const line = (ps: typeof points) => ps.map(p => `${px(p.x)},${py(p.y)}`).join(' ');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ height }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && points.length > 1 ? (
        <Svg width={width} height={height}>
          <Path d={`M0 ${height - 1}H${width}M0 ${height / 2}H${width}M0 1H${width}`} stroke={t.line} strokeWidth={1} />
          {dashed.length > 1 ? <Polyline points={line(dashed)} fill="none" stroke={t.muted} strokeWidth={2} strokeDasharray="5 6" /> : null}
          <Polyline points={line(points)} fill="none" stroke={t.accent} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      ) : null}
    </View>
  );
}
