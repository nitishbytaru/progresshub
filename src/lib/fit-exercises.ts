/** Exercise library for set logging, mapped to the muscle groups. Client-safe. */
import { MORE } from "./fit-exercises-more";
import type { Muscle } from "./fit-units";

export type Exercise = {
  key: string;
  name: string;
  muscle: Muscle;
  kind: "compound" | "isolation";
  bodyweight?: boolean;
  /** Held, not repeated: its `reps` are seconds. */
  timed?: boolean;
  /** A shade of its muscle's plate colour (see exerciseColor). */
  color: string;
  /**
   * Photo base path (frames `${image}-0.webp` start, `${image}-1.webp` end), from the public-domain
   * free-exercise-db (Unlicense). Your own exercise borrows them from the closest built-in one.
   */
  image?: string;
  /** The built-in exercise the photos show, when that isn't this very exercise. */
  like?: string;
};

/** Key, name, muscle, kind, bodyweight, timed. */
export type ExerciseRow = [string, string, Muscle, Exercise["kind"], boolean?, boolean?];

/** The everyday exercises. They are listed before the long list until you have favourites of your own. */
// prettier-ignore
const ROWS: ExerciseRow[] = [
  ["bench-press", "Bench press", "chest", "compound"], ["incline-bench", "Incline bench press", "chest", "compound"],
  ["db-press", "Dumbbell press", "chest", "compound"], ["incline-db-press", "Incline dumbbell press", "chest", "compound"],
  ["chest-fly", "Chest fly (machine/cable)", "chest", "isolation"], ["db-fly", "Dumbbell fly", "chest", "isolation"],
  ["pushup", "Push-up", "chest", "compound", true], ["dips-chest", "Chest dips", "chest", "compound", true],
  ["cable-crossover", "Cable crossover", "chest", "isolation"], ["pec-deck", "Pec deck", "chest", "isolation"],
  ["deadlift", "Deadlift", "back", "compound"], ["pullup", "Pull-up", "back", "compound", true],
  ["lat-pulldown", "Lat pulldown", "back", "compound"], ["barbell-row", "Barbell row", "back", "compound"],
  ["db-row", "One-arm dumbbell row", "back", "compound"], ["seated-row", "Seated cable row", "back", "compound"],
  ["tbar-row", "T-bar row", "back", "compound"],
  ["straight-arm-pulldown", "Straight-arm pulldown", "back", "isolation"], ["hyperextension", "Back extension", "back", "isolation", true],
  ["ohp", "Overhead press", "shoulders", "compound"], ["db-shoulder-press", "Dumbbell shoulder press", "shoulders", "compound"],
  ["arnold-press", "Arnold press", "shoulders", "compound"], ["lateral-raise", "Lateral raise", "shoulders", "isolation"],
  ["front-raise", "Front raise", "shoulders", "isolation"], ["rear-delt-fly", "Rear delt fly", "shoulders", "isolation"],
  ["face-pull", "Face pull", "shoulders", "isolation"], ["front-plate-raise", "Front plate raise", "shoulders", "isolation"],
  ["upright-row", "Upright row", "shoulders", "compound"], ["shrug", "Shrugs", "shoulders", "isolation"],
  ["barbell-curl", "Barbell curl", "biceps", "isolation"], ["db-curl", "Dumbbell curl", "biceps", "isolation"],
  ["hammer-curl", "Hammer curl", "biceps", "isolation"], ["preacher-curl", "Preacher curl", "biceps", "isolation"],
  ["incline-curl", "Incline dumbbell curl", "biceps", "isolation"], ["cable-curl", "Cable curl", "biceps", "isolation"],
  ["concentration-curl", "Concentration curl", "biceps", "isolation"], ["chinup", "Chin-up", "biceps", "compound", true],
  ["pushdown", "Triceps pushdown", "triceps", "isolation"],
  ["high-pulley-rope-extension", "High-pulley overhead rope triceps extension", "triceps", "isolation"],
  ["cable-rope-overhead-triceps-extension", "Low-pulley overhead rope triceps extension", "triceps", "isolation"],
  ["skullcrusher", "Skull crusher", "triceps", "isolation"],
  ["overhead-ext", "Overhead triceps extension", "triceps", "isolation"], ["close-grip-bench", "Close-grip bench press", "triceps", "compound"],
  ["dips-triceps", "Triceps dips", "triceps", "compound", true], ["kickback", "Triceps kickback", "triceps", "isolation"],
  ["diamond-pushup", "Diamond push-up", "triceps", "compound", true],
  ["squat", "Back squat", "legs", "compound"], ["standing-lunge", "Standing lunge", "legs", "compound"],
  ["front-squat", "Front squat", "legs", "compound"],
  ["leg-press", "Leg press", "legs", "compound"], ["rdl", "Romanian deadlift", "legs", "compound"],
  ["lunge", "Walking lunge", "legs", "compound"], ["bulgarian-split", "Bulgarian split squat", "legs", "compound"],
  ["leg-extension", "Leg extension", "legs", "isolation"], ["leg-curl", "Leg curl", "legs", "isolation"],
  ["calf-raise", "Calf raise", "legs", "isolation", true], ["hip-thrust", "Hip thrust", "legs", "compound"],
  ["goblet-squat", "Goblet squat", "legs", "compound", true], ["hack-squat", "Hack squat", "legs", "compound"],
  // Added later: new rows go at the end, so every exercise keeps its shade.
  // The first abs cards (user request, 2026-12-26).
  ["plank", "Plank", "abs", "isolation", true, true], ["cross-body-crunch", "Cross-body crunch", "abs", "compound", true],
  ["mountain-climber", "Mountain climber", "abs", "compound", true],
  ["crunch", "Crunch", "abs", "isolation", true], ["cable-crunch", "Cable crunch", "abs", "isolation"],
  ["hanging-leg-raise", "Hanging leg raise", "abs", "isolation", true], ["lying-leg-raise", "Lying leg raise", "abs", "isolation", true],
  ["russian-twist", "Russian twist", "abs", "isolation", true], ["ab-wheel", "Ab wheel rollout", "abs", "compound", true],
  ["sit-up", "Sit-up", "abs", "isolation", true], ["bicycle-crunch", "Bicycle crunch", "abs", "isolation", true],
  ["reverse-crunch", "Reverse crunch", "abs", "isolation", true], ["decline-crunch", "Decline crunch", "abs", "isolation", true],
  ["ez-bar-curl", "EZ-bar curl (curved bar)", "biceps", "isolation"], ["reverse-lat-pulldown", "Reverse-grip lat pulldown", "back", "compound"],
  ["machine-row", "Machine row (Hammer Strength)", "back", "compound"],
  ["side-plank", "Side plank", "abs", "isolation", true, true],
  // Arms: forearms and grip.
  ["palms-up-barbell-wrist-curl-over-a-bench", "Palms-up barbell wrist curl over a bench", "arms", "isolation"],
  ["palms-down-wrist-curl-over-a-bench", "Palms-down wrist curl over a bench", "arms", "isolation"],
  ["farmers-walk", "Farmer's walk", "arms", "compound", false, true],
  ["wrist-roller", "Wrist roller", "arms", "isolation"],
  ["cable-wrist-curl", "Cable wrist curl", "arms", "isolation"],
  ["plate-pinch", "Plate pinch", "arms", "isolation", false, true],
  ["finger-curl", "Finger curl", "arms", "isolation"],
];

