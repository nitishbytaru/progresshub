/**
 * Every stat a creator can share on X, in one place: what the card says, the post text,
 * the preview image and the public link. Pure, so the in-app Share page, the public page's
 * metadata and the image route all agree. Each post links back to progresshub.
 */
import { fmt, fmtCompact, fmtDate, fmtPct, fmtSigned } from "./format";
import { gainHooks, milestoneHooks, progressHooks, rankHooks, streakHooks, targetHooks } from "./hooks";
import { addDays, GOAL, isValidTarget, laps, MILESTONES, paceOver, pickTarget, targetPlan, type DayRow, type Forecast, type Lap } from "./progress";

export const SHARE_KINDS = ["progress", "target", "streak", "rank", "gain", "milestone"] as const;
export type ShareKind = (typeof SHARE_KINDS)[number];
/** Kinds drawn by /u/[handle]/share/[kind]; progress and target keep their own image routes. */
export const IMAGE_KINDS = ["streak", "rank", "gain", "milestone"] as const;
export type ImageKind = (typeof IMAGE_KINDS)[number];

export const isShareKind = (v: unknown): v is ShareKind => SHARE_KINDS.includes(v as ShareKind);
export const isImageKind = (v: unknown): v is ImageKind => IMAGE_KINDS.includes(v as ImageKind);

export type ShareData = {
  handle: string;
  rows: DayRow[];
  latest: DayRow | null;
  streak: number;
  rank: { rank: number; of: number } | null;
  eta: Forecast;
  today: string;
  /** For the dense card (lib/rich-card.ts): the creator's avatar and the creators racing nearest them. */
  avatarUrl?: string | null;
  racers?: { handle: string; avatarUrl: string | null }[];
  racing?: number;
};

/** What the image shows: a label, one big number, one line under it, and an optional visual. */
export type CardFace = {
  label: string;
  hero: string;
  unit?: string;
  sub: string;
  /** Timing colour of the hero, only when it is a day's gain. */
  tone?: Lap;
  visual?:
    | { type: "days"; days: { date: string; logged: boolean }[] }
    | { type: "bar"; pct: number; left: string; right: string }
    | { type: "compare"; a: { label: string; value: number }; b: { label: string; value: number } };
};

export type ShareCard = {
  kind: ShareKind;
  /** 1–2 word name on the Share page. */
  name: string;
  available: boolean;
  /** Tiny tag on a locked card: what unlocks it. */
  lock?: string;
  title: string;
  description: string;
  /** Post texts to choose from, best first (lib/hooks.ts). */
  hooks: string[];
  /** Relative paths; prefix with the site origin for X. */
  imagePath: string;
  sharePath: string;
  face?: CardFace;
};

/** Changes whenever anything printed on any card changes, so X never shows a stale preview. */
export function shareVersion(d: Pick<ShareData, "latest" | "streak" | "rank">) {
  return [d.latest?.date ?? "none", d.latest?.total ?? 0, d.streak, d.rank?.rank ?? 0, d.rank?.of ?? 0].join("-");
}

const STRIP_DAYS = 14;

/** Says the timing colour in words. */
const LAP_UNIT: Record<Lap, string> = {
  best: "impressions, a new best",
  faster: "impressions, up on the log before",
  slower: "impressions in a day",
};

/** Every milestone passed so far, oldest first, with the first day the total reached it. */
export function reachedMilestones(rows: DayRow[]): { target: number; date: string }[] {
  return MILESTONES.flatMap((target) => {
    const hit = rows.find((r) => r.total >= target);
    return hit ? [{ target, date: hit.date }] : [];
  });
}

