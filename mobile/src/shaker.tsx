import React from 'react';
import { Animated, View } from 'react-native';
import { useClank } from './fit-kit';
import { PLATE_BODY, STEEL, useTheme } from './theme';

const BODY = 128;
/** The target's line. The room above it is for going over. */
const FULL = 0.86;
const MARKS = [0.25, 0.5, 0.75];

/** A gym shaker filling up to its target line. No target: it stays empty. */
export function Shaker({ share, color, i }: { /** Eaten out of the target, 1 is on it. */ share: number | null; color: string; i: number }) {
  const t = useTheme();
  const level = share === null ? 0 : Math.min(1, share * FULL) * BODY;
  const y = useClank(BODY - level, BODY, 150 + i * 90, true);
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: '100%', maxWidth: 74, alignItems: 'center' }}>
      {/* The flip top, the lid, then the bottle. */}
      <View style={{ width: '34%', height: 10, marginLeft: '26%', borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: STEEL }} />
      <View style={{ width: '100%', height: 18, borderRadius: 4, backgroundColor: STEEL, borderBottomWidth: 4, borderColor: 'rgba(0,0,0,0.3)' }} />
      <View style={{ width: '90%', height: BODY + 4, borderWidth: 2, borderTopWidth: 0, borderColor: STEEL, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, overflow: 'hidden', backgroundColor: PLATE_BODY }}>
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: BODY + 4, backgroundColor: color, transform: [{ translateY: y }] }} />
        {MARKS.map(m => <View key={m} style={{ position: 'absolute', right: 0, width: 9, height: 2, bottom: m * FULL * BODY, backgroundColor: level > m * FULL * BODY ? 'rgba(0,0,0,0.55)' : STEEL }} />)}
        {share === null ? null : <View style={{ position: 'absolute', left: 0, right: 0, height: 2, bottom: FULL * BODY, backgroundColor: share >= 1 ? '#000000' : t.text }} />}
      </View>
    </View>
  );
}
