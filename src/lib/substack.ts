export type SubstackArticle = {
  title: string;
  subtitle: string;
  author: string;
  published: string;
  image: string;
  url: string;
  html: string;
  text: string;
};

const cache = globalThis as unknown as { substackCache?: Map<string, { at: number; article: SubstackArticle }> };

export function parseSubstackUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (!/^[a-z0-9-]+\.substack\.com$/i.test(url.hostname)) return null;
  const match = url.pathname.match(/^\/p\/([a-z0-9-]+)\/?$/i);
  if (!match) return null;
  return { publication: url.hostname.replace(/\.substack\.com$/i, ""), slug: match[1], url: `https://${url.hostname}/p/${match[1]}` };
}

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function tag(xml: string, name: string) {
  const match = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return match ? decode(match[1]).trim() : "";
}

function httpsUrl(value: string) {
  try {
    const url = new URL(value, "https://substack.com");
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function galleryImages(html: string) {
  return html.replace(/<div class="image-gallery-embed"[^>]*data-attrs="([^"]*)"[^>]*>[\s\S]*?<\/div>/gi, (_, raw: string) => {
    const decoded = decode(raw);
    const urls = [...decoded.matchAll(/"src":"(https:[^"]+)"/g)].map((match) => match[1]).filter((src) => !/\.png(?:$|\?)/i.test(src));
    const caption = decoded.match(/"caption":"([^"]*)"/)?.[1] ?? "";
    const alt = decoded.match(/"alt":"([^"]*)"/)?.[1] ?? "";
    return urls.map((src) => `<figure><img src="${src}" alt="${alt.replace(/[<>"]/g, "")}">${caption ? `<figcaption>${caption.replace(/[<>]/g, "")}</figcaption>` : ""}</figure>`).join("");
  });
}

export function sanitizeArticleHtml(input: string) {
  let html = galleryImages(input);
  html = html.replace(/\sdata-attrs="[^"]*"/gi, "");
  html = html.replace(/<(script|style|iframe|object|embed|svg|button|form|noscript)[\s\S]*?<\/\1>/gi, "");
  html = html.replace(/<\/?(script|style|iframe|object|embed|svg|button|form|noscript)[^>]*>/gi, "");
  html = html.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(/javascript:/gi, "");
  const allowed = new Set(["p", "h1", "h2", "h3", "h4", "blockquote", "em", "strong", "i", "b", "ul", "ol", "li", "figure", "figcaption", "img", "a", "br", "hr", "div", "span"]);
  html = html.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (full, rawName: string, attrs: string) => {
    const name = rawName.toLowerCase();
    const closing = full.startsWith("</");
    if (!allowed.has(name)) return "";
    if (closing) return `</${name}>`;
    if (name === "br" || name === "hr") return `<${name}>`;
    if (name === "img") {
      const src = attrs.match(/\ssrc\s*=\s*("([^"]*)"|'([^']*)')/i);
      const srcset = attrs.match(/\ssrcset\s*=\s*("([^"]*)"|'([^']*)')/i);
      const alt = attrs.match(/\salt\s*=\s*("([^"]*)"|'([^']*)')/i);
      const safe = httpsUrl(src?.[2] || src?.[3] || (srcset?.[2] || srcset?.[3] || "").split(/\s+/)[0] || "");
      if (!safe) return "";
      const label = (alt?.[2] || alt?.[3] || "").replace(/[<>"]/g, "");
      return `<img src="${safe}" alt="${label}">`;
    }
    if (name === "a") {
      const href = attrs.match(/\shref\s*=\s*("([^"]*)"|'([^']*)')/i);
      const safe = httpsUrl(href?.[2] || href?.[3] || "");
      return safe ? `<a href="${safe}" target="_blank" rel="noopener noreferrer">` : "<a>";
    }
    return `<${name}>`;
  });
  return html;
}

function textFromHtml(html: string) {
  return decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": "historical-earth-archive/1.0", Accept: "text/html,application/rss+xml" },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  const finalHost = new URL(response.url).hostname;
  if (!/^[a-z0-9-]+\.substack\.com$/i.test(finalHost)) throw new Error("Substack redirected off the publication.");
  if (!response.ok) throw new Error(`Substack returned ${response.status}`);
  return response.text();
}

function fromFeed(xml: string, url: string): SubstackArticle | null {
  const items = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
  const item = items.find((entry) => tag(entry, "link").replace(/\/$/, "") === url);
  if (!item) return null;
  const rawBody = (item.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/i)?.[1] || item.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || "")
    .replace(/^<!\[CDATA\[/, "")
    .replace(/\]\]>$/, "")
    ;
  const html = sanitizeArticleHtml(rawBody);
  const image = item.match(/<enclosure[^>]+url="([^"]+)"/i)?.[1] || html.match(/<img src="([^"]+)"/)?.[1] || "";
  return {
    title: tag(item, "title"),
    subtitle: tag(item, "description").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 280),
    author: tag(item, "dc:creator"),
    published: tag(item, "pubDate"),
    image: httpsUrl(image),
    url,
    html,
    text: textFromHtml(html),
  };
}

