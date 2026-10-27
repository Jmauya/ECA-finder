import { Link } from "react-router-dom";
import EventCard from "../components/EventCard.jsx";

export default function SavedEvents({ events, loading, saved, registered, toggleSave }) {
  const mine = events.filter((e) => saved.includes(e.id) || registered.includes(e.id));
  return (
    <>
      <h1>My Events</h1>
      {loading ? (
        <p>Loading...</p>
      ) : mine.length === 0 ? (
        <p>You have no saved events yet. <Link to="/">Browse events</Link> to get started.</p>
      ) : (
        <div className="grid">
          {mine.map((e) => (
            <EventCard key={e.id} event={e} saved={saved.includes(e.id)} onToggleSave={toggleSave} />
          ))}
        </div>
      )}
    </>
  );
}
