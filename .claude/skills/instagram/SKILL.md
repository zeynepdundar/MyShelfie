---
name: instagram
description: MyShelfie Instagram hesabı (@myshelfie.space) için marka sesine uygun karusel, Reel ya da story taslağı hazırlar — görsel planı, TR ve EN açıklama, hashtag, alt metin. "Instagram postu", "Reel fikri", "duyuru hazırla", "/instagram" dendiğinde kullan.
---

# Instagram içeriği

Argüman: konu (ör. "1.2 duyurusu", "MyShelfie nasıl ortaya çıktı Reel'i", "yıl sonu özeti").
Paylaşımı Zeynep yapar; Claude hiçbir yere göndermez.

## 1. Bağlam

- `marketing/BRAND.md` (ses, palet, yazı tipleri, arşiv — aynı şeyi tekrar etme)
- Sürüm duyurusuysa `CHANGELOG.md` ve `docs/ROADMAP.md`
- `docs/TODO.md` › marketing maddeleri (ör. creator profili, Türkçe kitap içeriği erişimi)

## 2. Format seç

- **Karusel** (özellik anlatımı): 4–7 kart; 1. kart tek güçlü cümle, son kart çağrı
  (App Store / myshelfie.space).
- **Reel** (erişim için): 15–30 sn; ilk 2 saniyede kanca; sahne sahne plan + ekran kaydı listesi.
- **Story**: tek mesaj, link etiketi.

Türkçe kitap topluluğuna erişim hedefi varsa önce TR yaz.

## 3. Çıktı

`marketing/instagram/<YYYY-AA-GG>-<kısa-konu>/post.md`:

```
# <konu> — <format>
Amaç: … (takipçi dışı erişim / indirme / geri dönüş)
## Kartlar / sahneler
1. Görsel: <hangi ekran, hangi kırpma> — Metin: "…"
…
## Açıklama — TR
## Açıklama — EN
## Hashtag'ler (8–15, TR + EN kitap topluluğu; marka etiketi #myshelfie)
## Alt metin (erişilebilirlik)
## Kapak metni (Reel için)
## Paylaşım notu (en iyi saat, story'de tekrar, sabitleme)
```

Görsel üretmek gerekiyorsa uygulamanın gerçek ekran görüntülerini ve `BRAND.md` paletini
kullan; başka birinin verisi, telifli kitap kapağı ön planda ya da gerçek kullanıcı adı olmasın.

## 4. Bitir

`marketing/BRAND.md` › Instagram arşivine bir satır ekle. Commit atma.
