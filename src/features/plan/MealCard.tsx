import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { Button, Text, TouchableRipple } from "react-native-paper";
import type { PlanItem, PlanMeal } from "@/features/plan/model";
import { formatGramsLabel, formatNumber } from "@/lib/format";
import { formatKcal } from "@/lib/nutrition";
import { useAppTheme } from "@/theme/theme";

/**
 * One meal slot of the day. The header opens the cooking view; each item opens its sheet
 * (amount, delete); "Dodaj" adds to the meal. Empty slots are dashed. Editing is off offline.
 */
export function MealCard({
  label,
  meal,
  editable,
  onOpen,
  onItemPress,
  onAdd,
}: {
  label: string;
  meal: PlanMeal | undefined;
  editable: boolean;
  onOpen: () => void;
  onItemPress: (item: PlanItem) => void;
  onAdd: () => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const filled = meal && meal.items.length > 0;

  const amount = (item: PlanItem) =>
    item.kind === "recipe"
      ? t("plan.portionsCount", { count: item.portions, value: formatNumber(item.portions, i18n.language, 2) })
      : formatGramsLabel(item.grams, i18n.language);

  const add = (
    <Button
      compact
      mode="text"
      icon="plus"
      onPress={onAdd}
      disabled={!editable}
      style={{ alignSelf: "flex-start", marginLeft: -8 }}
      accessibilityLabel={t("plan.addTo", { meal: label })}
    >
      {t("common.add")}
    </Button>
  );

  if (!filled) {
    return (
      <View
        style={{ borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: theme.colors.outlineVariant, padding: 12, paddingBottom: 4 }}
      >
        <Text variant="titleSmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {label}
        </Text>
        {add}
      </View>
    );
  }

  return (
    // No overflow: "hidden" here: on Android it left the card's content undrawn; the ripple has its own corners.
    <View style={{ borderRadius: 16, backgroundColor: theme.colors.surfaceContainerLow }}>
      <TouchableRipple
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityHint={t("mobile.plan.openCooking")}
        style={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 6 }}>
          <Text variant="titleSmall" style={{ flex: 1 }}>
            {label}
          </Text>
          <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {formatKcal(meal.macros.kcal)} kcal
          </Text>
          <MaterialCommunityIcons name="chevron-right" size={18} color={theme.colors.onSurfaceVariant} />
        </View>
      </TouchableRipple>
      <View style={{ paddingHorizontal: 12, paddingBottom: 4 }}>
        {meal.items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => onItemPress(item)}
            disabled={!editable}
            accessibilityRole="button"
            style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40, borderTopWidth: 1, borderColor: theme.colors.outlineVariant }}
          >
            <Text variant="bodyMedium" style={{ flex: 1 }} numberOfLines={2}>
              {item.name}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, fontVariant: ["tabular-nums"] }}>
              {amount(item)}
            </Text>
          </Pressable>
        ))}
        {add}
      </View>
    </View>
  );
}
