import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Text } from "react-native-paper";
import { daysBetween, usageMark, type RecipeUsage } from "@/features/recipes/usage";
import { formatDate, type ISODate } from "@/lib/dates";
import { useAppTheme } from "@/theme/theme";

/**
 * Green dot = in the plan within the next 7 days, grey dot = planned in the last 30 days
 * (as the desktop UsageDot), with the date written next to it, so colour is never the only cue.
 */
export function UsageMark({ usage, today }: { usage: RecipeUsage | undefined; today: ISODate }) {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const mark = usageMark(usage, today);
  if (mark === "none" || !usage) return null;

  // Hermes (Android) has no Intl.RelativeTimeFormat, so "jutro" / "12 dni temu" come from i18next plurals.
  const relative = (days: number) =>
    days === 0
      ? t("mobile.recipes.relative.today")
      : days === 1
        ? t("mobile.recipes.relative.tomorrow")
        : days === -1
          ? t("mobile.recipes.relative.yesterday")
          : days > 0
            ? t("mobile.recipes.relative.inDays", { count: days })
            : t("mobile.recipes.relative.daysAgo", { count: -days });
  const when = (date: ISODate) =>
    `${relative(daysBetween(today, date))} (${formatDate(date, i18n.language, { day: "numeric", month: "numeric" })})`;
  const last = usage.lastDate ? t("recipes.usage.last", { when: when(usage.lastDate) }) : null;
  const next = usage.nextDate ? t("recipes.usage.next", { when: when(usage.nextDate) }) : null;
  // "Planned" because of today (last = today) or a day within a week (next); "recent" = last.
  const text = mark === "planned" && usage.lastDate !== today ? next : last;

  return (
    <View
      style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
      accessible
      accessibilityLabel={[last, next].filter(Boolean).join(". ")}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: mark === "planned" ? theme.colors.primary : theme.colors.outline,
        }}
      />
      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
        {text}
      </Text>
    </View>
  );
}
