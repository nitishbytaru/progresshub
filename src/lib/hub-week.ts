import type { Muscle } from "./fit-units";
import type { Lap } from "./progress";

/** The made-up week on the chooser, on the website and in the app: what one week of logging looks like in both products. */
export const HUB_WEEK: { day: string; gain: number; lap: Lap; muscles: Muscle[] }[] = [
  { day: "Mon", gain: 4200, lap: "faster", muscles: ["chest", "triceps"] },
  { day: "Tue", gain: 5600, lap: "faster", muscles: ["back", "biceps"] },
  { day: "Wed", gain: 4800, lap: "slower", muscles: [] },
  { day: "Thu", gain: 6900, lap: "faster", muscles: ["legs"] },
  { day: "Fri", gain: 5200, lap: "slower", muscles: ["shoulders", "abs"] },
  { day: "Sat", gain: 8200, lap: "best", muscles: ["back", "arms"] },
  { day: "Sun", gain: 7100, lap: "slower", muscles: [] },
];
export const HUB_GAIN = HUB_WEEK.reduce((sum, d) => sum + d.gain, 0);
export const HUB_BEST = Math.max(...HUB_WEEK.map((d) => d.gain));
export const HUB_GYM = HUB_WEEK.filter((d) => d.muscles.length).length;
