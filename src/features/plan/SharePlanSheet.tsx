import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Share, View } from "react-native";
import { ActivityIndicator, Button, Text } from "react-native-paper";
import { BottomSheet } from "@/components/BottomSheet";
import { SelectChip } from "@/components/SelectChip";
import { useMealsRange, useMealSlots } from "@/features/plan/api";
import { planAsText } from "@/features/plan/shareText";
import { addDays, formatDate, startOfWeek, type ISODate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { mealSlotLabel } from "@/lib/labels";
import { useAppTheme } from "@/theme/theme";

type Period = "day" | "week" | "nextWeek";

/** The plan as plain text (shared planAsText, same wording as the desktop), sent through Android's share sheet. */
export function SharePlanSheet({ visible, date, onClose }: { visible: boolean; date: ISODate; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const lang = i18n.language;
  const [period, setPeriod] = useState<Period>("week");

  const monday = startOfWeek(date);
  const [from, to] =
    period === "day" ? [date, date] : period === "week" ? [monday, addDays(monday, 6)] : [addDays(monday, 7), addDays(monday, 13)];
  const meals = useMealsRange(from, to);
  const { data: slots = [] } = useMealSlots();

  const text = useMemo(() => {
    if (!meals.data) return "";
    const days: ISODate[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
    const short = (d: ISODate) => formatDate(d, lang, { day: "numeric", month: "short" });
    const number = (n: number) => formatNumber(n, lang, 1);
    return planAsText(
      days,
      meals.data,
      slots.map((s) => ({ id: s.id, label: mealSlotLabel(s, t) })),
      {
        title: t("plan.share.heading", { range: from === to ? short(from) : `${short(from)} – ${short(to)}` }),
        dayHeading: (d) => formatDate(d, lang, { weekday: "long", day: "numeric", month: "numeric" }),
        item: (item) =>
          item.kind === "product"
            ? `${item.name} ${number(item.grams)} g`
            : `${item.name} (${t("plan.portionsCount", { count: item.portions, value: number(item.portions) })})`,
        nothingPlanned: t("home.nothingPlanned"),
      },
    );
  }, [meals.data, slots, from, to, lang, t]);

  const periods: [Period, string][] = [
    ["day", t("mobile.plan.shareDay")],
    ["week", t("shopping.thisWeek")],
    ["nextWeek", t("shopping.nextWeek")],
  ];

  return (
    <BottomSheet visible={visible} title={t("plan.share.title")} onClose={onClose}>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
        {t("plan.share.description")}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {periods.map(([key, label]) => (
          <SelectChip key={key} selected={period === key} onPress={() => setPeriod(key)}>
            {label}
          </SelectChip>
        ))}
      </View>
      <View style={{ backgroundColor: theme.colors.surfaceContainerHigh, borderRadius: 12, padding: 10, minHeight: 80 }}>
        {meals.isLoading ? (
          <ActivityIndicator />
        ) : (
          <Text variant="bodySmall" style={{ fontFamily: "monospace" }} numberOfLines={14} accessibilityLabel={t("plan.share.preview")}>
            {text}
          </Text>
        )}
      </View>
      <Button
        mode="contained"
        icon="share-variant-outline"
        disabled={!text}
        onPress={() => {
          void Share.share({ message: text });
          onClose();
        }}
      >
        {t("plan.share.button")}
      </Button>
    </BottomSheet>
  );
}
