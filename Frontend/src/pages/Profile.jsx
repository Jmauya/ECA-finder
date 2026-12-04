import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { api } from "../api.js";
import { daysUntil, formatDate } from "../data.js";
import Avatar from "../components/Avatar.jsx";

export default function Profile({ events }) {
  const { user, registered, saved, updateProfile } = useAuth();
  const [name, setName] = useState(user.name);
  const [info, setInfo] = useState({ type: "", text: "" });
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwInfo, setPwInfo] = useState({ type: "", text: "" });

  const going = events
    .filter((e) => registered.includes(e.id) && daysUntil(e.date) >= 0)
    .sort((a, b) => daysUntil(a.date) - daysUntil(b.date));
  const isAdmin = user.role === "club_admin";
  const created = events.filter((e) => e.created_by === user.id).length;

  const saveName = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ name });
      setInfo({ type: "success", text: "Profile saved." });
    } catch (err) {
      setInfo({ type: "error", text: err.message });
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    try {
      const res = await api.changePassword(pw.current, pw.next);
      setPw({ current: "", next: "" });
      setPwInfo({ type: "success", text: res.message });
    } catch (err) {
      setPwInfo({ type: "error", text: err.message });
    }
  };

  return (
    <>
      <section className="panel profile-head">
        <Avatar name={user.name} size={72} />
        <div>
          <h1>{user.name}</h1>
          <p className="muted">{user.email}</p>
          <span className="tag">{isAdmin ? `Club admin · ${user.club}` : "Student"}</span>
        </div>
      </section>

      <div className="tiles">
        <div className="tile"><span>Going to</span><b>{going.length}</b><small>upcoming events</small></div>
        <div className="tile"><span>Interested in</span><b>{saved.length}</b><small>saved events</small></div>
        {isAdmin && <div className="tile"><span>Events you run</span><b>{created}</b><small><Link to="/admin">Open dashboard</Link></small></div>}
      </div>

      <div className="charts">
        <form className="panel auth-form" onSubmit={saveName}>
          <h2>Your details</h2>
          <label>Full name
            <input className="input" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>Email
            <input className="input" value={user.email} disabled />
          </label>
          {info.text && <p role="status" className={info.type}>{info.text}</p>}
          <button className="btn btn-accent">Save changes</button>
        </form>

        <form className="panel auth-form" onSubmit={savePassword}>
          <h2>Change password</h2>
          <label>Current password
            <input className="input" type="password" required autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          </label>
          <label>New password (at least 6 characters)
            <input className="input" type="password" required minLength={6} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </label>
          {pwInfo.text && <p role="status" className={pwInfo.type}>{pwInfo.text}</p>}
          <button className="btn btn-navy">Change password</button>
        </form>
      </div>

      <section className="panel">
        <h2>Events you are going to</h2>
        {going.length === 0 && <p>Nothing yet. <Link to="/">Find an event</Link></p>}
        {going.map((e) => (
          <div className="row" key={e.id}>
            <Link to={`/event/${e.id}`}><b>{e.title}</b></Link>
            <span className="muted">{formatDate(e.date)} · {e.time}</span>
          </div>
        ))}
      </section>
    </>
  );
}