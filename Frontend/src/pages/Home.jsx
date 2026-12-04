import { useState } from "react";
import EventCard from "../components/EventCard.jsx";
import SearchFilter from "../components/SearchFilter.jsx";
import Trending from "../components/Trending.jsx";
import { daysUntil } from "../data.js";

export default function Home({ events, loading, error, saved, toggleSave }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const shown = events
    .filter(
      (e) =>
        (category === "All" || e.category === category) &&
        `${e.title} ${e.club} ${e.venue}`.toLowerCase().includes(query.toLowerCase())
    )
    // upcoming events first (soonest on top), finished events last
    .sort((a, b) => {
      const da = daysUntil(a.date);
      const db = daysUntil(b.date);
      if ((da < 0) !== (db < 0)) return da < 0 ? 1 : -1;
      return da < 0 ? db - da : da - db;
    });

  const noFilters = query === "" && category === "All";

  return (
    <>
      <section className="hero">
        <div className="hero-row">
          <div>
            <h1>Find your next campus event</h1>
            <p>Clubs, workshops, sports and cultural programs, all in one place.</p>
          </div>
        </div>
      </section>

      <SearchFilter
        query={query}
        onQuery={setQuery}
        category={category}
        onCategory={setCategory}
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
            <p>No events match your search. Try a different keyword or category.</p>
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