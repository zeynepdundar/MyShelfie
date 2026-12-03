/**
 * Kitaplardan yılbaşı ağacı: üst üste yatan kitaplar, tepede altın yıldız.
 * Renkler logodaki kitap paletinden. Dekoratif değilse `label` verin.
 */
export function BookTree({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 6 64 64"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {/* Yıldız %65 ölçekte, tepedeki kitaba yakın */}
      <path d="M32 1.5l3 6.1 6.7 1-4.85 4.7 1.15 6.65L32 16.8l-6 3.15 1.15-6.65L22.3 8.6l6.7-1z" fill="#e7b85b" transform="translate(32 14) scale(0.65) translate(-32 -11)" />
      <rect x="24.5" y="21" width="15" height="9" rx="1.8" fill="#be8a9b" />
      <path d="M28.5 25.5h7" stroke="#8a5566" strokeWidth="1" strokeLinecap="round" />
      <rect x="20" y="31" width="24" height="8" rx="1.6" fill="#4f7350" />
      <path d="M22 33.5h20" stroke="#3e5a40" strokeWidth="0.8" />
      <rect x="15" y="40" width="32" height="9" rx="1.6" fill="#f3ead8" />
      <rect x="15" y="40" width="4.5" height="9" rx="1.2" fill="#3d5a7a" />
      <path d="M20.5 42.5h25M20.5 44.5h25M20.5 46.5h25" stroke="#cfc3ab" strokeWidth="0.6" />
      <rect x="13" y="50" width="36" height="9" rx="1.6" fill="#2d3a5c" />
      <path d="M15 52.5h32" stroke="#1f2942" strokeWidth="0.8" />
      <circle cx="21" cy="54.5" r="1.8" fill="#e7b85b" />
      <rect x="9" y="60" width="46" height="9" rx="1.8" fill="#d9ad57" />
      <rect x="11.5" y="61.8" width="42" height="5.4" rx="1" fill="#f5eedd" />
      <path d="M11.5 63.2h42M11.5 64.6h42M11.5 66h42" stroke="#d8ccb2" strokeWidth="0.5" />
    </svg>
  );
}
