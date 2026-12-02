import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { Button, Text, TouchableRipple } from "react-native-paper";
import type { PlanItem, PlanMeal } from "@/features/plan/model";
import { formatGramsLabel, formatNumber } from "@/lib/format";
import { formatKcal } from "@/lib/nutrition";
import { useAppTheme } from "@/theme/theme";

/**
 * One meal slot of the day. Reading: items in one line, the whole card opens the cooking view.
 * Edit mode: each item opens its sheet (amount, delete) and "Dodaj" adds to the meal.
 * Empty slots are dashed.
 */
export function MealCard({
  label,
  meal,
  editMode,
  onOpen,
  onItemPress,
  onAdd,
}: {
  label: string;
  meal: PlanMeal | undefined;
  editMode: boolean;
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
  const itemText = (item: PlanItem) =>
    item.kind === "recipe" ? `${item.name} · ${amount(item)}` : `${item.name} ${amount(item)}`;

  const add = (
    <Button
      compact
      mode="text"
      icon="plus"
      onPress={onAdd}
      style={{ alignSelf: "flex-start", marginLeft: -8 }}
      accessibilityLabel={t("plan.addTo", { meal: label })}
    >
      {t("common.add")}
    </Button>
  );

  if (!filled) {
    return (
      <View
        style={{
          borderRadius: 16,
          borderWidth: 1,
          borderStyle: "dashed",
          borderColor: theme.colors.outlineVariant,
          padding: 12,
          paddingBottom: editMode ? 4 : 12,
        }}
      >
        <Text variant="titleSmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {label}
        </Text>
        {editMode ? (
          add
        ) : (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("home.nothingPlanned")}
          </Text>
        )}
      </View>
    );
  }

  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Text variant="titleSmall" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {formatKcal(meal.macros.kcal)} kcal
      </Text>
      {!editMode && <MaterialCommunityIcons name="chevron-right" size={18} color={theme.colors.onSurfaceVariant} />}
    </View>
  );

  if (!editMode) {
    return (
      <TouchableRipple
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityHint={t("mobile.plan.openCooking")}
        borderless
        style={{ borderRadius: 16, backgroundColor: theme.colors.surfaceContainerLow }}
      >
        <View style={{ padding: 12, gap: 2 }}>
          {header}
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={2}>
            {meal.items.map(itemText).join(", ")}
          </Text>
        </View>
      </TouchableRipple>
    );
  }

  return (
    <View style={{ borderRadius: 16, backgroundColor: theme.colors.surfaceContainerLow, padding: 12, paddingBottom: 4, gap: 6 }}>
      {header}
      <View>
        {meal.items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => onItemPress(item)}
            accessibilityRole="button"
            style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, borderTopWidth: 1, borderColor: theme.colors.outlineVariant }}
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
