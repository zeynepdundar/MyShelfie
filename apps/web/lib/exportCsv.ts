/* CSV üretimi web ve mobilde ortak: packages/types/src/exportCsv.ts.
   Burada yalnızca tarayıcıda dosya indirme var. */
import { CSV_BOM } from "@shelfie/types/exportCsv";

export { booksToCsv, quotesToCsv } from "@shelfie/types/exportCsv";

/** CSV'yi dosya olarak indirir. BOM, Excel'in Türkçe karakterleri doğru açması için. */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([CSV_BOM, csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
