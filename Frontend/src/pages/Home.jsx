import { useState } from "react";
import EventCard from "../components/EventCard.jsx";
import SearchFilter from "../components/SearchFilter.jsx";

export default function Home({ events, loading, error, saved, toggleSave }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const shown = events.filter(
    (e) =>
      (category === "All" || e.category === category) &&
      `${e.title} ${e.club} ${e.venue}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <section className="hero">
        <h1>Find your next campus event</h1>
        <p>Clubs, workshops, sports and cultural programs, all in one place.</p>
      </section>
      <SearchFilter query={query} onQuery={setQuery} category={category} onCategory={setCategory} />
      {loading ? (
        <p>Loading events...</p>
      ) : error ? (
        <p role="alert" className="error">{error}</p>
      ) : shown.length === 0 ? (
        <p>No events match your search. Try a different keyword or category.</p>
      ) : (
        <div className="grid">
          {shown.map((e) => (
            <EventCard key={e.id} event={e} saved={saved.includes(e.id)} onToggleSave={toggleSave} />
          ))}
        </div>
      )}
    </>
  );
}
