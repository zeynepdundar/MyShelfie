---
name: todo
description: Biten işlere göre docs/TODO.md, docs/ROADMAP.md ve CHANGELOG.md'yi günceller; yeni çıkan işleri ekler. Bir özellik bitince, "todo'yu güncelle" ya da "/todo" dendiğinde kullan.
---

# TODO / ROADMAP / CHANGELOG güncelleme

## 1. Ne değişti?

- `git log --oneline` — CHANGELOG'daki son girişten ya da son tag'den (`git tag`) beri
- Çalışma alanındaki commitlenmemiş değişiklikler
- Bu konuşmada bitirilen ya da kararlaştırılan işler

## 2. Güncelle

**`docs/TODO.md`**
- Biten maddeyi `[x]` yap ve "Biten" bölümüne taşı (bölüm ~15 maddeyi geçerse en eskileri sil;
  kalıcı kayıt ROADMAP › Yayınlananlar ve CHANGELOG'da).
- Yarım kalanlara kısa durum notu ekle.
- İş sırasında ortaya çıkan yeni işleri (web↔mobil karşılığı, ertelenen düzeltme, ASO notu)
  doğru bölüme ve etikete ekle.
- Platform durumu satırını güncel tut.

**`docs/ROADMAP.md`**
- Bir sürüm ya da büyük özellik yayınlandıysa "Yayınlananlar" tablosuna tarihiyle ekle.
- Şimdi / Sonra listelerini TODO ile tutarlı tut.

**`CHANGELOG.md`**
- Kullanıcıya görünen `feat`/`fix`/`copy` commit'lerini "Unreleased" altına, **kullanıcı
  diliyle** (İngilizce) yaz. `chore`, `ci`, `refactor`, `docs` girmez.
- Aynı özelliğe ait birden çok commit tek madde olur.

**`docs/DECISIONS.md`** — konuşmada yeni bir karar alındıysa tarihli satır ekle.

## 3. Göster

Her dosyada neyin değiştiğini kısaca özetle. Bir maddenin bitip bitmediğinden emin
değilsen Zeynep'e sor, tahminle işaretleme. Commit atma.
