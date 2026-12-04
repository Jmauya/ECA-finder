import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [form, setForm] = useState({ password: "", again: "" });
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.again) {
      setError("The two passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const res = await api.resetPassword(token, form.password);
      setDone(res.message);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (!token) {
    return (
      <div className="auth panel">
        <h1>Reset password</h1>
        <p role="alert" className="error">This link is missing its code. Please ask for a new one.</p>
        <p><Link to="/forgot">Send me a new link</Link></p>
      </div>
    );
  }

  return (
    <div className="auth panel">
      <h1>Choose a new password</h1>
      {done ? (
        <>
          <p role="status" className="success">{done}</p>
          <Link className="btn btn-accent" to="/login">Log in</Link>
        </>
      ) : (
        <form onSubmit={submit}>
          <label>New password (at least 6 characters)
            <input className="input" type="password" required minLength={6} autoComplete="new-password" value={form.password} onChange={set("password")} />
          </label>
          <label>Type it again
            <input className="input" type="password" required minLength={6} autoComplete="new-password" value={form.again} onChange={set("again")} />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="btn btn-accent" disabled={busy}>{busy ? "Saving..." : "Save new password"}</button>
        </form>
      )}
    </div>
  );
}