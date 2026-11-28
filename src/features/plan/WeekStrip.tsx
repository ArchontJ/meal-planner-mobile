import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { Text } from "react-native-paper";
import { STATUS_ICON, statusColor } from "@/features/plan/StatusBadge";
import type { WeekDay } from "@/features/plan/week";
import { formatDate, today, weekDays, type ISODate } from "@/lib/dates";
import { formatKcal } from "@/lib/nutrition";
import { useAppTheme } from "@/theme/theme";

/**
 * Monday–Sunday of the selected day's week; the selected day is filled, today is bold.
 * With `days` (weekSummary), each day also shows its kcal and the kcal status as an icon;
 * the word is in the accessibility label and in the day card below.
 */
export function WeekStrip({
  selected,
  onSelect,
  days,
}: {
  selected: ISODate;
  onSelect: (d: ISODate) => void;
  days?: WeekDay[];
}) {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const todayDate = today();

  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {weekDays(selected).map((d) => {
        const active = d === selected;
        const color = active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant;
        const info = days?.find((w) => w.date === d);
        const kcal = info?.planned ? info.day.kcal : null;
        const label = formatDate(d, i18n.language, { weekday: "long", day: "numeric", month: "long" });
        return (
          <Pressable
            key={d}
            onPress={() => onSelect(d)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={kcal ? `${label}, ${formatKcal(kcal.value)} kcal, ${t(`home.kcalStatus.${kcal.status}`)}` : label}
            style={{
              flex: 1,
              alignItems: "center",
              paddingVertical: 6,
              borderRadius: 14,
              backgroundColor: active ? theme.colors.primary : "transparent",
            }}
          >
            <Text variant="labelSmall" style={{ color }}>
              {formatDate(d, i18n.language, { weekday: "short" }).replace(".", "")}
            </Text>
            <Text
              variant="titleSmall"
              style={{ color: active ? color : theme.colors.onSurface, fontWeight: d === todayDate ? "700" : "400" }}
            >
              {formatDate(d, i18n.language, { day: "numeric" })}
            </Text>
            {days && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 1, minHeight: 14 }}>
                {kcal && (
                  <MaterialCommunityIcons
                    name={STATUS_ICON[kcal.status]}
                    size={10}
                    color={active ? color : statusColor(kcal.status, theme)}
                  />
                )}
                <Text variant="labelSmall" style={{ color, fontSize: 10, fontVariant: ["tabular-nums"] }}>
                  {kcal ? formatKcal(kcal.value) : "–"}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
