import React, { useCallback, useContext, useEffect, useRef, type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle, useWindowDimensions } from 'react-native';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { HeaderHeightContext } from '@react-navigation/elements';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Lap } from '../../src/lib/progress';
import { ChevronRight, X, WifiOff, CircleAlert, Check } from './icons';
import { useReduceMotion } from './motion';
import { DANGER, LAP, useTheme } from './theme';
import { Empty, Tag } from './visual';

/**
 * The shape of the window, asked in one place. A phone held upright is the plain page. Everything wider has the rail on
 * the left (`rail`): `short` is a phone on its side, `tall` a tablet upright, `wide` a tablet on its side.
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const rail = width >= 600;
  const short = rail && height < 480;
  return { width, height, rail, short, tall: rail && !short && width < 840, wide: !short && width >= 840 };
}

/**
 * Two groups of cards: under each other on a phone, side by side on a wide screen. Both are as tall as the taller one,
 * unless `top`. `split` shares the width out, `stack` keeps them under each other.
 */
export function Cols({ children, gap = 16, top, split = [1, 1], stack }: { children: ReactNode; gap?: number; top?: boolean; split?: [number, number]; stack?: boolean }) {
  const { rail } = useLayout();
  const row = rail && !stack;
  return (
    // Widths, never `flex: 1`: after a rotation Android would keep each group's old height as its new width.
    <View style={{ flexDirection: row ? 'row' : 'column', alignItems: row && top ? 'flex-start' : 'stretch', gap: row ? 0 : gap, marginHorizontal: row ? -gap / 2 : 0 }}>
      {React.Children.toArray(children).map((group, i) => <View key={i} style={{ gap, width: row ? `${(split[i] / (split[0] + split[1])) * 100}%` : '100%', paddingHorizontal: row ? gap / 2 : 0 }}>{group}</View>)}
    </View>
  );
}

/** The keyboard is up. */
export function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => subs.forEach(s => s.remove());
  }, []);
  return typing;
}

/** Extra room at the end of a page, so the floating log plate never covers its last row. */
export const PlateSpace = React.createContext(0);

/** Closes the open screen, once: a page that closes itself after saving may already be gone by a tap on back. */
export function useClose() {
  const navigation = useNavigation();
  return useCallback(() => {
    if (navigation.isFocused() && navigation.canGoBack()) navigation.goBack();
  }, [navigation]);
}

/** A tab's top bar. The page draws it as its first row, so it scrolls away with the rest. Null with the rail, and outside the tabs. */
export const PageBar = React.createContext<ReactNode>(null);
export const BAR = 64;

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

/** About what the tab bar covers at the bottom of the window. */
const TAB_BAR = 90;
const Scrolled = React.createContext<Set<() => void> | null>(null);
/** True once most of a view has come on screen, so a drawing further down the page moves when you reach it. */
export function useSeen() {
  const { height } = useWindowDimensions();
  const scrolled = useContext(Scrolled);
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [seen, setSeen] = useState(false);
  const look = useCallback(() => ref.current?.measureInWindow((_x, y, _w, h) => h > 0 && y + h * 0.7 < height - TAB_BAR && setSeen(true)), [height]);
  useEffect(() => {
    if (seen || !scrolled) return;
    scrolled.add(look);
    return () => {
      scrolled.delete(look);
    };
  }, [seen, scrolled, look]);
  return { ref, seen, onLayout: look };
}

