#!/usr/bin/env bash
# Open Library dump'larını apps/api/data/openlibrary altına indirir.
#
# Kaynak: archive.org'daki tarihli kopya (OL_DUMP_DATE, varsayılan aşağıda).
# openlibrary.org/data/*_latest dosyaları her ay değişiyor; yarım kalan bir
# indirme ay dönümünde yeni dosyanın üstüne devam ederse bozulur. Tarihli kopya
# hiç değişmez, kaldığı yerden güvenle devam edilir ve genelde daha hızlıdır.
#
#   pnpm --filter @shelfie/api catalog:download
#   OL_DUMP_DATE=2026-10-31 pnpm --filter @shelfie/api catalog:download
#   SKIP_WORKS=1 pnpm --filter @shelfie/api catalog:download     # works'ü atla (~4 GB)
#
# Güncel tarihler: https://archive.org/details/ol_exports?sort=-publicdate
# Boyutlar (2026-09-30): editions 12.6 GB, works 4.1 GB, authors 0.8 GB,
# reading-log 0.12 GB, ratings 9 MB.
#
# Her dosya önce tarihli adıyla iner (ol_dump_editions_2026-09-30.txt.gz),
# tamamlanınca catalog:build'in okuduğu *_latest adı ona bağlanır (symlink).
set -euo pipefail

cd "$(dirname "$0")/.."
DIR="data/openlibrary"
mkdir -p "$DIR"

DATE="${OL_DUMP_DATE:-2026-09-30}"
BASE="https://archive.org/download/ol_dump_${DATE}"

files=(reading-log ratings authors editions)
[[ "${SKIP_WORKS:-0}" == "1" ]] || files+=(works)

echo "Kaynak: $BASE"

for name in "${files[@]}"; do
  dated="ol_dump_${name}_${DATE}.txt.gz"
  latest="ol_dump_${name}_latest.txt.gz"
  echo "→ $dated"

  # Bağlantı koparsa (ör. "Connection reset by peer") kaldığı yerden tekrar dener.
  # --retry-all-errors olmadan curl yarıda kopan indirmeyi tekrar denemiyor.
  ok=0
  for attempt in $(seq 1 20); do
    if curl -L --fail --retry 5 --retry-delay 10 --retry-all-errors -C - \
      -o "$DIR/$dated" "$BASE/$dated"; then
      ok=1
      break
    fi
    echo "  bağlantı koptu, 15 sn sonra kaldığı yerden devam ediliyor ($attempt/20)…"
    sleep 15
  done
  if [[ "$ok" != "1" ]]; then
    echo "✗ $dated indirilemedi; komutu tekrar çalıştırınca kaldığı yerden devam eder." >&2
    exit 1
  fi

  # Bozuk/yarım dosya build'e gitmesin: gzip bütünlüğünü kontrol et.
  if ! gzip -t "$DIR/$dated" 2>/dev/null; then
    echo "✗ $dated bozuk görünüyor; silip tekrar indirin." >&2
    exit 1
  fi

  # Eski (openlibrary.org'dan yarım kalmış) *_latest dosyasının yerine bağlantı.
  ln -sfn "$dated" "$DIR/$latest"
done

echo "✓ İndirildi: $DIR ($DATE)"
ls -lhL "$DIR" | grep latest