function fromPage(html: string, url: string): SubstackArticle | null {
  const body = html.match(/"body_html":"((?:\\.|[^"\\])*)"/)?.[1];
  if (!body) return null;
  const decoded = JSON.parse(`"${body}"`) as string;
  const clean = sanitizeArticleHtml(decoded);
  const title = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || "";
  const subtitle = html.match(/<meta property="og:description" content="([^"]*)"/)?.[1] || "";
  const image = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1] || "";
  const author = html.match(/<meta name="author" content="([^"]*)"/)?.[1] || "";
  return {
    title: decode(title),
    subtitle: decode(subtitle),
    author: decode(author),
    published: "",
    image: httpsUrl(image),
    url,
    html: clean,
    text: textFromHtml(clean),
  };
}

export async function loadSubstackArticle(rawUrl: string): Promise<SubstackArticle> {
  const parsed = parseSubstackUrl(rawUrl);
  if (!parsed) throw new Error("Paste a public Substack post URL like https://example.substack.com/p/story-name");
  cache.substackCache ??= new Map();
  const hit = cache.substackCache.get(parsed.url);
  if (hit && Date.now() - hit.at < 60 * 60_000) return hit.article;
  let article: SubstackArticle | null = null;
  try {
    article = fromFeed(await fetchText(`https://${parsed.publication}.substack.com/feed`), parsed.url);
  } catch {
    article = null;
  }
  if (!article?.html) {
    article = fromPage(await fetchText(parsed.url), parsed.url);
  }
  if (!article?.html) throw new Error("Could not read that Substack article.");
  cache.substackCache.set(parsed.url, { at: Date.now(), article });
  return article;
}

function stopNeedles(name: string) {
  const needle = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const tokens = needle.split(" ").filter((part) => part.length > 3);
  return [needle, ...tokens].filter(Boolean);
}

export function annotateArticleStops(html: string, stops: { name: string }[]) {
  if (!stops.length) return html;
  const blocks = html.split(/(?=<p|<h[1-4]|<blockquote|<figure|<ul|<ol)/i).filter(Boolean);
  if (!blocks.length) return html;
  const assigned = new Array(blocks.length).fill(-1);
  const triggerAt = new Array(stops.length).fill(-1);
  stops.forEach((stop, index) => {
    const needles = stopNeedles(stop.name);
    const found = blocks.findIndex((block, blockIndex) => {
      if (assigned[blockIndex] >= 0) return false;
      const text = block.toLowerCase();
      return needles.some((needle) => needle && text.includes(needle));
    });
    if (found >= 0) {
      assigned[found] = index;
      triggerAt[index] = found;
    }
  });
  stops.forEach((_, index) => {
    if (triggerAt[index] >= 0) return;
    const slot = Math.min(blocks.length - 1, Math.round((index / Math.max(stops.length - 1, 1)) * (blocks.length - 1)));
    let found = slot;
    while (found < blocks.length && assigned[found] >= 0) found += 1;
    if (found >= blocks.length) {
      found = slot;
      while (found >= 0 && assigned[found] >= 0) found -= 1;
    }
    if (found < 0) found = slot;
    assigned[found] = index;
    triggerAt[index] = found;
  });
  let current = 0;
  return blocks.map((block, index) => {
    if (assigned[index] >= 0) current = assigned[index];
    const anchor = triggerAt[current] === index ? ` data-story-anchor="${current}"` : "";
    return `<section class="article-stop" data-stop="${current}"${anchor}>${block}</section>`;
  }).join("");
}
