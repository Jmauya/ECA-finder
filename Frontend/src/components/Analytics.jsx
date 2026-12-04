import { CATEGORIES } from "../data.js";

const CATEGORY_COLORS = {
  Tech: "#2563EB",
  Sports: "#D97706",
  Cultural: "#DB2777",
  Workshops: "#0D9488",
  "Social Service": "#E11D48",
};

// Charts for a club admin: registrations per event and per category
export default function Analytics({ events }) {
  const total = events.reduce((sum, e) => sum + e.registered_count, 0);
  const interested = events.reduce((sum, e) => sum + (e.saved_count || 0), 0);

  const byEvent = [...events].sort((a, b) => b.registered_count - a.registered_count);
  const maxEvent = Math.max(1, ...byEvent.map((e) => e.registered_count));

  const byCategory = CATEGORIES.filter((c) => c !== "All").map((name) => ({
    name,
    value: events.filter((e) => e.category === name).reduce((sum, e) => sum + e.registered_count, 0),
  }));
  const maxCategory = Math.max(1, ...byCategory.map((c) => c.value));

  const best = byEvent[0] && byEvent[0].registered_count > 0 ? byEvent[0].title : "None yet";

  return (
    <>
      <div className="tiles">
        <div className="tile"><span>Events</span><b>{events.length}</b></div>
        <div className="tile"><span>Total registrations</span><b>{total}</b></div>
        <div className="tile"><span>Total interested</span><b>{interested}</b></div>
        <div className="tile"><span>Most popular</span><b className="tile-text">{best}</b></div>
      </div>

      <div className="charts">
        <section className="panel">
          <h2>Registrations per event</h2>
          {byEvent.length === 0 && <p>No events yet.</p>}
          {byEvent.map((e) => (
            <div className="bar-row" key={e.id}>
              <span className="bar-label">{e.title}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${(e.registered_count / maxEvent) * 100}%` }} />
              </span>
              <b className="bar-value">{e.registered_count}</b>
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Registrations per category</h2>
          <div className="cols">
            {byCategory.map((c) => (
              <div className="col" key={c.name}>
                <b>{c.value}</b>
                <span
                  className="col-bar"
                  aria-hidden="true"
                  style={{ height: `${(c.value / maxCategory) * 170}px`, background: CATEGORY_COLORS[c.name] }}
                />
                <span className="col-label">{c.name}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}