export function SourceBadge({ kind }: { kind: "substack" | "x" | "youtube" | "book" }) {
  if (kind === "substack") {
    return (
      <span className="source-badge substack" title="Substack">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path fill="currentColor" d="M4 3h16v3H4V3zm0 5h16v3H4V8zm0 5h16v8l-8-4.5L4 21v-8z" />
        </svg>
        Substack
      </span>
    );
  }
  if (kind === "book") {
    return (
      <span className="source-badge book" title="Book">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path fill="currentColor" d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4zm3 2v11.2A4.8 4.8 0 0 1 8 17h9V7a1 1 0 0 0-1-1H8z" />
        </svg>
        Book
      </span>
    );
  }
  if (kind === "x") {
    return (
      <span className="source-badge x-article" title="X Article">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path fill="currentColor" d="M4 4h4.2l4.1 5.6L16.8 4H20l-6.2 7.3L20.2 20H16l-4.5-6.1L6.8 20H3.6l6.6-7.8L4 4z" />
        </svg>
        X Article
      </span>
    );
  }
  return (
    <span className="source-badge youtube" title="YouTube">
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <path fill="currentColor" d="M8 6.5v11l9-5.5-9-5.5z" />
      </svg>
      Song
    </span>
  );
}
