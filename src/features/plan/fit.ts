// Shared with the mobile app – keep free of React, DOM and Tauri imports.
// "Fits my remaining macros": what is left of today's goals, and which items fit.
import type { Goals } from "@/lib/goals";
import type { Macros } from "@/lib/nutrition";

/** What is left of the day's goals; negative = already over. */
export type Remaining = { kcal: number; protein: number };

export function remainingForDay(day: Macros, goals: Goals): Remaining {
  return { kcal: goals.kcal - day.kcal, protein: goals.proteinMin - day.protein };
}

/** An item fits when its calories are no more than what is left of the day. */
export function fits(item: Macros, remaining: Remaining): boolean {
  return item.kcal > 0 && item.kcal <= remaining.kcal;
}

/**
 * Fitting items first. While protein is still missing they are ranked by protein
 * per kcal (most protein for the calories left); the rest keep their order.
 */
export function sortByFit<T>(items: T[], macrosOf: (item: T) => Macros, remaining: Remaining): T[] {
  const ranked = items.map((item, index) => ({ item, index, m: macrosOf(item) }));
  const proteinDensity = (m: Macros) => (m.kcal > 0 ? m.protein / m.kcal : 0);
  return ranked
    .sort((a, b) => {
      const fa = fits(a.m, remaining), fb = fits(b.m, remaining);
      if (fa !== fb) return fa ? -1 : 1;
      if (fa && remaining.protein > 0) return proteinDensity(b.m) - proteinDensity(a.m) || a.index - b.index;
      return a.index - b.index;
    })
    .map((r) => r.item);
}
