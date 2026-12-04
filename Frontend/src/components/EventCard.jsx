import { Link } from "react-router-dom";
import EventImage from "./EventImage.jsx";
import { countdown } from "../data.js";

const thumbBox = { position: "relative", overflow: "hidden", height: "auto", aspectRatio: "12 / 5" };

export default function EventCard({ event, saved, onToggleSave }) {
  const when = countdown(event.date); // "Today!", "In 3 days", "Past event" ...

  return (
    <article className={"card" + (when.kind === "past" ? " past" : "")}>
      <div className="card-thumb" style={{ ...thumbBox, background: event.color }}>
        <EventImage key={event.id + (event.image || "")} event={event} />
        <span className={"count-chip " + when.kind}>{when.text}</span>
      </div>
      <div className="card-body">
        <h3><Link to={`/event/${event.id}`}>{event.title}</Link></h3>
        <div>{event.venue} · {event.time}</div>
        <div className="counts">
          <b>{event.registered_count ?? 0}</b> going · <b>{event.saved_count ?? 0}</b> interested
        </div>
        <div className="card-actions">
          <Link className="btn btn-navy" to={`/event/${event.id}`}>View details</Link>
          <button
            className={"btn btn-outline" + (saved ? " btn-on" : "")}
            aria-pressed={saved}
            onClick={() => onToggleSave(event.id)}
          >
            Interested
          </button>
        </div>
      </div>
    </article>
  );
}