/**
 * An exercise takes its muscle's plate colour (user request, 2026-12-24), in one of three shades so two exercises for the
 * same muscle still differ. Every shade takes rubber ink (#141414) on top.
 */
const HUE: Record<Muscle, [hue: number, chroma: number]> = { chest: [25, 0.19], back: [258, 0.15], legs: [88, 0.16], shoulders: [152, 0.15], biceps: [48, 0.17], triceps: [300, 0.16], abs: [355, 0.15], arms: [200, 0.12] };
const SHADES: [lightness: number, chroma: number][] = [[0.7, 1], [0.84, 0.55], [0.62, 1]];
export const exerciseColor = (muscle: Muscle, i: number) => {
  const [hue, chroma] = HUE[muscle];
  const [light, strength] = SHADES[i % 3];
  // Yellow turns to mud when it is dark, so legs sit higher.
  return `oklch(${(light + (muscle === "legs" ? 0.12 : 0)).toFixed(2)} ${(chroma * strength).toFixed(3)} ${hue})`;
};
/** Counts per muscle, so neighbours in one muscle's list get different shades. */
const shader = () => {
  const seen: Partial<Record<Muscle, number>> = {};
  return (m: Muscle) => exerciseColor(m, (seen[m] = (seen[m] ?? -1) + 1));
};
export const EXERCISE_INK = "#141414";

