import React, { useState, type ReactNode } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Muscle } from '../../src/lib/fit-units';
import { PLATE, useClank } from './fit-kit';
import { STEEL, useTheme } from './theme';
import { useLayout } from './ui';

/** Where the uprights stand, as a share of the width. The plates hang outside them, the word stands between. */
const POST = 0.25;
type Size = { w: number; h: number; k: number };

/** The rack's steel: two drilled uprights, with a beam where it ends at the top and a floor where it stands. */
function Rack({ s: { w, h, k }, hooks, beam, floor }: { s: Size; hooks: number; beam: boolean; floor: boolean }) {
  const t = useTheme();
  const post = 16 * k;
  // A whole number of holes per half, so their spacing carries on where the two halves meet.
  const count = Math.max(1, Math.round(h / (21 * k)));
  const step = h / count;
  return (
    <Svg width={w} height={h} style={{ position: 'absolute' }}>
      {beam ? <Rect x={w * POST - post / 2} y={0} width={w * (1 - POST * 2) + post} height={12 * k} rx={2} fill={t.track} /> : null}
      {[POST, 1 - POST].map(at => (
        <React.Fragment key={at}>
          <Rect x={w * at - post / 2} y={0} width={post} height={h} fill={t.track} />
          {Array.from({ length: count }, (_, i) => (i + 0.5) * step).filter(y => (!beam || y > 16 * k) && (!floor || y < h - 14 * k)).map(y => <Circle key={y} cx={w * at} cy={y} r={2.8 * k} fill={t.bg} />)}
          {/* The hook the bar rests in. */}
          <Path d={`M${w * at - post * 0.75} ${hooks - 12 * k}v${17 * k}h${post * 1.5}v${-17 * k}`} fill="none" stroke={STEEL} strokeWidth={4 * k} strokeLinejoin="round" strokeLinecap="round" />
        </React.Fragment>
      ))}
      {floor ? <Rect x={0} y={h - 3} width={w} height={3} fill={STEEL} /> : null}
    </Svg>
  );
}

const bandsOf = (muscles: Muscle[]) => (muscles.length ? muscles.map(m => PLATE[m].fill) : [STEEL]);

/** One session on the bar, seen from its edge. Today's is chalk and slides on last. */
function Edge({ muscles, x, y, width, tall, tilt, dir, delay }: { /** Null for today: nothing is trained yet. */ muscles: Muscle[] | null; x: number; y: number; width: number; tall: number; tilt: number; dir: 1 | -1; delay: number }) {
  const t = useTheme();
  const slide = useClank(0, dir * 140, delay, true);
  return (
    <Animated.View style={{ position: 'absolute', left: x - width / 2, top: y - tall / 2, width, height: tall, borderRadius: 5, overflow: 'hidden', backgroundColor: t.accent, transform: [{ translateX: slide }, { rotate: `${tilt}deg` }] }}>
      {muscles ? bandsOf(muscles).map((fill, i) => <View key={i} style={{ flex: 1, backgroundColor: fill }} />) : null}
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 5, borderWidth: 2, borderColor: 'rgba(0,0,0,0.25)' }} />
    </Animated.View>
  );
}

/** One half of the page. The bar jumps in its hooks under the thumb. */
function Half({ on, dim, label, word, sub, grow, height, bar, draw, join, onPress }: {
  on: boolean; /** Stands right under the other half: one rack, no seam. */ join?: boolean; dim: boolean; label: string; word: string; sub: string; grow: number; height?: number; /** How far down the bar hangs. */ bar: number;
  draw: (s: Size, y: number) => { rack: ReactNode; load: ReactNode }; onPress: () => void;
}) {
  const t = useTheme();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [down, setDown] = useState(false);
  const k = Math.min(1.7, Math.max(0.55, Math.min(box.w / 360, box.h / 270)));
  const y = box.h * bar;
  const lift = useClank(down ? -9 : 0);
  const { rack, load } = box.w ? draw({ ...box, k }, y) : { rack: null, load: null };
  return (
    <Pressable
      accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label}
      onPress={onPress} onPressIn={() => setDown(true)} onPressOut={() => setDown(false)}
      onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ flexGrow: grow, flexBasis: height ?? 0, minHeight: height ?? 200, marginTop: join ? -1 : 0 }}>
      {rack}
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: dim ? 0.4 : 1 }} needsOffscreenAlphaCompositing={dim}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, transform: [{ translateY: lift }] }}>{load}</Animated.View>
        <View style={{ position: 'absolute', top: y + 16 * k, left: 0, right: 0, alignItems: 'center' }}>
          <Text allowFontScaling={false} style={{ color: t.text, fontFamily: t.display, fontSize: 78 * k, includeFontPadding: false, textTransform: 'uppercase' }}>{word}</Text>
          <Text maxFontSizeMultiplier={1.2} style={{ color: t.muted, fontFamily: t.bold, fontSize: Math.max(14, 14 * k) }}>{sub}</Text>
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Gym or rest: a power rack that fills the page. Gym is the bar loaded with this week's sessions, bending under them, and
 * today's chalk plate sliding on. Rest is the same bar bare in the lower hooks, its plates laid on the floor. Picking one
 * moves on by itself. The words GYM and REST are the question, so nothing asks it again.
 */
