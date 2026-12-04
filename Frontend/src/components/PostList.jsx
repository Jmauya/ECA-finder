import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

const KIND_LABELS = {
  member: "I need a member",
  team: "Looking for a team",
  question: "Question",
  general: "General",
};

const when = (iso) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Shows comments or community posts, with replies. Used on the event page and on the Community page.
export default function PostList({ posts, onReply, onDelete, empty }) {
  const { user } = useAuth();
  const [replyTo, setReplyTo] = useState(null); // id of the post being answered
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const sendReply = async (e, id) => {
    e.preventDefault();
    try {
      await onReply(id, text);
      setText("");
      setReplyTo(null);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  if (posts.length === 0) return <p>{empty}</p>;

  return (
    <ul className="posts">
      {posts.map((p) => (
        <li className="post" key={p.id}>
          <div className="post-head">
            <b>{p.author}</b>
            {p.is_organizer && <span className="tag organizer">Organizer</span>}
            {KIND_LABELS[p.kind] && <span className="tag">{KIND_LABELS[p.kind]}</span>}
            <small className="muted">{when(p.created_at)}</small>
          </div>
          {p.event && p.kind !== "comment" && (
            <p className="post-event">About <Link to={`/event/${p.event.id}`}>{p.event.title}</Link></p>
          )}
          <p className="post-body">{p.body}</p>

          <div className="post-actions">
            {user && (
              <button className="link-btn" onClick={() => { setReplyTo(replyTo === p.id ? null : p.id); setText(""); setError(""); }}>
                Reply
              </button>
            )}
            {p.can_delete && <button className="link-btn" onClick={() => onDelete(p.id)}>Delete</button>}
          </div>

          {p.replies.length > 0 && (
            <ul className="replies">
              {p.replies.map((r) => (
                <li key={r.id}>
                  <div className="post-head">
                    <b>{r.author}</b>
                    {r.is_organizer && <span className="tag organizer">Organizer</span>}
                    <small className="muted">{when(r.created_at)}</small>
                  </div>
                  <p className="post-body">{r.body}</p>
                  {r.can_delete && <button className="link-btn" onClick={() => onDelete(r.id)}>Delete</button>}
                </li>
              ))}
            </ul>
          )}

          {replyTo === p.id && (
            <form className="compose" onSubmit={(e) => sendReply(e, p.id)}>
              <label className="sr-only" htmlFor={`reply-${p.id}`}>Your reply</label>
              <input
                id={`reply-${p.id}`}
                className="input"
                maxLength={500}
                required
                placeholder="Write a reply..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button className="btn btn-navy">Send</button>
              {error && <p role="alert" className="error">{error}</p>}
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}