import { ACTIVITY, type Activity } from "@/lib/fit-nutrition";

const STEPS = Object.keys(ACTIVITY) as Activity[];

/** Activity as a row of kettlebells on the floor: the heavier, the more work. Chalk is yours, the lighter ones are steel. */
export function ActivityLadder({ value, onChange }: { value: Activity; onChange: (a: Activity) => void }) {
  const at = STEPS.indexOf(value);
  return (
    <div className="flex flex-col gap-2.5">
      <div role="radiogroup" aria-label="Activity" className="grid h-28 grid-cols-5 gap-1.5 border-b-[3px] border-steel">
        {STEPS.map((a, i) => (
          <label key={a} title={ACTIVITY[a].label} className="flex cursor-pointer items-end justify-center rounded-t-lg pt-2 hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-ink">
            <input type="radio" name="activity" value={a} checked={a === value} onChange={() => onChange(a)} aria-label={`${ACTIVITY[a].label}. ${ACTIVITY[a].hint}`} className="sr-only" />
            {/* Width and height shrink together, so each bell is bigger than the last on any screen. */}
            <svg viewBox="0 0 100 116" preserveAspectRatio="xMidYMax meet" aria-hidden className={i === at ? "text-ink" : i < at ? "text-steel" : "text-track"} style={{ width: `${46 + i * 13.5}%`, height: 46 + i * 14 }}>
              <path d="M27 60C14 22 26 8 50 8C74 8 86 22 73 60" fill="none" stroke="currentColor" strokeWidth="13" />
              <path d="M28 116A41 41 0 1 1 72 116Z" fill="currentColor" />
              <circle cx="50" cy="80" r="22" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="4" />
            </svg>
          </label>
        ))}
      </div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-ink-variant" aria-live="polite">
        <span className="font-display text-xl leading-none font-bold text-ink uppercase">{ACTIVITY[value].label}</span> {ACTIVITY[value].hint}
      </p>
    </div>
  );
}
