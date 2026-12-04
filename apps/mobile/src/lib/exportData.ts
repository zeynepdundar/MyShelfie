import type { Book } from "@shelfie/types";
import { booksToCsv, CSV_BOM, exportFileName, quotesToCsv } from "@shelfie/types/exportCsv";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/**
 * Kitapları ya da alıntıları CSV olarak üretir ve telefonun paylaşım menüsünü
 * açar (Dosyalar'a kaydet, e-posta, AirDrop…). Dosya önbellekte oluşturulur;
 * sunucuya bir şey gitmez. Kitap dosyası MyShelfie'nin içe aktarmasıyla geri
 * yüklenebilir.
 */
export async function shareExport(kind: "books" | "quotes", books: Book[], dialogTitle: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("sharing-unavailable");

  const csv = kind === "books" ? booksToCsv(books) : quotesToCsv(books);
  const file = new File(Paths.cache, exportFileName(kind));
  if (file.exists) file.delete();
  file.create();
  file.write(CSV_BOM + csv);

  await Sharing.shareAsync(file.uri, {
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
    dialogTitle,
  });
}
