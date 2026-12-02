import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, RefreshControl, ScrollView, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { ActivityIndicator, Button, HelperText, IconButton, Snackbar, Text } from "react-native-paper";
import { AppHeader } from "@/components/AppHeader";
import { useIsOnline } from "@/components/OfflineBanner";
import { AddItemSheet } from "@/features/plan/AddItemSheet";
import { useMealsRange, useMealSlots, usePlanMutations, type NewItem } from "@/features/plan/api";
import { ItemSheet } from "@/features/plan/ItemSheet";
import { DayGoals } from "@/features/plan/DayGoals";
import { MealCard } from "@/features/plan/MealCard";
import { dayMacros, type PlanItem } from "@/features/plan/model";
import { SharePlanSheet } from "@/features/plan/SharePlanSheet";
import { weekSummary } from "@/features/plan/week";
import { WeekStrip } from "@/features/plan/WeekStrip";
import { useProfile } from "@/features/profile/api";
import { addDays, formatDate, today, weekDays, type ISODate } from "@/lib/dates";
import { goalsFromProfile } from "@/lib/goals";
import { mealSlotLabel } from "@/lib/labels";
import { useRefreshOnFocus } from "@/lib/useRefreshOnFocus";
import { useAppTheme } from "@/theme/theme";

const SWIPE_DISTANCE = 60;

