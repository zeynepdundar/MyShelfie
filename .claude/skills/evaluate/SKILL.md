---
name: evaluate
description: Yeni bir özellik, iş ya da fikri MyShelfie'nin yol haritası, kararları ve kısıtlarına göre değerlendirir ve nereye oturduğunu önerir. "Bunu yapalım mı", "şu fikir nasıl", "/evaluate" dendiğinde kullan.
---

# Fikir değerlendirme

Girdi: değerlendirilecek fikir (komutun argümanı ya da konuşmadaki son öneri).

## 1. Bağlamı oku

- `docs/ROADMAP.md` (vizyon, yön gösteren ilke, Şimdi/Sonra/Belki)
- `docs/TODO.md`
- `docs/DECISIONS.md` — fikirle çelişen ya da ilgili karar var mı?
- Fikir koda dokunuyorsa ilgili kodu kısaca incele (hangi uygulamalar, hangi tablolar).

## 2. Şu sorulara cevap ver

- **Kullanıcı sorunu:** Hangi okurun hangi sorununu çözüyor? Geri dönen kullanıcıyı artırır mı
  (yön gösteren ilke)?
- **Uyum:** "Sakin, reklamsız, takipsiz, sosyal akışsız" vizyonuna uyuyor mu?
- **Çelişki:** DECISIONS'taki bir karara ya da geri alınmış bir denemeye ters mi? Satırı göster.
- **Kapsam:** web / api / mobil / DB; EN+TR metin; web↔mobil tutarlılığı.
- **Prod verisi:** Şema değişikliği gerekiyor mu? Yıkıcı mı (expand→contract gerekir mi)?
  Eski iOS sürümleri bundan etkilenir mi?
- **Maliyet:** Altyapı ücretsiz kalır mı? Yeni servis gerekiyorsa ücretsiz planı ne?
- **App Review riski:** yeni izin, hesap/giriş gereksinimi, harici servis bağımlılığı.
- **Efor:** S (bir oturum) / M (birkaç gün) / L (haftalar); en riskli kısım.

## 3. Çıktı

```
## <fikir> — değerlendirme
Öneri: ŞİMDİ / SONRA / BELKİ / HAYIR — tek cümle gerekçe
Kullanıcı değeri: …
Kapsam: web · api · mobil · DB   Efor: S/M/L
Riskler: …
Çelişen/ilgili kararlar: …
En küçük ilk adım: … (ölçmek için en ucuz deneme)
Roadmap'te yeri: <bölüm>, <hangi maddenin önüne/arkasına>
```

Dürüst ol: fikir zayıfsa ya da şu anki öncelikleri (pazarlama, geri dönüş, Android)
geciktiriyorsa bunu açıkça söyle.

## 4. Onaydan sonra

Zeynep kabul ederse: `docs/TODO.md` ve/veya `docs/ROADMAP.md`'ye ekle; bir karar alındıysa
`docs/DECISIONS.md`'ye tarihli satır yaz. Onaysız dosya değiştirme. Commit atma.
