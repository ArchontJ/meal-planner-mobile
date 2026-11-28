// Shared with the mobile app – keep free of React, DOM and Tauri imports.
// "Last used in the plan" marker for recipes (data from the recipe_usage RPC).
import { fromISODate, type ISODate } from "@/lib/dates";

export type RecipeUsage = { lastDate: ISODate | null; nextDate: ISODate | null };

/** planned = in the plan within the next 7 days · recent = planned in the last 30 days · none = neither. */
export type UsageMark = "planned" | "recent" | "none";

const PLANNED_DAYS = 7;
const RECENT_DAYS = 30;

/** Whole calendar days from `from` to `to` (local dates, DST-safe). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((fromISODate(to).getTime() - fromISODate(from).getTime()) / 864e5);
}

export function usageMark(usage: RecipeUsage | undefined, today: ISODate): UsageMark {
  if (!usage) return "none";
  // next_date is after today; a recipe planned for today itself shows up as last_date = today.
  if (usage.lastDate === today) return "planned";
  if (usage.nextDate && daysBetween(today, usage.nextDate) <= PLANNED_DAYS) return "planned";
  if (usage.lastDate && daysBetween(usage.lastDate, today) <= RECENT_DAYS) return "recent";
  return "none";
}
