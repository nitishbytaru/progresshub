import React, { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArrowUpRight, ChevronRight } from './icons';
import { DANGER, useTheme } from './theme';

export type SettingIcon = React.ComponentType<{ size?: number; color?: string }>;

/**
 * One line of a settings list: icon, short label, and at the right its value, or `right` (a switch).
 * A row with `onPress` is a button. `end` says what a tap does: opens a window (default), leaves the app, or acts at once.
 * Put a hairline (`Rule`) between rows. Works in both themes.
 */
export function SettingRow({ icon: Icon, label, value, show, onPress, danger, right, accessibilityLabel, end = 'window' }: { icon: SettingIcon; label: string; value?: string; /** Drawn in place of the value, which screen readers still get. */ show?: ReactNode; onPress?: () => void; danger?: boolean; right?: ReactNode; accessibilityLabel?: string; end?: 'window' | 'web' | 'none' }) {
  const t = useTheme();
  const End = end === 'web' ? ArrowUpRight : ChevronRight;
  const row = { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 } as const;
  const main = (
    <>
      <Icon size={20} color={danger ? DANGER : t.text} />
      <Text numberOfLines={1} style={{ ...(value ? { maxWidth: '60%' } : right ? { flexShrink: 1 } : { flex: 1 }), color: t.text, fontFamily: t.bold, fontSize: 16 }}>{label}</Text>
      {show ? <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 }}>{show}</View> : value ? <Text numberOfLines={1} style={{ flex: 1, textAlign: 'right', color: t.muted, fontFamily: t.body, fontSize: 15 }}>{value}</Text> : null}
    </>
  );
  const spoken = accessibilityLabel ?? (value ? `${label}: ${value}` : label);
  if (right) {
    // The switch stays a control of its own, so the row's tap never swallows it.
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 16 }}>
        <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={spoken} disabled={!onPress} onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.25)' }} style={[row, { flex: 1 }]}>{main}{onPress ? <ChevronRight size={18} color={t.muted} style={{ marginLeft: -8 }} /> : null}</Pressable>
        {right}
      </View>
    );
  }
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={spoken} disabled={!onPress} onPress={onPress} android_ripple={{ color: 'rgba(127,127,127,0.25)' }} style={row}>
      {main}
      {onPress && end !== 'none' ? <End size={18} color={t.muted} /> : null}
    </Pressable>
  );
}
