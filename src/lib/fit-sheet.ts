/** The log sheet's data: exercises with their sets, and the unsaved draft kept on this device. Client-safe. */
import type { DaySheet, DoneSet, Session } from "@/app/(fit)/fit/log/sheet-actions";
import { KG_PER_LB, fromKg, type Muscle, type Unit } from "./fit-units";

/** One set. `kg` is the exact stored weight while its text is untouched, so units never drift. */
export type Row = { id: string; reps: string; weight: string; kg?: number; done: boolean };
export type Block = { key: string; rows: Row[] };
export type Draft = { at: number; weight: string; weightTouched: boolean; weighed?: boolean; unit: Unit; gym: boolean | null; muscles: Muscle[]; blocks: Block[] | null; removed: string[] };

/** "20", "22.5": no trailing zero, as lifters write it. */
export const numText = (kg: number, unit: Unit) => String(Math.round(fromKg(kg, unit) * 10) / 10);
const num = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(",", ".")));
export const rowKg = (r: Row, unit: Unit) => r.kg ?? Math.round((num(r.weight) || 0) * (unit === "lb" ? KG_PER_LB : 1) * 10) / 10;

/** What is missing from a set, or null when it can be ticked. */
export function rowGap(r: Row, unit: Unit, bodyweight = false): "weight" | "reps" | null {
  const kg = rowKg(r, unit);
  if (!(kg <= 600) || kg < 0 || (!bodyweight && !(kg > 0))) return "weight";
  const reps = num(r.reps);
  return reps >= 1 && reps <= 100 ? null : "reps";
}

export const newRow = (s: DoneSet | null, unit: Unit, done = false, id: string = crypto.randomUUID()): Row =>
  s ? { id, reps: String(s.reps), weight: s.kg ? numText(s.kg, unit) : "", kg: s.kg, done } : { id, reps: "", weight: "", done };

/** A block's unticked rows: last time's sets, or one empty row. */
export const planRows = (sets: DoneSet[] | undefined, unit: Unit) => (sets?.length ? sets.map((s) => newRow(s, unit)) : [newRow(null, unit)]);

export const inUnit = (blocks: Block[], from: Unit, to: Unit): Block[] =>
  blocks.map((b) => ({ ...b, rows: b.rows.map((r) => (r.weight.trim() ? { ...r, kg: rowKg(r, from), weight: numText(rowKg(r, from), to) } : r)) }));

/** The saved day as blocks, under the draft if there is one. Sets saved elsewhere since then are added, not lost. */
export function buildBlocks(sheet: DaySheet, draft: Draft | null, unit: Unit): Block[] {
  const blocks: Block[] = (draft?.blocks ?? []).map((b) => ({ ...b, rows: [...b.rows] }));
  const seen = new Set([...blocks.flatMap((b) => b.rows.map((r) => r.id)), ...(draft?.removed ?? [])]);
  for (const s of sheet.sets) {
    if (seen.has(s.id)) continue;
    const row = newRow({ reps: s.reps, kg: s.weight_kg }, unit, true, s.id);
    const b = blocks.find((x) => x.key === s.exercise_key);
    if (b) b.rows.push(row);
    else blocks.push({ key: s.exercise_key, rows: [row] });
  }
  return blocks;
}

/** Workouts worth repeating for the picked muscles: the same day first, then ones that share a muscle. Newest first. */
export function repeatable(sessions: Session[], muscles: Muscle[], n = 2): Session[] {
  if (!muscles.length) return sessions.slice(0, n);
  const score = (s: Session) => {
    const shared = muscles.filter((m) => s.muscles.includes(m)).length;
    return shared * 10 - (s.muscles.length - shared) * 3 - (muscles.length - shared) * 3 - (shared ? 0 : 1000);
  };
  return sessions.map((s, i) => ({ s, i, p: score(s) })).filter((x) => x.p > -500).sort((a, b) => b.p - a.p || a.i - b.i).slice(0, n).map((x) => x.s);
}

const DRAFT_DAYS = 14;
const draftKey = (uid: string, day: string) => `fit-log:${uid}:${day}`;
export function readDraft(uid: string, day: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(uid, day)) ?? "null") as Draft | null;
    if (!d || !Array.isArray(d.muscles) || !Array.isArray(d.removed) || Date.now() - d.at > DRAFT_DAYS * 86_400_000) return null;
    return d;
  } catch {
    return null;
  }
}
export function writeDraft(uid: string, day: string, d: Omit<Draft, "at"> | null) {
  try {
    if (d) localStorage.setItem(draftKey(uid, day), JSON.stringify({ ...d, at: Date.now() }));
    else localStorage.removeItem(draftKey(uid, day));
  } catch {
    // Private browsing or full storage: the sheet still works, it just isn't kept.
  }
}
