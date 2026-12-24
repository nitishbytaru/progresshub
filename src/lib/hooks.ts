/**
 * Post text for every share card: three openers each, best first. Pure.
 *
 * X ranks a post by how likely people are to reply, stop and read, or click, so each one opens with
 * a specific number or some tension, stays short, and ends on a question that is easy to answer.
 * Only say what the creator's own logs prove.
 */
import { fmt, fmtCompact, fmtDate, fmtDateShort, fmtPct, fmtSigned } from "./format";
import { daysBetween, GOAL, type DayRow } from "./progress";

const post = (...parts: string[]) => parts.join("\n\n");
const keep = (hooks: (string | false | null | undefined)[]) => hooks.filter((h): h is string => Boolean(h));
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function progressHooks({ total, delta, etaDate }: { total: number; delta: number | null; etaDate?: string | null }) {
  if (total >= GOAL) {
    return [
      post("500,000 impressions on X. Done.", "I logged the climb and every number is public.", "Ask me anything about it."),
      post(`The goal was 500K impressions on X. I'm at ${fmt(total)}.`, "What should the next one be?"),
      post("I said 500K impressions on X. I got there.", "What number are you chasing?"),
    ];
  }
  const pct = fmtPct((total / GOAL) * 100);
  return keep([
    post(`${fmt(total)} impressions down. ${fmt(GOAL - total)} to go.`, "I'm racing to 500K on X and my numbers are public.", "Where are you at right now?"),
    post(
      "Nobody asked for my X numbers. Here they are anyway.",
      [`Total: ${fmt(total)}`, delta != null && delta > 0 ? `Latest day: ${fmtSigned(delta)}` : null, "Goal: 500,000"].filter(Boolean).join("\n"),
      "Your turn.",
    ),
    etaDate
      ? post(`I'm ${pct} of the way to 500K impressions on X.`, `At my current pace I cross the line on ${fmtDate(etaDate)}.`, "How would you get there faster?")
      : post(`I'm ${pct} of the way to 500K impressions on X.`, "The rest is the hard part.", "What worked for you at this stage?"),
  ]);
}

export function targetHooks(t: { remaining: number; perDay: number; days: number; target: string; pace7: number }) {
  if (t.remaining === 0) return progressHooks({ total: GOAL, delta: null });
  const date = fmtDate(t.target);
  return [
    post(
      `I have ${days(t.days)} to hit 500K impressions on X.`,
      `That takes ${fmt(t.perDay)} a day.${t.pace7 > 0 ? ` I'm averaging ${fmt(t.pace7)}.` : ""}`,
      "Would you bet on me?",
    ),
    post(`${date}. That's my deadline for 500K impressions on X.`, `${fmt(t.remaining)} to go, and now it's public so I can't back out.`, "What's your deadline?"),
    post(`${fmt(t.perDay)} impressions a day.`, `That's what it takes to reach 500K on X by ${date}.`, "What would you post to get there?"),
  ];
}

export function streakHooks({ streak, rows }: { streak: number; rows: DayRow[] }) {
  const now = rows.at(-1)?.total ?? 0;
  const start = rows.at(-streak);
  return keep([
    post(`${streak} days. Zero missed.`, "I've logged my X impressions every single day on the road to 500K.", "What's your longest streak at anything?"),
    streak >= 5 && start && now > start.total &&
      post(`${fmtDateShort(start.date)}: ${fmt(start.total)} impressions.\nNow: ${fmt(now)}.`, `Same account, logged ${streak} days in a row.`, "What changed for you this month?"),
    post(`Motivation got me to day 1.\nA streak got me to day ${streak}.`, `${fmt(now)} impressions on X so far.`, "What are you on day 1 of?"),
  ]);
}

