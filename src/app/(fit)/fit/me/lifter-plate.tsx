import { addDays, type FitLog } from "@/lib/fit-stats";
import type { FitProfile } from "@/lib/fit-nutrition";
import { MUSCLES, PLATE, fmtWeight, fromKg, muscleLabel, type Unit } from "@/lib/fit-units";

const DAYS = 30;
const C = 200;
const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(1)} ${(C + r * Math.sin(a)).toFixed(1)}`;
};
/** Name over the top of the rim, handle along the bottom (drawn the other way so it reads upright). */
const TOP = `M ${pt(160, 195)} A 160 160 0 0 1 ${pt(160, -15)}`;
const BOTTOM = `M ${pt(176, 145)} A 176 176 0 0 0 ${pt(176, 35)}`;

/**
 * The lifter's own bumper plate: photo in the hub, name moulded into the rim, and a ring in the plate
 * colours of the muscles trained in the last 30 days. Beside it, the weight still to come off (or go on)
 * the bar: one plate per kilo (or pound).
 */
export function LifterPlate({ name, handle, photo, logs, today, unit, profile }: { name: string; handle: string | null; photo: string | null; logs: FitLog[]; today: string; unit: Unit; profile: FitProfile | null }) {
  const since = addDays(today, 1 - DAYS);
  const recent = logs.filter((l) => l.gym && l.day >= since);
  const split = MUSCLES.map((m) => ({ m, n: recent.filter((l) => l.muscles.includes(m)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const total = split.reduce((n, x) => n + x.n, 0);
  const gap = split.length > 1 ? 4 : 0;
  const ring = split.map((x, i) => ({ ...x, from: (split.slice(0, i).reduce((n, y) => n + y.n, 0) / total) * 360, size: (x.n / total) * 360 }));
  return (
    <section aria-label="You" className="card-in grid items-center gap-8 pt-4 sm:pt-8 md:grid-cols-12 md:gap-10">
      <div className="relative mx-auto aspect-square w-full max-w-[340px] md:col-span-5 md:max-w-[400px]">
        <svg viewBox="0 0 400 400" className="plate-spin size-full" aria-hidden>
          <defs>
            <path id="lifter-name" d={TOP} />
            <path id="lifter-handle" d={BOTTOM} />
          </defs>
          <circle cx={C} cy={C} r="198" fill="var(--panel-high)" />
          <circle cx={C} cy={C} r="194" fill="none" stroke="var(--outline)" strokeWidth="2" />
          <circle cx={C} cy={C} r="142" fill="none" stroke="#000" strokeWidth="4" />
          <text className="font-display" fill="var(--chalk)" fontSize={Math.min(38, (560 / Math.max(name.length, 1) - 2) / 0.64)} fontWeight="800" letterSpacing="2" textAnchor="middle">
            <textPath href="#lifter-name" startOffset="50%">{name.toUpperCase()}</textPath>
          </text>
          {handle && (
            <text className="font-display" fill="var(--steel)" fontSize={Math.min(22, 560 / handle.length)} fontWeight="700" letterSpacing="1.5" textAnchor="middle">
              <textPath href="#lifter-handle" startOffset="50%">@{handle}</textPath>
            </text>
          )}
          <circle cx={C} cy={C} r="122" fill="none" stroke="var(--track)" strokeWidth="26" />
          {ring.map((x) => (
            <circle key={x.m} cx={C} cy={C} r="122" fill="none" stroke={PLATE[x.m].fill} strokeWidth="26" pathLength="360" strokeDasharray={`${Math.max(x.size - gap, 1)} 360`} transform={`rotate(${x.from - 90} ${C} ${C})`} />
          ))}
          <circle cx={C} cy={C} r="103" fill="#000" />
        </svg>
        <span className="absolute inset-[26.5%] grid place-items-center overflow-hidden rounded-full border-4 border-steel bg-background">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote avatar from the auth provider
            <img src={photo} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
          ) : (
            <span aria-hidden className="font-display text-8xl leading-none font-bold uppercase">{name.trim().charAt(0) || "?"}</span>
          )}
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-7 md:col-span-7">
        <h1 className={`font-display leading-[0.9] font-bold tracking-[-0.01em] text-balance [overflow-wrap:anywhere] uppercase ${name.length > 24 ? "text-4xl lg:text-5xl" : "text-5xl sm:text-6xl lg:text-7xl"}`}>{name}</h1>
        <ToGo kg={logs[0]?.kg ?? null} profile={profile} unit={unit} />
        {split.length > 0 && (
          <ul aria-label={`Muscles trained in the last ${DAYS} days`} className="flex flex-wrap gap-x-5 gap-y-2">
            {split.map(({ m, n }) => (
              <li key={m} aria-label={`${muscleLabel(m)}: ${n} ${n === 1 ? "day" : "days"}`} className="flex items-center gap-2 text-sm text-ink-variant">
                <span aria-hidden className="h-5 w-1.5 rounded-[2px]" style={{ background: PLATE[m].fill }} />
                {muscleLabel(m)}
                <span className="font-display text-lg leading-none font-bold text-ink">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/** Now → target as a bar holding one plate for every kilo (or pound) still to go. */
function ToGo({ kg, profile, unit }: { kg: number | null; profile: FitProfile | null; unit: Unit }) {
  if (kg === null) return <p className="text-ink-variant">Log a weigh-in to put your weight on the bar.</p>;
  const target = profile?.target_kg ?? null;
  const diff = target === null ? 0 : target - kg;
  const left = Math.abs(fromKg(diff, unit));
  const done = target !== null && (left < 0.05 || (profile?.goal === "lose" && diff > 0) || (profile?.goal === "gain" && diff < 0));
  const weeks = target !== null && !done && profile && profile.goal !== "maintain" && profile.weekly_rate_kg > 0 ? Math.ceil(Math.abs(diff) / profile.weekly_rate_kg) : null;
  const plates = target === null || done ? 0 : Math.min(24, Math.max(1, Math.ceil(left)));
  const end = (label: string, v: number, right = false) => (
    <span className={right ? "text-right" : ""}>
      <span className="block text-sm text-ink-subtle">{label}</span>
      <span className="font-display text-4xl leading-none font-bold sm:text-5xl">
        {fmtWeight(v, unit)}
        <span className="ml-1 text-lg text-ink-subtle">{unit}</span>
      </span>
    </span>
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-4">
        {end("Now", kg)}
        {target !== null && end("Target", target, true)}
      </div>
      <div aria-hidden className="relative flex h-14 items-center justify-center gap-[3px] px-5">
        <span className="absolute inset-x-0 h-2 rounded-full bg-steel/60" />
        <span className="absolute left-2 h-8 w-2 rounded-[2px] bg-steel" />
        <span className="absolute right-2 h-8 w-2 rounded-[2px] bg-steel" />
        {Array.from({ length: plates }, (_, i) => (
          <span key={i} className="plate-load relative h-full max-w-4 flex-1 rounded-[3px] bg-ink" style={{ "--i": i / 2 } as React.CSSProperties} />
        ))}
      </div>
      {target !== null && (
        <p className="flex justify-between gap-4 text-sm text-ink-variant">
          <span>{done ? "Target reached" : `${left.toFixed(1)} ${unit} to ${diff < 0 ? "take off" : "load on"}`}</span>
          {weeks !== null && <span title="At the weekly pace you picked">about {weeks} {weeks === 1 ? "week" : "weeks"}</span>}
        </p>
      )}
    </div>
  );
}
