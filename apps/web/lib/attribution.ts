/* ============================================================================
   Kullanıcının siteye nereden geldiği (ilk temas)
   Linkteki ?ref= değeri (ör. Instagram biyografisi: ?ref=instagram) ya da dış
   bir siteden gelindiyse onun alan adı (ör. google.com) tarayıcıda saklanır.
   API'ye X-Signup-Source başlığıyla gider; API onu yalnızca hesap ilk açılırken
   kaydeder. Çerez yok, üçüncü taraf araç yok.
   ========================================================================== */

const STORAGE_KEY = "myshelfie.signupSource";

function clean(value: string | null | undefined): string | null {
  const source = value?.trim().toLowerCase().slice(0, 64);
  return source && /^[a-z0-9._-]+$/.test(source) ? source : null;
}

/** İlk ziyarette kaynağı kaydeder; daha önce kaydedildiyse dokunmaz. */
export function captureAttribution() {
  try {
    if (localStorage.getItem(STORAGE_KEY)) return;

    let source = clean(new URLSearchParams(window.location.search).get("ref"));

    if (!source && document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (host && host !== window.location.hostname.replace(/^www\./, "")) source = clean(host);
    }

    if (source) localStorage.setItem(STORAGE_KEY, source);
  } catch {
    // Gizli sekme ya da kapalı depolama: kaynak bilinmez, sorun değil.
  }
}

/** Kaydedilmiş kaynak; yoksa null. */
export function getSignupSource(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
