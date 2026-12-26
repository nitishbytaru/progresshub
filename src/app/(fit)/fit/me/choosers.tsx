import type { ReactNode } from "react";
import { Drumstick, Egg, Leaf, Milk, type LucideIcon } from "lucide-react";
import { DIET_LABEL, type Diet } from "@/lib/fit-foods";

/** Fit's choosers, as in the app (`mobile/src/fit-choosers.tsx`). Every one is a group of real radio buttons, so arrow keys work. */
const FOCUS = "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink";
function Pick({ name, value, on, say, onPick, className, children }: { name: string; value: string; on: boolean; say: string; onPick: () => void; className: string; children: ReactNode }) {
  return (
    <label className={`relative cursor-pointer ${FOCUS} ${className}`}>
      <input type="radio" name={name} value={value} checked={on} onChange={onPick} aria-label={say} className="sr-only" />
      {children}
    </label>
  );
}

/** Three or four equal tiles: an icon or a number over a word. */
export function Tiles<T extends string>({ name, label, options, value, onPick }: { name: string; label: string; options: { value: T; label: string; say?: string; top: ReactNode }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pick key={o.value} name={name} value={o.value} on={on} say={o.say ?? o.label} onPick={() => onPick(o.value)} className={`flex min-h-20 min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-2xl border px-1 py-3 text-center transition-colors ${on ? "border-ink bg-primary text-primary-foreground" : "border-outline hover:bg-hover"}`}>
            <span className="font-display text-2xl leading-none font-bold tabular-nums" aria-hidden>{o.top}</span>
            <span className={`text-[0.8125rem] leading-tight font-bold ${on ? "" : "text-ink-variant"}`} aria-hidden>{o.label}</span>
          </Pick>
        );
      })}
    </div>
  );
}

/** Two ways, one chalk block that slides between them. */
export function SlideSwitch<T extends string>({ name, label, options, value, onPick, className = "" }: { name: string; label: string; options: [{ value: T; label: string; Icon?: LucideIcon }, { value: T; label: string; Icon?: LucideIcon }]; value: T; onPick: (v: T) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={`rounded-[1.125rem] border border-outline p-1 ${className}`}>
      <div className="relative flex h-13">
        <span aria-hidden className={`absolute inset-y-0 left-0 w-1/2 rounded-[0.875rem] bg-primary transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.25,1)] motion-reduce:transition-none ${value === options[1].value ? "translate-x-full" : ""}`} />
        {options.map(({ value: v, label: text, Icon }) => (
          <Pick key={v} name={name} value={v} on={v === value} say={text} onPick={() => onPick(v)} className={`flex flex-1 items-center justify-center gap-2 rounded-[0.875rem] font-display text-2xl leading-none font-bold transition-colors ${v === value ? "text-primary-foreground" : "text-ink-variant hover:text-ink"}`}>
            {Icon && <Icon className="size-5" aria-hidden />}
            <span aria-hidden className={text.length > 2 ? "uppercase" : ""}>{text}</span>
          </Pick>
        ))}
      </div>
    </div>
  );
}

const DIETS: { value: Diet; hint: string; Icon: LucideIcon }[] = [
  { value: "vegan", hint: "Plants only", Icon: Leaf },
  { value: "veg", hint: "Plants and dairy", Icon: Milk },
  { value: "egg", hint: "Plants, dairy and eggs", Icon: Egg },
  { value: "nonveg", hint: "Meat and fish too", Icon: Drumstick },
];
/** Diet as rows, each with a plate whose hub drops in when it is yours. */
export function DietList({ value, onPick }: { value: Diet; onPick: (d: Diet) => void }) {
  return (
    <div role="radiogroup" aria-label="Diet" className="grid gap-2 sm:grid-cols-2">
      {DIETS.map(({ value: d, hint, Icon }) => {
        const on = d === value;
        return (
          <Pick key={d} name="diet" value={d} on={on} say={`${DIET_LABEL[d]}. ${hint}`} onPick={() => onPick(d)} className={`flex min-h-16 items-center gap-3.5 rounded-2xl border px-3.5 py-2.5 transition-colors ${on ? "border-ink bg-primary-soft shadow-[inset_0_0_0_1px_var(--chalk)]" : "border-outline hover:bg-hover"}`}>
            <span aria-hidden className={`grid size-[26px] shrink-0 place-items-center rounded-full border-[3px] ${on ? "border-ink" : "border-steel"}`}>
              <span className={`size-3 rounded-full bg-ink transition-transform motion-reduce:transition-none ${on ? "" : "scale-0"}`} />
            </span>
            <span aria-hidden className="flex min-w-0 flex-1 flex-col">
              <span className="font-bold">{DIET_LABEL[d]}</span>
              <span className="text-[0.8125rem] text-ink-variant">{hint}</span>
            </span>
            <Icon className={`size-6 shrink-0 ${on ? "" : "text-ink-variant"}`} aria-hidden />
          </Pick>
        );
      })}
    </div>
  );
}

/** Gym days a week: seven pegs on a rail. Pressing the last loaded peg again takes it off. */
export function DayPegs({ value, onPick }: { value: number; onPick: (n: number) => void }) {
  return (
    <div role="group" aria-label={`Gym days a week: ${value}`} className="relative grid h-14 grid-cols-7 items-center">
      <span aria-hidden className="absolute inset-x-0 h-1.5 rounded-full bg-steel" />
      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
        <button key={n} type="button" aria-pressed={n === value} aria-label={`${n} ${n === 1 ? "day" : "days"} a week`} onClick={() => onPick(n === value ? n - 1 : n)} className="group relative grid h-14 place-items-center">
          <span className={`grid size-10 place-items-center rounded-full border-[3px] font-display text-lg leading-none font-bold transition-colors ${n <= value ? "border-ink bg-primary text-primary-foreground" : "border-steel bg-background text-ink-variant group-hover:text-ink"}`}>{n}</span>
        </button>
      ))}
      <input type="hidden" name="gym_days_target" value={value} />
    </div>
  );
}
