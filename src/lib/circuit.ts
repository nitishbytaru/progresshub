/**
 * The race to 500K, drawn as a circuit (Race Day theme). Shared by the website and the Android app.
 * A dash of CIRCUIT_LENGTH * share paints the road already covered; the start and finish line sit at START.
 */
export const CIRCUIT =
  "M60 150C20 150 18 96 56 90L120 82C150 78 138 44 168 34C214 18 250 30 262 58C272 84 300 78 326 72C372 62 384 110 350 124C318 138 300 118 268 126C236 134 240 152 200 152Z";
export const CIRCUIT_LENGTH = 799.2;
export const CIRCUIT_BOX = "14 12 372 156";
export const START = { x: 60, y: 150 };

/** Dash lengths for the covered road, and a zero-length round dash that lands where the car is. */
export function circuitDash(pct: number) {
  const done = (CIRCUIT_LENGTH * Math.max(0, Math.min(100, pct))) / 100;
  return { done, road: [done, CIRCUIT_LENGTH * 2], car: [0.01, CIRCUIT_LENGTH * 2], carOffset: -Math.min(done, CIRCUIT_LENGTH - 0.02) };
}

/** Chequered line, as the dark squares over a light 15 x 25 block. */
export const CHEQUER = "M5 0h5v5H5zM0 5h5v5H0zM10 5h5v5h-5zM5 10h5v5H5zM0 15h5v5H0zM10 15h5v5h-5zM5 20h5v5H5z";
