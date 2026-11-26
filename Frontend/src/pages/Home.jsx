import { useState } from "react";
import { useNavigate } from "react-router-dom";
import EventCard from "../components/EventCard.jsx";
import SearchFilter from "../components/SearchFilter.jsx";
import Trending from "../components/Trending.jsx";
import { daysUntil, isUpcoming } from "../data.js";

export default function Home({ events, loading, error, saved, toggleSave }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [when, setWhen] = useState("any"); // any | today | week
  const [message, setMessage] = useState("");

  const matchesWhen = (e) => {
    const n = daysUntil(e.date);
    if (when === "today") return n === 0;
    if (when === "week") return n >= 0 && n <= 6; // today and the next 6 days
    return true;
  };

  const shown = events
    .filter(
      (e) =>
        (category === "All" || e.category === category) &&
        matchesWhen(e) &&
        `${e.title} ${e.club} ${e.venue}`.toLowerCase().includes(query.toLowerCase())
    )
    // upcoming events first (soonest on top), finished events last
    .sort((a, b) => {
      const da = daysUntil(a.date);
      const db = daysUntil(b.date);
      if ((da < 0) !== (db < 0)) return da < 0 ? 1 : -1;
      return da < 0 ? db - da : da - db;
    });

  const surprise = () => {
    const upcoming = events.filter(isUpcoming);
    if (upcoming.length === 0) {
      setMessage("There are no upcoming events right now.");
      return;
    }
    const pick = upcoming[Math.floor(Math.random() * upcoming.length)];
    navigate(`/event/${pick.id}`);
  };

  const noFilters = query === "" && category === "All" && when === "any";

  return (
    <>
      <section className="hero">
        <div className="hero-row">
          <div>
            <h1>Find your next campus event</h1>
            <p>Clubs, workshops, sports and cultural programs, all in one place.</p>
          </div>
          <button className="btn btn-accent btn-lg" onClick={surprise}>Surprise me</button>
        </div>
        {message && <p role="status" className="note">{message}</p>}
      </section>

      <SearchFilter
        query={query}
        onQuery={setQuery}
        category={category}
        onCategory={setCategory}
        when={when}
        onWhen={setWhen}
      />

      {loading ? (
        <p>Loading events...</p>
      ) : error ? (
        <p role="alert" className="error">{error}</p>
      ) : (
        <>
          {noFilters && <Trending events={events} />}
          <h2 className="section-title">All events</h2>
          {shown.length === 0 ? (
            <p>No events match your search. Try a different keyword, category or date.</p>
          ) : (
            <div className="grid">
              {shown.map((e) => (
                <EventCard key={e.id} event={e} saved={saved.includes(e.id)} onToggleSave={toggleSave} />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}