"use client";

import type { ReactNode } from "react";
import { Star } from "lucide-react";

import { BookCover } from "@/components/books/BookCover";

import { cn } from "@/lib/utils";
import { glassStyle } from "@/components/ui/glass";

function Rating({ value }: { value: number }) {
  return (
    <span role="img" className="inline-flex items-center gap-0.5" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((step) => (
        <Star
          key={step}
          className={cn(
            "h-3.5 w-3.5 fill-current",
            step <= value ? "star-filled" : "star-empty"
          )}
        />
      ))}
    </span>
  );
}

const STATUS_TONES = {
  success: "bg-mint/15 text-mint",
  // Koyu altın yazı: açık sarı zemin üstünde okunur kalsın (önceki açık sarı yazı okunmuyordu)
  accent: "bg-accent-strong/25 text-[#7a5512]",
  neutral: "bg-white/10 text-white/70",
} as const;

export interface BookCardProps {
  title: string;
  author: string;
  coverUrl?: string;
  rating?: number | null;
  /** Durum rozeti: "Okundu", "Okunuyor"... */
  status?: { label: string; tone: "success" | "accent" | "neutral" };
  /** Kartın sağ üstünde beliren küçük aksiyon (favoriden çıkar vb.). */
  action?: ReactNode;
  /** Kartın altında tam genişlikte duran ana aksiyon (ör. "Okumaya başla"). */
  primaryAction?: ReactNode;
  onClick?: () => void;
  className?: string;
}

/** Yatay raflarda kullanılan kitap kartı: solda kapak, sağda bilgi ve aksiyon. */
export function BookCard({
  title,
  author,
  coverUrl,
  rating,
  status,
  action,
  primaryAction,
  onClick,
  className,
}: BookCardProps) {
  const interactive = typeof onClick === "function";
  const hasRating = typeof rating === "number" && rating > 0;

  return (
    <article
      className={cn(
        "group relative flex w-[296px] shrink-0 snap-start gap-4 rounded-xl p-3 transition-colors duration-200",
        interactive && "cursor-pointer hover:bg-white/[0.16]",
        className
      )}
      style={glassStyle}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      <BookCover src={coverUrl} size="card" />

      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        <h3
          className={cn(
            "line-clamp-2 text-[0.95rem] font-semibold leading-snug text-white",
            action && "pr-16"
          )}
        >
          {title}
        </h3>
        <p className="mt-1 truncate text-[0.8rem] text-white/55">{author}</p>

        {/* Puan kitabın kendisiyle ilgili: yazarın hemen altında, kendi satırında.
            Durum her zaman ayrıca yazılır; yıldızdan çıkarım yapmak gerekmesin.
            Burada yalnızca gösterim; puan Kütüphane ve kitap detayından verilir. */}
        {hasRating && (
          <div className="mt-2">
            <Rating value={rating} />
          </div>
        )}

        {status && (
          <div className={hasRating ? "mt-2" : "mt-3"}>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[0.7rem] font-medium",
                STATUS_TONES[status.tone]
              )}
            >
              {status.label}
            </span>
          </div>
        )}

        {primaryAction && <div className="mt-auto pt-3">{primaryAction}</div>}
      </div>

      {action && (
        <div className="absolute right-2.5 top-2.5 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100">
          {action}
        </div>
      )}
    </article>
  );
}
