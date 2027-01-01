import { EXERCISE_BY_KEY } from '../../src/lib/fit-exercises';
import { localToday, must } from './data';
import Files from './specs/NativeFiles';
import { supabase } from './supabase';

type Row = Record<string, unknown>;
const PAGE = 1000;

/** What goes in the file: table, columns, and an order no two rows share, so pages never overlap. */
const TABLES: { file: string; table: string; columns: string[]; order: string[]; owner?: string }[] = [
  { file: 'x-profile', table: 'profiles', columns: ['handle', 'display_name', 'is_public', 'created_at'], order: ['id'], owner: 'id' },
  { file: 'x-impressions', table: 'progress_entries', columns: ['entry_date', 'total'], order: ['entry_date'] },
  { file: 'fit-profile', table: 'fit_profiles', columns: ['sex', 'birth_year', 'height_cm', 'activity', 'goal', 'target_kg', 'weekly_rate_kg', 'diet', 'gym_days_target', 'water_target_ml'], order: ['user_id'] },
  { file: 'weight-and-gym-days', table: 'weight_logs', columns: ['day', 'kg', 'gym', 'muscles'], order: ['day'] },
  { file: 'water-sleep-steps', table: 'fit_days', columns: ['day', 'water_ml', 'sleep_h', 'steps', 'note'], order: ['day'] },
  { file: 'workout-sets', table: 'workout_sets', columns: ['day', 'exercise', 'muscle', 'set_no', 'reps', 'weight_kg'], order: ['day', 'exercise_key', 'set_no', 'id'] },
  { file: 'food', table: 'food_logs', columns: ['day', 'meal', 'name', 'serving_label', 'servings', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g'], order: ['day', 'created_at', 'id'] },
  { file: 'my-exercises', table: 'custom_exercises', columns: ['name', 'muscle', 'bodyweight'], order: ['id'] },
  { file: 'my-foods', table: 'custom_foods', columns: ['name', 'serving_label', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'diet'], order: ['id'] },
  { file: 'coach-chats', table: 'coach_chats', columns: ['day', 'from', 'text'], order: ['day'] },
];

async function everyRow({ table, order, owner = 'user_id' }: (typeof TABLES)[number], uid: string) {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    // Always your own rows: other people's public impressions are readable too.
    let q = supabase.from(table).select('*').eq(owner, uid);
    for (const column of order) q = q.order(column);
    const page = (must(await q.range(from, from + PAGE - 1)) ?? []) as Row[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/** A cell a spreadsheet reads as text, never as a formula someone typed into a name. */
function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'string') return Array.isArray(value) ? cell(value.join(', ')) : String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

// The mark at the start makes Excel read names as UTF-8.
export const csv = (columns: string[], rows: Row[]) => `\uFEFF${[columns, ...rows.map(r => columns.map(c => cell(r[c])))].map(r => r.join(',')).join('\r\n')}\r\n`;

/** Everything in the account, as one spreadsheet file per kind. A failed read throws, so a file is never quietly short. */
export async function exportFiles(uid: string) {
  const all = await Promise.all(TABLES.map(t => everyRow(t, uid)));
  const own = new Map(all[TABLES.findIndex(t => t.table === 'custom_exercises')].map(r => [`c:${r.id}`, String(r.name)]));
  return TABLES.map(({ file, table, columns }, i) => {
    let rows = all[i];
    if (table === 'workout_sets') rows = rows.map(r => ({ ...r, exercise: own.get(String(r.exercise_key)) ?? EXERCISE_BY_KEY.get(String(r.exercise_key))?.name ?? r.exercise_key }));
    if (table === 'coach_chats') rows = rows.flatMap(r => ((r.turns ?? []) as Row[]).map(turn => ({ day: r.day, from: turn.role === 'user' ? 'you' : 'coach', text: turn.text })));
    return { name: `${file}.csv`, text: csv(columns, rows) };
  });
}

/** True once saved, false when the person closes the picker. */
export async function saveExport(uid: string) {
  if (!Files) throw new Error('No file picker');
  const files = await exportFiles(uid);
  return Files.saveZip(`progresshub-${localToday()}.zip`, files.map(f => f.name), files.map(f => f.text));
}
