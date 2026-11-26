import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import { isUpcoming } from "../data.js";
import PostList from "../components/PostList.jsx";

const KINDS = [
  ["member", "I need a member"],
  ["team", "I am looking for a team"],
  ["question", "Question"],
  ["general", "General"],
];

const HINTS = {
  member: "Example: We need one designer for the hackathon team. Reply if you are interested.",
  team: "Example: I code in Python and want to join a hackathon team.",
  question: "Example: Is there a chess club on campus?",
  general: "Share anything useful with other students.",
};

export default function Community({ events }) {
  const { user } = useAuth();
  const [filter, setFilter] = useState(""); // "" means all kinds
  const [posts, setPosts] = useState([]);
  const [kind, setKind] = useState("member");
  const [eventId, setEventId] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await api.getCommunity(filter === "mine" ? "" : filter);
      // "My posts" shows only what this user wrote
      setPosts(filter === "mine" ? list.filter((p) => p.user_id === user?.id) : list);
    } catch {
      setError("Could not load the posts.");
    }
  }, [filter, user?.id]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.createPost({ kind, event_id: eventId || null, body: text });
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
    if (window.confirm("Delete this post?")) {
      await api.deletePost(id);
      load();
    }
  };

  return (
    <>
      <h1>Community</h1>
      <p>Find teammates, ask questions and talk to other students.</p>

      {user ? (
        <form className="panel form" onSubmit={submit}>
          <h2>Post something</h2>
          <label>What is it about?
            <select className="input" value={kind} onChange={(e) => setKind(e.target.value)}>
              {KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Event (optional)
            <select className="input" value={eventId} onChange={(e) => setEventId(e.target.value)}>
              <option value="">No specific event</option>
              {events.filter(isUpcoming).map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
            </select>
          </label>
          <label className="full">Your message
            <textarea
              className="input"
              rows="3"
              maxLength={500}
              required
              placeholder={HINTS[kind]}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          {error && <p role="alert" className="error full">{error}</p>}
          <button className="btn btn-accent">Post</button>
        </form>
      ) : (
        <p className="panel"><Link to="/login">Log in</Link> or <Link to="/register">sign up</Link> to post and reply.</p>
      )}

      <div className="chips" role="group" aria-label="Show">
        <button aria-pressed={filter === ""} className={"chip" + (filter === "" ? " active" : "")} onClick={() => setFilter("")}>All</button>
        {user && (
          <button aria-pressed={filter === "mine"} className={"chip" + (filter === "mine" ? " active" : "")} onClick={() => setFilter("mine")}>
            My posts
          </button>
        )}
        {KINDS.map(([value, label]) => (
          <button key={value} aria-pressed={filter === value} className={"chip" + (filter === value ? " active" : "")} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>

      <h2 className="section-title">Latest posts</h2>
      <PostList posts={posts} onReply={reply} onDelete={remove} empty={filter === "mine" ? "You have not posted anything yet." : "Nothing here yet. Post the first one."} />
    </>
  );
}