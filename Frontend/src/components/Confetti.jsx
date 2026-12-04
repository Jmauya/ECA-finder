import { useState } from "react";

const COLORS = ["#F59E0B", "#EC4899", "#22C55E", "#3B82F6", "#A855F7", "#EF4444"];

// 44 small pieces that fall from the top of the screen. The CSS hides it for people who prefer less motion.
export default function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 44 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 1.8 + Math.random() * 1.4,
      turn: Math.round(Math.random() * 360),
      color: COLORS[i % COLORS.length],
    }))
  );

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.turn}deg)`,
          }}
        />
      ))}
    </div>
  );
}