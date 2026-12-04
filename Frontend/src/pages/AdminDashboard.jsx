import { useState } from "react";
import { CATEGORIES } from "../data.js";
import { useAuth } from "../AuthContext.jsx";
import { api } from "../api.js";
import AdminAnalytics from "../components/AdminAnalytics.jsx";
import AdvancedSearch from "../components/AdvancedSearch.jsx";
import NotificationCenter from "../components/NotificationCenter.jsx";
import "../admin.css";

const empty = { title: "", category: "Tech", date: "", time: "", venue: "", description: "" };
const TABS = [
  ["events", "Events"],
  ["analytics", "Analytics"],
  ["search", "Find events"],
  ["notifications", "Notifications"],
];
const thumb = { width: 48, height: 48, borderRadius: 8, objectFit: "cover", flexShrink: 0 };

export default function AdminDashboard({ events, addEvent, deleteEvent, postUpdate, changeImage }) {
  const { user } = useAuth();
  const mine = events.filter((e) => e.created_by === user.id); // only this admin's own events

  const [tab, setTab] = useState("events"); // events | analytics | search | notifications
  const [form, setForm] = useState(empty);
  const [imageFile, setImageFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // changing the key clears the file input
  const [status, setStatus] = useState({ type: "", text: "" });
  const [updateEvent, setUpdateEvent] = useState("");
  const [updateText, setUpdateText] = useState("");
  const [students, setStudents] = useState({ id: null, list: [] });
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
    run(async () => {
      await addEvent(form, imageFile);
      setForm(empty);
      setImageFile(null);
      setFileKey((k) => k + 1);
    }, "Event published.");
  };

  const submitUpdate = (e) => {
    e.preventDefault();
    run(async () => { await postUpdate(updateEvent, updateText); setUpdateText(""); }, "Update posted.");
  };

  const pickPicture = (id) => (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) run(() => changeImage(id, file), "Picture saved.");
  };

  const toggleStudents = (id) =>
    run(async () => {
      if (students.id === id) {
        setStudents({ id: null, list: [] });
      } else {
        setStudents({ id, list: await api.getRegistrations(id) });
      }
    }, "");

  const remove = (ev) => {
    if (window.confirm(`Delete "${ev.title}"? This cannot be undone.`)) {
      run(() => deleteEvent(ev.id), "Event deleted.");
    }
  };

  return (
    <>
      <h1>Club Admin</h1>
      <p>Logged in as <b>{user.name}</b>. New events are posted for <b>{user.club}</b>.</p>

      <div className="chips tabs" role="group" aria-label="Dashboard">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={tab === id}
            className={"chip" + (tab === id ? " active" : "")}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "analytics" ? (
        <AdminAnalytics />
      ) : tab === "search" ? (
        <AdvancedSearch showMine />
      ) : tab === "notifications" ? (
        <NotificationCenter events={mine} />
      ) : (
        <>
          {status.text && <p role="status" className={status.type}>{status.text}</p>}

          <form className="panel form" onSubmit={submit}>
            <h2>Create new event</h2>
            <label>Title<input className="input" required value={form.title} onChange={set("title")} /></label>
            <label>Category
              <select className="input" value={form.category} onChange={set("category")}>
                {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Date<input className="input" type="date" required value={form.date} onChange={set("date")} /></label>
            <label>Time<input className="input" required placeholder="e.g. 4:00 PM" value={form.time} onChange={set("time")} /></label>
            <label className="full">Venue<input className="input" required value={form.venue} onChange={set("venue")} /></label>
            <label className="full">Description
              <textarea className="input" rows="3" value={form.description} onChange={set("description")} />
            </label>
            <label className="full">Photo (optional, PNG/JPG/GIF/WEBP, max 3 MB)
              <input key={fileKey} type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0] || null)} />
            </label>
            <button className="btn btn-accent">Publish event</button>
          </form>

          <form className="panel form" onSubmit={submitUpdate}>
            <h2>Post an update</h2>
            <label>Event
              <select className="input" required value={updateEvent} onChange={(e) => setUpdateEvent(e.target.value)}>
                <option value="">Choose an event</option>
                {mine.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
              </select>
            </label>
            <label>Message
              <input className="input" required value={updateText} onChange={(e) => setUpdateText(e.target.value)} />
            </label>
            <button className="btn btn-navy">Post update</button>
          </form>

          <section className="panel">
            <h2>Your events</h2>
            {mine.length === 0 && <p>You have not created any events yet.</p>}
            {mine.map((ev) => (
              <div key={ev.id}>
                <div className="row">
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    {ev.image ? (
                      <img src={ev.image} alt="" style={thumb} />
                    ) : (
                      <div style={{ ...thumb, background: ev.color }} />
                    )}
                    <span>{ev.title} <small>({ev.registered_count} registered)</small></span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <input
                      type="file"
                      accept="image/*"
                      aria-label={`${ev.image ? "Change" : "Add"} photo for ${ev.title}`}
                      onChange={pickPicture(ev.id)}
                    />
                    <button className="btn btn-outline" onClick={() => toggleStudents(ev.id)}>
                      {students.id === ev.id ? "Hide students" : "Students"}
                    </button>
                    <button className="btn btn-outline" onClick={() => remove(ev)}>Delete</button>
                  </div>
                </div>
                {students.id === ev.id && (
                  <div className="students">
                    {students.list.length === 0 ? (
                      <p>No students have registered yet.</p>
                    ) : (
                      <ul>
                        {students.list.map((s) => (
                          <li key={s.email}>{s.name} ({s.email}), registered {s.registered_at}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}