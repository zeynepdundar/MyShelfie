---
name: bug
description: MyShelfie'de bildirilen bir hatayı sınıflandırır — kritiklik (P0–P3), kimin etkilendiği, kök nedenin yeri, nasıl yayınlanacağı (yalnızca ayar / web / API / iOS OTA / yeni iOS build), prod verisi riski, geçici çözüm ve geri dönüş. "Şu bozuk", "hata var", "bug", "/bug" dendiğinde kullan.
---

# Hata değerlendirme

Girdi: hatanın tarifi (komutun argümanı, konuşmadaki ekran görüntüsü ya da hata metni).

Bu skill **önce teşhis eder, düzeltmez.** Düzeltmeye Zeynep'in onayıyla geçilir; düzeltme
sırasında da CLAUDE.md'deki prod kuralları aynen geçerlidir.

## Güvenlik sınırları

- **Salt okunur teşhis:** kod okuma, `git log`, herkese açık uçlara `curl`, tarayıcıda
  sitenin herkese açık sayfaları. Prod DB'ye sorgu yok, kök `.env.local` yok, Neon/Render/
  Vercel/Firebase/Google Cloud konsollarında değişiklik yok; konsol adımlarını Zeynep yapar.
- Kullanıcı hesabıyla deneme gerekiyorsa Zeynep'in kendi hesabı; gerçek kullanıcı verisine
  dokunma, kullanıcıların e-postasını/verisini çıktıya ya da dosyaya yazma.
- Hata kaydı commitlenen dosyalara (CHANGELOG, DECISIONS, commit mesajı) kişisel veri ya da
  iç plan taşımaz. Kayıt yeri yalnızca yerel `docs/TODO.md`.
- Repo herkese açık: GitHub issue açma.

## 1. Yeniden üret ve daralt

- Belirti nerede: web (hangi sayfa/tarayıcı), iOS (hangi sürüm), API ucu.
- Son değişiklikler: `git log --oneline -15 -- <ilgili yol>`; hata bir deploy'dan sonra mı başladı?
- Herkese açık uçları kontrol et (ör. `curl -s <api>/health`). Ağ kopmalarını hata sanma:
  aynı isteği birkaç kez dene, başka bir adresle karşılaştır.
- Kök nedeni koda, yapılandırmaya ya da üçüncü tarafa bağlayan kanıtı yaz.

## 2. Sınıflandır

| Alan | Seçenekler |
| --- | --- |
| **Kritiklik** | **P0** giriş, veri kaybı/bozulması ya da herkesi etkileyen kesinti — hemen · **P1** ana akış bozuk (kitap ekleme, liste, senkron) — bu hafta · **P2** geçici çözümü var ya da az kişiyi etkiliyor · **P3** kozmetik/metin |
| **Kim etkileniyor** | web · iOS (hangi sürümler; 1.0, 1.1… App Store'da hâlâ kullanılıyor) · API'yi kullanan herkes · yalnızca misafir / yalnızca Google / yalnızca e-posta hesapları |
| **Kök neden** | kod · yapılandırma (Firebase, Google Cloud OAuth, Vercel, Render, Neon, EAS) · veri · üçüncü taraf/tarayıcı |
| **Yayın yolu** | aşağıdaki tablo |
| **Prod verisi** | migration ya da veri düzeltmesi gerekiyor mu? Gerekiyorsa `db-guardian` ve iki release kuralı |
| **Web ↔ mobil** | aynı hata diğer platformda da var mı? |

### Yayın yolu

| Yol | Ne zaman | Süre |
| --- | --- | --- |
| **Yalnızca ayar** | Konsolda bir değer (OAuth redirect URI, yetkili alan, env değişkeni) | dakikalar; Zeynep yapar |
| **Web deploy** | `apps/web` değişikliği | `/release web` |
| **API deploy** | `apps/api` değişikliği; eski iOS sürümleriyle uyumlu kalmalı | `/release api` |
| **iOS OTA** | Yalnızca JS/asset değişikliği, aynı `runtimeVersion`; native, `app.json`, izin, ikon, splash değişmiyorsa | `eas update --channel production`, incelemesiz — yalnızca Zeynep'in onayıyla, Zeynep çalıştırır |
| **Yeni iOS build** | Native bağımlılık, `app.json`, izin ya da config değişikliği | `/appstore`, App Review günler sürebilir |

Bir düzeltme birden çok yol gerektiriyorsa **sırasını** yaz. Ayar önce mi kod önce mi?
(Ders: Google girişinde kod OAuth redirect URI'sinden önce yayına çıktı ve giriş
herkes için bozuldu. Yapılandırmaya dayanan kod, ayar yapılmadan push edilmez.)

App Review gerektiren bir P0/P1 için ara çözümü düşün: API tarafında geriye uyumlu bir
düzeltme ya da OTA mümkün mü?

## 3. Geçici çözüm ve geri dönüş

- Kullanıcı şimdilik ne yapabilir (başka giriş yöntemi, web'i kullanmak…)?
- Düzeltme ters giderse: Vercel "Instant Rollback", Render "Rollback", OTA'yı önceki
  güncellemeye döndürme. Veri geri yüklemesi (`docs/RELEASE.md` › Geri dönüş) son çaredir
  ve Zeynep başlatır.

## 4. Çıktı

```
## <kısa başlık> — hata değerlendirmesi
Kritiklik: P0/P1/P2/P3 — tek cümle gerekçe
Etkilenen: …
Kök neden: kod / yapılandırma / veri / üçüncü taraf — kanıt: …
Yayın yolu: <yol(lar)> — sıra: 1) … 2) …
Yeni iOS build gerekir mi: evet/hayır — neden
Prod verisi riski: yok / var (…)
Geçici çözüm: …
Geri dönüş: …
Web ↔ mobil: …
Önerilen ilk adım: …
```

## 5. Kaydet

Zeynep onaylarsa `docs/TODO.md`'ye ekle (yerel dosya, commitlenmez):

- `## Hatalar` bölümü yoksa `## Şimdi`'nin üstüne aç.
- Satır: `- [ ] <P0 ve P1 için 🔴> `[web|api|mobile|infra]` P<n> · <kısa başlık> — <yayın yolu>`
- Hata düzeltilip yayınlanınca `/todo` ile kapat; kullanıcıya görünen bir düzeltmeyse
  CHANGELOG › Unreleased'a "Fixed: …" olarak eklenir.

Düzeltmeye geçmeden önce Zeynep'e sor. P0'da önce geri dönüşü (rollback ya da ayar)
öner, kalıcı düzeltmeyi sonra.
