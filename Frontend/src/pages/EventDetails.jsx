
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { daysUntil, formatDate, startsIn } from "../data.js";
import { googleCalendarUrl } from "../calendar.js";
import EventImage from "../components/EventImage.jsx";
import Confetti from "../components/Confetti.jsx";
import Discussion from "../components/Discussion.jsx";

const bannerBox = {
  position: "relative",
  overflow: "hidden",
  height: "auto",
  aspectRatio: "12 / 5",
  borderRadius: 12,
  marginBottom: 16,
};

export default function EventDetails({ events, loading, error, saved, registered, toggleSave, toggleRegister }) {
  const { id } = useParams();
  const [party, setParty] = useState(0);
  const [toast, setToast] = useState(null);

  // hide the message (and the confetti) after a few seconds
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      setToast(null);
      setParty(0);
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const event = events.find((e) => String(e.id) === id);

  if (loading) return <p>Loading event...</p>;
  if (error) return <p role="alert" className="error">{error}</p>;
  if (!event) return <p>Event not found. <Link to="/">Back to events</Link></p>;

  const isReg = registered.includes(event.id);
  const isSaved = saved.includes(event.id);
  const past = daysUntil(event.date) < 0;

  const say = (text) => setToast({ text, at: Date.now() });

  const handleGoing = async () => {
    const wasGoing = isReg;
    const done = await toggleRegister(event.id);
    if (done && !wasGoing) {
      setParty((n) => n + 1);
      say("You are going! See you there.");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      say("Link copied.");
    } catch {
      say("Could not copy. Copy the address from the browser bar instead.");
    }
  };

  const whatsapp =
    "https://wa.me/?text=" +
    encodeURIComponent(`${event.title} - ${formatDate(event.date)}, ${event.time}, ${event.venue}\n${window.location.href}`);

  return (
    <div className="detail">
      {party > 0 && <Confetti key={party} />}
      {toast && <p role="status" className="toast">{toast.text}</p>}

      <div>
        <div style={{ ...bannerBox, background: event.color }}>
          <EventImage
            key={event.id + (event.image || "")}
            event={event}
            alt={`${event.title} photo`}
            showDate={false}
            artSize={120}
          />
        </div>

        <span className={"pill" + (past ? " past" : "")}>{startsIn(event.date)}</span>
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

        <Discussion eventId={event.id} />
      </div>

      <aside className="panel side">
        <div><b>Date</b><br />{formatDate(event.date)}</div>
        <div><b>Time</b><br />{event.time}</div>
        <div><b>Venue</b><br />{event.venue}</div>

        <div className="counts">
          <b>{event.registered_count}</b> going · <b>{event.saved_count ?? 0}</b> interested
        </div>

        <button
          className={"btn " + (isReg ? "btn-outline btn-on" : "btn-accent")}
          aria-pressed={isReg}
          disabled={past}
          onClick={handleGoing}
        >
          {past ? (isReg ? "You were registered" : "Event has ended") : isReg ? "You are going" : "I am going"}
        </button>

        <button
          className={"btn btn-outline" + (isSaved ? " btn-on" : "")}
          aria-pressed={isSaved}
          onClick={() => toggleSave(event.id)}
        >
          Interested
        </button>

        <hr />
        <b>Share</b>

        <div className="share-row">
          <a className="btn btn-wa" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <button className="btn btn-outline" onClick={copyLink}>Copy link</button>
        </div>

        <a
          className="btn btn-outline"
          href={googleCalendarUrl(event)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Add to calendar
        </a>
        <small className="muted">Opens Google Calendar in a new tab.</small>
      </aside>
    </div>
  );
}