export function Screen({ children, onRefresh: reload, gap = 16, max = 1240 }: { children: ReactNode; onRefresh?: () => unknown; gap?: number; /** Widest the page gets. Lists stay narrow, so a row's name and its button are close. */ max?: number }) {
  const t = useTheme();
  const plate = useContext(PlateSpace);
  const { top, bottom, left, right } = useSafeAreaInsets();
  const { rail, short } = useLayout();
  const side = rail && !short ? 24 : 16;
  const { refreshing, onRefresh } = usePull(reload);
  const header = useContext(HeaderHeightContext) || top;
  const bar = useContext(PageBar);
  const bare = !useContext(HeaderHeightContext) && !bar;
  const tabs = useContext(BottomTabBarHeightContext);
  const [scrolled] = useState(() => new Set<() => void>());
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const content = useRef<React.ComponentRef<typeof View>>(null);
  // Lift the field being typed in to the top, so its results and button show above the keyboard.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      const input = TextInput.State.currentlyFocusedInput();
      if (input && content.current) input.measureLayout(content.current, (_x, y) => scroll.current?.scrollTo({ y: Math.max(0, y - 40 + (bar ? BAR : 0)) }), () => undefined);
    });
    return () => sub.remove();
  }, [bar]);
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg }} keyboardVerticalOffset={header}>
      <ScrollView showsVerticalScrollIndicator={false}
        ref={scroll}
        onScroll={() => scrolled.forEach(look => look())}
        scrollEventThrottle={100}
        keyboardShouldPersistTaps="handled"
        refreshControl={reload ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.accent} colors={[t.accentInk]} progressBackgroundColor={t.accent} /> : undefined}>
        {bar}
        <View ref={content} style={{ width: '100%', maxWidth: max, alignSelf: 'center', paddingTop: (short ? 12 : side) + (bare ? top : 0), paddingLeft: side + left, paddingRight: side + right, paddingBottom: (short ? 16 : 40) + plate + (tabs ? 0 : bottom), gap }}><Scrolled.Provider value={scrolled}>{children}</Scrolled.Provider></View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[{ flexGrow: 1, borderWidth: 1, borderColor: t.line, borderRadius: t.radius + 4, backgroundColor: t.panel, padding: 16, gap: 12 }, style]}>{children}</View>;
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
      <TextInput disableFullscreenUI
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

/** A window's two choices, side by side: never one on top of the other. The one that does something goes last. */
export function Pair({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{React.Children.toArray(children).map((c, i) => <View key={i} style={{ flexGrow: 1, flexBasis: 120 }}>{c}</View>)}</View>;
}

export function Btn({ label, accessibilityLabel, onPress, busy, disabled, kind = 'primary' }: { label: string; accessibilityLabel?: string; onPress: () => void; busy?: boolean; disabled?: boolean; kind?: 'primary' | 'outline' | 'danger' }) {
  const t = useTheme();
  const ink = kind === 'primary' ? t.accentInk : kind === 'danger' ? '#ffffff' : t.text;
  return (
    <Pressable
      accessibilityRole="button"
      // Always a label: without one, Android keeps saying "busy" after the spinner is gone.
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
      onPress={onPress}
      disabled={busy || disabled}
      android_ripple={{ color: 'rgba(127,127,127,0.35)' }}
      style={[
        { minHeight: 50, borderRadius: t.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, overflow: 'hidden', opacity: disabled ? 0.4 : 1 },
        kind === 'outline' ? { borderWidth: 1, borderColor: t.line } : { backgroundColor: kind === 'danger' ? DANGER : t.accent },
      ]}>
      {busy ? <ActivityIndicator color={ink} /> : <Text style={{ color: ink, fontFamily: t.bold, fontSize: 16, textAlign: 'center' }}>{label}</Text>}
    </Pressable>
  );
}

/** 48dp icon-only button. */
export function IconBtn({ label, onPress, children, disabled }: { label: string; onPress: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.35)', borderless: true, radius: 22 }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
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
/** The page shows its saved copy: one quiet word at the top. */
export const OfflineTag = ({ stale }: { stale: boolean }) => (stale ? <Tag Icon={WifiOff} label="Offline" say="Offline. Showing what was loaded last." /> : null);

/** A page whose first load failed with nothing saved to show. */
export const NotLoaded = ({ onRetry }: { onRetry: () => void }) => (
  <Empty Icon={WifiOff} title="Couldn't load" say="Couldn't load this page. Check your connection and try again.">
    <Btn label="Try again" onPress={onRetry} />
  </Empty>
);

export function Notice({ note }: { note: Note }) {
  const t = useTheme();
  if (!note) return null;
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ borderWidth: 1, borderColor: note.ok ? t.accent : t.muted, borderRadius: t.radius, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {note.ok ? <Check size={18} color={t.text} strokeWidth={3} /> : <CircleAlert size={18} color={t.text} />}
      <View style={{ flex: 1 }}><Txt style={{ fontSize: 14, lineHeight: 20 }}>{note.text}</Txt></View>
    </View>
  );
}

export const LAP_NAMES: Record<Lap, string> = { best: 'best day', faster: 'good day', slower: 'slow day' };

/** Says what the three lap colours mean. */
export function LapKey() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 }}>
      {(['best', 'faster', 'slower'] as const).map(k => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 12, height: 8, borderRadius: 2, backgroundColor: LAP[k] }} />
          <Muted style={{ fontSize: 13 }}>{{ best: 'Best', faster: 'Good', slower: 'Slow' }[k]}</Muted>
        </View>
      ))}
    </View>
  );
}

