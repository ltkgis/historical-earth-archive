export function grokipediaPage(title: string) {
  const slug = title.trim().replace(/\s+/g, "_");
  return `https://grokipedia.com/page/${encodeURIComponent(slug).replace(/%5F/gi, "_")}`;
}

export function grokipediaSearch(query: string) {
  return `https://grokipedia.com/search?q=${encodeURIComponent(query)}`;
}

