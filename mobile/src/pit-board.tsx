import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { fmt, fmtCompact } from '../../src/lib/format';
import { useReduceMotion } from './motion';
import { race as t } from './theme';

/** One card. It drops over from the top each time it is made, so a changed digit flips. */
function Flip({ ch, color, delay, w }: { ch: string; color: string; delay: number; w: number }) {
  const reduce = useReduceMotion();
  const [turn] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const run = Animated.timing(turn, { toValue: 1, duration: reduce ? 0 : 260, delay: reduce ? 0 : delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [turn, reduce, delay]);
  return (
    <Animated.View style={{ width: w, height: w * 1.5, borderRadius: 5, borderWidth: 1, borderColor: t.line, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', transform: [{ perspective: 300 }, { rotateX: turn.interpolate({ inputRange: [0, 1], outputRange: ['-85deg', '0deg'] }) }] }}>
      <Text allowFontScaling={false} style={{ color, fontFamily: t.num, fontSize: w * 1.25, lineHeight: w * 1.45, includeFontPadding: false }}>{ch}</Text>
      <View style={{ position: 'absolute', left: 0, right: 0, top: w * 0.75 - 1, height: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} />
    </Animated.View>
  );
}

/**
 * A gain on a pit board, one flip card per digit. With `turn` every card flips when it changes (another week);
 * without it only the digits that change flip, for a number that follows typing. `null` shows blank cards.
 */
export function PitBoard({ total, turn, color = t.text, card = 34 }: { total: number | null; turn?: string; color?: string; card?: number }) {
  const text = total === null ? '---' : total >= 1_000_000 ? fmtCompact(total) : fmt(total);
  const mark = { color, fontFamily: t.num, fontSize: card * 0.9, includeFontPadding: false } as const;
  return (
    <View accessible accessibilityLabel={total === null ? 'No gain yet' : `+${fmt(total)}`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
      <Text allowFontScaling={false} style={[mark, { alignSelf: 'center' }]}>+</Text>
      {[...text].map((ch, i) =>
        /[,.]/.test(ch) ? (
          <Text key={i} allowFontScaling={false} style={mark}>{ch}</Text>
        ) : (
          <Flip key={turn === undefined ? `${text.length - i}-${ch}` : `${turn}-${i}`} ch={total === null ? '' : ch} color={color} delay={turn === undefined ? 0 : i * 45} w={card} />
        ),
      )}
    </View>
  );
}
