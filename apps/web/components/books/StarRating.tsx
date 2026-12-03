"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

interface StarRatingProps {
  value?: number | null;
  /** Yeni puan; aynı yıldıza tekrar basınca null (puan silinir). Mobildeki davranışla aynı. */
  onChange: (next: number | null) => void;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

/**
 * 1–5 yıldız puanı. Yalnızca tıklamayla değişir: üzerine gelmek yıldızları
 * doldurmaz, böylece görünen her zaman kayıtlı puandır. Renkler mobil ile
 * aynı (star-filled = marka altını). Kalp (favori) ayrı bir şeydir; puan
 * yalnızca okunmuş kitaplarda gösterilir.
 */
export function StarRating({ value, onChange, size = "sm", disabled, className }: StarRatingProps) {
  const t = useTranslations("rating");
  const current = value ?? 0;
  const icon = size === "md" ? "h-6 w-6" : "h-4 w-4";

  return (
    <div role="group" aria-label={t("label")} className={cn("inline-flex items-center", className)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= current;
        return (
          <button
            key={n}
            type="button"
            disabled={disabled}
            onClick={() => onChange(current === n ? null : n)}
            aria-label={t("stars", { count: n })}
            aria-pressed={current === n}
            title={current === n ? t("clear") : t("stars", { count: n })}
            className={cn(
              "flex items-center justify-center rounded-md text-[#d9cbb9] transition-colors hover:text-[#c9a65f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
              size === "md" ? "p-1" : "p-0.5"
            )}
          >
            <Star
              aria-hidden
              className={cn(icon, filled && "star-filled fill-current")}
              strokeWidth={filled ? 1.5 : 1.75}
            />
          </button>
        );
      })}
    </div>
  );
}
