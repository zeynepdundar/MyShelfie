"use client";

import { useLocale } from "next-intl";

import { cn } from "@/lib/utils";

export const APP_STORE_URL = "https://apps.apple.com/app/id6819281264";

/**
 * Apple'ın resmi "Download on the App Store" rozeti. Görsel Apple'ın rozet
 * servisinden gelir (marketing guidelines: rozet değiştirilmeden kullanılır).
 * Yükseklik 40px'ten küçük olmamalı.
 */
export function AppStoreBadge({ className, height = 44 }: { className?: string; height?: number }) {
  const locale = useLocale();
  const tr = locale === "tr";
  const src = `https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/${tr ? "tr-tr" : "en-us"}`;

  return (
    <a
      href={APP_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-block transition-opacity hover:opacity-85", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={tr ? "App Store'dan İndirin" : "Download on the App Store"}
        style={{ height, width: "auto" }}
      />
    </a>
  );
}
