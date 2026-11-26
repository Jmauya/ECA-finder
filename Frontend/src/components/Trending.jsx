import { Link } from "react-router-dom";
import EventImage from "./EventImage.jsx";
import { countdown, isUpcoming } from "../data.js";

// "Most popular": the 3 upcoming events with the most people going
export default function Trending({ events }) {
  const top = events
    .filter((e) => isUpcoming(e) && e.registered_count > 0)
    .sort((a, b) => b.registered_count - a.registered_count)
    .slice(0, 3);

  if (top.length === 0) return null;

  return (
    <section aria-labelledby="trending-title">
      <h2 id="trending-title" className="section-title">Most popular</h2>
      <div className="trending">
        {top.map((e, i) => (
          <Link key={e.id} to={`/event/${e.id}`} className="rank-card">
            <span className="rank">{i + 1}</span>
            <span className="rank-thumb" style={{ background: e.color }}>
              <EventImage key={e.id + (e.image || "")} event={e} showDate={false} artSize={30} />
            </span>
            <span>
              <b>{e.title}</b>
              <br />
              <small>{e.registered_count} going · {countdown(e.date).text.toLowerCase()}</small>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}