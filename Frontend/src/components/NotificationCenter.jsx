import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { timeAgo } from "./NotificationBell.jsx";

const TEMPLATES = [
  ["Reminder", (t) => [`Reminder: ${t}`, `${t} is coming up soon. See you there!`]],
  ["Time or venue change", (t) => [`Change for ${t}`, `The time or venue for ${t} has changed. Open the event page for the new details.`]],
  ["Last call", (t) => [`Last call for ${t}`, `Places are filling up. Register now so you don't miss out.`]],
];

export default function NotificationCenter({ events }) {
  const [form, setForm] = useState({ event_id: "", audience: "registered", title: "", body: "" });
  const [status, setStatus] = useState({ type: "", text: "" });
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState([]);
  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));
  const event = events.find((e) => String(e.id) === String(form.event_id));

  const loadHistory = useCallback(() => api.getSentNotifications().then(setHistory).catch(() => {}), []);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { sent } = await api.sendNotification({ ...form, event_id: Number(form.event_id) });
      setStatus({ type: "success", text: `Sent to ${sent} student${sent === 1 ? "" : "s"}.` });
      setForm((p) => ({ ...p, title: "", body: "" }));
      loadHistory();
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  };

  const audiences = [
    ["registered", `Students who registered${event ? ` (${event.registered_count})` : ""}`],
    ["interested", `Students who saved it${event ? ` (${event.saved_count})` : ""}`],
    ["both", "Registered or saved"],
    ["everyone", "All students"],
  ];

  return (
    <>
      {status.text && <p role="status" className={status.type}>{status.text}</p>}
      <form className="panel form" onSubmit={submit}>
        <h2>Send a notification</h2>
        <label>Event
          <select className="input" required value={form.event_id} onChange={set("event_id")}>
            <option value="">Choose an event</option>
            {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
          </select>
        </label>
        <label>Send to
          <select className="input" value={form.audience} onChange={set("audience")}>
            {audiences.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <div className="full chips">
          <span className="chips-label">Templates</span>
          {TEMPLATES.map(([name, make]) => (
            <button type="button" key={name} className="chip" disabled={!event}
              onClick={() => { const [title, body] = make(event.title); setForm((p) => ({ ...p, title, body })); }}>
              {name}
            </button>
          ))}
        </div>
        <label className="full">Title<input className="input" required maxLength={120} value={form.title} onChange={set("title")} /></label>
        <label className="full">Message<textarea className="input" rows="3" required value={form.body} onChange={set("body")} /></label>
        <button className="btn btn-accent" disabled={sending}>{sending ? "Sending…" : "Send notification"}</button>
      </form>

      <section className="panel">
        <h2>Sent notifications</h2>
        {history.length === 0 && <p>Nothing sent yet. Posting an update on an event also notifies registered students.</p>}
        {history.map((h) => (
          <div className="row" key={h.batch}>
            <div>
              <b>{h.title}</b>
              <div className="muted">{h.event_title} · {timeAgo(h.created_at)}</div>
            </div>
            <small>{h.recipients} sent · {h.read} read</small>
          </div>
        ))}
      </section>
    </>
  );
}