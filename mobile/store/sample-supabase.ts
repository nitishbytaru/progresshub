/** Stand-in for src/supabase.ts in SAMPLE_DATA=1 builds: made-up data, no network, nothing is saved. */
import { addDays } from '../../src/lib/progress';

const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const monday = addDays(today, -((now.getDay() + 6) % 7));
const ME = 'me';
const GAINS = [4200, 5100, 3900, 6100, 7400, 5200, 4800, 6900, 8200, 5600];
let total = 62000;
const entries = Array.from({ length: 42 }, (_, i) => {
  total += GAINS[(i * 7) % GAINS.length];
  return { entry_date: addDays(today, i - 41), total };
});
const racer = (user_id: string, handle: string, display_name: string, sum: number, pace7: number, streak: number) => ({ user_id, handle, display_name, total: sum, pace7, streak, last_logged_on: today });
const SPLIT = [['chest', 'triceps'], ['back', 'biceps'], [], ['legs'], ['shoulders', 'chest'], ['back', 'triceps'], []];
const set = (id: string, exercise_key: string, muscle: string, set_no: number, reps: number, weight_kg: number) => ({ id, exercise_key, muscle, set_no, reps, weight_kg });
const food = (id: string, meal: string, name: string, serving_label: string, servings: number, kcal: number, protein_g: number) => ({ id, meal, name, serving_label, servings, kcal, protein_g, carbs_g: 0, fat_g: 0 });

const TABLES: Record<string, unknown[]> = {
  profiles: [{ handle: 'sample_creator', display_name: 'Sample Creator', is_public: true }],
  progress_entries: entries,
  leaderboard: [
    racer('a', 'sample_one', 'Sample One', 418200, 7900, 63),
    racer('b', 'sample_two', 'Sample Two', 356900, 6100, 21),
    racer(ME, 'sample_creator', 'Sample Creator', total, 5800, 42),
    racer('c', 'sample_three', 'Sample Three', 188400, 9300, 12),
    racer('d', 'sample_four', 'Sample Four', 96100, 2400, 5),
  ],
  weight_logs: Array.from({ length: 60 }, (_, i) => {
    const day = addDays(today, -i);
    const muscles = SPLIT[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7];
    return { day, kg: Math.round((76.2 + i * 0.045 + Math.sin(i * 1.7) * 0.5) * 10) / 10, gym: muscles.length > 0, muscles };
  }),
  fit_profiles: [{ sex: 'male', birth_year: 1998, height_cm: 176, activity: 'moderate', goal: 'lose', target_kg: null, weekly_rate_kg: 0.4, diet: 'nonveg', gym_days_target: 5, water_target_ml: 3000 }],
  workout_sets: [set('1', 'bench-press', 'chest', 1, 10, 60), set('2', 'bench-press', 'chest', 2, 8, 65), set('3', 'pushdown', 'triceps', 1, 12, 25)],
  food_logs: [food('1', 'breakfast', 'Oats with milk', '1 bowl', 1, 310, 14), food('2', 'breakfast', 'Boiled eggs', '1 egg', 3, 234, 19), food('3', 'lunch', 'Chicken curry with rice', '1 plate', 1, 620, 42)],
  coach_week_plans: [{ week_start: monday, generated_at: today, days: SPLIT.map((muscles, i) => ({ day: addDays(monday, i), muscles, rest: !muscles.length, note: '' })) }],
  coach_chats: [{ turns: [{ role: 'user', text: 'Why legs on Thursday?' }, { role: 'dumbo', text: 'Legs have rested the longest, and Wednesday off means you start them fresh.' }] }],
};

const CHAIN = ['select', 'eq', 'gte', 'lte', 'gt', 'lt', 'order', 'limit', 'insert', 'update', 'upsert', 'delete'];
function query(table: string) {
  const rows = TABLES[table] ?? [];
  let one = false;
  const q: any = { then: (done: any, fail: any) => Promise.resolve({ data: one ? rows[0] ?? null : table === 'weight_logs' || table === 'leaderboard' ? rows : [...rows], error: null }).then(done, fail) };
  CHAIN.forEach(m => (q[m] = () => q));
  q.single = q.maybeSingle = () => {
    one = true;
    return q;
  };
  return q;
}

const session = { access_token: '', user: { id: ME } };
export const supabase: any = {
  from: query,
  rpc: async () => ({ error: null }),
  auth: {
    getSession: async () => ({ data: { session } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    updateUser: async () => ({ error: null }),
    signOut: async () => ({ error: null }),
    startAutoRefresh() {},
    stopAutoRefresh() {},
  },
};
export const AUTH_REDIRECT = 'progresshub://auth';
export const completeAuthUrl = async () => undefined;
