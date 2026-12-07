"use client"

import { useMemo, useState } from "react"
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts"
import { useLocale, useTranslations } from "next-intl"
import { BarChart3 } from "lucide-react"

import { useBooks } from "@/lib/booksQueries"
import type { Book } from "@shelfie/types"
import { ChartContainer } from "@/components/ui/chart"
import { GlassCard, InlineEmpty } from "@/components/ui/glass"
import { isBookFinished } from "@/lib/bookStatus"

/* Grafik renkleri temadan gelir; yüzey açık/koyu olduğunda kendiliğinden uyar. */
const BOOKS_COLOR = "var(--chart-1)"
const PAGES_COLOR = "var(--chart-2)"
const CHART_TICK = "var(--sf-chart-tick)"
const CHART_GRID = "var(--sf-chart-grid)"

/** Üzerine gelinmeyen aylar soluklaşsın, aktif olan öne çıksın. */
const DIMMED = 0.35

function getBookDate(book: Book) {
  const rawDate = book.endDate || book.dateRead || book.dateAdded
  const parsedDate = new Date(rawDate)

  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate
}

export function MyChart({ year }: { year: number }) {
  const { books } = useBooks()
  const t = useTranslations("stats.chart")
  const locale = useLocale()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const chartData = useMemo(() => {
    const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short" })

    return Array.from({ length: 12 }, (_, monthIndex) => {
      const monthlyBooks = books.filter((book) => {
        if (!isBookFinished(book)) {
          return false
        }

        const bookDate = getBookDate(book)

        return (
          bookDate !== null &&
          bookDate.getFullYear() === year &&
          bookDate.getMonth() === monthIndex
        )
      })

      return {
        name: monthFormatter.format(new Date(year, monthIndex, 1)),
        books: monthlyBooks.length,
        pages: monthlyBooks.reduce((sum, book) => sum + (book.pages || 0), 0),
        titles: monthlyBooks.map((book) => book.title),
      }
    })
  }, [books, year, locale])

  const chartConfig = {
    books: { label: t("booksSeries"), color: BOOKS_COLOR },
    pages: { label: t("pagesSeries"), color: PAGES_COLOR },
  }

  const isEmpty = chartData.every((month) => month.books === 0)
  const active = activeIndex === null ? null : chartData[activeIndex]
  const numberFormat = (value: number) => value.toLocaleString(locale)
  const opacityFor = (index: number) =>
    activeIndex === null || activeIndex === index ? 1 : DIMMED

  // Seçili yılda bitirilen kitap yoksa eksenler, ızgara ve sıfır çizgisi yerine
  // bölüm başlığının altında, sayfa zemininde tek satırlık sade bir boş durum.
  // Kart yok: tek satır metin taşıyan boş bir kart "burada bir şey eksik" der;
  // kart, grafik geldiğinde onunla birlikte görünür.
  if (isEmpty) {
    return (
      <InlineEmpty icon={BarChart3} text={t("emptyCompact")} />
    )
  }

  return (
    <GlassCard>
      {/* Eksen anahtarı: hangi eksenin neyi gösterdiği grafiğin hemen üstünde,
          ilgili kenara hizalı ve serinin rengiyle. */}
      <div className="mb-3 flex items-start justify-between gap-4 text-xs">
        <div className="flex items-start gap-2 sm:items-center">
          <span
            aria-hidden
            className="mt-0.5 h-3 w-3 shrink-0 rounded-[3px] sm:mt-0"
            style={{ backgroundColor: BOOKS_COLOR }}
          />
          {/* Telefonda seri adı üstte, eksen notu altta; sm ve üstünde tek satır */}
          <span className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
            <span className="font-medium text-foreground">{t("booksSeries")}</span>
            <span className="text-muted-foreground"><span className="hidden sm:inline">· </span>{t("leftAxis")}</span>
          </span>
        </div>
        <div className="flex items-start gap-2 sm:items-center">
          <span className="flex flex-col items-end text-right sm:flex-row sm:items-center sm:gap-2">
            <span className="order-2 text-muted-foreground sm:order-none">{t("rightAxis")}<span className="hidden sm:inline"> ·</span></span>
            <span className="font-medium text-foreground">{t("pagesSeries")}</span>
          </span>
          <span aria-hidden className="relative mt-0.5 flex h-3 w-5 shrink-0 items-center sm:mt-0">
            <span
              className="h-0.5 w-full rounded-full"
              style={{ backgroundColor: PAGES_COLOR }}
            />
            <span
              className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
              style={{ backgroundColor: PAGES_COLOR }}
            />
          </span>
        </div>
      </div>

      <div className="relative">
        <ChartContainer config={chartConfig} className="h-[320px] w-full">
          <ComposedChart
            data={chartData}
            margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
            onMouseMove={(state: { activeTooltipIndex?: number }) => {
              const next = state?.activeTooltipIndex
              setActiveIndex(typeof next === "number" ? next : null)
            }}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={CHART_GRID} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              tick={{ fill: CHART_TICK, fontSize: 12 }}
            />
            {/* Sol eksen: kitap adedi — yalnızca tam sayılar. */}
            <YAxis
              yAxisId="books"
              allowDecimals={false}
              domain={[0, (dataMax: number) => Math.max(dataMax, 1)]}
              width={32}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fill: BOOKS_COLOR, fontSize: 12 }}
            />
            {/* Sağ eksen: sayfa sayısı. */}
            <YAxis
              yAxisId="pages"
              orientation="right"
              allowDecimals={false}
              domain={[0, (dataMax: number) => Math.max(dataMax, 100)]}
              width={48}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={numberFormat}
              tick={{ fill: PAGES_COLOR, fontSize: 12 }}
            />
            <Bar
              dataKey="books"
              yAxisId="books"
              radius={[6, 6, 0, 0]}
              maxBarSize={36}
              isAnimationActive={false}
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`books-${entry.name}`}
                  fill={BOOKS_COLOR}
                  fillOpacity={opacityFor(index)}
                />
              ))}
            </Bar>
            <Line
              dataKey="pages"
              yAxisId="pages"
              type="monotone"
              stroke={PAGES_COLOR}
              strokeWidth={2.5}
              isAnimationActive={false}
              dot={(props: { cx?: number; cy?: number; index?: number }) => (
                <circle
                  key={`pages-dot-${props.index}`}
                  cx={props.cx}
                  cy={props.cy}
                  r={activeIndex === props.index ? 5.5 : 3.5}
                  fill={PAGES_COLOR}
                  stroke="var(--background)"
                  strokeWidth={2}
                  opacity={opacityFor(props.index ?? 0)}
                />
              )}
              activeDot={false}
            />
          </ComposedChart>
        </ChartContainer>

      </div>

      {/* Hover detay şeridi — sadece bir aya gelindiğinde görünür.
          Dış kapsayıcı yüksekliği ayırdığı için grafik zıplamaz. */}
      <div className="mt-3 min-h-[3.25rem]">
        {active ? (
          <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-3 sm:grid-cols-[auto_auto_minmax(0,1fr)] sm:gap-8">
            <div>
              <p className="text-xs text-white/45">
                {active.name} {year}
              </p>
              <p
                className="mt-0.5 text-sm font-medium"
                style={{ color: BOOKS_COLOR }}
              >
                {t("monthBooks", { count: active.books })}
              </p>
            </div>

            <div>
              <p className="text-xs text-white/45">{t("totalPages")}</p>
              <p
                className="mt-0.5 text-sm font-medium"
                style={{ color: PAGES_COLOR }}
              >
                {numberFormat(active.pages)}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-xs text-white/45">{t("booksThatMonth")}</p>
              <p className="mt-0.5 truncate text-sm text-white/80">
                {active.titles.length > 0 ? active.titles.join(", ") : t("none")}
              </p>
            </div>
          </div>
        ) : (
          <p className="border-t border-white/10 pt-3 text-xs text-white/45">
            {t("hoverHint")}
          </p>
        )}
      </div>
    </GlassCard>
  )
}
