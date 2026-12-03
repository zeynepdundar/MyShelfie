/**
 * Kitaplardan yılbaşı ağacı: sırtı bize dönük, üst üste dört ciltli kitap;
 * sağda sayfa blokları, sırtlarda altın süslemeler, tepede altın yıldız.
 * Küçük boyutlarda (≈32px altı) `simple` verin: süslemeler ve sayfa çizgileri
 * kaybolacağı için çizilmez, siluet aynı kalır. Dekoratif değilse `label` verin.
 */

const GOLD = "#d9ad57";
const PAPER = "#f6eedd";
const PAPER_LINE = "#d9ccb2";

interface BookSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Sayfa bloğunun genişliği (kitabın sağ ucu). */
  pages: number;
  cover: string;
  /** Alt kenar gölgesi / sırt bandı tonu. */
  shade: string;
}

const BOOKS: Record<"pink" | "green" | "navy" | "cream", BookSpec> = {
  pink: { x: 20, y: 26.5, w: 27, h: 9, pages: 6.5, cover: "#c48c9c", shade: "#a26f7f" },
  green: { x: 16, y: 36, w: 35, h: 10, pages: 7.5, cover: "#4a7350", shade: "#3a5b3f" },
  navy: { x: 12.5, y: 46.5, w: 41, h: 10, pages: 8, cover: "#2f4266", shade: "#23324f" },
  cream: { x: 8.5, y: 57, w: 47, h: 10, pages: 8.5, cover: "#efe2c4", shade: "#d8c7a2" },
};

function Book({ b, simple }: { b: BookSpec; simple?: boolean }) {
  const pageX = b.x + b.w - b.pages;
  const inset = 1.1;
  const lines = simple ? [] : [0.3, 0.5, 0.7].map((f) => b.y + inset + (b.h - 2 * inset) * f);
  return (
    <g>
      {/* Kapak (sayfaları üstten ve alttan sarar) */}
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={2.2} fill={b.cover} />
      {/* Alt kenarda hafif gölge */}
      <rect x={b.x + 0.6} y={b.y + b.h - 1.3} width={b.w - 1.2} height={1.3} rx={0.6} fill={b.shade} opacity={0.55} />
      {/* Sayfa bloğu */}
      <rect x={pageX} y={b.y + inset} width={b.pages - 0.7} height={b.h - 2 * inset} rx={0.9} fill={PAPER} stroke={b.shade} strokeWidth={0.35} />
      {lines.map((y) => (
        <path key={y} d={`M${pageX + 0.8} ${y}h${b.pages - 2.3}`} stroke={PAPER_LINE} strokeWidth={0.45} strokeLinecap="round" />
      ))}
      {!simple && (
        <>
          {/* Sırttaki altın bantlar: sol uçta ve sayfaların hemen önünde */}
          <path d={`M${b.x + 2.4} ${b.y + 1.6}v${b.h - 3.2}M${pageX - 1.6} ${b.y + 1.6}v${b.h - 3.2}`} stroke={GOLD} strokeWidth={0.55} strokeLinecap="round" opacity={0.85} />
        </>
      )}
    </g>
  );
}

/** Altın dal: yatay sap, iki yana yaprak çiftleri ve uçta bir yaprak. `dir` sapın yönü. */
function Sprig({ x, y, len, dir = 1 }: { x: number; y: number; len: number; dir?: 1 | -1 }) {
  const end = x + dir * len;
  const pairs = [0.38, 0.7].map((f) => x + dir * len * f);
  const leaf = (cx: number, cy: number, angle: number) => (
    <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={1.25} ry={0.5} transform={`rotate(${angle} ${cx} ${cy})`} fill={GOLD} />
  );
  return (
    <g>
      <path d={`M${x} ${y}H${end}`} stroke={GOLD} strokeWidth={0.5} strokeLinecap="round" />
      {pairs.flatMap((lx) => [
        leaf(lx + dir * 0.75, y - 0.75, dir * 38),
        leaf(lx + dir * 0.75, y + 0.75, dir * -38),
      ])}
      {leaf(end + dir * 0.9, y, 0)}
    </g>
  );
}

/** Dört köşeli küçük altın yıldız (krem kitabın ortası). */
function Sparkle({ x, y, r }: { x: number; y: number; r: number }) {
  const s = r * 0.28;
  return (
    <path
      d={`M${x} ${y - r}Q${x + s} ${y - s} ${x + r} ${y}Q${x + s} ${y + s} ${x} ${y + r}Q${x - s} ${y + s} ${x - r} ${y}Q${x - s} ${y - s} ${x} ${y - r}z`}
      fill={GOLD}
    />
  );
}

export function BookTree({ className, label, simple }: { className?: string; label?: string; simple?: boolean }) {
  const { pink, green, navy, cream } = BOOKS;
  // Süslemeler sırtın (sayfa bloğu hariç) ortasına yerleşir
  const mid = (b: BookSpec) => b.x + (b.w - b.pages) / 2;
  const cy = (b: BookSpec) => b.y + b.h / 2 - 0.3;

  return (
    <svg
      viewBox="0 8 64 64"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {/* Yıldız */}
      <path
        d="M32 1.5l3 6.1 6.7 1-4.85 4.7 1.15 6.65L32 16.8l-6 3.15 1.15-6.65L22.3 8.6l6.7-1z"
        fill="#e2b14f"
        transform="translate(33 19.6) scale(0.6) translate(-32 -11)"
      />

      <Book b={cream} simple={simple} />
      <Book b={navy} simple={simple} />
      <Book b={green} simple={simple} />
      <Book b={pink} simple={simple} />

      {!simple && (
        <>
          {/* Pembe: tek dal */}
          <Sprig x={mid(pink) - 4.5} y={cy(pink)} len={9} />
          {/* Yeşil: ortadan iki yana açılan dallar */}
          <Sprig x={mid(green) - 1} y={cy(green)} len={8} dir={-1} />
          <Sprig x={mid(green) + 1} y={cy(green)} len={8} />
          {/* Lacivert: altın çerçeve */}
          <rect
            x={navy.x + 4.2}
            y={navy.y + 2.4}
            width={navy.w - navy.pages - 7.8}
            height={navy.h - 5}
            rx={0.9}
            fill="none"
            stroke={GOLD}
            strokeWidth={0.6}
          />
          {/* Krem: ortada yıldız, iki yanda dallar */}
          <Sparkle x={mid(cream)} y={cy(cream)} r={2.6} />
          <Sprig x={mid(cream) - 3.4} y={cy(cream)} len={9} dir={-1} />
          <Sprig x={mid(cream) + 3.4} y={cy(cream)} len={9} />
        </>
      )}
    </svg>
  );
}
