import "expo-sqlite/localStorage/install";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ShoppingItem } from "@/features/shopping/aggregate";
import type { ISODate } from "@/lib/dates";

/** A line typed in by hand ("kawa"), not from the plan; survives refreshing the list. */
export type ManualItem = {
  id: string;
  name: string;
  /** Free text ("1 opak."), or null. */
  amount: string | null;
  categoryId: string;
  /** Category name when added, so the list reads well offline. */
  categoryName: string;
  bought: boolean;
};

/** Shopping lists live only on this phone (agreed: option B), per signed-in user. */
export type ShoppingList = {
  id: string;
  from: ISODate;
  to: ISODate;
  /** Meals the user unticked; meals added to the plan later are included on refresh. */
  excludedMealIds: string[];
  /** People the amounts were multiplied for. */
  persons: number;
  /** Computed from the plan (shared aggregate.ts); never edited by hand. */
  items: ShoppingItem[];
  /** Grams to buy typed by the user, per product id; kept when the list is refreshed. */
  overrides?: Record<string, number>;
  manualItems?: ManualItem[];
  createdAt: string;
  updatedAt: string;
};

type State = {
  byUser: Record<string, ShoppingList[]>;
  save: (userId: string, list: ShoppingList) => void;
  remove: (userId: string, id: string) => void;
  setBought: (userId: string, listId: string, productId: string, bought: boolean) => void;
  /** null = back to the amount from the plan. */
  setOverride: (userId: string, listId: string, productId: string, grams: number | null) => void;
  /** Adds the item, or replaces the one with the same id. */
  saveManual: (userId: string, listId: string, item: ManualItem) => void;
  removeManual: (userId: string, listId: string, itemId: string) => void;
};

export const useShoppingStore = create<State>()(
  persist(
    (set) => {
      const updateList = (userId: string, listId: string, change: (l: ShoppingList) => ShoppingList) =>
        set((s) => ({
          byUser: {
            ...s.byUser,
            [userId]: (s.byUser[userId] ?? []).map((l) => (l.id === listId ? change(l) : l)),
          },
        }));
      return {
        byUser: {},
        save: (userId, list) =>
          set((s) => {
            const others = (s.byUser[userId] ?? []).filter((l) => l.id !== list.id);
            return { byUser: { ...s.byUser, [userId]: [{ ...list, updatedAt: new Date().toISOString() }, ...others] } };
          }),
        remove: (userId, id) =>
          set((s) => ({ byUser: { ...s.byUser, [userId]: (s.byUser[userId] ?? []).filter((l) => l.id !== id) } })),
        setBought: (userId, listId, productId, bought) =>
          updateList(userId, listId, (l) => ({
            ...l,
            items: l.items.map((i) => (i.productId === productId ? { ...i, bought } : i)),
            manualItems: l.manualItems?.map((m) => (m.id === productId ? { ...m, bought } : m)),
          })),
        setOverride: (userId, listId, productId, grams) =>
          updateList(userId, listId, (l) => {
            const overrides = { ...l.overrides };
            if (grams === null) delete overrides[productId];
            else overrides[productId] = grams;
            return { ...l, overrides };
          }),
        saveManual: (userId, listId, item) =>
          updateList(userId, listId, (l) => {
            const manual = l.manualItems ?? [];
            const exists = manual.some((m) => m.id === item.id);
            return { ...l, manualItems: exists ? manual.map((m) => (m.id === item.id ? item : m)) : [...manual, item] };
          }),
        removeManual: (userId, listId, itemId) =>
          updateList(userId, listId, (l) => ({ ...l, manualItems: (l.manualItems ?? []).filter((m) => m.id !== itemId) })),
      };
    },
    { name: "mealplanner-shopping-lists", storage: createJSONStorage(() => localStorage) },
  ),
);

export const newListId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Manual item ids never clash with product ids (uuids), so `setBought` can tick either. */
export const newManualId = () => `manual-${newListId()}`;

/** Newest first, as saved. */
export function sortLists(lists: ShoppingList[]): ShoppingList[] {
  return [...lists].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
