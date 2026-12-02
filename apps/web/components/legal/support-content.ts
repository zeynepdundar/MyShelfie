/* ============================================================================
   Destek sayfası metni (/support)
   App Store Connect'teki "Support URL" bu sayfayı gösterir. Apple (kural 1.5)
   açıkça bir iletişim yolu görmek ister; e-posta bu yüzden en üstte.
   Metindeki {email} ve {privacy} legal-document.tsx'te link olarak doldurulur.
   Uygulamadaki menü/buton adları değişirse buradaki adlar da güncellenmeli.
   ========================================================================== */

import type { PrivacyContent } from "@/components/legal/privacy-content";

const tr: PrivacyContent = {
  title: "Destek",
  intro:
    "MyShelfie'yle ilgili bir sorun, soru ya da önerin mi var? {email} adresine yazabilirsin; genellikle birkaç iş günü içinde dönüş yapıyorum. Aşağıda sık sorulan soruların cevaplarını da bulabilirsin.",
  sections: [
    {
      id: "contact",
      title: "Bize ulaş",
      paragraphs: [
        "Her türlü soru, hata bildirimi ve hesap talebi için {email} adresine yaz.",
        "Bir hatayı bildiriyorsan şunları eklersen daha hızlı yardımcı olabilirim:",
      ],
      items: [
        { text: "Kullandığın cihaz ve işletim sistemi (ör. iPhone 15, iOS 26) ya da tarayıcı" },
        { text: "Uygulama sürümü (uygulamada Hesabım sayfasının en altında yazar)" },
        { text: "Ne yaptığında ne olduğu; mümkünse bir ekran görüntüsü" },
      ],
    },
    {
      id: "guest",
      title: "Misafir hesabımı nasıl kalıcı yaparım?",
      paragraphs: [
        "Misafir olarak eklediğin kitaplar yalnızca o cihazda ya da tarayıcıda durur; çıkış yaparsan veya uygulamayı silersen kaybolur. Kaybetmemek için rafını bir hesaba kaydet:",
      ],
      items: [
        { term: "iPhone uygulaması", text: "Hesabım › Rafımı kaydet adımıyla bir e-posta ve şifre ekle." },
        { term: "Web", text: "Hesabım sayfasından Google hesabını ya da e-postanı bağla." },
      ],
      after: ["Kitapların aynı hesapta kalır, hiçbir şey kaybolmaz."],
    },
    {
      id: "sync",
      title: "Kitaplığımı hem telefonda hem web'de kullanabilir miyim?",
      paragraphs: [
        "Evet. Uygulamada ve myshelfie.space'te aynı hesapla giriş yaptığında kitapların, alıntıların ve okuma tarihlerin iki tarafta da görünür.",
      ],
    },
    {
      id: "password",
      title: "Şifremi unuttum",
      paragraphs: [
        "Giriş ekranındaki \"Şifreni mi unuttun?\" bağlantısına dokun; e-posta adresine şifre sıfırlama bağlantısı gönderilir. E-posta gelmezse gereksiz (spam) klasörüne bak ya da {email} adresine yaz.",
      ],
    },
    {
      id: "book-search",
      title: "Aradığım kitabı bulamıyorum",
      paragraphs: [
        "Kitap araması, Open Library verisinden oluşturulan katalogda yapılır ve her baskıyı içermeyebilir. Sonuç çıkmazsa \"Elle ekle\" ile adını, yazarını ve sayfa sayısını kendin girebilirsin. Eksik bir kitabı bildirmek istersen {email} adresine yazabilirsin.",
      ],
    },
    {
      id: "delete",
      title: "Hesabımı ve verilerimi nasıl silerim?",
      items: [
        { term: "iPhone uygulaması", text: "Hesabım › Hesabı sil." },
        { term: "Web", text: "Hesabım › Hesabı sil." },
      ],
      after: [
        "Hesabın ve kütüphanendeki her şey (kitaplar, alıntılar, notlar) hemen ve kalıcı olarak silinir. Hesabına giremiyorsan, hesabın e-posta adresinden {email} adresine yazman yeterli; silme işlemini ben yaparım.",
      ],
    },
    {
      id: "privacy",
      title: "Gizlilik",
      paragraphs: [
        "MyShelfie reklam göstermez, verilerini satmaz ve takip aracı kullanmaz. Hangi verilerin neden işlendiğini {privacy} sayfasında bulabilirsin.",
      ],
    },
  ],
};

const en: PrivacyContent = {
  title: "Support",
  intro:
    "Have a problem, a question or an idea about MyShelfie? Write to {email}; I usually reply within a few business days. You'll also find answers to common questions below.",
  sections: [
    {
      id: "contact",
      title: "Contact us",
      paragraphs: [
        "For any question, bug report or account request, write to {email}.",
        "If you're reporting a bug, including these helps me fix it faster:",
      ],
      items: [
        { text: "Your device and OS version (e.g. iPhone 15, iOS 26) or your browser" },
        { text: "The app version (shown at the bottom of the Account screen in the app)" },
        { text: "What you did and what happened; a screenshot if you can" },
      ],
    },
    {
      id: "guest",
      title: "How do I keep my guest shelf?",
      paragraphs: [
        "Books you add as a guest live only on that device or browser; they're lost if you sign out or delete the app. To keep them, save your shelf to an account:",
      ],
      items: [
        { term: "iPhone app", text: "Go to Account › Save my shelf and add an email and password." },
        { term: "Web", text: "Link your Google account or email from the My Account page." },
      ],
      after: ["Your books stay on the same account, nothing is lost."],
    },
    {
      id: "sync",
      title: "Can I use my library on both my phone and the web?",
      paragraphs: [
        "Yes. Sign in with the same account in the app and on myshelfie.space, and your books, quotes and reading dates show up on both.",
      ],
    },
    {
      id: "password",
      title: "I forgot my password",
      paragraphs: [
        "Tap \"Forgot password?\" on the sign-in screen and we'll email you a reset link. If it doesn't arrive, check your spam folder or write to {email}.",
      ],
    },
    {
      id: "book-search",
      title: "I can't find the book I'm looking for",
      paragraphs: [
        "Book search uses a catalog built from Open Library data and may not include every edition. If there's no match, use \"Add manually\" to enter the title, author and page count yourself. To report a missing book, write to {email}.",
      ],
    },
    {
      id: "delete",
      title: "How do I delete my account and data?",
      items: [
        { term: "iPhone app", text: "Account › Delete account." },
        { term: "Web", text: "My Account › Delete account." },
      ],
      after: [
        "Your account and everything in your library (books, quotes, notes) are deleted immediately and permanently. If you can't sign in, write to {email} from your account's email address and I'll delete it for you.",
      ],
    },
    {
      id: "privacy",
      title: "Privacy",
      paragraphs: [
        "MyShelfie shows no ads, never sells your data and uses no tracking tools. Our {privacy} explains what data is processed and why.",
      ],
    },
  ],
};

export const supportContent: Record<"tr" | "en", PrivacyContent> = { tr, en };
