import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.forgotPassword(email);
      setDone(res.message);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="auth panel">
      <h1>Forgot your password?</h1>
      {done ? (
        <>
          <p role="status" className="success">{done}</p>
          <p className="muted">There is no email server yet, so while you build the project the link is printed in the Flask (python) terminal.</p>
        </>
      ) : (
        <form onSubmit={submit}>
          <p className="muted">Enter your email and we will send you a link to choose a new password.</p>
          <label>Email
            <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="btn btn-accent" disabled={busy}>{busy ? "Sending..." : "Send reset link"}</button>
        </form>
      )}
      <p><Link to="/login">Back to log in</Link></p>
    </div>
  );
}