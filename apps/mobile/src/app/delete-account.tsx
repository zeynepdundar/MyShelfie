import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";

import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { ModalHeader } from "@/components/ModalHeader";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { authErrorKey, useAuth } from "@/providers/AuthProvider";
import { colors } from "@/theme";

/**
 * E-postalı hesabı silme: önce şifreyle yeniden doğrulanır, sonra sunucu
 * verisi ve Firebase hesabı silinir. Oturum kapanınca korumalı rotalar
 * karşılama ekranına döner.
 */
export default function DeleteAccount() {
  const { t } = useI18n();
  const { user, deleteAccount } = useAuth();
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount(password);
    } catch (err) {
      setError(t(authErrorKey(err)));
      setDeleting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ModalHeader title={t("account.deleteTitle")} subtitle={user?.email ?? undefined} />
        <Txt>{t("account.deletePasswordIntro")}</Txt>
        <Field
          label={t("account.deletePasswordLabel")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => password && void submit()}
        />
        {error ? <Txt style={styles.error}>{error}</Txt> : null}
        <Button
          title={t("account.deleteConfirm")}
          variant="danger"
          onPress={() => void submit()}
          loading={deleting}
          disabled={!password}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 16 },
  error: { color: colors.danger },
});
