// Shared with the mobile app – keep free of React, DOM and Tauri imports.
// The plan as plain text, to send to someone for review (Messenger, e-mail, ...).
import type { PlanItem, PlanMeal } from "@/features/plan/model";
import type { ISODate } from "@/lib/dates";

export type ShareSlot = { id: string; label: string };

export type ShareFormat = {
  title: string;
  dayHeading: (date: ISODate) => string;
  /** "Kawa 250 g" / "Owsianka (1,5 porcji)" */
  item: (item: PlanItem) => string;
  nothingPlanned: string;
};

/**
 * One block per day: a heading, then "Meal: item, item" per meal with items.
 * Meals keep the slot order from Settings; empty meals are left out, and a day
 * with nothing planned says so.
 */
export function planAsText(days: ISODate[], meals: PlanMeal[], slots: ShareSlot[], format: ShareFormat): string {
  const blocks = days.map((date) => {
    const lines = slots.flatMap((slot) => {
      const meal = meals.find((m) => m.date === date && m.slotId === slot.id);
      if (!meal || meal.items.length === 0) return [];
      return [`${slot.label}: ${meal.items.map(format.item).join(", ")}`];
    });
    return [format.dayHeading(date), ...(lines.length > 0 ? lines : [format.nothingPlanned])].join("\n");
  });
  return [format.title, ...blocks].join("\n\n");
}
