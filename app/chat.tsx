"use client";

import { useEffect, useRef, useState } from "react";

type Source = { id: string; title: string; doc: string };
type Msg = { role: "user" | "assistant"; content: string; sources?: Source[] };

const SUGGESTIONS = [
  "What did he do at CGI?",
  "Has he built anything with LLMs or agents?",
  "How many years of experience does he have?",
  "Does he know Java or C#?",
  "Give me an example of him debugging a tricky issue",
  "Is he available now?",
];

// Minimal, safe Markdown: **bold** and "- " bullets, rendered as React nodes
// (never as raw HTML), which is all the assistant is asked to use.
function Rich({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
    );
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length)
      blocks.push(
        <ul key={blocks.length}>
          {list.map((li, i) => <li key={i}>{inline(li)}</li>)}
        </ul>,
      );
    list = [];
  };
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*[-*•]\s+(.*)$/);
    if (m) list.push(m[1]);
    else {
      flush();
      if (line.trim()) blocks.push(<p key={blocks.length}>{inline(line)}</p>);
    }
  }
  flush();
  return <>{blocks}</>;
}

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers return a Promise from scrollIntoView, and
  // React would try to call a returned value as the effect's cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    const history: Msg[] = [...messages, { role: "user", content: q }];
    setMessages([...history, { role: "assistant", content: "" }]);

    const update = (patch: Partial<Msg>) =>
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { ...next[next.length - 1], ...patch };
        return next;
      });

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        update({ content: err.error ?? "Sorry, something went wrong. Please try again." });
        return;
      }
      const header = res.headers.get("X-Sources");
      const sources: Source[] = header ? JSON.parse(decodeURIComponent(header)) : [];
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        update({ content: text });
      }
      update({ content: text, sources });
    } catch {
      update({ content: "Network error. Please check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="chat" aria-label="Ask about Muhammad">
      <header className="chat-head">
        <h2>Ask about my experience</h2>
        <p>Answers come only from my verified background. If something isn&apos;t covered, it will say so.</p>
      </header>

      <div className="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="empty">
            <p>Try one of these, or type your own question:</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.role === "assistant" ? (
              m.content ? <Rich text={m.content} /> : <span className="typing" aria-label="Thinking"><i /><i /><i /></span>
            ) : (
              <p>{m.content}</p>
            )}
            {m.sources && m.sources.length > 0 && (
              <div className="sources">
                <span>Sources</span>
                {m.sources.map((s) => (
                  <em key={s.id} title={s.doc}>{s.title}</em>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. What AI projects has he built?"
          maxLength={500}
          aria-label="Your question"
        />
        <button type="submit" disabled={busy || !input.trim()}>
          {busy ? "…" : "Ask"}
        </button>
      </form>
    </section>
  );
}
