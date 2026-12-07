---
name: commit-steps
description: Çalışma alanındaki değişiklikleri mantıklı, bağımsız adımlara bölüp Zeynep'in adıyla Conventional Commits formatında commitler. Yalnızca Zeynep commit istediğinde ya da "/commit-steps" dediğinde kullan.
---

# Adım adım commit

Commit'i yalnızca Zeynep istediğinde at. Push etme (main'e push = prod deploy).

## 1. Durumu topla

```bash
git status --short
git diff --stat
git diff            # gerekirse dosya dosya
```

Untracked dosyaları da hesaba kat. Şunları **asla** stage etme: `.env*` (`.env.example`
hariç), anahtar/token içeren dosyalar, `Claude outputs/`, simülatör ham görüntüleri,
`node_modules`, build çıktıları. Böyle bir dosya görürsen söyle.

## 2. Adımları planla

Her commit tek bir mantıklı değişiklik olsun ve tek başına derlensin:

- Özellik başına bir commit; ilgisiz düzeltmeleri ayır.
- Paylaşılan tip değişikliği (`packages/types`) onu kullanan değişiklikle aynı commit'te
  ya da ondan önce.
- Migration + onu kullanan API kodu aynı commit'te.
- Görseller/store dosyaları ayrı `chore(store): …`; dokümanlar ayrı `docs: …`.
- Aynı dosyada iki ayrı iş varsa `git add -p` ile parçala.

Planı Zeynep'e göster ve onay bekle (o "direkt commitle" dediyse bekleme):

```
1. feat(mobile): add and edit a book's notes on the book screen
   apps/mobile/src/app/book/[id].tsx, apps/mobile/src/i18n/en.ts, …/tr.ts
2. chore(store): App Store screenshots for 1.2
   apps/mobile/store-assets/app-store/…
```

## 3. Mesaj kuralları

- İngilizce, Conventional Commits: `type(scope): summary`
- type: `feat`, `fix`, `refactor`, `style`, `copy`, `docs`, `chore`, `ci`
- scope: `web`, `mobile`, `ios`, `api`, `recap`, `import`, `store`, `privacy`, `ci`; birden çok
  uygulamayı eşit etkiliyorsa scope yok
- summary: küçük harf, emir kipi, nokta yok, ~72 karakter; kullanıcıya etkisini anlat
  (`fix(web): stats year list only offers years with finished books`)
- Gerekirse boş satırdan sonra kısa gövde: neden.
- **Hiçbir trailer yok:** `Co-Authored-By`, `Claude-Session`, "Generated with" yazma.

## 4. Commitle

Her adım için, kontrol ardından:

```bash
pnpm typecheck                          # kod değiştiyse, ilk commit'ten önce bir kez
git add -- <dosyalar>                   # asla git add -A / git add .
git -c user.name="Zeynep Dündar" -c user.email="dundarzey@gmail.com" \
  commit -m "<mesaj>"
```

## 5. Bitir

`git log --oneline -<n>` çıktısını göster. Kullanıcıya görünen bir değişiklik varsa
`/todo` çalıştırmayı öner. Push etme; push `/release` akışının parçası.