export function GymStep({ gym, gymDay, week, onPick }: { gym: boolean | null; gymDay: number; /** Muscles of each gym day earlier this week, oldest first. */ week: Muscle[][]; onPick: (g: boolean) => void }) {
  const t = useTheme();
  const { short, tall, wide, height } = useLayout();
  const row = short || wide;
  const load: (Muscle[] | null)[] = [...week, null];

  const loaded = (s: Size, y: number) => {
    const { w, k } = s;
    const post = w * POST;
    // More plates, more bend.
    const sag = Math.min(15, 4 + load.length * 2.5) * k;
    const room = post - 20 * k;
    const width = Math.min(26 * k, room / load.length - 3);
    const plate = Math.min(168 * k, y * 1.8);
    const end = 4 * k;
    return {
      rack: <Rack s={s} hooks={y} beam floor={row} />,
      load: (
        <>
          <Svg width={w} height={s.h} style={{ position: 'absolute' }}>
            <Path d={`M${end} ${y + sag}Q${post * 0.6} ${y + sag * 0.35} ${post} ${y}Q${w / 2} ${y - sag * 0.9} ${w - post} ${y}Q${w - post * 0.6} ${y + sag * 0.35} ${w - end} ${y + sag}`} fill="none" stroke={STEEL} strokeWidth={9 * k} strokeLinecap="round" />
            {/* The knurled grip. */}
            <Path d={`M${post + 22 * k} ${y - sag * 0.2}Q${w / 2} ${y - sag * 0.72} ${w - post - 22 * k} ${y - sag * 0.2}`} fill="none" stroke={t.track} strokeWidth={9 * k} strokeDasharray={`${1.5 * k} ${3 * k}`} />
          </Svg>
          {load.map((muscles, i) => {
            const out = 14 * k + (width + 3) * (i + 0.5);
            const drop = sag * (out / post) ** 1.4;
            return ([-1, 1] as const).map(dir => (
              <Edge key={`${i}${dir}`} muscles={muscles} x={dir < 0 ? post - out : w - post + out} y={y + drop} width={width} tall={plate} tilt={dir * sag * 0.28} dir={dir} delay={muscles ? i * 60 : 320} />
            ));
          })}
        </>
      ),
    };
  };

  const bare = (s: Size, y: number) => {
    const { w, h, k } = s;
    const post = w * POST;
    const flat = 11 * k;
    const long = post - 22 * k;
    return {
      rack: (
        <>
          <Rack s={s} hooks={y} beam={row} floor />
          <Svg width={w} height={h} style={{ position: 'absolute' }}>
            {load.map((muscles, i) => [2, w - 2 - long].map(x => {
              const fills = muscles ? bandsOf(muscles) : [t.accent];
              const top = h - 4 - (i + 1) * (flat + 2);
              return fills.map((fill, n) => <Rect key={`${i}${x}${n}`} x={x + (long / fills.length) * n} y={top} width={long / fills.length} height={flat} rx={fills.length > 1 ? 0 : 3} fill={fill} opacity={0.55} />);
            }))}
          </Svg>
        </>
      ),
      load: (
        <Svg width={w} height={h} style={{ position: 'absolute' }}>
          <Path d={`M${4 * k} ${y}H${w - 4 * k}`} stroke={STEEL} strokeWidth={9 * k} strokeLinecap="round" />
          <Path d={`M${post + 22 * k} ${y}H${w - post - 22 * k}`} stroke={t.track} strokeWidth={9 * k} strokeDasharray={`${1.5 * k} ${3 * k}`} />
          {/* The bare sleeves, thicker than the bar. */}
          {[[4 * k, post - 14 * k], [w - post + 14 * k, w - 4 * k]].map(([a, b]) => <Path key={a} d={`M${a} ${y}H${b}`} stroke={STEEL} strokeWidth={13 * k} strokeLinecap="butt" />)}
        </Svg>
      ),
    };
  };

  const size = short ? Math.max(190, height - 150) : wide ? Math.min(520, height * 0.58) : tall ? Math.min(430, height * 0.36) : undefined;
  return (
    <View key={row ? 'row' : 'column'} accessibilityRole="radiogroup" accessibilityLabel="Gym or rest day" style={{ flexGrow: row || tall ? 0 : 1, width: '100%', maxWidth: tall ? 640 : undefined, alignSelf: 'center', flexDirection: row ? 'row' : 'column', gap: row ? 32 : 0 }}>
      {row ? (
        <>
          <View style={{ flex: 1, height: size }}>{gymHalf()}</View>
          <View style={{ flex: 1, height: size }}>{restHalf()}</View>
        </>
      ) : <>{gymHalf()}{restHalf()}</>}
    </View>
  );
  function gymHalf() {
    return <Half on={gym === true} dim={gym === false} label={`Gym. Gym day ${gymDay}`} word="Gym" sub={`Gym day ${gymDay}`} grow={1.2} height={row ? undefined : size} bar={0.36} draw={loaded} onPress={() => onPick(true)} />;
  }
  function restHalf() {
    return <Half on={gym === false} dim={gym === true} label="Rest. No gym" word="Rest" sub="No gym" join={!row} grow={1} height={row ? undefined : size} bar={row ? 0.36 : 0.2} draw={bare} onPress={() => onPick(false)} />;
  }
}