export function rankHooks({ rank, of, total }: { rank: number; of: number; total: number }) {
  const ahead = rank - 1;
  const left = fmt(Math.max(0, GOAL - total));
  if (ahead === 0) {
    return keep([
      post(of > 1 ? `#1 of ${fmt(of)} creators racing to 500K impressions on X.` : "First on the grid in the race to 500K impressions on X.", "Come and take it."),
      post("I'm in first place and I don't trust it.", `${left} impressions left to 500K on X.`, "Who's catching me?"),
      of > 1 && post(`${fmt(of - 1)} ${of === 2 ? "creator is" : "creators are"} chasing me to 500K impressions on X.`, `I'm at ${fmt(total)}.`, "Think you're faster?"),
    ]);
  }
  return [
    post(`#${rank} of ${fmt(of)} creators racing to 500K impressions on X.`, `Hey #${ahead}, I can see you.`, "Who else wants in?"),
    post(
      `${fmt(ahead)} ${ahead === 1 ? "creator is" : "creators are"} ahead of me in the race to 500K on X.`,
      `I'm at ${fmt(total)} and I'm coming for ${ahead === 1 ? "that spot" : "every one of them"}.`,
      "Think you can beat me?",
    ),
    post("Growing on X alone is boring. So I made it a race.", `I'm #${rank} of ${fmt(of)}, with ${left} impressions left to 500K.`, "Where would you place?"),
  ];
}

export function gainHooks({ rows, total }: { rows: DayRow[]; total: number }) {
  const gain = rows.at(-1)?.delta ?? 0;
  const earlier = rows.slice(0, -1).filter((r) => r.delta != null && r.delta > 0);
  const record = earlier.reduce<DayRow | null>((b, r) => (!b || r.delta! > b.delta! ? r : b), null);
  const g = `${fmt(gain)} ${gain === 1 ? "impression" : "impressions"}`;
  const left = fmt(Math.max(0, GOAL - total));
  if (gain <= 0) {
    return [
      post("Not every day on X is a win.", "Latest day: no new impressions. I'm logging it anyway.", "What do you do after a flat day?"),
      post("A flat day on X. Still posting the number.", `${fmt(total)} impressions in total, 500K is the goal.`, "When was your last zero?"),
    ];
  }
  const isBest = !record || gain >= record.delta!;
  return keep([
    isBest
      ? post(
          `${record?.delta === gain ? "Matched my record" : "New personal best"}: ${g} in one day.`,
          record ? (record.delta === gain ? `First done on ${fmtDateShort(record.date)}. Next time I break it.` : `My old record was ${fmt(record.delta!)}.`) : `${fmt(total)} in total, on the way to 500K.`,
          "What was your biggest day on X?",
        )
      : post(`${g} in one day on X.`, `My record is ${fmt(record!.delta!)}, set on ${fmtDateShort(record!.date)}. I want it back.`, "What's yours?"),
    total < GOAL && post(`One day. ${g}.`, `${left} left to 500K on X.`, "What's working for you right now?"),
    post(`Last log: ${fmt(total - gain)} impressions on X.\nThis one: ${fmt(total)}.`, "Same account, one log apart.", "What was your last jump?"),
  ]);
}

export function milestoneHooks(m: { target: number; date: string; next: number | null; rows: DayRow[]; total: number; today: string }) {
  const name = fmtCompact(m.target);
  const first = m.rows[0];
  const fresh = daysBetween(m.date, m.today) <= 7;
  const took = first ? daysBetween(first.date, m.date) : 0;
  return keep([
    post(
      fresh ? `I just passed ${fmt(m.target)} impressions on X.` : `${fmtDate(m.date)}: the day I passed ${fmt(m.target)} impressions on X.`,
      m.total >= GOAL ? "That road ended at 500K." : m.next ? `Now at ${fmt(m.total)}. Next stop: ${fmtCompact(m.next)}.` : `Now at ${fmt(m.total)}.`,
      "Which number are you chasing?",
    ),
    took > 0 && first.total < m.target &&
      post(`${fmt(first.total)} to ${fmt(m.target)} impressions on X.`, `It took me ${days(took)}, all of it logged.`, "How long did yours take?"),
    m.total < GOAL && post(`${name} impressions: behind me.\n500K: ${fmt(GOAL - m.total)} to go.`, "If you're further along, what do you wish you knew here?"),
  ]);
}
