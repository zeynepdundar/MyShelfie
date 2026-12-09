# Kararlar

Alınmış kararlar ve kısa gerekçeleri. Yeni bir öneri buradaki bir kararla çelişiyorsa
bunu açıkça söyle; kararı Zeynep değiştirirse eski satırı silme, altına yenisini yaz.

Biçim: `- **YYYY-AA** Karar — gerekçe`

## Ürün

- **2026-09** Ad Shelfie → MyShelfie; görünen her yerde "MyShelfie" (paket adları `@shelfie/*` kalır)
- **2026-09** Tüm içerik İngilizce ve Türkçe
- **2026-09** Bitiş tarihi olan kitap okunmuştur; durum bayrakları buna göre türetilir
- **2026-09** Giriş: misafir (anonim) ile başla, sonra e-posta/Google bağla; uid değişmez
- **2026-09** Hesap silme yayından önce şart; silmeden önce veri indirme sunulur
- **2026-12** Hem 5 yıldızlı puan hem kalp (favori) tutulur; web ve mobil tutarlı
- **2026-12** Haftalık okuma hedefi bir gün sayısıdır, okunan günler işaretlenir; belirli
  günleri önceden seçme modeli yok
- **2026-12** Mobil ilk sürüm misafir + e-posta; Google/Apple girişi sonraki sürüme
- **2026-12** Yıl özeti story tarzı (ilerleme çubukları, müzik, paylaş); animasyon minimal;
  müzik "First Light Particles" (Yoiyami, CC0)

## Teknik

- **2026-09** Monorepo: pnpm workspaces; `apps/web`, `apps/api`, `apps/mobile`, `packages/types`
- **2026-09** Auth Firebase'de kalır; API Firebase ID token'ını doğrular, kendi JWT'si yok
- **2026-10** Backend Express + Prisma + Postgres; DB Neon, API Render, web Vercel
- **2026-11** Web verisi Firestore'dan tamamen API'ye geçti; eski Firestore verisi taşınmadı
- **2026-11** Web'de veri TanStack Query ile; Redux yalnızca auth/UI
- **2026-11** Kitap araması kendi kataloğumuzdan (Open Library dump'ı, TR + EN), ayrı Neon
  projesinde — Google Books zaman zaman çöküyor (App Review riski)
- **2026-12** Altyapı ücretsiz kalır; Render free + Better Stack pinger (GitHub cron yedek)
- **2026-12** Staging ortamı yok; release öncesi prod'un Neon branch'inde prova + yedek branch

## Tasarım

- **2026-11** Logo paleti: kırık krem `#DFD1AE`, mat zeytin `#9BA481`, soluk bordo `#B27D78`,
  eskitilmiş altın `#C5A773`; raf çizgisi ve seçili menü ikonu altın; menü ikonları gravür tarzı
- **2026-12** Uygulama teması krem/bordo; içerik kartları sıcak fildişi, bej kenarlı
- **2026-08** Hazinem: favoriler yatay kapak rafı, alıntılar masonry; alıntılar çizgili defter
  yaprağı görünümünde (yalnızca alıntılar, kitap kartları değil)
- **2026-09** Aynı işi gören öğe her sayfada aynı görünür (ortak bileşenler)
- **2026-12** Web sol menüde mevsimlik kart (yıl sonu özeti) menü öğelerinin altında durur;
  zemini hafif krem ton, bej/fildişi değil — kart belirince menü kaymaz, menü içerik
  kartlarına benzemez

Geri alınanlar (yeniden önerme): orman yeşili menü ve yeşil fotoğraf örtüsü; tek büyük koyu
cam panel; fotoğrafı tamamen gri yapmak; içerik kartlarının sol menüye benzemesi.
