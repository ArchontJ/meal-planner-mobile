// What the list screen shows: plan items with the user's amounts, plus typed-in lines,
// in one shop order. Phone-only (the desktop's lists have no manual lines or overrides).
import { formatAmount, type CategoryInfo } from "@/features/shopping/aggregate";
import type { ShoppingList } from "@/features/shopping/store";

export type ListRow = {
  /** Product id for plan items, manual item id for typed-in lines (both unique in a list). */
  id: string;
  kind: "plan" | "manual";
  name: string;
  producer: string | null;
  categoryId: string;
  categoryName: string;
  /** Grams to buy (override or plan); null for a manual line. */
  grams: number | null;
  /** Grams from the plan, for plan items. */
  planGrams: number | null;
  /** Free text amount of a manual line. */
  amountText: string | null;
  /** The user changed the amount of a plan item. */
  edited: boolean;
  bought: boolean;
};

export function listRows(list: ShoppingList, categories: ReadonlyMap<string, CategoryInfo>): ListRow[] {
  const categoryName = (id: string, saved: string) => categories.get(id)?.name ?? saved;
  const rows: ListRow[] = [
    ...list.items.map((i): ListRow => {
      const override = list.overrides?.[i.productId];
      return {
        id: i.productId,
        kind: "plan",
        name: i.name,
        producer: i.producer,
        categoryId: i.categoryId,
        categoryName: categoryName(i.categoryId, i.categoryName),
        grams: override ?? i.grams,
        planGrams: i.grams,
        amountText: null,
        edited: override !== undefined,
        bought: i.bought,
      };
    }),
    ...(list.manualItems ?? []).map(
      (m): ListRow => ({
        id: m.id,
        kind: "manual",
        name: m.name,
        producer: null,
        categoryId: m.categoryId,
        categoryName: categoryName(m.categoryId, m.categoryName),
        grams: null,
        planGrams: null,
        amountText: m.amount,
        edited: false,
        bought: m.bought,
      }),
    ),
  ];
  // Same order as the shared sortShoppingItems: category order, then category name, then name.
  const order = (id: string) => categories.get(id)?.order ?? Number.MAX_SAFE_INTEGER;
  return rows.sort(
    (a, b) =>
      order(a.categoryId) - order(b.categoryId) ||
      a.categoryName.localeCompare(b.categoryName, "pl") ||
      a.name.localeCompare(b.name, "pl"),
  );
}

export const rowAmount = (row: ListRow, language: string) =>
  row.grams !== null ? formatAmount(row.grams, language) : (row.amountText ?? "");

const line = (row: ListRow, language: string) => {
  const producer = row.producer ? ` (${row.producer})` : "";
  const amount = rowAmount(row, language);
  return `${row.name}${producer}${amount ? ` – ${amount}` : ""}`;
};

/** As the shared googleKeepText: one line per item still to buy, no headings. */
export const keepText = (rows: ListRow[], language: string) =>
  rows
    .filter((r) => !r.bought)
    .map((r) => line(r, language))
    .join("\n");

/** As the shared shoppingListText: grouped by category, with ticks. */
export function fullText(rows: ListRow[], language: string): string {
  const lines: string[] = [];
  let category: string | null = null;
  for (const row of rows) {
    if (row.categoryName !== category) {
      if (category !== null) lines.push("");
      category = row.categoryName;
      lines.push(`${category}:`);
    }
    lines.push(`${row.bought ? "[x]" : "[ ]"} ${line(row, language)}`);
  }
  return lines.join("\n");
}

/** Bought / total over plan items and typed-in lines. */
export function listCounts(list: ShoppingList): { bought: number; total: number } {
  const all = [...list.items, ...(list.manualItems ?? [])];
  return { bought: all.filter((i) => i.bought).length, total: all.length };
}
