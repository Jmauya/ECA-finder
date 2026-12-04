import { CATEGORIES } from "../data.js";

export default function SearchFilter({ query, onQuery, category, onCategory }) {
  return (
    <section className="filters">
      <label htmlFor="search" className="sr-only">Search events</label>
      <input
        id="search"
        className="input"
        placeholder="Search events, clubs, venues"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
      />

      <div className="chips" role="group" aria-label="Category">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            aria-pressed={c === category}
            className={"chip" + (c === category ? " active" : "")}
            onClick={() => onCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
    </section>
  );
}