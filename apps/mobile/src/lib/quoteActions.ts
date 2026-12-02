import { ActionSheetIOS, Alert, Platform } from "react-native";
import { router } from "expo-router";

/**
 * Alıntıya dokununca açılan seçenekler: Düzenle / Sil / Vazgeç.
 * iOS'ta yerel eylem sayfası, Android'de üç butonlu uyarı. Uzun basmayı bilmek
 * gerekmesin diye normal dokunuşla açılır.
 */
export function openQuoteActions({
  bookId,
  quoteId,
  labels,
  onDelete,
}: {
  bookId: string;
  quoteId: string;
  labels: { edit: string; delete: string; cancel: string; title?: string };
  onDelete: () => void;
}) {
  const edit = () => router.push({ pathname: "/add-quote", params: { bookId, quoteId } });

  if (Platform.OS === "ios") {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: labels.title,
        options: [labels.edit, labels.delete, labels.cancel],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 2,
      },
      (index) => {
        if (index === 0) edit();
        else if (index === 1) onDelete();
      }
    );
    return;
  }

  Alert.alert(labels.title ?? "", undefined, [
    { text: labels.cancel, style: "cancel" },
    { text: labels.delete, style: "destructive", onPress: onDelete },
    { text: labels.edit, onPress: edit },
  ]);
}
