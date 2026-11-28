import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toPlanMeal, type MealRow, type PlanMeal } from "@/features/plan/model";
import { useAuth } from "@/lib/auth";
import type { ISODate } from "@/lib/dates";
import { supabase } from "@/lib/supabase";

// Same select as the desktop's plan api, so toPlanMeal (shared) builds the same meals.
const MEAL_SELECT = `
  id, date, slot_id,
  meal_items(
    id, position, grams, portions,
    product:products(id, name, producer, kcal, protein, fat, carbs, archived_at),
    recipe:recipes(
      id, name, archived_at, instructions, serve_with, source, pending_ingredients,
      recipe_ingredients(grams, position, product:products(name, kcal, protein, fat, carbs))
    )
  )`;

/** Meals in [from, to] (inclusive); the Plan screen asks for whole weeks (Monday–Sunday). */
export const mealsRangeOptions = (userId: string | undefined, from: ISODate, to: ISODate) =>
  queryOptions({
    queryKey: ["meals", userId, from, to],
    enabled: Boolean(userId),
    queryFn: async (): Promise<PlanMeal[]> => {
      const { data, error } = await supabase.from("meals").select(MEAL_SELECT).gte("date", from).lte("date", to);
      if (error) throw error;
      return (data as unknown as MealRow[]).map(toPlanMeal);
    },
  });

export function useMealsRange(from: ISODate, to: ISODate) {
  const userId = useAuth((s) => s.session?.user.id);
  return useQuery(mealsRangeOptions(userId, from, to));
}

/** Meal slots in plan order (hidden ones included). */
export const mealSlotsOptions = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["meal_slots", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from("meal_slots").select("*").order("position");
      if (error) throw error;
      return data;
    },
  });

export function useMealSlots() {
  const userId = useAuth((s) => s.session?.user.id);
  return useQuery(mealSlotsOptions(userId));
}

/** One planned meal (cooking view); starts from the plan already loaded, then refreshes. */
export function useMeal(id: string) {
  const userId = useAuth((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["meal", userId, id],
    enabled: Boolean(userId),
    initialData: () =>
      queryClient
        .getQueriesData<PlanMeal[]>({ queryKey: ["meals", userId] })
        .flatMap(([, meals]) => meals ?? [])
        .find((m) => m.id === id),
    initialDataUpdatedAt: 0,
    queryFn: async (): Promise<PlanMeal> => {
      const { data, error } = await supabase.from("meals").select(MEAL_SELECT).eq("id", id).single();
      if (error) throw error;
      return toPlanMeal(data as unknown as MealRow);
    },
  });
}

// ---------------------------------------------------------------------------
// Editing the plan (same calls as the desktop's usePlanMutations). Needs a connection:
// the screens disable editing offline instead of queueing changes.
// ---------------------------------------------------------------------------

/** What to add: a recipe in portions or a product in grams. */
export type NewItem = { recipeId: string; portions: number } | { productId: string; grams: number };
export type Amount = { grams: number } | { portions: number };

export function usePlanMutations() {
  const userId = useAuth((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  // Plan weeks, the cooking view of a meal and the recipe usage all live under these keys.
  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["meals", userId] }),
      queryClient.invalidateQueries({ queryKey: ["meal", userId] }),
    ]);

  /** Adds the item to the meal (creating the meal if needed); returns the new item's id. */
  const addItem = useMutation({
    mutationFn: async ({ date, slotId, item }: { date: ISODate; slotId: string; item: NewItem }): Promise<string> => {
      const { data, error } = await supabase.rpc("add_meal_item", {
        p_date: date,
        p_slot_id: slotId,
        // The function takes null for the unused half; the generated types say string/number.
        p_product_id: ("productId" in item ? item.productId : null) as string,
        p_recipe_id: ("recipeId" in item ? item.recipeId : null) as string,
        p_grams: ("grams" in item ? item.grams : null) as number,
        p_portions: ("portions" in item ? item.portions : null) as number,
      });
      if (error) throw error;
      return data;
    },
    onSettled: invalidate,
  });

  const updateAmount = useMutation({
    mutationFn: async ({ itemId, amount }: { itemId: string; amount: Amount }) => {
      const { error } = await supabase.from("meal_items").update(amount).eq("id", itemId);
      if (error) throw error;
    },
    onSettled: invalidate,
  });

  const removeItem = useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase.from("meal_items").delete().eq("id", itemId);
      if (error) throw error;
    },
    onSettled: invalidate,
  });

  return { addItem, updateAmount, removeItem };
}
