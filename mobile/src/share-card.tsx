import React, { useState } from 'react';
import { Image, Text as RNText, View, type TextProps } from 'react-native';
import { fmtSigned } from '../../src/lib/format';
import type { RichCardProps } from '../../src/lib/rich-card';
import { Circuit } from './circuit';
import { race } from './theme';

const W = 1200;
const H = 630;
const C = { text: 'rgba(255,255,255,0.75)', subtle: 'rgba(255,255,255,0.55)', line: 'rgba(255,255,255,0.12)', fill: 'rgba(255,255,255,0.7)', track: race.track };

/** The card is a picture, so the phone's text size must not change it. */
const Text = (p: TextProps) => <RNText allowFontScaling={false} numberOfLines={1} {...p} />;
const num = (size: number, color: string) => ({ fontFamily: race.num, fontSize: size, lineHeight: size * 1.15, color });
const word = (size: number, color: string, bold?: boolean) => ({ fontFamily: bold ? race.bold : race.body, fontSize: size, lineHeight: size * 1.3, color });

function Avatar({ src, name, size }: { src: string | null; name: string; size: number }) {
  const [broken, setBroken] = useState(false);
  const frame = { width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: C.line, backgroundColor: C.track };
  if (src && !broken) return <Image source={{ uri: src }} onError={() => setBroken(true)} style={frame} />;
  return (
    <View style={[frame, { alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={word(size * 0.42, C.text, true)}>{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

const Fill = ({ pct, color }: { pct: number; color: string }) => (
  <View style={{ flex: 1, height: 12, borderRadius: 6, backgroundColor: C.track, overflow: 'hidden' }}>
    <View style={{ height: 12, borderRadius: 6, width: `${Math.max(Math.min(pct, 100), 1.5)}%`, backgroundColor: color }} />
  </View>
);

function Visual({ v, accent }: { v: RichCardProps['visual']; accent: string }) {
  if (!v) return null;
  if (v.type === 'days') {
    return (
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {v.days.map(d => <View key={d.date} style={{ flex: 1, height: 26, borderRadius: 6, backgroundColor: d.logged ? accent : C.track }} />)}
      </View>
    );
  }
  if (v.type === 'bar') {
    return (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Fill pct={v.pct} color={accent} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 18, height: 24 }}>
            {Array.from({ length: 12 }, (_, i) => <View key={i} style={{ width: 6, height: 6, backgroundColor: i % 2 ? race.bg : C.fill }} />)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={word(25, C.subtle)}>{v.left}</Text>
          <Text style={word(25, C.subtle)}>{v.right}</Text>
        </View>
      </View>
    );
  }
  const max = Math.max(v.a.value, v.b.value, 1);
  return (
    <View style={{ gap: 4 }}>
      {[{ ...v.a, color: accent }, { ...v.b, color: 'rgba(255,255,255,0.4)' }].map(row => (
        <View key={row.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Text style={[word(25, C.subtle), { width: 84 }]}>{row.label}</Text>
          <Fill pct={(row.value / max) * 100} color={row.color} />
          <Text style={[word(25, C.text), { width: 120, textAlign: 'right' }]}>{fmtSigned(row.value)}</Text>
        </View>
      ))}
    </View>
  );
}

/** A slanted plate, as on Analytics. Solid for how far you are, outlined for the number beside it. */
function Plate({ value, unit, solid, accent }: { value: string; unit: string; solid: boolean; accent: string }) {
  const ink = solid ? race.bg : race.text;
  return (
    <View style={{ flex: 1, height: 96, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: accent, backgroundColor: solid ? accent : race.bg, transform: [{ skewX: '-12deg' }] }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, transform: [{ skewX: '12deg' }] }}>
        <Text style={num(60, ink)}>{value}</Text>
        <Text style={word(26, ink, true)}>{unit}</Text>
      </View>
    </View>
  );
}

/** The progress card: the lap to 500K with today on it, beside the total. */
function Lap({ p, lap }: { p: RichCardProps; lap: NonNullable<RichCardProps['lap']> }) {
  return (
    <View style={{ gap: 26 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Circuit pct={lap.pct} width={540} height={226} />
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[num(190, p.accent), { lineHeight: 190 }]}>{p.hero}</Text>
          <Text style={word(32, C.text)}>{p.heroUnit}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 24, paddingHorizontal: 10 }}>{lap.plates.map((s, i) => <Plate key={s.unit} {...s} solid={i === 0} accent={p.accent} />)}</View>
    </View>
  );
}

/** The share card X shows, drawn from the same numbers as the website's (src/components/share/rich-card.tsx), so it works offline. */
export function ShareCard({ p, label }: { p: RichCardProps; label: string }) {
  const [width, setWidth] = useState(0);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ width: '100%', aspectRatio: W / H, overflow: 'hidden', backgroundColor: race.bg }}>
      {width > 0 ? (
        <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: 'top left', transform: [{ scale: width / W }], paddingHorizontal: 60, paddingTop: 44, paddingBottom: 40, justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
            <Text style={word(32, C.text, true)}>{p.headline}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Text style={word(26, C.text)}>{`@${p.handle}`}</Text>
              <Text style={word(25, C.subtle)}>{p.dateLabel}</Text>
              <Avatar src={p.avatarUrl} name={p.handle} size={52} />
            </View>
          </View>
          {p.lap ? <Lap p={p} lap={p.lap} /> : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 24, height: 160 }}>
                <Text style={[num(180, p.accent), { lineHeight: 200, marginBottom: -34 }]}>{p.hero}</Text>
                <Text numberOfLines={2} style={[word(30, C.text), { maxWidth: 420, flexShrink: 1, marginBottom: 2 }]}>{p.heroUnit}</Text>
              </View>
              <Visual v={p.visual} accent={p.accent} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {p.stats.map(s => (
                  <View key={s.label}>
                    <Text style={num(42, C.text)}>{s.value}</Text>
                    <Text style={word(23, C.subtle)}>{s.label}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 22, borderTopWidth: 2, borderTopColor: C.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {p.racers.slice(0, 6).map(r => <Avatar key={r.handle} src={r.avatarUrl} name={r.handle} size={44} />)}
              <Text style={[word(25, C.subtle), { marginLeft: p.racers.length ? 8 : 0 }]}>{p.grid}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={word(25, C.subtle)}>Race me at</Text>
              <Text style={word(25, C.text, true)}>{p.site}</Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
