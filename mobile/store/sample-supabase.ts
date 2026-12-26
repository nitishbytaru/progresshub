/**
 * Stand-in for src/supabase.ts in SAMPLE_DATA=1 builds and tests: made-up data in memory, no network.
 * Logging works until the app closes. Never upload a build made with it.
 */
import { addDays } from '../../src/lib/progress';

const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const monday = addDays(today, -((now.getDay() + 6) % 7));
const ME = 'me';
type Row = Record<string, any>;

const GAINS = [4200, 5100, 3900, 6100, 7400, 5200, 4800, 6900, 8200, 5600];
let total = 62000;
// Up to yesterday, so today is still open to log.
const entries: Row[] = Array.from({ length: 42 }, (_, i) => {
  total += GAINS[(i * 7) % GAINS.length];
  return { user_id: ME, entry_date: addDays(today, i - 42), total };
});
const racer = (user_id: string, handle: string, display_name: string, sum: number, pace7: number, streak: number, ago = 0) => ({ user_id, handle, display_name, avatar_url: null, total: sum, pace7, streak, last_logged_on: addDays(today, -ago) });

const SPLIT = [['chest', 'triceps'], ['back', 'biceps'], [], ['legs'], ['shoulders', 'chest'], ['back', 'triceps'], []];
const LIFTS: Record<string, [string, string, number][]> = {
  chest: [['bench-press', 'chest', 60]], back: [['lat-pulldown', 'back', 52.5]], legs: [['squat', 'legs', 80]], shoulders: [['ohp', 'shoulders', 35], ['front-plate-raise', 'shoulders', 10], ['lateral-raise', 'shoulders', 7.5], ['face-pull', 'shoulders', 15]], triceps: [['pushdown', 'triceps', 25]], biceps: [['barbell-curl', 'biceps', 25]],
};
const weights: Row[] = Array.from({ length: 75 }, (_, i) => {
  const day = addDays(today, -i - 1);
  const muscles = SPLIT[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7];
  return { user_id: ME, day, kg: Math.round((76.2 + i * 0.045 + Math.sin(i * 1.7) * 0.5) * 10) / 10, gym: muscles.length > 0, muscles };
});
const hex = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let made = 0;
const sets: Row[] = weights.slice(0, 28).flatMap(w =>
  (w.muscles as string[]).flatMap(m => (LIFTS[m] ?? []).flatMap(([exercise_key, muscle, kg]) => (m === 'shoulders' ? [12, 10, 10, 8] : [10, 8, 8]).map((reps, i) => ({ id: hex(++made), user_id: ME, day: w.day, exercise_key, muscle, set_no: i + 1, reps, weight_kg: kg + i * 2.5, created_at: `${w.day}T10:00:0${i}Z` })))),
);
const food = (day: string, meal: string, food_key: string | null, name: string, serving_label: string, servings: number, kcal: number, protein_g: number, carbs_g: number, fiber_g: number): Row => ({ id: hex(++made), user_id: ME, day, meal, source: food_key ? 'builtin' : 'custom', food_key, name, serving_label, servings, kcal, protein_g, carbs_g, fat_g: 8, fiber_g, created_at: `${day}T08:00:00Z` });
const foods = Array.from({ length: 20 }, (_, i) => addDays(today, -i)).flatMap((day, i) => [
  food(day, 'breakfast', null, 'Oats with milk', '1 bowl', 1, 310, 14, 48, 6),
  food(day, 'breakfast', null, 'Boiled eggs', '1 egg', 3, 234, 19, 2, 0),
  food(day, 'lunch', null, 'Chicken curry with rice', '1 plate', 1, 620 + (i % 4) * 40, 42, 70, 6),
  ...(i ? [food(day, 'dinner', null, 'Dal with roti', '1 plate', 1.5, 640 + (i % 3) * 90, 27, 92, 14)] : []),
]);

const board = [
  racer('f', 'sample_six', 'Sample Six', 512400, 4100, 88),
  racer('a', 'sample_one', 'Sample One', 418200, 7900, 63),
  racer('b', 'sample_two', 'Sample Two', 356900, 6100, 21),
  racer('c', 'sample_three', 'Sample Three', 338400, 9300, 12),
  racer(ME, 'sample_creator', 'Sample Creator', total, 5800, 42, 1),
  racer('d', 'sample_four', 'Sample Four', 96100, 2400, 5),
  racer('e', 'sample_five', 'Sample Five', 61800, 900, 0, 9),
];
// The others' pages: six weeks at their pace, up to the total on the board.
const others = board.filter(r => r.user_id !== ME);
const theirs: Row[] = others.flatMap(r => Array.from({ length: 42 }, (_, i) => ({ user_id: r.user_id, entry_date: addDays(r.last_logged_on, i - 41), total: r.total - (41 - i) * r.pace7 - (i % 3) * 200 * (i < 41 ? 1 : 0) })));

