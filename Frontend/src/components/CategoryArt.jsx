// Simple line pictures for each category. Shown on the colored block when an event has no photo.
export const ART = {
  Tech: (
    <>
      <rect x="18" y="22" width="64" height="42" rx="4" />
      <path d="M10 74 H90" />
      <path d="M40 36 L30 43 L40 50" />
      <path d="M60 36 L70 43 L60 50" />
    </>
  ),
  Sports: (
    <>
      <circle cx="50" cy="50" r="32" />
      <polygon points="50,38 61,46 57,59 43,59 39,46" />
      <path d="M50 38 V19 M61 46 L79 40 M57 59 L68 75 M43 59 L32 75 M39 46 L21 40" />
    </>
  ),
  Cultural: (
    <>
      <circle cx="36" cy="72" r="11" />
      <path d="M47 72 V26" />
      <path d="M47 26 Q70 28 74 48" />
    </>
  ),
  Workshops: (
    <>
      <rect x="16" y="32" width="68" height="44" rx="6" />
      <circle cx="50" cy="54" r="14" />
      <path d="M36 32 L42 22 H58 L64 32" />
    </>
  ),
  "Social Service": (
    <path d="M50 80 C8 52 20 22 40 27 C46 28 50 34 50 34 C50 34 54 28 60 27 C80 22 92 52 50 80 Z" />
  ),
  default: (
    <>
      <rect x="18" y="26" width="64" height="54" rx="6" />
      <path d="M18 44 H82 M36 18 V32 M64 18 V32" />
    </>
  ),
};

export default function CategoryArt({ category, size = 72 }) {
  return (
    <svg
      className="cat-art"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ART[category] || ART.default}
    </svg>
  );
}