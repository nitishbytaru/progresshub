/** What a new weigh-in or muscle means for the log. Pure functions shared by the website and the app. */
import { addDays, daysBetween, weekStart, type FitLog } from "./fit-stats";
import { muscleLabel, type Muscle } from "./fit-units";

export type FlowGoal = "lose" | "maintain" | "gain";

/** A change of more than this (kg) since the last weigh-in is probably a typo. */
export const SHOCK_KG = 2;
/** Moves within ±this (kg) count as flat. */
export const FLAT_KG = 0.1;

export type WeightVerdict = "toward" | "away" | "flat" | "shock" | "first";

/**
 * How a new weight relates to the goal. `delta` = new − previous (kg), null when there is no
 * previous weigh-in. Maintain: small moves (≤0.5 kg) are good, bigger ones drift away.
 */
export function weightVerdict(delta: number | null, goal: FlowGoal): WeightVerdict {
  if (delta === null) return "first";
  const d = Math.round(delta * 10) / 10;
  if (Math.abs(d) > SHOCK_KG) return "shock";
  if (Math.abs(d) <= FLAT_KG) return "flat";
  if (goal === "maintain") return Math.abs(d) <= 0.5 ? "toward" : "away";
  return (goal === "lose" ? d < 0 : d > 0) ? "toward" : "away";
}

export type Alert = { muscle: Muscle; kind: "twice" | "thrice" | "yesterday" | "first" | "comeback" };

/**
 * Worth knowing when a muscle is picked for `day`, from the user's other logs (the day itself is
 * excluded so re-editing doesn't count twice): trained the day before, already trained this
 * Mon–Sun week (once, or 2+), never trained before, or 14+ days since last time.
 */
export function muscleAlert(logs: FitLog[], day: string, muscle: Muscle): Alert | null {
  const others = logs.filter((l) => l.gym && l.day !== day && l.muscles.includes(muscle));
  const mon = weekStart(day);
  const thisWeek = others.filter((l) => l.day >= mon && l.day <= addDays(mon, 6)).length;
  if (others.some((l) => l.day === addDays(day, -1))) return { muscle, kind: "yesterday" };
  if (thisWeek >= 2) return { muscle, kind: "thrice" };
  if (thisWeek === 1) return { muscle, kind: "twice" };
  const before = others.filter((l) => l.day < day).map((l) => l.day).sort();
  if (!others.length) return { muscle, kind: "first" };
  if (before.length && daysBetween(before.at(-1)!, day) >= 14) return { muscle, kind: "comeback" };
  return null;
}

/** The alert in plain words. */
export const headsUp = ({ muscle, kind }: Alert) =>
  `${muscleLabel(muscle)}: ${{ yesterday: "yesterday", twice: "once this week", thrice: "twice this week", first: "first time", comeback: "2+ weeks ago" }[kind]}`;
