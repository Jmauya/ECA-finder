import { CATEGORIES } from "../data.js";

const WHEN = [
  ["any", "Any date"],
  ["today", "Today"],
  ["week", "This week"],
];

export default function SearchFilter({ query, onQuery, category, onCategory, when, onWhen }) {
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

      <div className="chips" role="group" aria-label="When">
        <span className="chips-label">When</span>
        {WHEN.map(([value, label]) => (
          <button
            key={value}
            aria-pressed={value === when}
            className={"chip" + (value === when ? " active" : "")}
            onClick={() => onWhen(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}