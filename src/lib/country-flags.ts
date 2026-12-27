const FLAGS: Record<string, string> = {
  "United States": usa(),
  "United Kingdom": uk(),
  Canada: canada(),
  Ireland: stripes(["#169b62", "#ffffff", "#ff883e"]),
  Australia: australia(),
  Sweden: nordic("#006aa7", "#fecc00"),
  Jamaica: jamaica(),
  Germany: stripes(["#000000", "#dd0000", "#ffce00"]),
  France: stripes(["#0055a4", "#ffffff", "#ef4135"]),
  "New Zealand": newZealand(),
  Italy: stripes(["#009246", "#ffffff", "#ce2b37"]),
  Austria: stripes(["#ed2939", "#ffffff", "#ed2939"]),
  Belgium: stripes(["#000000", "#fdda24", "#ef3340"]),
  Brazil: brazil(),
  Cuba: cuba(),
  "Czech Republic": czech(),
  Mexico: stripes(["#006847", "#ffffff", "#ce1126"]),
  Argentina: argentina(),
  Colombia: colombia(),
  Norway: nordic("#ba0c2f", "#00205b"),
  Finland: nordic("#ffffff", "#003580"),
  Iceland: nordic("#02529c", "#dc1e35"),
  Poland: stripes(["#ffffff", "#dc143c"], true),
  Russia: stripes(["#ffffff", "#0039a6", "#d52b1e"], true),
  Japan: japan(),
  India: india(),
  "South Korea": korea(),
  Egypt: stripes(["#ce1126", "#ffffff", "#000000"], true),
  Nigeria: stripes(["#008751", "#ffffff", "#008751"]),
  "South Africa": southAfrica(),
  Mali: stripes(["#14b53a", "#fcd116", "#ce1126"]),
  Senegal: stripes(["#00853f", "#fdef42", "#e31b23"]),
  Spain: spain(),
  Guyana: guyana(),
  Tanzania: tanzania(),
  Pakistan: pakistan(),
  Taiwan: taiwan(),
  "Cape Verde": capeVerde(),
  Hungary: stripes(["#ce2939", "#ffffff", "#477050"], true),
  Morocco: morocco(),
  Thailand: thailand(),
  Turkey: turkey(),
};

function svg(body: string) {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40">${body}</svg>`)}`;
}

function stripes(colors: string[], horizontal = false) {
  const band = horizontal ? 40 / colors.length : 60 / colors.length;
  const bars = colors.map((color, index) => horizontal
    ? `<rect y="${index * band}" width="60" height="${band}" fill="${color}"/>`
    : `<rect x="${index * band}" width="${band}" height="40" fill="${color}"/>`).join("");
  return svg(bars);
}

function usa() {
  const stripes = Array.from({ length: 13 }, (_, index) => `<rect y="${index * (40 / 13)}" width="60" height="${40 / 13}" fill="${index % 2 ? "#ffffff" : "#b22234"}"/>`).join("");
  return svg(`${stripes}<rect width="24" height="21.5" fill="#3c3b6e"/>`);
}

function uk() {
  return svg(`<rect width="60" height="40" fill="#012169"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#ffffff" stroke-width="8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" stroke-width="3"/><path d="M30 0 V40 M0 20 H60" stroke="#ffffff" stroke-width="13"/><path d="M30 0 V40 M0 20 H60" stroke="#c8102e" stroke-width="7"/>`);
}

function canada() {
  return svg(`<rect width="60" height="40" fill="#ffffff"/><rect width="15" height="40" fill="#ff0000"/><rect x="45" width="15" height="40" fill="#ff0000"/><path d="M30 8 L32 16 L38 14 L34 20 L40 22 L33 24 L34 32 L30 27 L26 32 L27 24 L20 22 L26 20 L22 14 L28 16 Z" fill="#ff0000"/>`);
}

function nordic(field: string, cross: string) {
  return svg(`<rect width="60" height="40" fill="${field}"/><rect x="16" width="8" height="40" fill="${cross}"/><rect y="16" width="60" height="8" fill="${cross}"/>`);
}

function jamaica() {
  return svg(`<rect width="60" height="40" fill="#009b3a"/><path d="M0 0 L60 40 L60 0 L0 40 Z" fill="#000000"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#fed100" stroke-width="6"/>`);
}

function australia() {
  return svg(`<rect width="60" height="40" fill="#012169"/><rect width="28" height="20" fill="#012169"/><path d="M0 0 L28 20 M28 0 L0 20" stroke="#ffffff" stroke-width="3"/><path d="M14 0 V20 M0 10 H28" stroke="#ffffff" stroke-width="5"/><path d="M14 0 V20 M0 10 H28" stroke="#c8102e" stroke-width="2.4"/><circle cx="42" cy="12" r="2.2" fill="#ffffff"/><circle cx="48" cy="22" r="1.8" fill="#ffffff"/><circle cx="40" cy="28" r="1.6" fill="#ffffff"/><circle cx="50" cy="30" r="1.4" fill="#ffffff"/>`);
}

function newZealand() {
  return svg(`<rect width="60" height="40" fill="#012169"/><path d="M0 0 L28 20 M28 0 L0 20" stroke="#ffffff" stroke-width="3"/><path d="M14 0 V20 M0 10 H28" stroke="#c8102e" stroke-width="2.2"/><circle cx="44" cy="12" r="2" fill="#c8102e" stroke="#ffffff" stroke-width="0.6"/><circle cx="50" cy="22" r="2" fill="#c8102e" stroke="#ffffff" stroke-width="0.6"/><circle cx="42" cy="28" r="1.8" fill="#c8102e" stroke="#ffffff" stroke-width="0.6"/>`);
}

