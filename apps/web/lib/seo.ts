/** Sitenin herkese açık adresi. Paylaşım önizlemeleri ve canonical linkler buradan üretilir. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://myshelfie.space";

export const APP_STORE_ID = "6819281264";
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;

export const INSTAGRAM_HANDLE = "myshelfie.space";
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;

const LOCALES = ["en", "tr"] as const;

/**
 * Sayfanın canonical adresi ve EN/TR karşılıkları (hreflang).
 * path: dil öneki olmadan, "" (ana sayfa) ya da "/privacy" gibi.
 */
export function pageAlternates(locale: string, path = "") {
  const lang = locale === "tr" ? "tr" : "en";
  return {
    canonical: `/${lang}${path}`,
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, `/${l}${path}`])),
      "x-default": `/en${path}`,
    },
  };
}
