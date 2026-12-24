import type { Metadata } from "next";
import { Suspense } from "react";
import { CoachChat } from "@/components/fit/coach-chat";
import { CoachMeals } from "@/components/fit/coach-meals";
import { CoachWeek } from "@/components/fit/coach-week";
import { getCoachChat, getFoodRange, getMealPrep, getProfile, getWeekPlan, getWeights } from "@/lib/fit";
import { createClient } from "@/lib/supabase/server";
import { mergeWeek, musclesText } from "@/lib/fit-coach-plan";
import { MEALS, type CoreMeal } from "@/lib/fit-foods";
import { adaptiveTdee, sum, targets } from "@/lib/fit-nutrition";
import { addDays, weekStart } from "@/lib/fit-stats";
import { COACH, coachText } from "@/lib/fit-coach-chat";

export const metadata: Metadata = { title: "Coach" };

export default function CoachPage() {
  return (
    <Suspense fallback={<div className="mt-6 h-[620px] animate-pulse rounded-3xl border border-outline-variant" aria-hidden />}>
      <Coach />
    </Suspense>
  );
}

async function Coach() {
  const [profile, { today, logs }] = await Promise.all([getProfile(), getWeights(120)]);
  const monday = weekStart(today);
  const supabase = await createClient();
  const [plan, prep, food, chat, usage] = await Promise.all([
    getWeekPlan(monday),
    getMealPrep(today),
    getFoodRange(addDays(today, -28), today),
    getCoachChat(today),
    supabase.from("ai_usage").select("count").eq("day", today).eq("kind", "coach").maybeSingle(),
  ]);
  // Shared with the week planner and meal prep (COACH_AI_CAP in actions.ts).
  const aiLeft = Math.max(0, 30 - Number(usage.data?.count ?? 0));

  // Training: the plan lined up with what was actually logged.
  const week = mergeWeek(plan, logs, today);
  const gymTarget = Math.max(0, Math.min(6, profile?.gym_days_target ?? 6));

  // Food: today's targets (same rules as the Food page) and what's been eaten.
  const kg = logs[0]?.kg ?? null;
  const perDay = new Map<string, number>();
  food.forEach((e) => perDay.set(e.day, (perDay.get(e.day) ?? 0) + e.kcal));
  const observed = adaptiveTdee([...perDay].map(([day, kcal]) => ({ day, kcal })), logs.map((l) => ({ day: l.day, kg: l.kg })));
  const t = profile && kg ? targets(profile, kg, today, observed?.tdee) : null;
  const todays = food.filter((e) => e.day === today);
  const eaten = sum(todays);
  const loggedMeals = MEALS.flatMap((m): { meal: CoreMeal; kcal: number }[] => {
    const es = todays.filter((e) => e.meal === m);
    return es.length ? [{ meal: m, kcal: es.reduce((s, e) => s + e.kcal, 0) }] : [];
  });

  // The title is today's session, with one line about what to do next.
  const swapped = week.days.find((d) => d.swapped);
  const now = week.days.find((d) => d.day === today);
  const names = now?.muscles.length ? musclesText(now.muscles) : "Gym";
  const session = Boolean(now && !now.rest && now.muscles.length);
  let title: [string, string] = ["Rest", "today"];
  let line = "Recover well. Let's sort your meals.";
  if (now?.status === "done") {
    title = [names, "done"];
    line = "Now fuel it. What's in your kitchen?";
  } else if (!plan) {
    title = ["Plan", "your week"];
    line = "I'll pick what to train, Monday to Saturday.";
  } else if (session) {
    title = [names, "today"];
    line = "Warm up, then go load the bar.";
  }
  if (plan && week.needsUpdate) {
    line = swapped?.planned
      ? `${swapped.weekday} was ${swapped.rest ? "rest" : swapped.muscles.length ? musclesText(swapped.muscles) : "gym"}, not ${musclesText(swapped.planned.muscles)}. Update and I'll fit the rest around it.`
      : "You missed a session. Update and I'll fit it in.";
  }

  // Just changed something in the chat: the line says that instead.
  const lastApplied = [...chat].reverse().find((t) => t.role === COACH && t.status === "applied");
  const appliedAt = lastApplied?.role === COACH && lastApplied.appliedAt ? Date.parse(lastApplied.appliedAt) : 0;
  if (lastApplied?.role === COACH && appliedAt && (!plan || appliedAt >= Date.parse(plan.generated_at))) {
    line = coachText(lastApplied.text);
  }

  return (
    <div className="flex flex-col gap-6 pt-6 pb-10 sm:gap-10 sm:pt-10">
      <div className="flex flex-col">
        <div className="flex min-w-0 flex-col gap-3 pb-6 sm:gap-4 sm:pb-8">
          <h1 className="font-display text-[clamp(2.5rem,12vw,3rem)] leading-[0.9] font-bold uppercase sm:text-7xl">
            {title[0]} <span className="text-ink-subtle">{title[1]}</span>
          </h1>
          <p className="line-clamp-3 max-w-[46ch] text-sm font-semibold text-ink-variant sm:text-base" aria-live="polite">
            {line}
          </p>
        </div>
      <CoachWeek
        days={week.days}
        hasPlan={Boolean(plan)}
        needsUpdate={week.needsUpdate}
        planKey={plan?.generated_at ?? "none"}
        gymTarget={gymTarget}
        completedGym={week.completedGym}
        today={today}
      />
      </div>

      <div className="grid gap-6 sm:gap-10 lg:grid-cols-2 lg:items-start">
        <CoachChat turns={chat} hasPlan={Boolean(plan)} hasPrep={Boolean(prep?.meals.length)} aiLeft={aiLeft} />
      <CoachMeals
        prep={prep}
        targets={t ? { kcal: t.kcal, protein: t.protein, carbs: t.carbs, fiber: t.fiber } : null}
        eaten={{ kcal: eaten.kcal, protein: eaten.protein, carbs: eaten.carbs, fiber: eaten.fiber }}
        loggedMeals={loggedMeals}
      />
      </div>
    </div>
  );
}
