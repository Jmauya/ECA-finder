import { useParams, Link } from "react-router-dom";
import { formatDate } from "../data.js";

export default function EventDetails({ events, loading, error, saved, registered, toggleSave, toggleRegister }) {
  const { id } = useParams();
  const event = events.find((e) => String(e.id) === id);
  if (loading) return <p>Loading event...</p>;
  if (error) return <p role="alert" className="error">{error}</p>;
  if (!event) return <p>Event not found. <Link to="/">Back to events</Link></p>;

  const isReg = registered.includes(event.id);
  const isSaved = saved.includes(event.id);

  return (
    <div className="detail">
      <div>
        <div className="banner" style={{ background: event.color }} />
        <div className="meta">{event.category} · {event.club}</div>
        <h1>{event.title}</h1>
        <p className="lead">{event.description}</p>
        <section className="panel">
          <h2>Updates from the organizer</h2>
          {event.updates.length ? (
            <ul>{event.updates.map((u, i) => <li key={i}>{u}</li>)}</ul>
          ) : (
            <p>No updates yet.</p>
          )}
        </section>
      </div>
      <aside className="panel side">
        <div><b>Date</b><br />{formatDate(event.date)}</div>
        <div><b>Time</b><br />{event.time}</div>
        <div><b>Venue</b><br />{event.venue}</div>
        <div><b>Organizer</b><br />{event.club}</div>
        <button className={"btn " + (isReg ? "btn-outline" : "btn-accent")} onClick={() => toggleRegister(event.id)}>
          {isReg ? "Cancel registration" : "Register now"}
        </button>
        <button className="btn btn-outline" onClick={() => toggleSave(event.id)}>
          {isSaved ? "Remove from My Events" : "Save to My Events"}
        </button>
      </aside>
    </div>
  );
}
