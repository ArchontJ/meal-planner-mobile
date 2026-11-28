import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { Button, Icon, IconButton, Searchbar, Switch, Text } from "react-native-paper";
import { BottomSheet } from "@/components/BottomSheet";
import type { NewItem } from "@/features/plan/api";
import { fits, remainingForDay, sortByFit } from "@/features/plan/fit";
import { AmountEditor, amountValid, type UnitMacros } from "@/features/plan/ItemSheet";
import { useMyProducts } from "@/features/products/api";
import { useProfile } from "@/features/profile/api";
import { useMyRecipes, useRecipeUsage, type RecipeListItem } from "@/features/recipes/api";
import { UsageMark } from "@/features/recipes/UsageMark";
import { today } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { goalsFromProfile } from "@/lib/goals";
import { formatKcal, scaleMacros, type Macros } from "@/lib/nutrition";
import { matchesSearch } from "@/lib/search";
import { useAppTheme } from "@/theme/theme";

type Product = { id: string; name: string; producer: string | null; kcal: number; protein: number; fat: number; carbs: number };
type Selected = { kind: "recipe"; recipe: RecipeListItem } | { kind: "product"; product: Product };

const OTHER_RECIPES = 30;
const PRODUCTS = 30;

/**
 * Add a recipe or product to one meal, as the desktop's AddItemDialog: this meal's recipes first,
 * "fits my remaining macros" on by default, then the amount with the day total after adding.
 */
