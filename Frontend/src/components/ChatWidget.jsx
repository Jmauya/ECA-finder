import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";

const QUICK = ["Events today", "Events this week", "Most popular", "How do I find a team?"];

// A small chat box in the corner. The answers come from the back-end, which reads your events.
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([{ from: "bot", text: "Hi! Ask me about campus events." }]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, open]);

  const send = async (text) => {
    const message = text.trim();
    if (!message) return;
    setMessages((m) => [...m, { from: "user", text: message }]);
    setInput("");
    try {
      const data = await api.sendChat(message);
      setMessages((m) => [...m, { from: "bot", text: data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { from: "bot", text: err.message }]);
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
        <div ref={endRef} />
      </div>

      <div className="chat-quick">
        {QUICK.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}
      </div>

      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <label htmlFor="chat-input" className="sr-only">Type your question</label>
        <input id="chat-input" placeholder="Ask about events..." value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn btn-accent">Send</button>
      </form>
    </section>
  );
}