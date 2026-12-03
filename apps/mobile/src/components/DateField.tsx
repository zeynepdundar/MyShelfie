import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { colors, fonts, radius } from "@/theme";

/* ============================================================================
   Tarih alanı: "YYYY-MM-DD" okur ve yazar (yerel takvim günü).
   iOS: sistemin kompakt tarih seçicisi (dokununca takvim açılır).
   Android: dokununca sistemin tarih penceresi açılır.
   Gelecek tarih seçilemez; min/max ile başlangıç ≤ bitiş sağlanır.
   ========================================================================== */

const pad = (n: number) => String(n).padStart(2, "0");
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Öğlen: saat dilimi kayması günü değiştirmesin. */
const fromKey = (key: string) => new Date(`${key.slice(0, 10)}T12:00:00`);

interface DateFieldProps {
  label: string;
  /** "YYYY-MM-DD" ya da boş. */
  value?: string | null;
  onChange: (next: string) => void;
  /** Boşken gösterilen metin (ör. "Ekle"). */
  placeholder?: string;
  minimumDate?: string | null;
  maximumDate?: string | null;
  disabled?: boolean;
}

export function DateField({ label, value, onChange, placeholder, minimumDate, maximumDate, disabled }: DateFieldProps) {
  const { t, locale } = useI18n();
  const today = new Date();
  const max = maximumDate ? fromKey(maximumDate) : today;
  const min = minimumDate ? fromKey(minimumDate) : undefined;
  const current = value ? fromKey(value) : max;

  const handle = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === "set" && date) onChange(toKey(date));
  };

  // iOS: değer varsa sistemin kompakt seçicisi; boşsa önce "Ekle" düğmesi
  if (Platform.OS === "ios" && value) {
    return (
      <View style={styles.row}>
        <Txt variant="label">{label}</Txt>
        <DateTimePicker
          value={current}
          mode="date"
          display="compact"
          maximumDate={max}
          minimumDate={min}
          disabled={disabled}
          locale={locale === "tr" ? "tr-TR" : "en-US"}
          accentColor={colors.burgundy}
          onChange={handle}
        />
      </View>
    );
  }

  const open = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: current,
        mode: "date",
        maximumDate: max,
        minimumDate: min,
        onChange: handle,
      });
    } else {
      // iOS'ta boş alan: bugünü (ya da izin verilen en geç günü) yaz, sonra kompakt seçici görünür
      onChange(toKey(max));
    }
  };

  return (
    <View style={styles.row}>
      <Txt variant="label">{label}</Txt>
      <Pressable
        onPress={open}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatDate(value, locale) : placeholder ?? t("dates.add")}`}
        style={({ pressed }) => [styles.value, pressed && styles.pressed]}
        hitSlop={6}
      >
        <Txt style={[styles.valueText, !value && styles.placeholder]}>
          {value ? formatDate(value, locale) : placeholder ?? t("dates.add")}
        </Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  value: {
    backgroundColor: colors.control,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: "center",
  },
  pressed: { backgroundColor: colors.controlPressed },
  valueText: { fontFamily: fonts.sansMedium, fontSize: 15, color: colors.text },
  placeholder: { color: colors.accentInk },
});
