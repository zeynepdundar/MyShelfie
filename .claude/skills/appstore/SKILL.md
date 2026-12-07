---
name: appstore
description: MyShelfie iOS sürümünü App Store'a hazırlar — sürüm numarası, EN+TR What's New ve metadata, izin metinleri, ekran görüntüleri, App Review kontrol listesi, OTA mı yeni build mi kararı. "Yeni iOS sürümü", "App Store'a gönderelim", "/appstore" dendiğinde kullan.
---

# iOS release hazırlığı

Argüman: sürüm numarası (ör. `1.2.0`). Akışın kaynağı `docs/RELEASE.md` › iOS.

## 1. Ne çıkıyor?

- Son tag'den beri mobil ve ortak değişiklikler:
  `git log --oneline <son tag>..HEAD -- apps/mobile packages/types apps/api`
- CHANGELOG › Unreleased.
- **OTA mı build mi?** Yalnızca JS/asset değiştiyse ve sürüm numarası aynı kalacaksa OTA
  mümkün; native bağımlılık, `app.json`, izin, ikon, splash değiştiyse yeni build. Kararı
  gerekçesiyle söyle. OTA'yı (`eas update --channel production`) yalnızca Zeynep'in açık
  onayıyla öner; kendin çalıştırma.

## 2. Teknik kontrol

- `apps/mobile/app.json › expo.version` = hedef sürüm (değilse artır).
- Yeni izin ya da hassas API: `ios.infoPlist` açıklaması (EN) ve `locales/app.tr.json` (TR)
  var mı? (ITMS-90683 dersi.)
- Uygulama yeni bir API alanı/ucuna mı dayanıyor? O API değişikliği prod'da mı? Değilse önce `/release api`.
- `release-verifier` subagent'ı (mobil kapsamı).
- `cd apps/mobile && npx expo-doctor`

## 3. Metadata

`apps/mobile/store-assets/app-store/<sürüm>/metadata.md` dosyasını yaz:

```
# MyShelfie <sürüm>
## What's New — EN   (kısa madde, okur diliyle, en fazla ~5 madde)
## What's New — TR
## Promotional text — EN / TR   (≤170 karakter, sürümle değiştirilebilir)
## Keywords — EN / TR           (≤100 karakter, virgülle, boşluksuz; değişecekse)
## Subtitle — EN / TR           (≤30 karakter; değişecekse)
## Review notes                 (misafir girişiyle hesap gerekmeden denenebilir; yeni özellik nerede)
```

- Ses `marketing/BRAND.md`'ye uygun; TR metin çeviri gibi değil, doğal.
- Karakter sınırlarını say ve dosyada her alanın yanına karakter sayısını yaz.
- `docs/TODO.md`'deki ASO notlarını (ör. TR anahtar kelimeler, alt başlık) bu sürümde uygula.

## 4. Ekran görüntüleri

Gerekirse `store-assets/screens.json`'a yeni kart ekle ve `compose.py` ile üret; ham
görüntülerde gerçek kullanıcı verisi olmamalı. TR arayüzlü set de gerekiyorsa TODO'da var.

## 5. Kontrol listesi ver (Zeynep uygular)

```
[ ] cd apps/mobile && eas build --platform ios --profile production
[ ] eas submit --platform ios --latest
[ ] App Store Connect: What's New (EN, TR), promosyon metni, ekran görüntüleri
[ ] Review notes yapıştırıldı
[ ] Better Stack açık (API uyanık)
[ ] Submit for Review
Onaydan sonra: git tag v<sürüm>, CHANGELOG başlığı, /todo, /instagram
```

Build ve submit'i Zeynep çalıştırır; App Store Connect'te gönderimi kendin yapma.
