import { Link } from "react-router-dom";
import { shortDate } from "../data.js";

export default function EventCard({ event, saved, onToggleSave }) {
  return (
    <article className="card">
      <div className="card-thumb" style={{ background: event.color }}>
        <span className="badge">{shortDate(event.date)}</span>
      </div>
      <div className="card-body">
        <div className="meta">{event.category} · {event.club}</div>
        <h3><Link to={`/event/${event.id}`}>{event.title}</Link></h3>
        <div>{event.venue} · {event.time}</div>
        <div className="card-actions">
          <Link className="btn btn-navy" to={`/event/${event.id}`}>View details</Link>
          <button className="btn btn-outline" onClick={() => onToggleSave(event.id)}>
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </article>
  );
}
