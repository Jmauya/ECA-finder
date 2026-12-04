import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import PostList from "./PostList.jsx";

// The comment box under an event. The organizer's answers get an "Organizer" tag.
export default function Discussion({ eventId }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setPosts(await api.getComments(eventId));
    } catch {
      setError("Could not load the comments.");
    }
  }, [eventId]);

  // load again when someone logs in or out, so the Delete buttons are right
  useEffect(() => { load(); }, [load, user?.id]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.createPost({ kind: "comment", event_id: eventId, body: text });
      setText("");
      setError("");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const reply = async (parentId, body) => {
    await api.createPost({ parent_id: parentId, body });
    load();
  };

  const remove = async (id) => {
    if (window.confirm("Delete this?")) {
      await api.deletePost(id);
      load();
    }
  };

  return (
    <section className="panel" aria-labelledby="discussion-title">
      <h2 id="discussion-title">Discussion ({posts.length})</h2>

      {user ? (
        <form className="compose" onSubmit={submit}>
          <label className="sr-only" htmlFor="comment-box">Write a comment or question</label>
          <textarea
            id="comment-box"
            className="input"
            rows="2"
            maxLength={500}
            required
            placeholder="Ask a question or leave a comment..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="btn btn-accent">Post comment</button>
        </form>
      ) : (
        <p><Link to="/login">Log in</Link> to ask a question or leave a comment.</p>
      )}
      {error && <p role="alert" className="error">{error}</p>}

      <PostList posts={posts} onReply={reply} onDelete={remove} empty="No comments yet. Be the first to ask something." />
    </section>
  );
}