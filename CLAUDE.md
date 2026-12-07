# MyShelfie — Claude için proje rehberi

Sakin, kişisel bir okuma günlüğü: web (myshelfie.space), iOS (App Store'da canlı) ve
ortak bir API. Tek geliştirici: Zeynep. Reklam yok, takip yok, sosyal akış yok.

> Repo herkese açık (github.com/zeynepdundar/MyShelfie). Commitlenen her şey herkese
> açıktır: anahtar, kullanıcı verisi, kişisel not yazma.
>
> **Yalnızca yerelde (git'e girmez):** `docs/TODO.md`, `docs/ROADMAP.md`, `marketing/`.
> Ürün planı ve pazarlama stratejisi bunlarda tutulur; bulut oturumlarında bulunmayabilir.
> Bu dosyalardaki planları commitlenen dosyalara (CHANGELOG, DECISIONS, README, commit
> mesajı) taşıma.

## Harita

| Yer | İçerik | Ayrıntı |
| --- | --- | --- |
| `apps/web` | Next.js 15, next-intl, TanStack Query → Vercel | `apps/web/CLAUDE.md` |
| `apps/api` | Express 5 + Prisma 7 + Postgres → Render | `apps/api/CLAUDE.md` |
| `apps/mobile` | Expo SDK 57, expo-router → EAS / App Store | `apps/mobile/CLAUDE.md` |
| `packages/types` | `@shelfie/types`: web, api ve mobilin ortak veri şekli, CSV import/export | |
| `docs/ROADMAP.md` | Vizyon, Şimdi / Sonra / Belki, yayınlananlar | yerel |
| `docs/TODO.md` | Somut yapılacaklar (tek doğru kaynak) | yerel |
| `docs/DECISIONS.md` | Alınmış kararlar ve gerekçeleri — yeni bir şey önermeden önce bak | |
| `docs/RELEASE.md` | Web, API/DB ve iOS release checklist'leri | |
| `CHANGELOG.md` | Kullanıcıya görünen değişiklikler, sürüm sürüm | |
| `marketing/` | `BRAND.md` (ses, palet), `instagram/<tarih>/` | yerel |
| `apps/mobile/store-assets/` | App Store görselleri, `app-store/<sürüm>/metadata.md` | |

## Ortamlar

- **Prod:** web Vercel (main'e push = deploy), API Render (main'e push = deploy),
  uygulama DB'si Neon, katalog ayrı Neon projesi (`myshelfie-catalog`), auth Firebase
  (`shelfie-7bb6c`). Render free plan uyur; Better Stack (asıl) + GitHub Actions (yedek) uyandırır.
- **Staging yok.** Prod'un bir Neon branch'i staging gibi kullanılır (`docs/RELEASE.md`).
- **Yerel:** `docker compose up -d` ile Postgres; `apps/api/.env` yerel DB'yi gösterir.
- **Kök `.env.local` PROD Neon adreslerini içerir** (`db:deploy:neon`, `db:studio:neon` onu okur).

## Mutlak kurallar — prod verisi

Canlıda gerçek kullanıcılar var; verileri bozulamaz.

1. Prod veritabanına karşı hiçbir komut çalıştırma. Kök `.env.local`'i okuma,
   yazdırma, `--env-file` ile kullanma. Prod migration'ı Zeynep kendi terminalinde çalıştırır.
2. `prisma db push`, `prisma migrate reset` ve `db:reset` yalnızca yerel DB'de, sorarak.
3. `prisma/schema.prisma` ya da `prisma/migrations/` değiştiyse işi bitirmeden önce
   **`db-guardian`** subagent'ına incelet ve sonucunu Zeynep'e aynen aktar.
4. Yıkıcı şema değişikliği (kolon/tablo silme, yeniden adlandırma, tip değişikliği,
   mevcut tabloya NOT NULL) **iki release'e bölünür**: önce ekle + kodu geçir, sonra sil.
5. API geriye dönük uyumlu kalır: App Store'daki eski iOS sürümleri (1.0, 1.1…) aynı
   API'yi kullanmaya devam ediyor. Alan silme/yeniden adlandırma yok; yeni alan opsiyonel.
6. `main`'e push prod'a deploy demektir: push'tan önce `/release` akışı ve Zeynep'in onayı.
7. Anahtarları, token'ları, kullanıcı e-postalarını çıktıya ya da commit'e yazma.

Bunların bir kısmı `.claude/hooks/guard-prod.mjs` ile teknik olarak da engellenir;
hook bir komutu engellerse etrafından dolaşma, nedenini Zeynep'e söyle.

## Çalışma kuralları

- **Commit:** Yalnızca Zeynep istediğinde, `/commit-steps` ile. Yazar ve committer
  `Zeynep Dündar <dundarzey@gmail.com>`; mesajda `Co-Authored-By`, `Claude-Session`
  ya da benzeri satır yok. Push etme.
- **Commit mesajı:** İngilizce Conventional Commits, küçük harf, emir kipi:
  `feat(mobile): …`, `fix(web): …`, `chore(store): …`. Kapsamlar: `web`, `mobile`,
  `ios`, `api`, `recap`, `import`, `store`, `privacy`, `ci`; ikisini birden etkiliyorsa kapsamsız.
- **Dil:** kod yorumları ve iç dokümanlar Türkçe. Kullanıcıya görünen her metin
  **EN + TR** (web `apps/web/messages/{en,tr}.json`, mobil `apps/mobile/src/i18n/{en,tr}.ts`).
- **Ad:** her yerde "MyShelfie". Paket adları (`@shelfie/*`) eski, değiştirme.
- **Web ↔ mobil tutarlılığı:** bir özellik tek platformda değişirse diğer platformdaki
  karşılığını `docs/TODO.md`'ye eklemeyi Zeynep'e sor.
- **Altyapı ücretsiz kalmalı.** Ücretli plan gerektiren bir çözüm önerirsen bunu açıkça belirt.
- **Durum kuralı:** bitiş tarihi olan kitap okunmuştur (`apps/web/lib/bookStatus.ts`,
  `apps/api/src/services/books.ts`).
- **Kontrol:** `pnpm typecheck` (CI aynısını çalıştırır). Otomatik test yok.
- **Görsel işler:** kıdemli bir ürün tasarımcısı gözüyle bak. Önce kullanıcının o ekranda
  ne yapmak istediğini belirle; görsel hiyerarşiyi, metinleri ve yerleşimi bu amaca göre
  kur. Aynı işi gören öğe için mevcut ortak bileşeni kullan. `docs/DECISIONS.md` › Tasarım
  bölümündeki kararlara uy, geri alınmış denemeleri yeniden önerme.

## Komutlar ve subagent'lar

| Komut | Ne zaman |
| --- | --- |
| `/evaluate <fikir>` | Yeni bir özellik/iş fikrini roadmap ve kararlara göre değerlendir |
| `/bug <hata>` | Hatayı sınıflandır: kritiklik, yayın yolu (ayar / web / API / OTA / yeni build), veri riski |
| `/commit-steps` | Çalışma alanındaki değişiklikleri mantıklı adımlara bölüp commitle |
| `/todo` | İş bitince TODO, ROADMAP ve CHANGELOG'u güncelle |
| `/release [web\|api\|all]` | Web/API'yi prod verisini koruyarak yayınla |
| `/appstore <sürüm>` | iOS sürümü: sürüm numarası, sürüm notları, metadata, App Review kontrolü |
| `/instagram <konu>` | Marka sesine uygun post/story taslağı |

| Subagent | Görevi |
| --- | --- |
| `db-guardian` | Şema/migration değişikliklerini prod verisi açısından bağımsız inceler (salt okunur) |
| `release-verifier` | Typecheck, lint, build, i18n ve migration kontrollerini çalıştırıp özet döner |

Bir özellik bittiğinde `/todo` çalıştırmayı öner.
