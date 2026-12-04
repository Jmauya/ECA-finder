import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";

const QUICK = ["Events today", "Events this week", "Most popular", "How do I find a team?"];

// A small chat box in the corner. The assistant reads your events and remembers the last few messages.
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hi! I am the ECA assistant. Ask me anything about campus events, or just chat." },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy, open]);

  const send = async (text) => {
    const message = text.trim();
    if (!message || busy) return;

    // the last 10 messages (not the first greeting) so the assistant remembers the conversation
    const history = messages
      .slice(1)
      .slice(-10)
      .map((m) => ({ role: m.from === "user" ? "user" : "assistant", content: m.text }));

    setMessages((m) => [...m, { from: "user", text: message }]);
    setInput("");
    setBusy(true);
    try {
      const data = await api.sendChat(message, history);
      setMessages((m) => [...m, { from: "bot", text: data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { from: "bot", text: err.message }]);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button className="chat-toggle" onClick={() => setOpen(true)} aria-label="Open the assistant">
        Ask
      </button>
    );
  }

  return (
    <section className="chat" aria-label="Assistant">
      <div className="chat-header">
        <span>ECA Assistant</span>
        <button onClick={() => setOpen(false)} aria-label="Close the assistant">✕</button>
      </div>

      <div className="chat-messages" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={"msg " + m.from}>{m.text}</div>
        ))}
        {busy && <div className="msg bot" aria-label="The assistant is typing">Typing…</div>}
        <div ref={endRef} />
      </div>

      <div className="chat-quick">
        {QUICK.map((q) => <button key={q} disabled={busy} onClick={() => send(q)}>{q}</button>)}
      </div>

      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <label htmlFor="chat-input" className="sr-only">Type your question</label>
        <input id="chat-input" placeholder="Ask about events..." value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn btn-accent" disabled={busy}>Send</button>
      </form>
    </section>
  );
}