import { useState } from "react";
import { CATEGORIES } from "../data.js";

const empty = { title: "", category: "Tech", club: "CSE Club", date: "", time: "", venue: "", description: "" };

export default function AdminDashboard({ events, addEvent, deleteEvent, postUpdate }) {
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [updateEvent, setUpdateEvent] = useState("");
  const [updateText, setUpdateText] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const run = async (action, okText) => {
    try {
      await action();
      setStatus({ type: "success", text: okText });
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => { await addEvent(form); setForm(empty); }, "Event published.");
  };

  const submitUpdate = (e) => {
    e.preventDefault();
    run(async () => { await postUpdate(updateEvent, updateText); setUpdateText(""); }, "Update posted.");
  };

  return (
    <>
      <h1>Club Admin</h1>
      {status.text && <p role="status" className={status.type}>{status.text}</p>}

      <form className="panel form" onSubmit={submit}>
        <h2>Create new event</h2>
        <label>Title<input className="input" required value={form.title} onChange={set("title")} /></label>
        <label>Category
          <select className="input" value={form.category} onChange={set("category")}>
            {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Club<input className="input" required value={form.club} onChange={set("club")} /></label>
        <label>Date<input className="input" type="date" required value={form.date} onChange={set("date")} /></label>
        <label>Time<input className="input" required placeholder="e.g. 4:00 PM" value={form.time} onChange={set("time")} /></label>
        <label>Venue<input className="input" required value={form.venue} onChange={set("venue")} /></label>
        <label className="full">Description
          <textarea className="input" rows="3" value={form.description} onChange={set("description")} />
        </label>
        <button className="btn btn-accent">Publish event</button>
      </form>

      <form className="panel form" onSubmit={submitUpdate}>
        <h2>Post an update</h2>
        <label>Event
          <select className="input" required value={updateEvent} onChange={(e) => setUpdateEvent(e.target.value)}>
            <option value="">Choose an event</option>
            {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
          </select>
        </label>
        <label>Message
          <input className="input" required value={updateText} onChange={(e) => setUpdateText(e.target.value)} />
        </label>
        <button className="btn btn-navy">Post update</button>
      </form>

      <section className="panel">
        <h2>Your events</h2>
        {events.map((ev) => (
          <div className="row" key={ev.id}>
            <span>{ev.title}</span>
            <button className="btn btn-outline" onClick={() => run(() => deleteEvent(ev.id), "Event deleted.")}>
              Delete
            </button>
          </div>
        ))}
      </section>
    </>
  );
}
