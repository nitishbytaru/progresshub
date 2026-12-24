import React, { useRef, type ReactNode } from 'react';
import { Animated, TextInput, Vibration, View } from 'react-native';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { useClank } from './fit-kit';
import { Minus, Plus } from './icons';
import { PLATE_BODY, STEEL, useTheme } from './theme';
import { IconBtn } from './ui';

/**
 * A set as a bumper plate, with one groove in its rim per rep. A full set is a whole plate; one that fell short has a bite out of
 * it, and reps done with less weight fill that bite with shorter slices.
 */
export type Part = { reps: number; kg: number };

const HUB = 22;
const RIM = 49;
const point = (r: number, turn: number) => `${(50 + r * Math.sin(turn * 2 * Math.PI)).toFixed(2)} ${(50 - r * Math.cos(turn * 2 * Math.PI)).toFixed(2)}`;
/** A piece of the plate between two turns (0 is the top, 1 all the way round). */
function wedge(from: number, to: number, r: number) {
  const end = Math.min(to, from + 0.9999);
  const wide = end - from > 0.5 ? 1 : 0;
  return `M${point(HUB, from)}L${point(r, from)}A${r} ${r} 0 ${wide} 1 ${point(r, end)}L${point(HUB, end)}A${HUB} ${HUB} 0 ${wide} 0 ${point(HUB, from)}Z`;
}

/** The plate itself: solid rubber, a groove in the rim for each rep, steel hub. `of`: reps of a full set. `cuts`: grooves when they aren't one per rep (a hold). `print`: the weight on its face. */
export function RepPlate({ size, parts, of, cuts, color, dim = 0, print, children }: { size: number; parts: Part[]; of: number; cuts?: number; color: string; /** The first so many parts are done already. */ dim?: number; print?: string; children?: ReactNode }) {
  const t = useTheme();
  const total = Math.max(of, parts.reduce((n, p) => n + p.reps, 0), 1);
  const grooves = cuts ?? total;
  const heavy = Math.max(...parts.map(p => p.kg), 0);
  const small = size < 40;
  let at = 0;
  const lit = parts.filter(p => p.reps > 0).map((p, i) => {
    const from = at;
    at += p.reps / total;
    // As far out as it was heavy, next to the heaviest part of this set; the curve makes a small drop visible.
    return { from, to: at, r: HUB + 7 + (RIM - HUB - 7) * (heavy > 0 ? Math.max(0.15, (p.kg / heavy) ** 1.8) : 1), faint: i < dim };
  });
  /** Printed where the rubber is all there: on the right, and on the left of a whole plate, as on a real one. */
  const covers = (a: number, b: number) => lit.some(x => !x.faint && x.r > RIM - 1 && x.from <= a && x.to >= b);
  const sides = print ? ([[0.08, 0.42], [0.58, 0.92]] as const).filter(([a, b]) => covers(a, b)) : [];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg pointerEvents="none" width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        {/* The bare core: what is still to do. */}
        <Circle cx={50} cy={50} r={RIM} fill={PLATE_BODY} />
        {lit.map((x, i) => <Path key={i} d={wedge(x.from, x.to, x.r)} fill={color} opacity={x.faint ? 0.45 : 1} />)}
        {small ? null : (
          <>
            {/* The moulded step between the face and the rim. */}
            <Circle cx={50} cy={50} r={40} fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth={1.6} />
            <Path d={Array.from({ length: grooves }, (_, i) => `M${point(41.5, i / grooves)}L${point(RIM + 1, i / grooves)}`).join('')} stroke={t.bg} strokeWidth={grooves > 40 ? 0.7 : grooves > 20 ? 1.2 : 2} />
          </>
        )}
        {/* Where parts meet, a clean cut. */}
        {lit.length > 1 || (lit.length && at < 0.999) ? <Path d={[0, ...lit.map(x => x.to)].map(x => `M${point(HUB, x)}L${point(RIM + 1, x)}`).join('')} stroke={t.bg} strokeWidth={small ? 5 : 2} /> : null}
        {sides.map(([a, b]) => (
          <React.Fragment key={a}>
            <Defs><Path id={`arc${a}`} d={`M${point(31.5, a)}A31.5 31.5 0 0 1 ${point(31.5, b)}`} /></Defs>
            <SvgText fill="rgba(0,0,0,0.82)" fontFamily={t.num} fontSize={9} letterSpacing={0.6} textAnchor="middle"><TextPath href={`#arc${a}`} startOffset="50%">{print}</TextPath></SvgText>
          </React.Fragment>
        ))}
        <Circle cx={50} cy={50} r={HUB - 1.5} fill={t.bg} stroke={STEEL} strokeWidth={small ? 6 : 4} />
        {small ? null : [0, 1, 2, 3, 4].map(i => { const [x, y] = point(HUB - 1.5, i / 5).split(' '); return <Circle key={i} cx={x} cy={y} r={1.1} fill={t.bg} />; })}
      </Svg>
      {children}
    </View>
  );
}

