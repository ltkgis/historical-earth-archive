export function grokipediaPage(title: string) {
  const slug = title.trim().replace(/\s+/g, "_");
  return `https://grokipedia.com/page/${encodeURIComponent(slug).replace(/%5F/gi, "_")}`;
}

export function grokipediaSearch(query: string) {
  return `https://grokipedia.com/search?q=${encodeURIComponent(query)}`;
}

export function grokipediaFromWikipediaUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("wikipedia.org")) return url;
    const marker = "/wiki/";
    const index = parsed.pathname.indexOf(marker);
    if (index < 0) return grokipediaSearch(url);
    const title = decodeURIComponent(parsed.pathname.slice(index + marker.length)).replace(/_/g, " ");
    return grokipediaPage(title);
  } catch {
    return grokipediaSearch(url);
  }
}
