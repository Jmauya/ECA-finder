import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { daysUntil } from "../data.js";

// Soft bubbles that drift up the sides of the page as you scroll.
// Pop one to hear how soon the next event is.
const BUBBLES = [
  { left: "1%", size: 46, speed: 0.35, start: 0.15 },
  { left: "5%", size: 32, speed: 0.6, start: 0.55 },
  { left: "9%", size: 56, speed: 0.25, start: 0.85 },
  { left: "86%", size: 40, speed: 0.45, start: 0.3 },
  { left: "91%", size: 54, speed: 0.3, start: 0.7 },
  { left: "95%", size: 34, speed: 0.55, start: 0.05 },
];

function reminder(events, registered) {
  const next = events
    .filter((e) => daysUntil(e.date) >= 0 && !registered.includes(e.id))
    .sort((a, b) => daysUntil(a.date) - daysUntil(b.date))[0];
  if (!next) return { text: "No new events coming up. You're all caught up!", id: null };
  const n = daysUntil(next.date);
  const when = n === 0 ? "is today" : n === 1 ? "is tomorrow" : `is ${n} days away`;
  return { text: `The next event, ${next.title}, ${when}. Register now!`, id: next.id };
}

export default function ScrollBubbles({ events }) {
  const { registered } = useAuth();
  const nodes = useRef([]);
  const [popped, setPopped] = useState([]);
  const [message, setMessage] = useState(null);

  // move the bubbles as the page scrolls
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const place = () => {
      frame = 0;
      const h = window.innerHeight;
      BUBBLES.forEach((b, i) => {
        const el = nodes.current[i];
        if (!el) return;
        const travel = h + b.size;
        const offset = still ? b.start * travel : (b.start * travel + window.scrollY * b.speed) % travel;
        el.style.transform = `translate3d(0, ${h - offset}px, 0)`;
      });
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(place); };
    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      cancelAnimationFrame(frame);
    };
  }, []);

  // hide the message after a few seconds
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 8000);
    return () => clearTimeout(timer);
  }, [message]);

  const pop = (i) => {
    setPopped((p) => [...p, i]);
    setMessage(reminder(events, registered));
    setTimeout(() => setPopped((p) => p.filter((x) => x !== i)), 3500); // the bubble comes back
  };

  return (
    <>
      <div className="bubbles">
        {BUBBLES.map((b, i) => (
          <div key={i} className="bubble-pos" ref={(el) => (nodes.current[i] = el)} style={{ left: b.left, width: b.size, height: b.size }}>
            {!popped.includes(i) && (
              <button
                className="bubble"
                tabIndex={i === 0 ? 0 : -1}
                aria-label="Pop the bubble to see when the next event is"
                style={{ animationDelay: `${i * -0.8}s` }}
                onClick={() => pop(i)}
              />
            )}
          </div>
        ))}
      </div>

      {message && (
        <p role="status" className="bubble-msg">
          <span>{message.text}</span>
          {message.id && <Link className="btn btn-accent" to={`/event/${message.id}`} onClick={() => setMessage(null)}>Register now</Link>}
          <button className="link-btn" aria-label="Close message" onClick={() => setMessage(null)}>✕</button>
        </p>
      )}
    </>
  );
}