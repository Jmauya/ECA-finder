import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES, formatDate, todayISO } from "../data.js";
import { api } from "../api.js";

const INITIAL = { q: "", club: "", categories: [], from: "", to: "", status: "any", sort: "date", minReg: "", maxReg: "", mine: false };
const SORTS = [["date", "Soonest first"], ["date_desc", "Latest first"], ["popular", "Most registered"], ["interest", "Most interested"]];

const plusDays = (n) => {
  const d = new Date(todayISO() + "T00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function AdvancedSearch({ showMine = false }) {
  const [f, setF] = useState(INITIAL);
  const [rows, setRows] = useState([]);
  const [state, setState] = useState("loading"); // loading | ready | error
  const seq = useRef(0);

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const toggleCat = (c) => setF((p) => ({ ...p, categories: p.categories.includes(c) ? p.categories.filter((x) => x !== c) : [...p.categories, c] }));
  const active = Object.keys(INITIAL).filter((k) => JSON.stringify(f[k]) !== JSON.stringify(INITIAL[k])).length;

  // wait 300ms after typing, and ignore answers that arrive late
  useEffect(() => {
    const id = ++seq.current;
    setState("loading");
    const timer = setTimeout(async () => {
      try {
        const data = await api.searchEvents({
          q: f.q, club: f.club, category: f.categories.join(","), from: f.from, to: f.to,
          status: f.status, sort: f.sort, min_reg: f.minReg, max_reg: f.maxReg, mine: f.mine ? "1" : "",
        });
        if (id === seq.current) { setRows(data); setState("ready"); }
      } catch {
        if (id === seq.current) setState("error");
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [f]);

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <h2>Find events</h2>
          <div className="chips">
            <button className="chip" onClick={() => setF({ ...INITIAL, status: "upcoming", from: todayISO(), to: plusDays(7) })}>Next 7 days</button>
            <button className="chip" onClick={() => setF({ ...INITIAL, status: "upcoming", maxReg: "2", sort: "date" })}>Low sign-ups</button>
            <button className="chip" disabled={!active} onClick={() => setF(INITIAL)}>Clear{active ? ` (${active})` : ""}</button>
          </div>
        </div>

        <div className="search-grid">
          <label>Keyword<input className="input" placeholder="Title, description, club or venue" value={f.q} onChange={set("q")} /></label>
          <label>Club<input className="input" value={f.club} onChange={set("club")} /></label>
          <label>From<input className="input" type="date" value={f.from} onChange={set("from")} /></label>
          <label>To<input className="input" type="date" value={f.to} onChange={set("to")} /></label>
          <label>Status
            <select className="input" value={f.status} onChange={set("status")}>
              <option value="any">Any</option><option value="upcoming">Upcoming</option><option value="past">Past</option>
            </select>
          </label>
          <label>Sort by
            <select className="input" value={f.sort} onChange={set("sort")}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label>Registered at least<input className="input" type="number" min="0" value={f.minReg} onChange={set("minReg")} /></label>
          <label>Registered at most<input className="input" type="number" min="0" value={f.maxReg} onChange={set("maxReg")} /></label>
        </div>

        <div className="chips" role="group" aria-label="Category" style={{ marginTop: 14 }}>
          {CATEGORIES.filter((c) => c !== "All").map((c) => (
            <button key={c} aria-pressed={f.categories.includes(c)} className={"chip" + (f.categories.includes(c) ? " active" : "")} onClick={() => toggleCat(c)}>{c}</button>
          ))}
          {showMine && <label className="inline"><input type="checkbox" checked={f.mine} onChange={set("mine")} /> Only my events</label>}
        </div>
      </section>

      <section className="panel" aria-live="polite">
        <h2>{state === "ready" ? `${rows.length} event${rows.length === 1 ? "" : "s"}` : "Results"}</h2>
        {state === "loading" && <p>Searching…</p>}
        {state === "error" && <p className="error">Search failed. Check that the Flask server is running.</p>}
        {state === "ready" && rows.length === 0 && <p>No events match. Try removing a filter.</p>}
        {state === "ready" && rows.map((e) => (
          <div className="row result" key={e.id}>
            <div>
              <Link to={`/event/${e.id}`}><b>{e.title}</b></Link>
              <div className="muted">{formatDate(e.date)} · {e.time} · {e.venue} · {e.club}</div>
            </div>
            <div className="result-meta">
              <span className="tag">{e.category}</span>
              <small>{e.registered_count} registered · {e.saved_count} saved</small>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}