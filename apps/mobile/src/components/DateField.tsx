import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { formatDate } from "@/lib/format";
import { colors, fonts, radius } from "@/theme";

/* ============================================================================
   Tarih alanı: "YYYY-MM-DD" okur ve yazar (yerel takvim günü).
   iOS: dokununca alanın altında sistemin takvimi açılır (inline). Kompakt
   seçicinin açılır balonu alt sayfa (formSheet) içinde dokunuş almıyordu.
   Android: dokununca sistemin tarih penceresi açılır.
   Gelecek tarih seçilemez; min/max ile başlangıç ≤ bitiş sağlanır.
   ========================================================================== */

const pad = (n: number) => String(n).padStart(2, "0");
const toKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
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

export function DateField({
  label,
  value,
  onChange,
  placeholder,
  minimumDate,
  maximumDate,
  disabled,
}: DateFieldProps) {
  const { t, locale } = useI18n();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const today = new Date();
  const max = maximumDate ? fromKey(maximumDate) : today;
  const min = minimumDate ? fromKey(minimumDate) : undefined;
  const current = value ? fromKey(value) : max;

  const handle = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === "set" && date) onChange(toKey(date));
  };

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
      setCalendarOpen((open) => !open);
    }
  };

  return (
    <View>
      <View style={styles.row}>
        <Txt variant="label">{label}</Txt>
        <Pressable
          onPress={open}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? formatDate(value, locale) : (placeholder ?? t("dates.add"))}`}
          style={({ pressed }) => [styles.value, pressed && styles.pressed]}
          hitSlop={6}
        >
          <Txt
            style={[
              styles.valueText,
              !value && styles.placeholder,
              calendarOpen && styles.valueActive,
            ]}
          >
            {value
              ? formatDate(value, locale)
              : (placeholder ?? t("dates.add"))}
          </Txt>
        </Pressable>
      </View>
      {Platform.OS === "ios" && calendarOpen && (
        <DateTimePicker
          value={current}
          mode="date"
          display="inline"
          maximumDate={max}
          minimumDate={min}
          locale={locale === "tr" ? "tr-TR" : "en-US"}
          accentColor={colors.burgundy}
          themeVariant="light"
          onChange={(event, date) => {
            handle(event, date);
            // Gün seçilince takvim kapanır (ay değiştirmek "set" göndermez)
            if (event.type === "set") setCalendarOpen(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 44,
  },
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
  valueActive: { color: colors.accentInk },
});
