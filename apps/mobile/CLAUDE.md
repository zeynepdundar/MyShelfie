# apps/mobile — MyShelfie iOS (ve ileride Android)

Expo SDK 57, expo-router (`src/app/`), React Native 0.86. iOS App Store'da canlı
(bundle id `space.myshelfie.app`). Build ve yükleme EAS ile.

## Yapı

- `src/app/` ekranlar (`(tabs)/`, modallar: `add-book`, `add-quote`, `recap`…)
- `src/components/` ortak bileşenler (`Glass`, `Button`, `Txt`, `BookCover`…), `src/theme.ts`
- `src/i18n/en.ts`, `src/i18n/tr.ts` — her metin iki dilde
- `locales/app.{en,tr}.json` — iOS sistem metinleri (uygulama adı, izin açıklamaları)
- `store-assets/` App Store görselleri: `compose.py` + `screens.json` → `app-store/<boyut|sürüm>/`

## Sürüm ve güncelleme

- Sürüm `app.json › expo.version` (semver, şu an 1.2.0). Build numarasını EAS uzaktan
  artırır (`appVersionSource: remote`).
- `runtimeVersion.policy = appVersion`: OTA güncelleme yalnızca aynı sürümdeki
  kullanıcılara gider.
- **`eas update --channel production` canlı kullanıcılara App Review olmadan anında gider.**
  Yalnızca küçük JS düzeltmeleri için, Zeynep'in açık onayıyla. Native modül, izin,
  `app.json` değişikliği varsa OTA olmaz, yeni build gerekir.
- Yeni bir izin/özel API kullanılıyorsa `app.json › ios.infoPlist` içine EN açıklama
  (ve `locales/`'a TR) eklenmeli; yoksa App Store Connect reddeder (ITMS-90683 dersi).

## Kurallar

- Web'deki bir özelliğin mobil karşılığı görünüşte ve davranışta tutarlı olsun
  (ör. 5 yıldız + kalp, yıl özeti kartları).
- API'den gelen veri `@shelfie/types` şeklinde; mobilde ayrı tip tanımlama.
- iOS sürümleri `/appstore` akışıyla çıkar (`docs/RELEASE.md` › iOS).

## Kontrol

```bash
pnpm --filter @shelfie/mobile typecheck
pnpm --filter @shelfie/mobile lint
cd apps/mobile && npx expo-doctor
```