/** One day of the plan (opens on today); swipe or tap the week strip to change the day. */
export default function PlanScreen() {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const [date, setDate] = useState<ISODate>(today);
  const [sharing, setSharing] = useState(false);
  const online = useIsOnline();
  // Reading is the default; the pencil in the header switches to editing (never while offline).
  const [editOn, setEditOn] = useState(false);
  const editMode = editOn && online;
  const { addItem, updateAmount, removeItem } = usePlanMutations();
  const [editing, setEditing] = useState<{ item: PlanItem; slotId: string; label: string; mealId: string } | null>(null);
  const [adding, setAdding] = useState<{ slotId: string; label: string } | null>(null);
  // The last change, with how to take it back ("Cofnij").
  const [undo, setUndo] = useState<{ message: string; run: () => Promise<unknown> } | null>(null);
  const todayDate = today();

  const week = useMemo(() => weekDays(date), [date]);
  const meals = useMealsRange(week[0]!, week[6]!);
  const slots = useMealSlots();
  const { data: profile } = useProfile();
  useRefreshOnFocus();

  const dayMeals = (meals.data ?? []).filter((m) => m.date === date);
  const summary = profile && meals.data ? weekSummary(week, meals.data, goalsFromProfile(profile)) : null;
  // Active slots, plus hidden ones that have food on this day.
  const rows = (slots.data ?? [])
    .map((slot) => ({ slot, meal: dayMeals.find((m) => m.slotId === slot.id) }))
    .filter(({ slot, meal }) => slot.is_active || (meal?.items.length ?? 0) > 0);

  const failed = (e: unknown) => Alert.alert(t("mobile.plan.saveFailed", { message: e instanceof Error ? e.message : String(e) }));
  const asNewItem = (item: PlanItem): NewItem =>
    item.kind === "recipe" ? { recipeId: item.recipeId, portions: item.portions } : { productId: item.productId, grams: item.grams };

  const add = (slotId: string, label: string, item: NewItem, name: string) => {
    setAdding(null);
    addItem.mutate(
      { date, slotId, item },
      {
        onSuccess: (newId) =>
          setUndo({ message: t("plan.added", { name, meal: label }), run: () => removeItem.mutateAsync(newId) }),
        onError: failed,
      },
    );
  };
  const changeAmount = (amount: { grams: number } | { portions: number }) => {
    if (!editing) return;
    const { item } = editing;
    setEditing(null);
    updateAmount.mutate(
      { itemId: item.id, amount },
      {
        onSuccess: () =>
          setUndo({
            message: t("mobile.plan.changed", { name: item.name }),
            run: () => updateAmount.mutateAsync({ itemId: item.id, amount: item.kind === "recipe" ? { portions: item.portions } : { grams: item.grams } }),
          }),
        onError: failed,
      },
    );
  };
  const remove = () => {
    if (!editing) return;
    const { item, slotId } = editing;
    const itemDate = date;
    setEditing(null);
    removeItem.mutate(item.id, {
      // Undo adds it again (at the end of the meal, with a new id).
      onSuccess: () =>
        setUndo({
          message: t("mobile.plan.removed", { name: item.name }),
          run: () => addItem.mutateAsync({ date: itemDate, slotId, item: asNewItem(item) }),
        }),
      onError: failed,
    });
  };

  const swipe = Gesture.Pan()
    .activeOffsetX([-24, 24])
    .failOffsetY([-16, 16])
    .runOnJS(true)
    .onEnd((e) => {
      if (e.translationX <= -SWIPE_DISTANCE) setDate((d) => addDays(d, 1));
      else if (e.translationX >= SWIPE_DISTANCE) setDate((d) => addDays(d, -1));
    });

  const title =
    date === todayDate
      ? t("home.todayTitle")
      : date === addDays(todayDate, 1)
        ? t("home.tomorrow")
        : date === addDays(todayDate, -1)
          ? t("mobile.plan.yesterday")
          : capitalize(formatDate(date, i18n.language, { weekday: "long" }));

  return (
    <View style={{ flex: 1 }}>
      <AppHeader
        title={title}
        overline={formatDate(date, i18n.language, { weekday: "long", day: "numeric", month: "long" })}
        actions={
          <>
            {date !== todayDate && (
              <Button compact mode="text" onPress={() => setDate(todayDate)}>
                {t("plan.today")}
              </Button>
            )}
            <IconButton
              icon={editMode ? "check" : "pencil-outline"}
              mode={editMode ? "contained" : undefined}
              selected={editMode}
              disabled={!online}
              onPress={() => setEditOn(!editMode)}
              accessibilityLabel={editMode ? t("mobile.plan.editDone") : t("mobile.plan.edit")}
            />
            <IconButton icon="share-variant-outline" onPress={() => setSharing(true)} accessibilityLabel={t("plan.share.title")} />
          </>
        }
      />
      <GestureDetector gesture={swipe}>
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 10 }}
          refreshControl={
            <RefreshControl refreshing={meals.isRefetching} onRefresh={() => void meals.refetch()} />
          }
        >
          <WeekStrip selected={date} onSelect={setDate} days={summary?.days} />
          {summary && summary.plannedDays > 0 && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
              {t("home.week.summary", {
                planned: summary.plannedDays,
                kcalMet: summary.met.kcal,
                proteinMet: summary.met.protein,
                fatMet: summary.met.fat,
              })}
            </Text>
          )}

          {meals.isLoading || slots.isLoading || !profile ? (
            <ActivityIndicator style={{ marginTop: 32 }} />
          ) : (
            <>
              <DayGoals macros={dayMacros(dayMeals)} profile={profile} />
              {!online && (
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
                  {t("mobile.plan.offlineEdit")}
                </Text>
              )}
              {rows.map(({ slot, meal }) => {
                const label = mealSlotLabel(slot, t);
                return (
                  <MealCard
                    key={slot.id}
                    label={label}
                    meal={meal}
                    editMode={editMode}
                    onOpen={() => meal && router.push({ pathname: "/meal/[id]", params: { id: meal.id, label, date } })}
                    onItemPress={(item) => meal && setEditing({ item, slotId: slot.id, label, mealId: meal.id })}
                    onAdd={() => setAdding({ slotId: slot.id, label })}
                  />
                );
              })}
            </>
          )}
          {(meals.isError || slots.isError) && (
            <HelperText type="error" visible>
              {t("errors.loadFailed")}
            </HelperText>
          )}
        </ScrollView>
      </GestureDetector>
      {/* Mounted only while open, so it starts on "this week" and loads nothing in the background. */}
      {sharing && <SharePlanSheet visible date={date} onClose={() => setSharing(false)} />}
      <ItemSheet
        key={editing?.item.id ?? "closed"}
        item={editing?.item ?? null}
        mealLabel={editing?.label ?? ""}
        onSave={changeAmount}
        onCook={() => {
          if (!editing) return;
          router.push({ pathname: "/meal/[id]", params: { id: editing.mealId, label: editing.label, date } });
          setEditing(null);
        }}
        onDelete={remove}
        onClose={() => setEditing(null)}
      />
      {adding && (
        <AddItemSheet
          slotId={adding.slotId}
          mealLabel={adding.label}
          dayTotals={dayMacros(dayMeals)}
          onAdd={(item, name) => add(adding.slotId, adding.label, item, name)}
          onClose={() => setAdding(null)}
        />
      )}
      <Snackbar
        visible={undo !== null}
        onDismiss={() => setUndo(null)}
        duration={6000}
        action={{
          label: t("mobile.plan.undo"),
          onPress: () => {
            const run = undo?.run;
            setUndo(null);
            run?.().catch(failed);
          },
        }}
      >
        {undo?.message}
      </Snackbar>
    </View>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
