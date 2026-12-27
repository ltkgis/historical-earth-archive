"use client";

import { useEffect, useState } from "react";

export function grokHref(question: string) {
  return `https://grok.com/?q=${encodeURIComponent(question)}`;
}

export function grokQuestion(selected: string, title: string, place: string, era: string) {
  const context = [place, era].filter(Boolean).join(", ");
  return `Tell me about "${selected}" in the context of ${title}${context ? ` (${context})` : ""}`;
}

export function GrokLookup({
  title,
  era,
  place,
  presetAsk,
}: {
  title: string;
  era: string;
  place?: string;
  presetAsk?: string;
}) {
  const [ask, setAsk] = useState(presetAsk ?? "");
  const [selected, setSelected] = useState(presetAsk ?? "");
  const context = [title, place, era].filter(Boolean).join(" · ");
  const chips = [
    place ? `History of ${place} in ${era || "this era"}` : `History of ${title}${era ? ` in ${era}` : ""}`,
    place ? `What happened to ${place}?` : `What is the story behind ${title}?`,
    `Tell me about ${title}${place ? ` at ${place}` : ""}${era ? ` in ${era}` : ""}`,
  ];

  useEffect(() => {
    if (!presetAsk) return;
    setAsk(presetAsk);
    setSelected(presetAsk);
  }, [presetAsk]);

  useEffect(() => {
    const capture = () => {
      const text = window.getSelection()?.toString().trim() ?? "";
      if (text.length >= 2 && text.length < 280) setSelected(text);
    };
    document.addEventListener("mouseup", capture);
    document.addEventListener("selectionchange", capture);
    return () => {
      document.removeEventListener("mouseup", capture);
      document.removeEventListener("selectionchange", capture);
    };
  }, []);

  function open(question: string) {
    const contextual = question.startsWith("Tell me about \"") ? question : `${question}\n\nContext: ${context}`;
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
