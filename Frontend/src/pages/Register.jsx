import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function Register() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", club: "", club_code: "" });
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = { name: form.name, email: form.email, password: form.password };
      if (isAdmin) {
        body.club = form.club;
        body.club_code = form.club_code;
      }
      const user = await signup(body);
      navigate(user.role === "club_admin" ? "/admin" : "/", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth panel">
      <h1>Create your account</h1>
      <form onSubmit={submit}>
        <label>Full name
          <input className="input" required autoComplete="name" value={form.name} onChange={set("name")} />
        </label>
        <label>Email
          <input className="input" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
        </label>
        <label>Password (at least 6 characters)
          <input className="input" type="password" required minLength={6} autoComplete="new-password" value={form.password} onChange={set("password")} />
        </label>

        <label className="check">
          <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} />
          I run a club and want to post events
        </label>

        {isAdmin && (
          <>
            <label>Club name
              <input className="input" required value={form.club} onChange={set("club")} />
            </label>
            <label>Club admin code
              <input className="input" required value={form.club_code} onChange={set("club_code")} />
              <small className="muted">A secret code that lets you create an admin account, so students cannot make themselves admins. It is set by whoever runs this site (CLUB_ADMIN_CODE in Backend/app.py).</small>
            </label>
          </>
        )}

        {error && <p role="alert" className="error">{error}</p>}
        <button className="btn btn-accent" disabled={busy}>{busy ? "Creating account..." : "Sign up"}</button>
      </form>
      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </div>
  );
}