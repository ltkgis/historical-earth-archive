"use client";

import { useEffect, useState } from "react";

function grokHref(question: string) {
  return `https://grok.com/?q=${encodeURIComponent(question)}`;
}

export function GrokLookup({
  title,
  era,
  place,
}: {
  title: string;
  era: string;
  place?: string;
}) {
  const [ask, setAsk] = useState("");
  const [selected, setSelected] = useState("");
  const context = [title, place, era].filter(Boolean).join(" · ");
  const chips = [
    place ? `History of ${place} in ${era || "this era"}` : `History of ${title}${era ? ` in ${era}` : ""}`,
    place ? `What happened to ${place}?` : `What is the story behind ${title}?`,
    `Tell me about ${title}${place ? ` at ${place}` : ""}${era ? ` in ${era}` : ""}`,
  ];

  useEffect(() => {
    const capture = () => {
      const text = window.getSelection()?.toString().trim() ?? "";
      if (text.length > 2 && text.length < 280) setSelected(text);
    };
    document.addEventListener("mouseup", capture);
    return () => document.removeEventListener("mouseup", capture);
  }, []);

  function open(question: string) {
    const contextual = `${question}\n\nContext: ${context}`;
    window.open(grokHref(contextual), "_blank", "noopener,noreferrer");
  }

  return (
    <section className="grok-lookup">
      <h2>Ask Grok</h2>
      <p className="help">Free lookup. Opens Grok in a new tab with this article, place, and era already included. No API key.</p>
      <div className="chip-row">
        {chips.map((chip) => (
          <button key={chip} type="button" className="chip" onClick={() => open(chip)}>{chip}</button>
        ))}
      </div>
      <label className="field">
        Ask Grok about this article or place...
        <input value={ask} onChange={(event) => setAsk(event.target.value)} placeholder="Ask Grok about this article or place..." />
      </label>
      <button type="button" className="primary" onClick={() => open(ask.trim() || `Tell me about ${title}`)}>Ask Grok</button>
      <button type="button" disabled={!selected} onClick={() => open(`Explain this passage: “${selected}”`)}>
        Ask Grok about selected text
      </button>
      {selected && <p className="help">Selected: {selected}</p>}
    </section>
  );
}
