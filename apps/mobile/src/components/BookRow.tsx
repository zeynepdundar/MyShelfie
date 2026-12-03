import type { Book } from "@shelfie/types";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import { BookCover } from "@/components/BookCover";
import { Glass } from "@/components/Glass";
import { StatusBadge } from "@/components/StatusBadge";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { getBookStatus } from "@/lib/bookStatus";
import { openFinishSheet, openStatusMenu, startReadingPatch } from "@/lib/statusActions";
import { useBooks } from "@/providers/BooksProvider";
import { colors, fonts, radius } from "@/theme";

export const BookRow = memo(function BookRow({ book }: { book: Book }) {
  const { t } = useI18n();
  const { updateBook } = useBooks();
  const quoteCount = book.quotes?.length ?? 0;
  const status = getBookStatus(book);
  const patch = (changes: Parameters<typeof updateBook>[1]) => void updateBook(book.id, changes).catch(() => undefined);

  /* Sola kaydırınca bir sonraki adım: okunuyorsa "Bitirdim", istek listesindeyse
     "Okumaya başla". Okunmuş kitapta kaydırma yok. */
  const nextStep =
    status === "inProgress"
      ? { label: t("statusMenu.finish"), icon: "checkmark-done" as const, run: () => openFinishSheet(book.id) }
      : status === "wantToRead"
        ? { label: t("statusMenu.start"), icon: "play" as const, run: () => patch(startReadingPatch()) }
        : null;

  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t("statusMenu.hint")}
      onPress={() => router.push({ pathname: "/book/[id]", params: { id: book.id } })}
      // Basılı tutunca durum menüsü (iOS Mail/Hatırlatıcılar alışkanlığı)
      onLongPress={() => openStatusMenu(book, t, patch)}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Glass style={styles.card} padded={false}>
        <BookCover uri={book.coverUrl} title={book.title} width={58} />
        <View style={styles.body}>
          <Txt variant="heading" numberOfLines={2}>
            {book.title}
          </Txt>
          <Txt variant="caption" numberOfLines={1}>
            {book.author}
          </Txt>
          <View style={styles.meta}>
            <StatusBadge status={getBookStatus(book)} />
            {book.pages ? <Txt variant="caption">{t("common.pagesShort", { count: book.pages })}</Txt> : null}
            {quoteCount > 0 ? (
              <View style={styles.inline}>
                <Ionicons name="chatbubble-ellipses-outline" size={13} color={colors.textMuted} />
                <Txt variant="caption">{quoteCount}</Txt>
              </View>
            ) : null}
          </View>
        </View>
        {book.isFavorite ? (
          <Ionicons name="heart" size={18} color={colors.accentInk} style={styles.heart} />
        ) : null}
      </Glass>
    </Pressable>
  );

  if (!nextStep) return row;

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={48}
      overshootRight={false}
      renderRightActions={(_progress, _translation, methods) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            methods.close();
            nextStep.run();
          }}
          style={styles.swipeAction}
        >
          <Ionicons name={nextStep.icon} size={22} color={colors.textOnDark} />
          <Txt style={styles.swipeLabel}>{nextStep.label}</Txt>
        </Pressable>
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );
});

const styles = StyleSheet.create({
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  card: { flexDirection: "row", gap: 14, padding: 12, alignItems: "center" },
  body: { flex: 1, gap: 4 },
  meta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 4 },
  inline: { flexDirection: "row", alignItems: "center", gap: 4 },
  heart: { alignSelf: "flex-start" },
  swipeAction: {
    width: 104,
    marginLeft: 10,
    borderRadius: radius.lg,
    backgroundColor: colors.burgundy,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  swipeLabel: { fontFamily: fonts.sansSemiBold, fontSize: 12, color: colors.textOnDark, textAlign: "center" },
});