const TABLES: Record<string, Row[]> = {
  profiles: [{ id: ME, handle: 'sample_creator', display_name: 'Sample Creator', avatar_url: null, is_public: true }, ...others.map(r => ({ id: r.user_id, handle: r.handle, display_name: r.display_name, avatar_url: null, is_public: true }))],
  progress_entries: [...entries, ...theirs],
  leaderboard: board,
  weight_logs: weights,
  fit_profiles: [{ user_id: ME, sex: 'male', birth_year: 1998, height_cm: 176, activity: 'moderate', goal: 'lose', target_kg: 72, weekly_rate_kg: 0.5, diet: 'nonveg', gym_days_target: 5, water_target_ml: 3000 }],
  workout_sets: sets,
  food_logs: foods,
  custom_exercises: [],
  custom_foods: [],
  coach_week_plans: [{ user_id: ME, week_start: monday, generated_at: today, days: SPLIT.map((muscles, i) => ({ day: addDays(monday, i), muscles, rest: !muscles.length, note: '' })) }],
  coach_chats: [{ user_id: ME, day: today, turns: [{ role: 'user', text: 'Why legs on Thursday?' }, { role: 'dumbo', mood: 'proud', text: 'Legs have rested the longest, and Wednesday off means you start them fresh.' }] }],
};

/** Enough of the Supabase query builder for the app: filters, order, range, count, and writes. */
function query(table: string) {
  const all = (TABLES[table] ??= []);
  const tests: ((r: Row) => boolean)[] = [];
  const sorts: [string, number][] = [];
  let one = false;
  let count = false;
  let slice: [number, number] = [0, 1000];
  let write: (() => Row[]) | null = null;
  const found = () => all.filter(r => tests.every(test => test(r)));
  const run = () => {
    const rows = write ? write() : found();
    const sorted = [...rows].sort((a, b) => {
      const by = sorts.find(([k]) => a[k] !== b[k]);
      return by ? (a[by[0]] < b[by[0]] ? -by[1] : by[1]) : 0;
    });
    const data = sorted.slice(slice[0], slice[1]).map(r => ({ ...r }));
    return { data: one ? data[0] ?? null : data, count: count ? rows.length : null, error: null };
  };
  const q: any = {
    then: (done: any, fail: any) => Promise.resolve().then(run).then(done, fail),
    select: (_: string, o?: { count?: string }) => { count = Boolean(o?.count); return q; },
    order: (k: string, o?: { ascending?: boolean }) => { sorts.push([k, o?.ascending === false ? -1 : 1]); return q; },
    limit: (n: number) => { slice = [0, n]; return q; },
    range: (a: number, b: number) => { slice = [a, b + 1]; return q; },
    in: (k: string, v: any[]) => { tests.push(r => v.includes(r[k])); return q; },
    insert: (v: Row | Row[]) => {
      write = () => {
        const rows = [v].flat().map(r => ({ id: hex(++made), created_at: new Date().toISOString(), ...r }));
        all.push(...rows);
        return rows;
      };
      return q;
    },
    upsert: (v: Row | Row[], o?: { onConflict?: string }) => {
      const keys = (o?.onConflict ?? 'user_id').split(',');
      write = () => [v].flat().map(r => {
        const old = all.find(x => keys.every(k => x[k] === r[k]));
        if (old) return Object.assign(old, r);
        const row = { created_at: new Date().toISOString(), ...r };
        all.push(row);
        return row;
      });
      return q;
    },
    update: (v: Row) => { write = () => found().map(r => Object.assign(r, v)); return q; },
    delete: () => {
      write = () => {
        const gone = found();
        gone.forEach(r => all.splice(all.indexOf(r), 1));
        return gone;
      };
      return q;
    },
  };
  // Tables that hold only this account, and `leaderboard`, may lack the column asked for.
  const compare: Record<string, (a: any, b: any) => boolean> = { eq: (a, b) => a === b, gte: (a, b) => a >= b, lte: (a, b) => a <= b, gt: (a, b) => a > b, lt: (a, b) => a < b };
  Object.entries(compare).forEach(([name, ok]) => (q[name] = (k: string, v: any) => { tests.push(r => ok(r[k], v)); return q; }));
  q.single = q.maybeSingle = () => { one = true; return q; };
  return q;
}

const session = { access_token: '', user: { id: ME, user_metadata: { tutorial_done: true } } };
/** Who hears about a sign-out. Opening the app again signs the made-up account back in. */
const listening = new Set<(event: string, session: null) => void>();
export const supabase: any = {
  from: query,
  rpc: async () => ({ error: null }),
  auth: {
    getSession: async () => ({ data: { session } }),
    onAuthStateChange: (fn: (event: string, session: null) => void) => { listening.add(fn); return { data: { subscription: { unsubscribe() { listening.delete(fn); } } } }; },
    updateUser: async () => ({ error: null }),
    signOut: async () => { listening.forEach(fn => fn('SIGNED_OUT', null)); return { error: null }; },
    startAutoRefresh() {},
    stopAutoRefresh() {},
  },
};

/** Nothing is kept on the phone for the made-up account. */
export const storedSession = async () => null;
export const within = (_ms: number, input: Parameters<typeof fetch>[0], init?: RequestInit) => fetch(input, init);
