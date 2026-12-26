
export type XArticlePlace = {
  name: string;
  quote: string;
  lat: number | null;
  lng: number | null;
  note: string;
};

export type XArticleReader = {
  statusId: string;
  title: string;
  url: string;
  date: string;
  summary: string;
  wordCount: number;
  paragraphs: string[];
  coverImageUrl: string;
  inlineImageUrls: string[];
  places: XArticlePlace[];
};

let articles: XArticleReader[] | null = null;
let articleLoad: Promise<XArticleReader[]> | null = null;

export function loadXArticleReaders() {
  articleLoad ??= import("@/data/x-article-readers.json").then((readers) => {
    articles = readers.articles as XArticleReader[];
    return articles;
  });
  return articleLoad;
}

export function xArticleReader(sourceUrl: string | null | undefined) {
  if (!sourceUrl || !articles) return null;
  return articles.find((article) => sourceUrl.includes(article.statusId)) ?? null;
}

function token(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function paragraphStopIndex(paragraph: string, stops: { name: string }[], places: XArticlePlace[]) {
  const haystack = token(paragraph);
  let best = -1;
  stops.forEach((stop, index) => {
    const name = token(stop.name.split(",")[0] || stop.name);
    const place = places.find((entry) => token(entry.name).includes(name) || name.includes(token(entry.name.split(",")[0] || entry.name)));
    const quote = place?.quote ? token(place.quote).slice(0, 42) : "";
    if ((name.length > 3 && haystack.includes(name)) || (quote.length > 12 && haystack.includes(quote))) best = index;
  });
  return best;
}
