// A round badge with the person's initials. The colour comes from their name.
const COLORS = ["#c2410c", "#312e81", "#0f766e", "#be185d", "#a16207", "#1d4ed8"];

export default function Avatar({ name = "", size = 36 }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  const color = COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % COLORS.length];
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, background: color, fontSize: size * 0.4 }}>
      {initials}
    </span>
  );
}