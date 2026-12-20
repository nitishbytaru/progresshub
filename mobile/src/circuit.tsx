import React from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { CHEQUER, CIRCUIT, CIRCUIT_BOX, START, circuitDash } from '../../src/lib/circuit';
import { race } from './theme';

/** The lap to 500K: white road is covered, grey is left, the dot is today. Decorative: the numbers beside it carry the meaning. */
export function Circuit({ pct, height }: { pct: number; height: number }) {
  const { road, car, carOffset, done } = circuitDash(pct);
  return (
    <Svg width="100%" height={height} viewBox={CIRCUIT_BOX} fill="none" importantForAccessibility="no-hide-descendants">
      <Path d={CIRCUIT} stroke={race.track} strokeWidth={17} />
      {done > 0 ? <Path d={CIRCUIT} stroke={race.text} strokeWidth={17} strokeDasharray={road} /> : null}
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
