import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button, HelperText, List, Text, TextInput } from "react-native-paper";
import { BottomSheet } from "@/components/BottomSheet";
import { PortionStepper, PORTION_STEP } from "@/features/cooking/CookingView";
import type { Amount } from "@/features/plan/api";
import type { PlanItem } from "@/features/plan/model";
import { formatGramsLabel, formatNumber, parseDecimal } from "@/lib/format";
import { formatKcal, scaleMacros, type Macros } from "@/lib/nutrition";
import { useAppTheme } from "@/theme/theme";

// Same limits as the desktop plan (AddItemDialog).
export const MAX_GRAMS = 5000;
export const MAX_PORTIONS = 20;

/** Macros for one unit: per portion for a recipe, per 1 g for a product. */
export type UnitMacros = { kind: "recipe" | "product"; perUnit: Macros };

/** The portions stepper (recipe) or a grams field (product), with the macros for that amount. */
export function AmountEditor({
  unit,
  value,
  onChange,
}: {
  unit: UnitMacros;
  /** Portions or grams; NaN while the grams field is not a number. */
  value: number;
  onChange: (value: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const lang = i18n.language;
  const [text, setText] = useState(() => (Number.isFinite(value) ? formatNumber(value, lang, 1).replace(/\s/g, "") : ""));
  const valid = amountValid(unit.kind, value);
  const m = scaleMacros(unit.perUnit, valid ? value : 0);
  const g = (v: number) => formatGramsLabel(v, lang);

  return (
    <View style={{ gap: 8 }}>
      {unit.kind === "recipe" ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text variant="titleSmall" style={{ flex: 1 }}>
            {t("plan.portions")}
          </Text>
          <PortionStepper value={value} onChange={onChange} step={PORTION_STEP} min={PORTION_STEP} max={MAX_PORTIONS} />
        </View>
      ) : (
        <>
          <TextInput
            mode="outlined"
            label={t("plan.grams")}
            value={text}
            onChangeText={(v) => {
              setText(v);
              onChange(parseDecimal(v));
            }}
            keyboardType="decimal-pad"
            selectTextOnFocus
            right={<TextInput.Affix text="g" />}
            error={text.trim() !== "" && !valid}
          />
          {text.trim() !== "" && !valid && (
            <HelperText type="error" style={{ marginTop: -6 }}>
              {t("mobile.plan.gramsInvalid", { max: MAX_GRAMS })}
            </HelperText>
          )}
        </>
      )}
      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {formatKcal(m.kcal)} kcal · {t("macros.proteinShort")} {g(m.protein)} · {t("macros.fatShort")} {g(m.fat)} ·{" "}
        {t("macros.carbsShort")} {g(m.carbs)}
      </Text>
    </View>
  );
}

export function amountValid(kind: UnitMacros["kind"], value: number): boolean {
  return kind === "recipe" ? value > 0 && value <= MAX_PORTIONS : value > 0 && value <= MAX_GRAMS;
}

export const toAmount = (kind: UnitMacros["kind"], value: number): Amount =>
  kind === "recipe" ? { portions: value } : { grams: value };

/** A planned item's own unit macros, from its totals. */
export function itemUnit(item: PlanItem): UnitMacros {
  return item.kind === "recipe"
    ? { kind: "recipe", perUnit: scaleMacros(item.macros, 1 / item.portions) }
    : { kind: "product", perUnit: scaleMacros(item.macros, 1 / item.grams) };
}

/**
 * One planned item: change its amount, open it for cooking, or delete it.
 * The parent gives it key={item id}, so the amount starts from that item.
 */
export function ItemSheet({
  item,
  mealLabel,
  onSave,
  onCook,
  onDelete,
  onClose,
}: {
  item: PlanItem | null;
  mealLabel: string;
  onSave: (amount: Amount) => void;
  onCook: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const [value, setValue] = useState(() => (item ? (item.kind === "recipe" ? item.portions : item.grams) : 1));
  if (!item) return null;

  const unit = itemUnit(item);
  const original = item.kind === "recipe" ? item.portions : item.grams;
  const perUnit =
    unit.kind === "recipe"
      ? `${formatKcal(unit.perUnit.kcal)} kcal / ${t("plan.portion")}`
      : `${formatKcal(unit.perUnit.kcal * 100)} kcal / 100 g`;

  return (
    <BottomSheet visible title={item.name} onClose={onClose}>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
        {[mealLabel, item.kind === "recipe" ? t("plan.recipe") : (item.producer ?? t("plan.product")), perUnit].join(" · ")}
      </Text>
      <AmountEditor unit={unit} value={value} onChange={setValue} />
      <Button
        mode="contained"
        disabled={!amountValid(unit.kind, value) || value === original}
        onPress={() => onSave(toAmount(unit.kind, value))}
      >
        {t("common.save")}
      </Button>
      {item.kind === "recipe" && (
        <List.Item
          title={t("mobile.recipes.cook")}
          left={(props) => <List.Icon {...props} icon="chef-hat" />}
          onPress={onCook}
          style={{ paddingHorizontal: 0 }}
        />
      )}
      <List.Item
        title={t("mobile.plan.removeItem")}
        titleStyle={{ color: theme.colors.error }}
        left={(props) => <List.Icon {...props} icon="delete-outline" color={theme.colors.error} />}
        onPress={onDelete}
        style={{ paddingHorizontal: 0 }}
      />
    </BottomSheet>
  );
}
