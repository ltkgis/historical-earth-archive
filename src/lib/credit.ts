export const SUMMIT_PHOTO_CREDIT =
  "Photo courtesy of Stephen Ronquillo-Fiddler (shared with Timothy King / Summit Inn)";

export const AGATHLA_PIN_ID = "TK-AGATHLA-1996";

export const AGATHLA_PHOTO_CREDIT =
  "Photo by Timothy King — September 1996, along U.S. Route 163";

export const AGATHLA_LOCATION =
  "Navajo County, Arizona (7 mi north of Kayenta, Navajo Nation)";

export const YOUNGSTOWN_EAGLE_PIN_ID = "TK-YOUNGSTOWN-EAGLE-2011";

export const YOUNGSTOWN_EAGLE_CREDIT = "Timothy King";

export const YOUNGSTOWN_EAGLE_LOCATION = "Youngstown, Ohio, USA";

export const YOUNGSTOWN_EAGLE_ROUTE: [number, number][] = [
  [-80.67121, 41.0997],
  [-80.67121, 41.09986],
  [-80.67123, 41.10005],
  [-80.67124, 41.10015],
];

export function archiveCredit(item: { id: string; contributor_name: string }): string {
  if (item.id.startsWith("SI-HIST-")) return SUMMIT_PHOTO_CREDIT;
  if (item.id === AGATHLA_PIN_ID) return AGATHLA_PHOTO_CREDIT;
  if (item.id === YOUNGSTOWN_EAGLE_PIN_ID) return YOUNGSTOWN_EAGLE_CREDIT;
  return item.contributor_name;
}

export function pinCreditLine(item: {
  id: string;
  contributor_name: string;
  contributor_handle: string | null;
  collection_name: string | null;
}): string {
  if (
    item.id.startsWith("SI-HIST-") ||
    item.id === AGATHLA_PIN_ID ||
    item.id === YOUNGSTOWN_EAGLE_PIN_ID
  ) {
    return archiveCredit(item);
  }
  const parts = [`Contributed by ${item.contributor_name}`];
  if (item.contributor_handle) parts.push(item.contributor_handle);
  if (item.collection_name) parts.push(item.collection_name);
  return parts.join(" · ");
}

export function itemLocation(item: { id: string }): string | null {
  if (item.id === AGATHLA_PIN_ID) return AGATHLA_LOCATION;
  if (item.id === YOUNGSTOWN_EAGLE_PIN_ID) return YOUNGSTOWN_EAGLE_LOCATION;
  return null;
}

export function mediaTypeLabel(mediaType: string): string {
  if (mediaType === "film_clip") return "Film / Video";
  if (mediaType === "film_still") return "Film still";
  if (mediaType === "story") return "Story / Article";
  if (mediaType === "song") return "Song";
  if (mediaType === "screen") return "TV / Film / Cartoon";
  if (mediaType === "novel") return "Classic novel";
  if (mediaType === "supply") return "Where Things Are Made";
  return "Photo";
}
