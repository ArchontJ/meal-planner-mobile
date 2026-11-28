import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button, HelperText, List, Text, TextInput } from "react-native-paper";
import { BottomSheet } from "@/components/BottomSheet";
import { SelectChip } from "@/components/SelectChip";
import { formatAmount } from "@/features/shopping/aggregate";
import { productCategoriesOptions, useCategoryInfo } from "@/features/shopping/api";
import type { ListRow } from "@/features/shopping/rows";
import { newManualId, type ManualItem } from "@/features/shopping/store";
import { useAuth } from "@/lib/auth";
import { formatNumber, parseDecimal } from "@/lib/format";
import { useAppTheme } from "@/theme/theme";

const MAX_GRAMS = 100_000;

/**
 * Grams to buy for a plan item; the plan's amount stays visible here (not on the list).
 * The parent gives it key={row id}, so the field starts from that row's amount.
 */
export function AmountSheet({
  row,
  onSave,
  onClose,
}: {
  row: ListRow | null;
  onSave: (grams: number | null) => void;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useAppTheme();
  const [text, setText] = useState(() => (row?.grams != null ? formatNumber(Math.ceil(row.grams), i18n.language, 0).replace(/\s/g, "") : ""));
  const grams = parseDecimal(text);
  const valid = grams > 0 && grams <= MAX_GRAMS;

  return (
    <BottomSheet visible={row !== null} title={row?.name} onClose={onClose}>
      {row?.planGrams != null && (
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {t("mobile.shopping.fromPlan", { amount: formatAmount(row.planGrams, i18n.language) })}
        </Text>
      )}
      <TextInput
        mode="outlined"
        label={t("mobile.shopping.toBuy")}
        value={text}
        onChangeText={setText}
        keyboardType="decimal-pad"
        autoFocus
        selectTextOnFocus
        right={<TextInput.Affix text="g" />}
        error={text.trim() !== "" && !valid}
        onSubmitEditing={() => valid && onSave(grams)}
      />
      {text.trim() !== "" && !valid && <HelperText type="error">{t("mobile.shopping.amountInvalid")}</HelperText>}
      {row?.edited && (
        <List.Item
          title={t("mobile.shopping.restore")}
          left={(props) => <List.Icon {...props} icon="undo-variant" />}
          onPress={() => onSave(null)}
          style={{ paddingHorizontal: 0 }}
        />
      )}
      <Button mode="contained" disabled={!valid} onPress={() => onSave(grams)}>
        {t("common.save")}
      </Button>
    </BottomSheet>
  );
}

/**
 * A typed-in line: name, optional free-text amount, a category from the app (starts on "Inne").
 * The parent gives it key={item id or "new"}.
 */
export function ManualItemSheet({
  visible,
  item,
  onSave,
  onDelete,
  onClose,
}: {
  visible: boolean;
  /** null = a new line. */
  item: ManualItem | null;
  onSave: (item: ManualItem) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const userId = useAuth((s) => s.session?.user.id);
  const categoryInfo = useCategoryInfo();
  const categories = [...categoryInfo.values()].sort((a, b) => a.order - b.order);
  const { data: rawCategories = [] } = useQuery(productCategoriesOptions(userId));
  const otherId = rawCategories.find((c) => c.key === "other")?.id ?? null;

  const [name, setName] = useState(item?.name ?? "");
  const [amount, setAmount] = useState(item?.amount ?? "");
  const [picked, setPicked] = useState<string | null>(item?.categoryId ?? null);
  const categoryId = picked ?? otherId;
  const valid = name.trim().length > 0 && categoryId !== null;

  const save = () => {
    if (!valid) return;
    onSave({
      id: item?.id ?? newManualId(),
      name: name.trim().slice(0, 200),
      amount: amount.trim().slice(0, 40) || null,
      categoryId: categoryId!,
      categoryName: categoryInfo.get(categoryId!)?.name ?? "",
      bought: item?.bought ?? false,
    });
  };

  return (
    <BottomSheet visible={visible} title={item ? item.name : t("mobile.shopping.newItem")} onClose={onClose}>
      <TextInput mode="outlined" label={t("mobile.shopping.itemName")} value={name} onChangeText={setName} autoFocus={!item} />
      <TextInput
        mode="outlined"
        label={t("mobile.shopping.itemAmount")}
        placeholder={t("mobile.shopping.itemAmountPlaceholder")}
        value={amount}
        onChangeText={setAmount}
        onSubmitEditing={save}
      />
      <Text variant="titleSmall">{t("products.category")}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {categories.map((c) => (
          <SelectChip key={c.id} selected={categoryId === c.id} onPress={() => setPicked(c.id)}>
            {c.name}
          </SelectChip>
        ))}
      </View>
      <Button mode="contained" disabled={!valid} onPress={save}>
        {item ? t("common.save") : t("common.add")}
      </Button>
      {item && (
        <Button icon="delete-outline" textColor={theme.colors.error} onPress={onDelete}>
          {t("mobile.shopping.deleteItem")}
        </Button>
      )}
    </BottomSheet>
  );
}
