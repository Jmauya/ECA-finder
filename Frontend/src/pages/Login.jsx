import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import LoginMascots from "../components/LoginMascots.jsx";

export default function Login() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [asAdmin, setAsAdmin] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("idle"); // idle | password | error (drives the animation)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // after a wrong login the friends frown for a moment, then relax
  useEffect(() => {
    if (mode !== "error") return undefined;
    const timer = setTimeout(() => setMode("idle"), 900);
    return () => clearTimeout(timer);
  }, [mode]);

  const fail = (text) => {
    setError(text);
    setMode("error");
    setBusy(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(form.email, form.password);

      // "Log in as a club admin" was ticked, but this account is a student
      if (asAdmin && user.role !== "club_admin") {
        logout();
        fail("This account is not a club admin. Untick the box to log in as a student.");
        return;
      }

      navigate(location.state?.from || (user.role === "club_admin" ? "/admin" : "/"), { replace: true });
    } catch (err) {
      fail(err.message);
    }
  };

  return (
    <div className="login-layout">
      <LoginMascots mode={mode} />

      <div className="auth panel">
        <h1>Log in</h1>
        <form onSubmit={submit}>
          <label>Email
            <input className="input" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
          </label>
          <label>Password
            <input
              className="input"
              type="password"
              required
              autoComplete="current-password"
              value={form.password}
              onChange={set("password")}
              onFocus={() => setMode("password")}
              onBlur={() => setMode((m) => (m === "password" ? "idle" : m))}
            />
          </label>

          <label className="check">
            <input type="checkbox" checked={asAdmin} onChange={(e) => setAsAdmin(e.target.checked)} />
            Log in as a club admin
          </label>

          {error && <p role="alert" className="error">{error}</p>}
          <button className="btn btn-accent" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
        </form>
        <p><Link to="/forgot">Forgot your password?</Link></p>
        <p>New here? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}