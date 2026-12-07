---
name: release
description: MyShelfie web ve/veya API'sini prod verisini koruyarak yayınlar — doğrulama, migration incelemesi, Neon prova ve yedek branch, push ve duman testi. "Yayına alalım", "release", "push edelim", "/release" dendiğinde kullan. iOS için /appstore.
---

# Web / API release

Argüman: `web`, `api` ya da `all` (yoksa değişen dosyalardan çıkar). Akışın kaynağı
`docs/RELEASE.md`; oradaki sırayı izle, adım atlama.

## 1. Kapsamı belirle

```bash
git fetch origin
git log --oneline origin/main..HEAD
git diff --stat origin/main..HEAD
git diff --name-only origin/main..HEAD -- apps/api/prisma
```

Çıkar: hangi uygulamalar değişti, şema değişikliği var mı, `packages/types` değişti mi
(eski iOS sürümleri için uyum kontrolü gerekir). Çalışma alanı temiz değilse dur, önce
`/commit-steps` öner.

## 2. Doğrula

- `release-verifier` subagent'ını çalıştır; **BAŞARISIZ** ise dur.
- Şema değiştiyse `db-guardian` subagent'ını çalıştır; **GEÇMEZ** ise dur, **KOŞULLU** ise
  koşulları Zeynep'e göster ve onay al.
- CHANGELOG › Unreleased boşsa `/todo`'nun CHANGELOG adımını yap.

## 3. Release planını göster ve onay al

```
Release: api + web
Commit'ler: <n> (liste)
Migration: <ad> — db-guardian: GEÇER
Adımlar:
  1. [Sen] Neon: prod'dan rehearsal-YYYYMMDD branch'i aç, adresini ver → ben prova ederim
  2. [Sen] Neon: prod'dan pre-release-YYYYMMDD yedek branch'i aç
  3. [Sen] pnpm --filter @shelfie/api db:deploy:neon
  4. [Ben, onayınla] git push origin main
  5. [Ben] duman testi
```

Şema değişikliği yoksa 1–3 atlanır.

## 4. Uygula

- **Prova** (Zeynep rehearsal branch adresini verirse):
  `DATABASE_URL_UNPOOLED='<adres>' pnpm --filter @shelfie/api db:deploy`, ardından
  `pnpm --filter @shelfie/api exec prisma migrate status` ile doğrula. Adresi çıktıya ya da
  dosyaya yazma.
- **Prod migration'ı asla Claude çalıştırmaz.** Zeynep'in "uyguladım" demesini bekle.
- **Push:** Zeynep'in açık onayıyla `git push origin main`. Force push yok.

## 5. Duman testi

```bash
curl -s https://<api-adresi>/health     # database: ok
```

Adres `apps/web/.env.example`/Render'dan bilinmiyorsa Zeynep'e sor. Web'de giriş,
kitap listesi ve kitap ekleme/silmeyi Zeynep'e kontrol listesi olarak ver (ya da tarayıcı
araçların varsa kendin dene, kendi hesabında, gerçek kullanıcı verisine dokunmadan).

## 6. Kapat

Sonucu özetle; yedek branch'in birkaç gün sonra silinebileceğini hatırlat; `/todo` öner.
Sorun çıkarsa `docs/RELEASE.md` › Geri dönüş adımlarını Zeynep'e ver, veri geri yüklemesini
kendin başlatma.
