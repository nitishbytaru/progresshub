import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { CarIcon, Finish } from './race-icons';
import { race as t } from './theme';

/** One lane of the race: coloured road up to the car, open road ahead of it, and the chequered line when it leads to 500K. */
export function Track({ pct, color, height = 18, finish = true }: { pct: number; color: string; height?: number; finish?: boolean }) {
  const part = Math.max(0, Math.min(100, pct));
  const line = finish ? Math.round(height * 0.6) : 0;
  return (
    <View style={{ height, borderRadius: 3, overflow: 'hidden', backgroundColor: t.track }}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height={height}><Line x1={0} x2="100%" y1={height / 2} y2={height / 2} stroke={t.muted} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="7 7" /></Svg>
      {/* The road ends at the line, so 100% stands right on it. */}
      <View style={{ position: 'absolute', left: 0, right: line, top: 0, bottom: 0 }}>
        <View style={{ width: `${part}%`, minWidth: height + 8, height, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3, backgroundColor: color }}>
          <CarIcon size={height + 2} color={t.bg} />
        </View>
      </View>
      {finish ? <Finish width={line} height={height} /> : null}
    </View>
  );
}

const CELLS = 20;
/** A share as slanted blocks, for counts of days. */
export function Blocks({ pct, color, height = 14 }: { pct: number; color: string; height?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3, marginHorizontal: 3, transform: [{ skewX: '-12deg' }] }}>
      {Array.from({ length: CELLS }, (_, i) => <View key={i} style={{ flex: 1, height, backgroundColor: t.track }}><View style={{ height, width: `${Math.max(0, Math.min(1, (pct / 100) * CELLS - i)) * 100}%`, backgroundColor: color }} /></View>)}
    </View>
  );
}
