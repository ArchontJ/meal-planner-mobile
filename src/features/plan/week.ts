// Shared with the mobile app – keep free of React, DOM and Tauri imports.
// Weekly overview: the day evaluation (goals.ts) for each day of a week.
import { dayMacros, type PlanMeal } from "@/features/plan/model";
import type { ISODate } from "@/lib/dates";
import { evaluateDay, type DayEvaluation, type Goals } from "@/lib/goals";

export type WeekDay = { date: ISODate; planned: boolean; day: DayEvaluation };

export type WeekSummary = {
  days: WeekDay[];
  /** Days with something planned. */
  plannedDays: number;
  /** Planned days meeting each goal. */
  met: { kcal: number; protein: number; fat: number };
  /** Averages over planned days only (null when nothing is planned). */
  average: { kcal: number; protein: number; fatPct: number } | null;
};

export function weekSummary(dates: ISODate[], meals: PlanMeal[], goals: Goals): WeekSummary {
  const days = dates.map((date) => {
    const totals = dayMacros(meals.filter((m) => m.date === date));
    return { date, planned: totals.kcal > 0, day: evaluateDay(totals, goals) };
  });
  const planned = days.filter((d) => d.planned);
  const count = (pick: (d: DayEvaluation) => string) => planned.filter((d) => pick(d.day) === "ok").length;
  const avg = (pick: (d: DayEvaluation) => number) => planned.reduce((s, d) => s + pick(d.day), 0) / planned.length;

  return {
    days,
    plannedDays: planned.length,
    met: { kcal: count((d) => d.kcal.status), protein: count((d) => d.protein.status), fat: count((d) => d.fat.status) },
    average:
      planned.length === 0
        ? null
        : { kcal: avg((d) => d.kcal.value), protein: avg((d) => d.protein.value), fatPct: avg((d) => d.fat.pct) },
  };
}