export function buildShareCard(
  kind: ShareKind,
  d: ShareData,
  opts: { target?: string; milestone?: number } = {},
): ShareCard {
  const h = d.handle;
  const v = encodeURIComponent(shareVersion(d));
  const total = d.latest?.total ?? 0;
  const pct = Math.min((total / GOAL) * 100, 100);
  const imageKindPath = (k: ImageKind) => `/u/${h}/share/${k}?v=${v}`;
  const shareKindPath = (k: ShareKind) => `/u/${h}?share=${k}&v=${v}`;
  const locked = (name: string, lock: string): ShareCard => ({
    kind,
    name,
    available: false,
    lock,
    title: "",
    description: "",
    hooks: [],
    imagePath: "",
    sharePath: "",
  });

  switch (kind) {
    case "progress": {
      if (!d.latest) return locked("Progress", "log your first day");
      return {
        kind,
        name: "Progress",
        available: true,
        title: `@${h} on the road to 500K`,
        description: `${fmt(total)} / 500,000 impressions on X (${fmtPct(pct)}).`,
        hooks: progressHooks({ total, delta: d.latest.delta, etaDate: d.eta?.etaDate }),
        imagePath: `/u/${h}/card?v=${v}`,
        sharePath: `/u/${h}?v=${v}`,
        face: {
          label: "My race to 500K",
          hero: fmtCompact(total),
          unit: "impressions",
          sub: fmtDate(d.latest.date),
          visual: { type: "bar", pct, left: `${fmtPct(pct)} of 500K`, right: `${fmt(Math.max(0, GOAL - total))} to go` },
        },
      };
    }

    case "target": {
      const target = opts.target ?? pickTarget(undefined, d.latest?.date ?? d.today, d.today);
      if (!d.latest || !isValidTarget(target, d.latest.date)) return locked("Target", "log your first day");
      const plan = targetPlan(total, d.latest.date, target, d.today);
      if (plan.remaining === 0) return locked("Target", "500K reached");
      const tv = encodeURIComponent(`${d.latest.date}-${d.latest.total}`);
      return {
        kind,
        name: "Target",
        available: true,
        title: `@${h}'s 500K target: ${fmtDate(target)}`,
        description: `${fmtSigned(plan.perDay)}/day to reach 500K impressions on X by ${fmtDate(target)}.`,
        hooks: targetHooks({ ...plan, target, pace7: paceOver(d.rows, 7) }),
        imagePath: `/u/${h}/target-card?d=${target}&v=${tv}`,
        sharePath: `/u/${h}?target=${target}&v=${tv}`,
        face: {
          label: "My 500K target",
          hero: fmtSigned(plan.perDay),
          unit: `a day to reach 500K by ${fmtDate(target).replaceAll(" ", "\u00a0")}`,
          sub: `${fmt(plan.remaining)} to go in ${plan.days} ${plan.days === 1 ? "day" : "days"}`,
          visual: { type: "bar", pct, left: `${fmt(total)} now, ${fmtPct(pct)}`, right: `${plan.days} ${plan.days === 1 ? "day" : "days"} left` },
        },
      };
    }

    case "streak": {
      if (d.streak < 2) return locked("Streak", "log 2 days in a row");
      const logged = new Set(d.rows.map((r) => r.date));
      const days = Array.from({ length: STRIP_DAYS }, (_, i) => addDays(d.today, i - STRIP_DAYS + 1)).map((date) => ({
        date,
        logged: logged.has(date),
      }));
      return {
        kind,
        name: "Streak",
        available: true,
        title: `@${h}: ${d.streak}-day logging streak`,
        description: `${d.streak} days in a row of logging X impressions on the way to 500K.`,
        hooks: streakHooks({ streak: d.streak, rows: d.rows }),
        imagePath: imageKindPath("streak"),
        sharePath: shareKindPath("streak"),
        face: {
          label: "Logging streak",
          hero: String(d.streak),
          unit: "days in a row, none missed",
          sub: "in a row, no days missed",
          visual: { type: "days", days },
        },
      };
    }

    case "rank": {
      // At 500K the race is finished: no place on the board, a finish card instead.
      if (d.latest && total >= GOAL) {
        return {
          kind,
          name: "Rank",
          available: true,
          title: `@${h} finished the race to 500K on progresshub`,
          description: `Race finished: ${fmt(total)} impressions on X, past the 500K line.`,
          hooks: progressHooks({ total, delta: null }),
          imagePath: imageKindPath("rank"),
          sharePath: shareKindPath("rank"),
          face: {
            label: "Race to 500K",
            hero: "Finished",
            sub: `${fmt(total)} impressions`,
            visual: { type: "bar", pct: 100, left: "500K reached", right: "done" },
          },
        };
      }
      if (!d.rank || !d.latest) return locked("Rank", "log a day to join the board");
      return {
        kind,
        name: "Rank",
        available: true,
        title: `@${h} is #${d.rank.rank} of ${d.rank.of} on progresshub`,
        description: `Ranked #${d.rank.rank} of ${d.rank.of} creators racing to 500K impressions on X.`,
        hooks: rankHooks({ ...d.rank, total }),
        imagePath: imageKindPath("rank"),
        sharePath: shareKindPath("rank"),
        face: {
          label: "Leaderboard rank",
          hero: `#${d.rank.rank}`,
          unit: `of ${fmt(d.rank.of)} racing to 500K`,
          sub: `${fmt(total)} impressions so far`,
          visual: { type: "bar", pct, left: `${fmt(total)}, ${fmtPct(pct)} of 500K`, right: `${fmt(Math.max(0, GOAL - total))} to go` },
        },
      };
    }

    case "gain": {
      const gain = d.latest?.delta;
      if (gain == null || !d.latest) return locked("Gain", "needs 2 logs");
      const best = d.rows.reduce<DayRow | null>((b, r) => (r.delta != null && (!b || r.delta > (b.delta ?? 0)) ? r : b), null);
      const tone = laps(d.rows).get(d.latest.date) ?? "slower";
      const isBest = tone === "best";
      return {
        kind,
        name: "Gain",
        available: true,
        title: `@${h}: ${fmtSigned(gain)} impressions in a day`,
        description: isBest
          ? `A new best day: ${fmtSigned(gain)} impressions on X.`
          : `${fmtSigned(gain)} impressions on X in the latest day. Best: ${fmtSigned(best?.delta ?? gain)}.`,
        hooks: gainHooks({ rows: d.rows, total }),
        imagePath: imageKindPath("gain"),
        sharePath: shareKindPath("gain"),
        face: {
          label: isBest ? "New best day" : "Latest day",
          hero: fmtSigned(gain),
          unit: LAP_UNIT[tone],
          tone,
          sub: fmtDate(d.latest.date),
          visual: {
            type: "compare",
            a: { label: "latest", value: gain },
            b: { label: "best", value: best?.delta ?? gain },
          },
        },
      };
    }

    case "milestone": {
      const passed = reachedMilestones(d.rows);
      if (!passed.length || !d.latest) return locked("Milestone", `unlocks at ${fmtCompact(MILESTONES[0])}`);
      // A specific milestone the creator picked (must be one they passed), else their highest.
      const pick = passed.find((m) => m.target === opts.milestone) ?? passed[passed.length - 1];
      const isLatest = pick === passed[passed.length - 1];
      const next = MILESTONES.find((m) => m > total);
      const mq = `m=${pick.target}&`;
      return {
        kind,
        name: "Milestone",
        available: true,
        title: `@${h} passed ${fmtCompact(pick.target)} impressions on X`,
        description: `Passed ${fmtCompact(pick.target)} impressions on X on ${fmtDate(pick.date)}.`,
        hooks: milestoneHooks({ ...pick, next: next ?? null, rows: d.rows, total, today: d.today }),
        imagePath: `/u/${h}/share/milestone?${mq}v=${v}`,
        sharePath: `/u/${h}?share=milestone&${mq}v=${v}`,
        face: {
          label: "Milestone",
          hero: fmtCompact(pick.target),
          unit: "impressions",
          sub: `passed on ${fmtDate(pick.date)}`,
          visual: {
            type: "bar",
            pct: (pick.target / GOAL) * 100,
            left: `${fmtCompact(pick.target)} of 500K`,
            right: [`now ${fmtCompact(total)}`, isLatest ? (next ? `next ${fmtCompact(next)}` : "goal reached") : null].filter(Boolean).join(", "),
          },
        },
      };
    }
  }
}