/** A plot you slide a finger along. Up and down still scrolls the page. `onX` gets the place in dp from the left. */
export function Scrub({ onX, onWidth, height, label, value, onStep, children }: { onX: (x: number) => void; onWidth: (w: number) => void; height: number; label: string; value: string; onStep: (by: 1 | -1) => void; children: ReactNode }) {
  // A tap or a sideways slide picks a day. A scroll that starts on the plot is taken over by the page and picks nothing.
  const from = useRef({ x: 0, y: 0, sliding: false });
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onStep(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onLayout={e => onWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={e => { from.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, sliding: false }; }}
      onResponderMove={e => {
        const { pageX, pageY, locationX } = e.nativeEvent;
        const f = from.current;
        if (!f.sliding && Math.abs(pageX - f.x) > 4 && Math.abs(pageX - f.x) > Math.abs(pageY - f.y)) f.sliding = true;
        if (f.sliding) onX(locationX);
      }}
      onResponderRelease={e => onX(e.nativeEvent.locationX)}
      style={{ height }}>
      <View pointerEvents="none" style={{ height }}>{children}</View>
    </View>
  );
}

/**
 * The window behind a tap. A page shows its main facts; everything else about them opens here.
 * Render it only while it is open. Closes with the X, the back button or a tap outside.
 * `mark` is a small drawing shown in place of the title's words; screen readers still get the title.
 */
export function Sheet({ title, mark, onClose, children }: { title: string; mark?: ReactNode; onClose: () => void; children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { rail, short, height } = useLayout();
  const pad = rail && !short ? 24 : 16;
  return (
    <Modal visible transparent animationType={reduce ? 'none' : 'fade'} statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {/* On its side a phone has no height to give away: the window is a panel down the right edge. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'center', padding: short ? 0 : 16, paddingTop: short ? 0 : 16 + insets.top, paddingBottom: short ? 0 : 16 + insets.bottom, backgroundColor: 'rgba(0,0,0,0.88)' }}>
        <Pressable accessible={false} importantForAccessibility="no" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={{ flexGrow: short ? 1 : 0, flexShrink: 1, width: '100%', maxWidth: short ? 440 + insets.right : rail ? 560 : 440, maxHeight: rail && !short ? height * 0.85 : undefined, alignSelf: short ? 'flex-end' : 'center', borderRadius: short ? 0 : 16, borderWidth: short ? 0 : 1, borderLeftWidth: 1, borderColor: t.line, backgroundColor: t.bg, paddingRight: short ? insets.right : 0, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: pad, paddingRight: 4, paddingTop: short ? 4 : 8 }}>
            {/* Fit stamps its titles in capitals, X writes them. */}
            {mark ? <View accessible accessibilityRole="header" accessibilityLabel={title} style={{ flexShrink: 1 }}>{mark}</View> : <H style={t.display === 'Barlow-Bold' ? { flexShrink: 1, fontFamily: t.display, fontSize: 26, lineHeight: 32, textTransform: 'uppercase' } : { flexShrink: 1 }}>{title}</H>}
            <IconBtn label="Close" onPress={onClose}><X size={20} color={t.text} /></IconBtn>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ padding: pad, paddingTop: 6, paddingBottom: pad + (short ? insets.bottom : 0), gap: 14 }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** The small arrow that says a card opens its details. Goes at the right of the card's title row. */
export const More = () => <ChevronRight size={20} color={useTheme().muted} />;

/** A card that is one button: its main fact, and a tap for the rest. Say both in `label`. Put `More` in its title row. */
export function TapCard({ label, onPress, children, style }: { label: string; onPress: () => void; children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.25)' }} style={[{ borderWidth: 1, borderColor: t.line, borderRadius: t.display === 'Barlow-Bold' ? 16 : t.radius + 4, backgroundColor: t.panel, padding: 16, gap: 12, overflow: 'hidden' }, style]}>
      {children}
    </Pressable>
  );
}

/** One row inside a window: a short label, its number, and a small picture of it under them. */
export function Stat({ label, value, main, children }: { label: string; value: string; main?: boolean; children?: ReactNode }) {
  const t = useTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        {/* Takes the free room: Android measures a short label a hair too narrow and would wrap its last word away. */}
        <View style={{ flexGrow: 1, flexShrink: 1 }}><Muted>{label}</Muted></View>
        <Num size={22} color={main ? t.text : t.muted}>{value}</Num>
      </View>
      {children}
    </View>
  );
}
