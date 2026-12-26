const SPACE_ID = /^[A-Za-z0-9]{6,32}$/;

export function parseMatterport(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  if (SPACE_ID.test(raw)) return `https://my.matterport.com/show/?m=${raw}`;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "my.matterport.com") return null;
    const id = url.searchParams.get("m") || "";
    if (!SPACE_ID.test(id)) return null;
    return `https://my.matterport.com/show/?m=${id}`;
  } catch {
    return null;
  }
}
