import { ActionSheetIOS, Alert, Platform } from "react-native";
import { router } from "expo-router";
import type { Book } from "@shelfie/types";

import type { MessageKey } from "@/i18n";
import { getBookStatus, today } from "@/lib/bookStatus";
import type { BookPatch } from "@/lib/books";

/* ============================================================================
   Durum değiştirme: kitap genelde ileri gider (istek → okunuyor → okundu).
   İleri adımlar tek dokunuşla (Okumaya başla / Bitirdim); geri dönüşler bu
   menüde durur ve tarih sildikleri için onay ister. "Okundu"ya geçiş her
   zaman Bitirdim penceresinden yapılır: tarih ve puan orada sorulur.
   ========================================================================== */

type T = (key: MessageKey, params?: Record<string, string | number>) => string;

export const startReadingPatch = (): BookPatch => ({
  wantToRead: false,
  isCompleted: false,
  startDate: today(),
  endDate: null,
  dateRead: null,
});

export function openFinishSheet(bookId: string) {
  router.push({ pathname: "/finish-book", params: { id: bookId } });
}

export function openStatusMenu(book: Book, t: T, patch: (changes: BookPatch) => void) {
  const status = getBookStatus(book);

  const confirm = (message: string, changes: BookPatch) =>
    Alert.alert(message, undefined, [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("statusMenu.confirm"), style: "destructive", onPress: () => patch(changes) },
    ]);

  const toReading = () =>
    status === "completed"
      ? confirm(t("statusMenu.clearsFinish"), { isCompleted: false, wantToRead: false, endDate: null, dateRead: null, rating: null })
      : patch(startReadingPatch());

  const toWant = () =>
    confirm(t("statusMenu.clearsDates"), {
      isCompleted: false,
      wantToRead: true,
      startDate: null,
      endDate: null,
      dateRead: null,
      rating: null,
    });

  const options: { label: string; run: () => void; destructive?: boolean }[] = [];
  if (status !== "inProgress") options.push({ label: t("statusMenu.toReading"), run: toReading });
  if (status !== "completed") options.push({ label: t("statusMenu.toRead"), run: () => openFinishSheet(book.id) });
  if (status !== "wantToRead") options.push({ label: t("statusMenu.toWant"), run: toWant, destructive: true });

  if (Platform.OS === "ios") {
    const labels = [...options.map((o) => o.label), t("common.cancel")];
    const destructive = options.findIndex((o) => o.destructive);
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: t("statusMenu.title"),
        options: labels,
        cancelButtonIndex: labels.length - 1,
        destructiveButtonIndex: destructive >= 0 ? destructive : undefined,
      },
      (index) => options[index]?.run()
    );
    return;
  }

  Alert.alert(t("statusMenu.title"), undefined, [
    ...options.map((o) => ({ text: o.label, onPress: o.run })),
    { text: t("common.cancel"), style: "cancel" as const },
  ]);
}
