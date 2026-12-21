import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { race } from './theme';

type P = { size?: number; color?: string };
/** Racing: a car seen from above, driving right. Same drawings as the website's race-icons.tsx. */
export const CarIcon = ({ size = 24, color = race.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M2 7h2.6v10H2zM20.4 6.5H22.6v11h-2.2zM4.6 10.2 9 9.2h4.2l7.2 1.9v1.8l-7.2 1.9H9l-4.4-1z" />
    <Path d="M6 3.6h4.4v3.6H6zM6 16.8h4.4v3.6H6zM15 4.4h3.6v3.2H15zM15 16.4h3.6v3.2H15z" />
    <Path d="M7.6 7h1.2v10H7.6zM16.2 7.4h1.2v9.2h-1.2z" />
  </Svg>
);
/** Finished: the chequered flag. */
export const FinishIcon = ({ size = 24, color = race.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 2.5h2v19H3z" />
    <Path d="M5 3.5h16v11H5z" fill="none" stroke={color} strokeWidth={1.4} />
    <Path d="M5 3.5h4v3.67H5zM13 3.5h4v3.67h-4zM9 7.17h4v3.67H9zM17 7.17h4v3.67h-4zM5 10.83h4v3.67H5zM13 10.83h4v3.67h-4z" />
  </Svg>
);
/** Inactive: a stopwatch on pause. */
export const StoppedIcon = ({ size = 24, color = race.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9.5 1.5h5v2.4h-5zM18.2 4.9l2 2-1.5 1.5-2-2z" />
    <Circle cx={12} cy={13.4} r={7.9} fill="none" stroke={color} strokeWidth={2.2} />
    <Path d="M8.9 10h2.2v6.8H8.9zM12.9 10h2.2v6.8h-2.2z" />
  </Svg>
);

/** The chequered 500K line at the end of a road. Fills the height it is given. */
export function Finish({ width = 24, height }: { width?: number; height: number }) {
  const c = width / 4;
  const dark = Array.from({ length: Math.ceil(height / c) * 4 }, (_, i) => [i % 4, Math.floor(i / 4)]).filter(([x, y]) => (x + y) % 2);
  return (
    <View style={{ position: 'absolute', right: 0, top: 0, width, height }}>
      <Svg width={width} height={height}>
        <Path d={`M0 0h${width}v${height}H0z`} fill={race.text} />
        <Path d={dark.map(([x, y]) => `M${x * c} ${y * c}h${c}v${c}h${-c}z`).join('')} fill={race.bg} />
      </Svg>
    </View>
  );
}