export function AddItemSheet({
  slotId,
  mealLabel,
  dayTotals,
  onAdd,
  onClose,
}: {
  slotId: string;
  mealLabel: string;
  /** What is already planned for the day. */
  dayTotals: Macros;
  onAdd: (item: NewItem, name: string) => void;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const { data: recipes = [] } = useMyRecipes();
  const { data: products = [] } = useMyProducts();
  const { data: profile } = useProfile();
  const todayDate = today();
  const { data: usage } = useRecipeUsage(todayDate);
  const goals = profile ? goalsFromProfile(profile) : null;
  const remaining = goals ? remainingForDay(dayTotals, goals) : null;

  const [query, setQuery] = useState("");
  const [fitFirst, setFitFirst] = useState(true);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [value, setValue] = useState(1);

  const fitOn = fitFirst && remaining !== null;
  const order = <T,>(list: T[], macrosOf: (x: T) => Macros) => (fitOn ? sortByFit(list, macrosOf, remaining!) : list);
  const found = recipes.filter((r) => matchesSearch(r.name, query));
  const lists = {
    slot: order(found.filter((r) => r.slotIds.includes(slotId)), (r) => r.macros),
    other: order(found.filter((r) => !r.slotIds.includes(slotId)), (r) => r.macros).slice(0, OTHER_RECIPES),
    // Products only once something is typed: the list would be long otherwise.
    products: query.trim()
      ? order(products.filter((p) => matchesSearch(`${p.name} ${p.producer ?? ""}`, query)), (p) => p).slice(0, PRODUCTS)
      : [],
  };

  const fitsDay = (m: Macros) => remaining !== null && fits(m, remaining);

  if (selected) {
    const unit: UnitMacros =
      selected.kind === "recipe"
        ? { kind: "recipe", perUnit: selected.recipe.macros }
        : { kind: "product", perUnit: scaleMacros(selected.product, 1 / 100) };
    const name = selected.kind === "recipe" ? selected.recipe.name : selected.product.name;
    const valid = amountValid(unit.kind, value);
    const after = dayTotals.kcal + (valid ? unit.perUnit.kcal * value : 0);
    return (
      <BottomSheet visible onClose={onClose}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginLeft: -8 }}>
          <IconButton icon="arrow-left" onPress={() => setSelected(null)} accessibilityLabel={t("plan.backToSearch")} />
          <Text variant="titleLarge" style={{ flex: 1 }} numberOfLines={2}>
            {name}
          </Text>
        </View>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {selected.kind === "recipe"
            ? `${t("plan.recipe")} · ${formatKcal(selected.recipe.macros.kcal)} kcal / ${t("plan.portion")}`
            : `${selected.product.producer ?? t("plan.product")} · ${formatKcal(selected.product.kcal)} kcal / 100 g`}
        </Text>
        <AmountEditor key={selected.kind} unit={unit} value={value} onChange={setValue} />
        {goals && (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("mobile.plan.dayAfter", { kcal: formatKcal(after), goal: formatKcal(goals.kcal) })}
          </Text>
        )}
        <Button
          mode="contained"
          disabled={!valid}
          onPress={() =>
            onAdd(
              selected.kind === "recipe" ? { recipeId: selected.recipe.id, portions: value } : { productId: selected.product.id, grams: value },
              name,
            )
          }
        >
          {t("plan.addTo", { meal: mealLabel })}
        </Button>
      </BottomSheet>
    );
  }

  const recipeRow = (r: RecipeListItem) => (
    <Row
      key={r.id}
      title={r.name}
      kcal={`${formatKcal(r.macros.kcal)} kcal`}
      fit={fitsDay(r.macros)}
      below={<UsageMark usage={usage?.get(r.id)} today={todayDate} />}
      onPress={() => {
        setSelected({ kind: "recipe", recipe: r });
        setValue(1);
      }}
    />
  );

  return (
    <BottomSheet visible title={t("plan.addTo", { meal: mealLabel })} onClose={onClose}>
      <Searchbar
        value={query}
        onChangeText={setQuery}
        placeholder={t("plan.searchPlaceholder")}
        style={{ backgroundColor: theme.colors.surfaceContainerHigh }}
      />
      {remaining && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text variant="labelLarge">{t("plan.fit.sortLabel")}</Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {remaining.kcal >= 0
                ? t("plan.fit.remaining", { kcal: formatKcal(remaining.kcal), protein: formatNumber(Math.max(0, remaining.protein), i18n.language, 0) })
                : t("plan.fit.over", { kcal: formatKcal(-remaining.kcal) })}
            </Text>
          </View>
          <Switch value={fitFirst} onValueChange={setFitFirst} accessibilityLabel={t("plan.fit.sortLabel")} />
        </View>
      )}
      {lists.slot.length > 0 && <Section title={t("plan.recipesFor", { meal: mealLabel })}>{lists.slot.map(recipeRow)}</Section>}
      {lists.other.length > 0 && <Section title={t("plan.otherRecipes")}>{lists.other.map(recipeRow)}</Section>}
      {lists.products.length > 0 && (
        <Section title={t("mobile.plan.products")}>
          {lists.products.map((p) => (
            <Row
              key={p.id}
              title={p.name}
              subtitle={p.producer}
              kcal={`${formatKcal(p.kcal)} / 100 g`}
              fit={fitsDay(p)}
              onPress={() => {
                setSelected({ kind: "product", product: p });
                setValue(100);
              }}
            />
          ))}
        </Section>
      )}
      {lists.slot.length + lists.other.length + lists.products.length === 0 && (
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginVertical: 12 }}>
          {t("mobile.recipePhoto.sheet.noResults")}
        </Text>
      )}
    </BottomSheet>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View>
      <Text variant="labelLarge" style={{ color: theme.colors.primary, marginTop: 4, marginBottom: 2 }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

/** "Pasuje" is an icon and a word, never only a colour. */
function Row({
  title,
  subtitle,
  kcal,
  fit,
  below,
  onPress,
}: {
  title: string;
  subtitle?: string | null;
  kcal: string;
  fit: boolean;
  below?: ReactNode;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, borderTopWidth: 1, borderColor: theme.colors.outlineVariant }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyLarge" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {subtitle}
          </Text>
        ) : null}
        {below}
      </View>
      {fit && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Icon source="check" size={14} color={theme.colors.statusOk} />
          <Text variant="labelSmall" style={{ color: theme.colors.statusOk }}>
            {t("plan.fit.fits")}
          </Text>
        </View>
      )}
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, fontVariant: ["tabular-nums"] }}>
        {kcal}
      </Text>
    </Pressable>
  );
}
