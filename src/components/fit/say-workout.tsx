"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowLeft, Mic, Square, X } from "lucide-react";
import { readWorkout } from "@/app/(fit)/fit/log/sheet-actions";
import type { Exercise } from "@/lib/fit-exercises";
import { SAY_MAX, matchExercise, saidBlock, saidText, type SaidSet } from "@/lib/fit-say";
import type { Block } from "@/lib/fit-sheet";
import type { Unit } from "@/lib/fit-units";
import { ExercisePic } from "./exercise-pic";
import { SetWords } from "./last-time";
import { LoadBar } from "./load-bar";

type Listener = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
type ListenerClass = new () => Listener;
const listenerClass = () => {
  const w = window as unknown as { SpeechRecognition?: ListenerClass; webkitSpeechRecognition?: ListenerClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
const never = () => () => {};

type Item = { id: number; name: string; ex: Exercise | null; near: Exercise[]; sets: SaidSet[] };

/**
 * "Say it or paste it": write, paste or speak a workout, then check what was understood before any of it goes on the day.
 * An exercise that isn't clear is asked about, never guessed. Takes over the log window like the exercise picker.
 */
export function SayWorkout({ unit, all, onAdd, onClose }: { unit: Unit; all: Exercise[]; onAdd: (blocks: Block[]) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [hearing, setHearing] = useState(false);
  const [pending, start] = useTransition();
  const ear = useRef<Listener | null>(null);
  const canHear = useSyncExternalStore(never, () => listenerClass() !== null, () => false);
  useEffect(() => () => ear.current?.abort(), []);

  const listen = () => {
    const Ear = listenerClass();
    if (hearing) return ear.current?.stop();
    if (!Ear) return;
    const before = text.trim();
    const e = new Ear();
    ear.current = e;
    e.lang = navigator.language;
    e.continuous = true;
    e.interimResults = true;
    e.onresult = ({ results }) => setText([before, ...Array.from(results, (r) => r[0].transcript.trim())].filter(Boolean).join(" ").slice(0, SAY_MAX));
    e.onerror = ({ error }) => setNote(error === "not-allowed" ? "The microphone is blocked. Allow it in the browser, or type instead." : error === "no-speech" || error === "aborted" ? null : "Couldn't hear that. Try again, or type instead.");
    e.onend = () => setHearing(false);
    setNote(null);
    try {
      e.start();
      setHearing(true);
    } catch {
      setNote("Couldn't start the microphone. Type instead.");
    }
  };

  const read = () => {
    ear.current?.stop();
    if (!text.trim()) return setNote("Type, paste or say your workout first.");
    setNote(null);
    start(async () => {
      const r = await readWorkout(text, unit).catch(() => ({ error: "No connection. Try again in a moment.", said: undefined }));
      if (!r.said) return setNote(r.error ?? "Couldn't read that. Try again.");
      setItems(r.said.map((s, id) => ({ id, name: s.name, sets: s.sets, ...matchExercise(s, all) })));
    });
  };

  // Only whole sets go on the day: one without its weight is logged by hand.
  const blocks = useMemo(() => (items ?? []).flatMap((i) => (i.ex ? [saidBlock(i.sets, i.ex, unit)] : [])).map((b) => ({ ...b, rows: b.rows.filter((r) => r.done) })).filter((b) => b.rows.length), [items, unit]);
  const count = blocks.reduce((n, b) => n + b.rows.length, 0);
  const missing = (items ?? []).reduce((n, i) => n + i.sets.length, 0) - count;
  const edit = (id: number, patch: Partial<Item> | null) => setItems((cur) => (cur ?? []).flatMap((i) => (i.id !== id ? [i] : patch && (patch.sets?.length ?? 1) ? [{ ...i, ...patch }] : [])));
  const back = { Icon: ArrowLeft, label: items ? "Back to the text" : "Back to the sets", short: "Back", onPress: () => (items ? setItems(null) : onClose()), disabled: pending };

  return (
    <>
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 pt-5 pb-6 sm:px-6">
        <h2 className="font-display text-4xl leading-none font-bold uppercase">
          {items ? "Check it" : canHear ? "Say it" : "Paste it"} {!items && <span className="text-ink-subtle">{canHear ? "or paste it" : "or type it"}</span>}
        </h2>
        {!items ? (
          <>
            <textarea
              autoFocus
              aria-label="Your workout in your own words"
              value={text}
              maxLength={SAY_MAX}
              disabled={pending}
              onChange={(e) => setText(e.target.value)}
              placeholder={"Bench press 3x10 at 40 kg\nIncline dumbbell 20x12, 22.5x10\nPlank 45 seconds"}
              className="min-h-52 w-full flex-1 resize-none rounded-2xl border border-outline bg-background p-4 text-lg leading-relaxed outline-none placeholder:text-ink-subtle focus:border-ink disabled:opacity-60"
            />
            {canHear && (
              <button
                type="button"
                aria-pressed={hearing}
                disabled={pending}
                onClick={listen}
                className={`mx-auto inline-flex h-14 items-center gap-3 rounded-full border-2 px-6 text-lg font-bold transition-colors disabled:opacity-40 ${hearing ? "border-ink bg-primary text-primary-foreground" : "border-steel hover:bg-hover"}`}
              >
                {hearing ? <Square className="size-5 fill-current" aria-hidden /> : <Mic className="size-5" aria-hidden />}
                {hearing ? "Stop" : "Speak"}
              </button>
            )}
          </>
        ) : (
          <ul className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant">
            {items.map((i) => (
              <li key={i.id} className="flex flex-col gap-3 py-4">
                <div className="flex items-center gap-3">
                  {i.ex ? <ExercisePic ex={i.ex} round className="size-12" /> : <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-dashed border-ink-subtle font-display text-2xl font-bold" aria-hidden>?</span>}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold">{i.ex ? i.ex.name : "Which one?"}</span>
                    {(!i.ex || i.ex.name.toLowerCase() !== i.name.toLowerCase()) && <span className="truncate text-sm text-ink-variant">“{i.name}”</span>}
                  </span>
                  {i.ex && i.near.length > 1 && (
                    <button type="button" onClick={() => edit(i.id, { ex: null })} className="h-11 shrink-0 rounded-full px-3 text-sm font-bold text-ink-variant hover:bg-hover hover:text-ink">
                      Change
                    </button>
                  )}
                  <button type="button" aria-label={`Leave out ${i.ex?.name ?? i.name}`} onClick={() => edit(i.id, null)} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-subtle hover:bg-hover hover:text-ink">
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
                {!i.ex && (
                  <div role="group" aria-label={`What is ${i.name}?`} className="flex flex-wrap gap-2">
                    {i.near.map((e) => (
                      <button key={e.key} type="button" onClick={() => edit(i.id, { ex: e })} className="min-h-11 rounded-full border border-outline px-4 text-sm font-bold hover:border-ink hover:bg-hover">
                        {e.name}
                      </button>
                    ))}
                    {!i.near.length && <span className="text-sm text-ink-variant">Not in the list. Add it as your own exercise from Add.</span>}
                  </div>
                )}
                <ol aria-label="Sets" className="flex flex-wrap gap-2">
                  {i.sets.map((s, n) => (
                    <li key={n}>
                      <button
                        type="button"
                        aria-label={`Set ${n + 1}: ${saidText(s, unit, i.ex)}. Leave it out`}
                        onClick={() => edit(i.id, { sets: i.sets.filter((_, k) => k !== n) })}
                        className="inline-flex h-11 items-center gap-2 rounded-full border border-outline px-4 font-display text-lg leading-none font-bold tabular-nums hover:bg-hover"
                      >
                        {i.ex && (s.kg !== null || i.ex.bodyweight || i.ex.timed) ? <SetWords parts={[{ kg: s.kg ?? 0, reps: s.reps }]} ex={i.ex} unit={unit} /> : saidText(s, unit, i.ex).replace("×", "").replace(/(\d+)$/, "$1 reps")} <X className="size-3.5 text-ink-subtle" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
            {!items.length && <li className="py-8 text-center text-ink-variant">Nothing left to add</li>}
          </ul>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-2 border-t border-outline-variant bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        {note && (
          <p role="alert" className="text-sm font-semibold">
            {note}
          </p>
        )}
        {missing > 0 && <p role="status" className="text-center text-sm text-ink-variant">{missing} {missing === 1 ? "set needs" : "sets need"} an exercise or a weight, and won&apos;t be added</p>}
        <LoadBar
          label={items ? `Add ${count} set${count === 1 ? "" : "s"}` : "Read it"}
          busy={pending && "Reading…"}
          disabled={items ? !count : !text.trim()}
          onPress={() => (items ? onAdd(blocks) : read())}
          left={back}
        />
      </div>
    </>
  );
}
