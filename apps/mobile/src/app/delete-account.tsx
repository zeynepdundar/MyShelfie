import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/Button";
import { ExportBeforeDelete } from "@/components/ExportBeforeDelete";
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
    // İçeriği kadar yüksek alt sayfa (bkz. _layout › sheet)
    <View style={styles.content}>
        <ModalHeader title={t("account.deleteTitle")} subtitle={user?.email ?? undefined} />
        <Txt>{t("account.deletePasswordIntro")}</Txt>
        <ExportBeforeDelete />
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
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 28, gap: 16 },
  error: { color: colors.danger },
});
