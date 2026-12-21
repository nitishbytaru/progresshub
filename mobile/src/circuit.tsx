import React from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { CHEQUER, CIRCUIT, CIRCUIT_BOX, START, circuitDash } from '../../src/lib/circuit';
import { SUBJECT, race } from './theme';

/** The lap to 500K: blue road is covered, grey is left, the dot is today. Decorative: the numbers beside it carry the meaning. */
export function Circuit({ pct, height, width = '100%' }: { pct: number; height: number; width?: number | '100%' }) {
  const { road, car, carOffset, done } = circuitDash(pct);
  return (
    <Svg width={width} height={height} viewBox={CIRCUIT_BOX} fill="none" importantForAccessibility="no-hide-descendants">
      <Path d={CIRCUIT} stroke={race.track} strokeWidth={17} />
      {done > 0 ? <Path d={CIRCUIT} stroke={SUBJECT.distance} strokeWidth={17} strokeDasharray={road} /> : null}
      <Path d={CIRCUIT} stroke={race.bg} strokeWidth={1.5} strokeDasharray={[7, 8]} />
      <G x={START.x - 7.5} y={START.y - 12.5}>
        <Rect width={15} height={25} fill={race.text} />
        <Path d={CHEQUER} fill={race.bg} />
      </G>
      <Path d={CIRCUIT} stroke={race.bg} strokeWidth={25} strokeLinecap="round" strokeDasharray={car} strokeDashoffset={carOffset} />
      <Path d={CIRCUIT} stroke={race.text} strokeWidth={15} strokeLinecap="round" strokeDasharray={car} strokeDashoffset={carOffset} />
    </Svg>
  );
}
