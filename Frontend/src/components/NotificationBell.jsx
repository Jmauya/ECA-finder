import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export const timeAgo = (iso) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

// Bell for the navbar. Shows unread count, checks again every 30 seconds.
export default function NotificationBell() {
  const [data, setData] = useState({ unread: 0, items: [] });
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(() => api.getNotifications().then(setData).catch(() => {}), []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const openItem = async (n) => {
    if (!n.is_read) { await api.markNotificationsRead([n.id]).catch(() => {}); load(); }
    setOpen(false);
    if (n.event_id) navigate(`/event/${n.event_id}`);
  };
  const markAll = async () => { await api.markNotificationsRead().catch(() => {}); load(); };

  return (
    <div className="bell" ref={box}>
      <button className="icon-btn" aria-label={`Notifications, ${data.unread} unread`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7" /><path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {data.unread > 0 && <span className="bell-badge">{data.unread > 9 ? "9+" : data.unread}</span>}
      </button>
      {open && (
        <div className="dropdown" role="dialog" aria-label="Notifications">
          <div className="dropdown-head">
            <b>Notifications</b>
            <button className="link-btn" disabled={!data.unread} onClick={markAll}>Mark all as read</button>
          </div>
          {data.items.length === 0 && <p className="muted pad">You're all caught up.</p>}
          {data.items.map((n) => (
            <button key={n.id} className={"notif" + (n.is_read ? "" : " unread")} onClick={() => openItem(n)}>
              <b>{n.title}</b>
              <span>{n.body}</span>
              <small>{timeAgo(n.created_at)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}