import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      // go back to the page they wanted, or to their home page
      navigate(location.state?.from || (user.role === "club_admin" ? "/admin" : "/"), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth panel">
      <h1>Log in</h1>
      <form onSubmit={submit}>
        <label>Email
          <input className="input" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
        </label>
        <label>Password
          <input className="input" type="password" required autoComplete="current-password" value={form.password} onChange={set("password")} />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="btn btn-accent" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
      </form>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </div>
  );
}