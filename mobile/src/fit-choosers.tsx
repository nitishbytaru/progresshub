import React, { useState, type ReactNode } from 'react';
import { Animated, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Drumstick, Egg, Leaf, Milk } from './icons';
import type { Diet } from '../../src/lib/fit-foods';
import { DIET_LABEL } from '../../src/lib/fit-foods';
import { ACTIVITY, type Activity } from '../../src/lib/fit-nutrition';
import { Stamp, Tap, useClank } from './fit-kit';
import { STEEL, useTheme } from './theme';

/**
 * Fit's choosers (FIT-DESIGN.md, "The Loaded Bar"). Each kind of choice has its own piece of gym kit.
 * Chalk marks what's chosen; plate colours only ever mean a muscle.
 */

type IconType = typeof Egg;

const Group = ({ label, style, children }: { label: string; style?: ViewStyle; children: ReactNode }) => (
  <View accessibilityRole="radiogroup" accessibilityLabel={label} style={style}>{children}</View>
);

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

export const DIETS: { value: Diet; hint: string; Icon: IconType }[] = [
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

const BELL = { w: 100, h: 116 };
/** Activity as a row of kettlebells on the floor: the heavier, the more work. Chalk is yours, the lighter ones are steel. */
export function ActivityLadder({ value, onPick }: { value: Activity; onPick: (a: Activity) => void }) {
  const t = useTheme();
  const steps = Object.keys(ACTIVITY) as Activity[];
  const at = steps.indexOf(value);
  return (
    <View style={{ gap: 10 }}>
      <Rim label="Activity" value={ACTIVITY[value].label} />
      <Group label="Activity" style={{ flexDirection: 'row', gap: 6, height: 96, borderBottomWidth: 3, borderColor: STEEL }}>
        {steps.map((a, i) => (
          <Tap key={a} on={a === value} label={`${ACTIVITY[a].label}. ${ACTIVITY[a].hint}`} onPress={() => onPick(a)} style={{ flex: 1 }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
              {/* Width and height shrink together, so each bell is bigger than the last on any screen. */}
              <Svg width={`${46 + i * 13.5}%`} height={42 + i * 12.5} viewBox={`0 0 ${BELL.w} ${BELL.h}`} preserveAspectRatio="xMidYMax meet">
                <Path d="M27 60C14 22 26 8 50 8C74 8 86 22 73 60" fill="none" stroke={i === at ? t.accent : i < at ? STEEL : t.track} strokeWidth={13} />
                <Path d="M28 116A41 41 0 1 1 72 116Z" fill={i === at ? t.accent : i < at ? STEEL : t.track} />
                <Circle cx={50} cy={80} r={22} fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth={4} />
              </Svg>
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