/** Exercises with no photos of their own show the same move from another one. */
const SAME_PHOTOS: Record<string, string> = { "standing-lunge": "dumbbell-lunge" };

const shade = shader();
export const EXERCISES: Exercise[] = [...ROWS, ...MORE].map(
  ([key, name, muscle, kind, bodyweight, timed]) => ({
    key,
    name,
    muscle,
    kind,
    bodyweight,
    timed,
    color: shade(muscle),
    image: `/fit/exercises/${SAME_PHOTOS[key] ?? key}`,
  }),
);
/** Names of the everyday exercises. */
export const EVERYDAY = ROWS.map(([, name]) => name);
export const EXERCISE_BY_KEY = new Map(EXERCISES.map((e) => [e.key, e]));

/** Epley estimated one-rep max. */
export const e1rm = (kg: number, reps: number) =>
  reps <= 1 ? kg : Math.round(kg * (1 + reps / 30) * 10) / 10;

/** A user's own exercise as stored (custom_exercises). Sets reference it as `c:<id>`. */
export type CustomExerciseRow = { id: string; name: string; muscle: Muscle; bodyweight: boolean };
export const customKey = (id: string) => `c:${id}`;
export const isCustomKey = (key: string) => key.startsWith("c:");

const plain = (name: string) => name.toLowerCase().split(/[^a-z0-9]+/).map((w) => w.replace(/s$/, "")).filter(Boolean).sort().join(" ");
const BY_NAME = new Map(EXERCISES.map((e) => [plain(e.name), e]));
/** Words that say how the body moves. One of these has to match: two "cable" exercises can look nothing alike. */
const MOVES = new Set("curl press row pulldown pushdown pullup chinup pushup raise fly extension squat lunge deadlift shrug dip crunch situp plank kickback pullover snatch clean thrust bridge twist stepup walk rollout swing".split(" "));
const joinedUp = (name: string) => plain(name.toLowerCase().replace(/\b(pull|push|chin|sit|step)[\s-]?(up|down)s?\b/g, "$1$2").replace(/\bflyes\b/g, "fly")).split(" ");
const WORDS = EXERCISES.map((e, i) => ({ e, words: joinedUp(e.name), everyday: i < ROWS.length }));
/** Shown when no name comes close: a well-known exercise for the same muscle. */
const TYPICAL: Partial<Record<Muscle, string>> = { abs: "crunch" };
for (const e of EXERCISES) TYPICAL[e.muscle] ??= e.key;
/**
 * Photos for an exercise of your own: the built-in one with the same words, else the closest name (same movement, the same
 * muscle first), else a typical one for its muscle. `like` names it whenever it isn't the same exercise.
 */
export function borrowed(name: string, muscle: Muscle): Pick<Exercise, "image" | "like"> {
  const same = BY_NAME.get(plain(name));
  if (same) return { image: same.image };
  const mine = new Set(joinedUp(name));
  let best: Exercise | undefined;
  let top = 0;
  for (const { e, words, everyday } of WORDS) {
    const shared = words.filter((w) => mine.has(w));
    if (!shared.some((w) => MOVES.has(w))) continue;
    const score = shared.length * 3 - (words.length - shared.length) + (e.muscle === muscle ? 4 : 0) + (everyday ? 2 : 0);
    if (score > top) [best, top] = [e, score];
  }
  best ??= EXERCISES.find((e) => e.key === TYPICAL[muscle]);
  return best ? { image: best.image, like: best.name } : {};
}

/** Turn your own exercises into library entries, in their muscle's colour. */
export const toExercises = (rows: CustomExerciseRow[], shade = shader()): Exercise[] =>
  rows.map((r) => ({
    key: customKey(r.id),
    name: r.name,
    muscle: r.muscle,
    kind: "isolation",
    bodyweight: r.bodyweight,
    color: shade(r.muscle),
    ...borrowed(r.name, r.muscle),
  }));
