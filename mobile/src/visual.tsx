import React, { type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Check, X, ArrowRight } from './icons';
import type { SettingIcon } from './setting-row';
import { DANGER, useTheme } from './theme';

export type Fact = { Icon: SettingIcon; label: string; /** What happens to it: stays (tick) or goes (red cross, only in windows that erase). `off`: not shown to others. */ state?: 'keep' | 'gone' | 'off' };

/** A sentence as pictures: one icon and one or two words each. `say` is the whole meaning, for screen readers. */
export function Facts({ items, say, small }: { items: Fact[]; say: string; small?: boolean }) {
  const t = useTheme();
  const size = small ? 18 : 28;
  return (
    <View accessible accessibilityLabel={say} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: small ? 0 : 6 }}>
      {items.map(({ Icon, label, state }) => (
        <View key={label} style={{ flex: 1, alignItems: 'center', gap: small ? 4 : 8 }}>
          <View style={{ paddingHorizontal: 10 }}>
            <View style={{ opacity: state === 'gone' || state === 'off' ? 0.45 : 1 }}><Icon size={size} color={small ? t.muted : t.text} /></View>
            {state ? (
              <View style={{ position: 'absolute', right: -2, bottom: -5, width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: t.bg, alignItems: 'center', justifyContent: 'center', backgroundColor: state === 'gone' ? DANGER : state === 'keep' ? t.accent : t.track }}>
                {state === 'keep' ? <Check size={10} color={t.accentInk} strokeWidth={4} /> : <X size={10} color="#ffffff" strokeWidth={4} />}
              </View>
            ) : null}
          </View>
          <Text maxFontSizeMultiplier={1.2} style={{ textAlign: 'center', color: state === 'gone' || state === 'off' || small ? t.muted : t.text, fontFamily: t.body, fontSize: small ? 11 : 13 }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

/** A page or list with nothing in it: a picture, a few words, and the way on. */
export function Empty({ Icon, title, art, say, children }: { Icon?: SettingIcon; title: string; /** Drawn instead of the icon. */ art?: ReactNode; say?: string; children?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 32 }}>
      <View accessible accessibilityLabel={say ?? title} accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 14 }}>
        {art ?? (Icon ? <Icon size={52} color={t.muted} /> : null)}
        <Text style={{ textAlign: 'center', color: t.text, fontFamily: t.bold, fontSize: 18 }}>{title}</Text>
      </View>
      {children ? <View style={{ alignSelf: 'stretch', gap: 10 }}>{children}</View> : null}
    </View>
  );
}

/** An icon with a word or two beside it, in place of a line of text. */
export function Tag({ Icon, label, say }: { Icon: SettingIcon; label: string; say: string }) {
  const t = useTheme();
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={say} style={{ minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon size={17} color={t.muted} />
      <Text style={{ flexShrink: 1, color: t.muted, fontFamily: t.body, fontSize: 14 }}>{label}</Text>
    </View>
  );
}

/** Days you need, as boxes that fill up, and what they unlock. */
export function DayBoxes({ done, of, color, children }: { done: number; of: number; color: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color, borderStyle: i < done ? 'solid' : 'dashed', borderRadius: 6, backgroundColor: i < done ? color : 'transparent' }}>
          {i < done ? <Check size={22} color={t.bg} strokeWidth={3.5} /> : null}
        </View>
      ))}
      <ArrowRight size={20} color={t.muted} />
      {children}
    </View>
  );
}