type DialProps = {
  size: number; color: string; aim: number; /** Parts of this set done before, at a heavier weight. */ before: Part[]; kg: number; text: string; label: string;
  inputRef: React.Ref<React.ComponentRef<typeof TextInput>>; /** The weight printed on it. */ print?: string; onText: (text: string) => void;
};
/** The plate you turn: a thumb round the rim sets the reps, with a click at each one. The number in the hub can be typed. */
export function RepDial({ size, color, aim, before, kg, text, label, inputRef, print, onText }: DialProps) {
  const t = useTheme();
  const reps = Number(text) || 0;
  const done = before.reduce((n, p) => n + p.reps, 0);
  const total = Math.max(aim, done + reps, 1);
  const enter = useClank(1, 0.82);
  const touch = useRef({ x: 0, y: 0, last: 0 });
  const set = (n: number) => {
    const to = Math.min(100, Math.max(1, n));
    if (to === reps) return;
    Vibration.vibrate(8);
    onText(String(to));
  };
  const turn = (x: number, y: number, moving: boolean) => {
    const a = Math.atan2(x - touch.current.x, touch.current.y - y) / (2 * Math.PI);
    let at = Math.min(total, Math.max(1, Math.ceil((a < 0 ? a + 1 : a) * total)));
    // Past the top the plate stops: it doesn't jump from full to one rep, or back.
    if (moving && Math.abs(at - touch.current.last) > total / 2) at = at < touch.current.last ? total : 1;
    touch.current.last = at;
    set(at - done);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      <Round label={`${label}: 1 less`} onPress={() => set(reps - 1)}><Minus size={24} color={t.text} /></Round>
      <Animated.View style={{ transform: [{ scale: enter }, { rotate: enter.interpolate({ inputRange: [0.82, 1], outputRange: ['-40deg', '0deg'] }) }] }}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`${label} done`}
          accessibilityValue={{ text: `${reps} of ${total - done}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={e => set(reps + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          onStartShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={e => {
            const { pageX, pageY, locationX, locationY } = e.nativeEvent;
            touch.current = { x: pageX - locationX + size / 2, y: pageY - locationY + size / 2, last: 0 };
            turn(pageX, pageY, false);
            // Keeps the page from scrolling under the thumb.
            return true;
          }}
          onResponderMove={e => turn(e.nativeEvent.pageX, e.nativeEvent.pageY, true)}
          style={{ width: size, height: size, borderRadius: size / 2 }}>
          <View pointerEvents="none"><RepPlate size={size} parts={[...before, { reps, kg }]} dim={before.length} of={aim} color={color} print={print} /></View>
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <TextInput disableFullscreenUI
            ref={inputRef}
            accessibilityLabel={label}
            value={text}
            placeholder="–"
            placeholderTextColor={t.muted}
            keyboardType="number-pad"
            returnKeyType="done"
            selectTextOnFocus
            selectionColor={t.muted}
            cursorColor={t.accent}
            allowFontScaling={false}
            onChangeText={v => onText(v.replace(/\D/g, '').slice(0, 3))}
            style={{ width: size * 0.38, height: size * 0.38, padding: 0, textAlign: 'center', textAlignVertical: 'center', color: t.text, fontFamily: t.num, fontSize: size * (text.length > 2 ? 0.2 : 0.27), includeFontPadding: false, fontVariant: ['tabular-nums'] }}
          />
        </View>
      </Animated.View>
      <Round label={`${label}: 1 more`} onPress={() => set(reps + 1)}><Plus size={24} color={t.text} /></Round>
    </View>
  );
}

function Round({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const t = useTheme();
  return <View style={{ borderRadius: 25, borderWidth: 1, borderColor: t.line }}><IconBtn label={label} onPress={onPress}>{children}</IconBtn></View>;
}
