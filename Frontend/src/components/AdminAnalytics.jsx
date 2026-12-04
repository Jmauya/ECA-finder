import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { shortDate } from "../data.js";

const CATEGORY_COLORS = { Tech: "#2563EB", Sports: "#D97706", Cultural: "#DB2777", Workshops: "#0D9488", "Social Service": "#E11D48" };

// Registrations per day, drawn as plain SVG (no chart library needed)
function Trend({ data }) {
  const W = 600, H = 180, P = 26;
  const max = Math.max(1, ...data.map((d) => d.count));
  const x = (i) => P + (i * (W - 2 * P)) / Math.max(1, data.length - 1);
  const y = (v) => H - P - (v / max) * (H - 2 * P);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.count)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${H - P} L${x(0)},${H - P} Z`;
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <svg className="trend" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${total} registrations over the last ${data.length} days`}>
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="var(--line)" />
      <path d={area} fill="var(--accent)" opacity="0.14" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {data.map((d, i) => d.count > 0 && (
        <circle key={d.date} cx={x(i)} cy={y(d.count)} r="4" fill="var(--accent)"><title>{`${shortDate(d.date)}: ${d.count}`}</title></circle>
      ))}
      <text x={P} y={H - 6} fontSize="12" fill="var(--muted)">{shortDate(data[0].date)}</text>
      <text x={W - P} y={H - 6} fontSize="12" fill="var(--muted)" textAnchor="end">{shortDate(data[data.length - 1].date)}</text>
      <text x={P} y={14} fontSize="12" fill="var(--muted)">peak {max}/day</text>
    </svg>
  );
}

export default function AdminAnalytics() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    api.getAdminAnalytics(days).then((d) => live && (setData(d), setError(""))).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [days]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p>Loading analytics…</p>;

  const { kpis, trend, categories, top_events, attention } = data;
  const growth = kpis.prev7 === 0 ? null : Math.round(((kpis.last7 - kpis.prev7) / kpis.prev7) * 100);
  const maxCat = Math.max(1, ...categories.map((c) => c.registered));
  const maxTop = Math.max(1, ...top_events.map((e) => Math.max(e.registered, e.saved)));

  return (
    <>
      <div className="tiles">
        <div className="tile"><span>Events</span><b>{kpis.events}</b><small>{kpis.upcoming} upcoming</small></div>
        <div className="tile"><span>Registrations</span><b>{kpis.registrations}</b><small>{kpis.students} different students</small></div>
        <div className="tile"><span>Interested (saved)</span><b>{kpis.interested}</b><small>{kpis.avg_per_event} registrations per event</small></div>
        <div className="tile">
          <span>Last 7 days</span><b>{kpis.last7}</b>
          <small>{growth === null ? "No earlier week to compare" : `${growth >= 0 ? "Up" : "Down"} ${Math.abs(growth)}% on the week before`}</small>
        </div>
      </div>

      {attention.length > 0 && (
        <section className="panel callout" aria-label="Events needing attention">
          <h2>Needs attention</h2>
          {attention.map((e) => (
            <p key={e.id}><Link to={`/event/${e.id}`}>{e.title}</Link> starts {shortDate(e.date)} with only {e.registered} registered. Send a reminder from the Notifications tab.</p>
          ))}
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>Registrations over time</h2>
          <label className="inline">Range
            <select className="input compact" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>7 days</option><option value={14}>14 days</option><option value={30}>30 days</option><option value={90}>90 days</option>
            </select>
          </label>
        </div>
        <Trend data={trend} />
      </section>

      <div className="charts">
        <section className="panel">
          <h2>By category</h2>
          {categories.length === 0 && <p>No events yet.</p>}
          {categories.map((c) => (
            <div className="bar-row" key={c.category}>
              <span className="bar-label">{c.category} <small>({c.events})</small></span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${(c.registered / maxCat) * 100}%`, background: CATEGORY_COLORS[c.category] }} />
              </span>
              <b className="bar-value">{c.registered}</b>
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Interest vs registrations</h2>
          <p className="muted">Many saves but few registrations? Send those students a reminder.</p>
          {top_events.map((e) => (
            <div className="dual" key={e.id}>
              <Link to={`/event/${e.id}`}>{e.title}</Link>
              <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(e.registered / maxTop) * 100}%` }} /></span>
              <span className="bar-track alt" aria-hidden="true"><span className="bar-fill" style={{ width: `${(e.saved / maxTop) * 100}%` }} /></span>
              <small>{e.registered} registered · {e.saved} saved</small>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}