function brazil() {
  return svg(`<rect width="60" height="40" fill="#009c3b"/><path d="M30 5 L55 20 L30 35 L5 20 Z" fill="#ffdf00"/><circle cx="30" cy="20" r="8" fill="#002776"/>`);
}

function cuba() {
  return svg(`${[0, 1, 2, 3, 4].map((index) => `<rect y="${index * 8}" width="60" height="8" fill="${index % 2 ? "#ffffff" : "#002a8f"}"/>`).join("")}<path d="M0 0 L24 20 L0 40 Z" fill="#cf142b"/><circle cx="8" cy="20" r="3" fill="#ffffff"/>`);
}

function czech() {
  return svg(`<rect width="60" height="20" fill="#ffffff"/><rect y="20" width="60" height="20" fill="#d7141a"/><path d="M0 0 L28 20 L0 40 Z" fill="#11457e"/>`);
}

function argentina() {
  return svg(`<rect width="60" height="40" fill="#74acdf"/><rect y="13.3" width="60" height="13.4" fill="#ffffff"/><circle cx="30" cy="20" r="4" fill="#f6b40e"/>`);
}

function colombia() {
  return svg(`<rect width="60" height="20" fill="#fcd116"/><rect y="20" width="60" height="10" fill="#003893"/><rect y="30" width="60" height="10" fill="#ce1126"/>`);
}

function japan() {
  return svg(`<rect width="60" height="40" fill="#ffffff"/><circle cx="30" cy="20" r="11" fill="#bc002d"/>`);
}

function india() {
  return svg(`<rect width="60" height="13.3" fill="#ff9933"/><rect y="13.3" width="60" height="13.4" fill="#ffffff"/><rect y="26.7" width="60" height="13.3" fill="#138808"/><circle cx="30" cy="20" r="4.2" fill="none" stroke="#000080" stroke-width="1.2"/>`);
}

function korea() {
  return svg(`<rect width="60" height="40" fill="#ffffff"/><circle cx="30" cy="20" r="9" fill="#cd2e3a"/><path d="M21 20 A9 9 0 0 0 39 20 A4.5 4.5 0 0 1 30 20 A4.5 4.5 0 0 0 21 20" fill="#0047a0"/>`);
}

function southAfrica() {
  return svg(`<rect width="60" height="20" fill="#e03c31"/><rect y="20" width="60" height="20" fill="#001489"/><path d="M0 0 L26 20 L0 40 Z" fill="#000000"/><path d="M0 4 L22 20 L0 36" fill="none" stroke="#ffb81c" stroke-width="3"/><path d="M0 20 H60" stroke="#ffffff" stroke-width="8"/><path d="M0 20 H60" stroke="#007749" stroke-width="4"/>`);
}

function tanzania() {
  return svg(`<rect width="60" height="40" fill="#1eb53a"/><path d="M0 40 L60 0 L60 40 Z" fill="#00a3dd"/><path d="M0 40 L60 0" stroke="#fcd116" stroke-width="8"/><path d="M0 40 L60 0" stroke="#000000" stroke-width="4"/>`);
}

function pakistan() {
  return svg(`<rect width="60" height="40" fill="#01411c"/><rect width="14" height="40" fill="#ffffff"/><circle cx="36" cy="20" r="9" fill="#ffffff"/><circle cx="39" cy="20" r="7.2" fill="#01411c"/>`);
}

function taiwan() {
  return svg(`<rect width="60" height="40" fill="#fe0000"/><rect width="30" height="20" fill="#000095"/><circle cx="15" cy="10" r="5" fill="#ffffff"/>`);
}

function guyana() {
  return svg(`<rect width="60" height="40" fill="#009e49"/><path d="M0 0 L60 20 L0 40 Z" fill="#ffffff"/><path d="M0 2 L54 20 L0 38 Z" fill="#fcd116"/><path d="M0 0 L28 20 L0 40 Z" fill="#000000"/><path d="M0 4 L24 20 L0 36 Z" fill="#ce1126"/>`);
}

function spain() {
  return svg(`<rect width="60" height="40" fill="#c60b1e"/><rect y="10" width="60" height="20" fill="#ffc400"/>`);
}

function capeVerde() {
  return svg(`<rect width="60" height="40" fill="#003893"/><rect y="16" width="60" height="10" fill="#ffffff"/><rect y="19" width="60" height="4" fill="#cf2027"/>`);
}

function morocco() {
  return svg(`<rect width="60" height="40" fill="#c1272d"/><path d="M30 10 L33.2 19.4 L43 19.4 L35.1 25.2 L38.2 34.6 L30 28.8 L21.8 34.6 L24.9 25.2 L17 19.4 L26.8 19.4 Z" fill="none" stroke="#006233" stroke-width="1.6"/>`);
}

function thailand() {
  return svg(`<rect width="60" height="40" fill="#a51931"/><rect y="6.5" width="60" height="6.5" fill="#f4f5f8"/><rect y="13" width="60" height="14" fill="#2d2a4a"/><rect y="27" width="60" height="6.5" fill="#f4f5f8"/>`);
}

function turkey() {
  return svg(`<rect width="60" height="40" fill="#e30a17"/><circle cx="24" cy="20" r="9" fill="#ffffff"/><circle cx="27.2" cy="20" r="7.2" fill="#e30a17"/><path d="M36.2 20 L39.4 21.1 L38.2 17.8 L40.8 16.1 L37.4 16.1 L36.2 12.8 L35 16.1 L31.6 16.1 L34.2 17.8 L33 21.1 Z" fill="#ffffff"/>`);
}

export function flagBackground(country: string | null | undefined) {
  if (!country) return null;
  return FLAGS[country] ?? null;
}
