import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

/** The progresshub mark, same drawing as the website's src/app/icon.svg. */
export function Mark({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Rect width={1024} height={1024} rx={228} fill="#141414" />
      <G transform="translate(128 128) scale(32)" fill="none" stroke="#f4f4f2" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M5 20 12 13 19 20" opacity={0.45} />
        <Path d="M5 15 12 8 19 15" />
        <Circle cx={12} cy={3.5} r={1.75} fill="#d7262e" stroke="none" />
      </G>
    </Svg>
  );
}
