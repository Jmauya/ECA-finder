import { useEffect, useRef } from "react";

// Small friends for the login page. Their eyes follow your cursor,
// they cover their eyes while you type a password, and they shake on a wrong login.
const Eye = ({ x, y }) => (
  <g data-eye transform={`translate(${x} ${y})`}>
    <g className="ball">
      <circle r="12" fill="#fff" />
      <circle className="pupil" r="6" fill="#111827" />
    </g>
    <path className="shut" d="M-10 0 Q0 7 10 0" fill="none" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
  </g>
);

const Mouth = ({ x, y, color }) => (
  <>
    <path className="smile" d={`M${x} ${y} q15 12 30 0`} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
    <path className="frown" d={`M${x} ${y + 8} q15 -12 30 0`} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
  </>
);

export default function LoginMascots({ mode = "idle" }) {
  const svg = useRef(null);

  useEffect(() => {
    const look = (e) => {
      const root = svg.current;
      if (!root) return;
      root.querySelectorAll("[data-eye]").forEach((eye) => {
        const box = eye.querySelector(".ball").getBoundingClientRect();
        const dx = e.clientX - (box.left + box.width / 2);
        const dy = e.clientY - (box.top + box.height / 2);
        const dist = Math.hypot(dx, dy) || 1;
        const reach = (Math.min(dist, 140) / 140) * 5; // pupils move at most 5 units
        eye.querySelector(".pupil").style.transform = `translate(${(dx / dist) * reach}px, ${(dy / dist) * reach}px)`;
      });
    };
    window.addEventListener("pointermove", look);
    return () => window.removeEventListener("pointermove", look);
  }, []);

  return (
    <svg ref={svg} className={`mascots mode-${mode}`} viewBox="0 0 480 360" aria-hidden="true" focusable="false">
      <ellipse cx="240" cy="346" rx="200" ry="9" fill="currentColor" opacity="0.1" />

      <g className="char" style={{ "--d": "0s" }}>
        <rect x="190" y="40" width="130" height="300" rx="24" fill="#312e81" />
        <Eye x={228} y={92} /><Eye x={282} y={92} />
        <Mouth x={240} y={132} color="#fff" />
      </g>
      <g className="char" style={{ "--d": "0.5s" }}>
        <path d="M40 340 V268 a90 90 0 0 1 180 0 V340 Z" fill="#ea580c" />
        <Eye x={96} y={262} /><Eye x={160} y={262} />
        <Mouth x={113} y={296} color="#111827" />
      </g>
      <g className="char" style={{ "--d": "1s" }}>
        <rect x="250" y="168" width="112" height="172" rx="56" fill="#facc15" />
        <Eye x={288} y={218} /><Eye x={326} y={218} />
        <Mouth x={292} y={256} color="#111827" />
      </g>
      <g className="char" style={{ "--d": "1.5s" }}>
        <circle cx="396" cy="285" r="55" fill="#f9a8d4" />
        <Eye x={376} y={278} /><Eye x={416} y={278} />
        <Mouth x={381} y={304} color="#111827" />
      </g>
    </svg>
  );
} 