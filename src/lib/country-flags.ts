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
  Barbados: barbados(),
  Netherlands: stripes(["#ae1c28", "#ffffff", "#21468b"], true),
  "Puerto Rico": puertoRico(),
  Denmark: nordic("#c8102e", "#ffffff"),
  Switzerland: switzerland(),
  Greece: greece(),
  Portugal: portugal(),
  "Trinidad and Tobago": trinidad(),
  Ukraine: stripes(["#0057b7", "#ffd700"], true),
  China: china(),
  Philippines: philippines(),
  Israel: israel(),
  Chile: chile(),
  Peru: stripes(["#d91023", "#ffffff", "#d91023"]),
  Venezuela: venezuela(),
  Romania: stripes(["#002b7f", "#fcd116", "#ce1126"]),
  Serbia: stripes(["#c6363c", "#0c4076", "#ffffff"], true),
  Croatia: stripes(["#ff0000", "#ffffff", "#171796"], true),
  Ghana: ghana(),
  Kenya: kenya(),
  Ethiopia: stripes(["#078930", "#fcd116", "#da121a"], true),
  Algeria: algeria(),
  Lebanon: lebanon(),
  Iran: stripes(["#239f40", "#ffffff", "#da0000"], true),
  Iraq: stripes(["#ce1126", "#ffffff", "#000000"], true),
  "Saudi Arabia": stripes(["#006c35", "#006c35"]),
  Vietnam: vietnam(),
  Indonesia: stripes(["#ff0000", "#ffffff"], true),
  Singapore: singapore(),
  Malaysia: malaysia(),
  Bangladesh: bangladesh(),
  "Sri Lanka": stripes(["#ffb700", "#8d153a"]),
  Nepal: nepal(),
  Scotland: scotland(),
  Wales: wales(),
  England: england(),
  "Northern Ireland": uk(),
  Bahamas: bahamas(),
  Haiti: stripes(["#00209f", "#d21034"], true),
  "Dominican Republic": dominican(),
  Panama: panama(),
  Uruguay: uruguay(),
  Ecuador: colombia(),
  Bolivia: stripes(["#d52b1e", "#f9e300", "#007934"], true),
  Paraguay: stripes(["#d52b1e", "#ffffff", "#0038a8"], true),
  Guatemala: stripes(["#4997d0", "#ffffff", "#4997d0"]),
  Honduras: stripes(["#00bce4", "#ffffff", "#00bce4"], true),
  "Costa Rica": costaRica(),
  Nicaragua: stripes(["#0067c6", "#ffffff", "#0067c6"], true),
  "El Salvador": stripes(["#0f47af", "#ffffff", "#0f47af"], true),
  Belize: stripes(["#003f87", "#003f87"]),
  Luxembourg: stripes(["#ed2939", "#ffffff", "#00a1de"], true),
  Slovakia: stripes(["#ffffff", "#0b4ea2", "#ee1c25"], true),
  Slovenia: stripes(["#ffffff", "#0000ff", "#ff0000"], true),
  Bulgaria: stripes(["#ffffff", "#00966e", "#d62612"], true),
  Lithuania: stripes(["#fdb913", "#006a44", "#c1272d"], true),
  Latvia: latvia(),
  Estonia: stripes(["#0072ce", "#000000", "#ffffff"], true),
  Armenia: stripes(["#d90012", "#0033a0", "#f2a800"], true),
  Georgia: georgia(),
  Azerbaijan: stripes(["#00b5e2", "#ef3340", "#509e2f"], true),
  Kazakhstan: stripes(["#00afca", "#00afca"]),
  Uzbekistan: stripes(["#1eb53a", "#ffffff", "#0099b5"], true),
  Mongolia: stripes(["#c4272f", "#015197", "#c4272f"]),
  Cambodia: stripes(["#032ea1", "#e00025", "#032ea1"], true),
  Laos: stripes(["#ce1126", "#002868", "#ce1126"], true),
  Myanmar: stripes(["#fecb00", "#34b233", "#ea2839"], true),
  "Hong Kong": china(),
  Macau: stripes(["#00785e", "#00785e"]),
  Cyprus: stripes(["#ffffff", "#ffffff"]),
  Malta: stripes(["#ffffff", "#cf142b"]),
  Greenland: stripes(["#ffffff", "#d00c33"], true),
  Zimbabwe: stripes(["#319208", "#ffd200", "#de2010", "#000000", "#de2010", "#ffd200", "#319208"], true),
  Uganda: stripes(["#000000", "#fcdc04", "#d90000", "#000000", "#fcdc04", "#d90000"], true),
  Cameroon: stripes(["#007a5e", "#ce1126", "#fcd116"]),
  "Ivory Coast": stripes(["#f77f00", "#ffffff", "#009e60"]),
  Tunisia: tunisia(),
  Libya: stripes(["#e70013", "#000000", "#239e46"], true),
  Sudan: stripes(["#d21034", "#ffffff", "#000000"], true),
  Somalia: stripes(["#4189dd", "#4189dd"]),
  Rwanda: stripes(["#00a1de", "#fad201", "#20603d"], true),
  Zambia: stripes(["#198a00", "#198a00"]),
  Botswana: stripes(["#75aadb", "#ffffff", "#000000", "#ffffff", "#75aadb"], true),
  Namibia: namibia(),
  Mozambique: stripes(["#009739", "#000000", "#fce100"], true),
  Angola: stripes(["#c8102e", "#000000"], true),
  Congo: stripes(["#009543", "#fbde4a", "#dc241f"]),
  "Democratic Republic of the Congo": stripes(["#007fff", "#007fff"]),
  Madagascar: stripes(["#ffffff", "#fc3d32", "#007e3a"]),
  Mauritius: stripes(["#ea2839", "#1a206d", "#ffd500", "#00a551"], true),
  Fiji: stripes(["#68bfe5", "#68bfe5"]),
  Samoa: stripes(["#ce1126", "#ce1126"]),
  Tonga: stripes(["#c10000", "#c10000"]),
  "Papua New Guinea": stripes(["#000000", "#ce1126"], true),
  "South Sudan": stripes(["#000000", "#da121a", "#078930"], true),
  Eritrea: stripes(["#4189dd", "#12ad2b", "#ea0437"]),
  Qatar: stripes(["#8d1b3d", "#ffffff"]),
  Kuwait: stripes(["#007a3d", "#ffffff", "#ce1126"], true),
  "United Arab Emirates": stripes(["#00732f", "#ffffff", "#000000"], true),
  Oman: stripes(["#ffffff", "#db161b", "#008000"], true),
  Jordan: stripes(["#000000", "#ffffff", "#007a3d"], true),
  Syria: stripes(["#ce1126", "#ffffff", "#000000"], true),
  Yemen: stripes(["#ce1126", "#ffffff", "#000000"], true),
  Palestine: stripes(["#000000", "#ffffff", "#007a3d"], true),
  Afghanistan: stripes(["#000000", "#d32011", "#007a36"]),
  Bhutan: stripes(["#ffcc33", "#ff4e12"], true),
  Maldives: stripes(["#d21034", "#007e3a"]),
  Brunei: stripes(["#f7e017", "#f7e017"]),
  "Timor-Leste": stripes(["#dc241f", "#dc241f"]),
  "North Korea": stripes(["#024fa2", "#ed1c27", "#024fa2"], true),
  "Czechia": czech(),
  "Vatican City": stripes(["#ffe000", "#ffffff"]),
  Monaco: stripes(["#ce1126", "#ffffff"], true),
  Andorra: stripes(["#10069f", "#fedf00", "#d0103a"]),
  Liechtenstein: stripes(["#002b7f", "#ce1126"], true),
  "San Marino": stripes(["#ffffff", "#5eb6e4"], true),
  Montenegro: stripes(["#c40308", "#c40308"]),
  "Bosnia and Herzegovina": stripes(["#002395", "#fecb00"]),
  "North Macedonia": stripes(["#d20000", "#d20000"]),
  Albania: stripes(["#e41e20", "#e41e20"]),
  Kosovo: stripes(["#244aa5", "#244aa5"]),
  Moldova: stripes(["#003da5", "#ffd200", "#cc092f"]),
  Belarus: stripes(["#c8313e", "#c8313e", "#4aa657"], true),
  Kyrgyzstan: stripes(["#e8112d", "#e8112d"]),
  Tajikistan: stripes(["#cc0000", "#ffffff", "#006600"], true),
  Turkmenistan: stripes(["#00843d", "#00843d"]),
  Suriname: stripes(["#377e3f", "#ffffff", "#b40a2d", "#ffffff", "#377e3f"], true),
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

function barbados() {
  return svg(`<rect width="20" height="40" fill="#00267f"/><rect x="20" width="20" height="40" fill="#ffc726"/><rect x="40" width="20" height="40" fill="#00267f"/><path d="M30 12 L32 20 L30 28 L28 20 Z" fill="#000000"/>`);
}

function puertoRico() {
  return svg(`${[0, 1, 2, 3, 4].map((index) => `<rect y="${index * 8}" width="60" height="8" fill="${index % 2 ? "#ffffff" : "#ed0000"}"/>`).join("")}<path d="M0 0 L26 20 L0 40 Z" fill="#0050f0"/><path d="M8 14 L9.4 18.2 L14 18.2 L10.3 20.8 L11.7 25 L8 22.4 L4.3 25 L5.7 20.8 L2 18.2 L6.6 18.2 Z" fill="#ffffff"/>`);
}

function switzerland() {
  return svg(`<rect width="60" height="40" fill="#ff0000"/><rect x="26" y="8" width="8" height="24" fill="#ffffff"/><rect x="18" y="16" width="24" height="8" fill="#ffffff"/>`);
}

function greece() {
  return svg(`${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => `<rect y="${index * (40 / 9)}" width="60" height="${40 / 9}" fill="${index % 2 ? "#ffffff" : "#0d5eaf"}"/>`).join("")}<rect width="22" height="22" fill="#0d5eaf"/><rect x="9" width="4" height="22" fill="#ffffff"/><rect y="9" width="22" height="4" fill="#ffffff"/>`);
}

function portugal() {
  return svg(`<rect width="24" height="40" fill="#006600"/><rect x="24" width="36" height="40" fill="#ff0000"/><circle cx="24" cy="20" r="7" fill="#ffe000" stroke="#ffffff" stroke-width="1.2"/>`);
}

function trinidad() {
  return svg(`<rect width="60" height="40" fill="#da1a35"/><path d="M0 0 L18 0 L60 40 L42 40 Z" fill="#ffffff"/><path d="M4 0 L16 0 L56 40 L44 40 Z" fill="#000000"/>`);
}

function china() {
  return svg(`<rect width="60" height="40" fill="#de2910"/><path d="M10 8 L11.5 12.5 L16 12.5 L12.4 15.2 L13.8 19.6 L10 17 L6.2 19.6 L7.6 15.2 L4 12.5 L8.5 12.5 Z" fill="#ffde00"/>`);
}

function philippines() {
  return svg(`<rect width="60" height="20" fill="#0038a8"/><rect y="20" width="60" height="20" fill="#ce1126"/><path d="M0 0 L28 20 L0 40 Z" fill="#ffffff"/><circle cx="9" cy="20" r="3.2" fill="#fcd116"/>`);
}

function israel() {
  return svg(`<rect width="60" height="40" fill="#ffffff"/><rect y="5" width="60" height="5" fill="#0038b8"/><rect y="30" width="60" height="5" fill="#0038b8"/><path d="M30 13 L34 20 L30 27 L26 20 Z" fill="none" stroke="#0038b8" stroke-width="1.4"/><path d="M30 15.5 L32.4 20 L30 24.5 L27.6 20 Z" fill="none" stroke="#0038b8" stroke-width="1.4"/>`);
}

function chile() {
  return svg(`<rect width="60" height="20" fill="#ffffff"/><rect y="20" width="60" height="20" fill="#d52b1e"/><rect width="20" height="20" fill="#0039a6"/><path d="M10 5 L11.2 8.6 L15 8.6 L12 10.8 L13.1 14.4 L10 12.2 L6.9 14.4 L8 10.8 L5 8.6 L8.8 8.6 Z" fill="#ffffff"/>`);
}

function venezuela() {
  return svg(`<rect width="60" height="13.3" fill="#ffcc00"/><rect y="13.3" width="60" height="13.4" fill="#00247d"/><rect y="26.7" width="60" height="13.3" fill="#cf142b"/>`);
}

function ghana() {
  return svg(`<rect width="60" height="13.3" fill="#ce1126"/><rect y="13.3" width="60" height="13.4" fill="#fcd116"/><rect y="26.7" width="60" height="13.3" fill="#006b3f"/><path d="M30 15 L31.4 19.2 L36 19.2 L32.3 21.8 L33.7 26 L30 23.4 L26.3 26 L27.7 21.8 L24 19.2 L28.6 19.2 Z" fill="#000000"/>`);
}

function kenya() {
  return svg(`<rect width="60" height="12" fill="#000000"/><rect y="14" width="60" height="12" fill="#bb0000"/><rect y="28" width="60" height="12" fill="#006600"/><rect y="12" width="60" height="2" fill="#ffffff"/><rect y="26" width="60" height="2" fill="#ffffff"/>`);
}

function algeria() {
  return svg(`<rect width="30" height="40" fill="#006233"/><rect x="30" width="30" height="40" fill="#ffffff"/><circle cx="32" cy="20" r="8" fill="#d21034"/><circle cx="35" cy="20" r="6.4" fill="#ffffff"/>`);
}

function lebanon() {
  return svg(`<rect width="60" height="10" fill="#ed1c24"/><rect y="10" width="60" height="20" fill="#ffffff"/><rect y="30" width="60" height="10" fill="#ed1c24"/><path d="M30 14 L34 26 L30 23 L26 26 Z" fill="#00a651"/>`);
}

function vietnam() {
  return svg(`<rect width="60" height="40" fill="#da251d"/><path d="M30 10 L32.4 17.2 L40 17.2 L33.8 21.6 L36.2 28.8 L30 24.4 L23.8 28.8 L26.2 21.6 L20 17.2 L27.6 17.2 Z" fill="#ffff00"/>`);
}

function singapore() {
  return svg(`<rect width="60" height="20" fill="#ed2939"/><rect y="20" width="60" height="20" fill="#ffffff"/><circle cx="14" cy="10" r="6" fill="#ffffff"/><circle cx="16.5" cy="10" r="4.8" fill="#ed2939"/>`);
}

function malaysia() {
  return svg(`${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((index) => `<rect y="${index * (40 / 14)}" width="60" height="${40 / 14}" fill="${index % 2 ? "#ffffff" : "#cc0001"}"/>`).join("")}<rect width="30" height="22" fill="#010066"/><circle cx="12" cy="11" r="6" fill="#ffcc00"/><circle cx="14.2" cy="11" r="4.8" fill="#010066"/>`);
}

function bangladesh() {
  return svg(`<rect width="60" height="40" fill="#006a4e"/><circle cx="27" cy="20" r="10" fill="#f42a41"/>`);
}

function nepal() {
  return svg(`<path d="M8 2 L34 16 L18 16 L40 34 L8 34 Z" fill="#dc143c" stroke="#003893" stroke-width="2"/>`);
}

function scotland() {
  return svg(`<rect width="60" height="40" fill="#005eb8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#ffffff" stroke-width="6"/>`);
}

function wales() {
  return svg(`<rect width="60" height="20" fill="#ffffff"/><rect y="20" width="60" height="20" fill="#00ab39"/><path d="M18 24 Q30 14 42 24 Q36 30 30 28 Q24 30 18 24" fill="#d30731"/>`);
}

function england() {
  return svg(`<rect width="60" height="40" fill="#ffffff"/><rect x="26" width="8" height="40" fill="#ce1124"/><rect y="16" width="60" height="8" fill="#ce1124"/>`);
}

function bahamas() {
  return svg(`<rect width="60" height="13.3" fill="#00abc9"/><rect y="13.3" width="60" height="13.4" fill="#fae042"/><rect y="26.7" width="60" height="13.3" fill="#00abc9"/><path d="M0 0 L22 20 L0 40 Z" fill="#000000"/>`);
}

function dominican() {
  return svg(`<rect width="30" height="20" fill="#002d62"/><rect x="30" width="30" height="20" fill="#ce1126"/><rect y="20" width="30" height="20" fill="#ce1126"/><rect x="30" y="20" width="30" height="20" fill="#002d62"/><rect x="26" width="8" height="40" fill="#ffffff"/><rect y="16" width="60" height="8" fill="#ffffff"/>`);
}

function panama() {
  return svg(`<rect width="30" height="20" fill="#ffffff"/><rect x="30" width="30" height="20" fill="#da121a"/><rect y="20" width="30" height="20" fill="#072357"/><rect x="30" y="20" width="30" height="20" fill="#ffffff"/><path d="M15 6 L16.2 9.4 L20 9.4 L17 11.5 L18.1 15 L15 12.9 L11.9 15 L13 11.5 L10 9.4 L13.8 9.4 Z" fill="#072357"/><path d="M45 26 L46.2 29.4 L50 29.4 L47 31.5 L48.1 35 L45 32.9 L41.9 35 L43 31.5 L40 29.4 L43.8 29.4 Z" fill="#da121a"/>`);
}

function uruguay() {
  return svg(`${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => `<rect y="${index * (40 / 9)}" width="60" height="${40 / 9}" fill="${index % 2 ? "#ffffff" : "#0038a8"}"/>`).join("")}<rect width="22" height="22" fill="#ffffff"/><circle cx="11" cy="11" r="5" fill="#fcd116"/>`);
}

function costaRica() {
  return svg(`<rect width="60" height="8" fill="#002b7f"/><rect y="8" width="60" height="6" fill="#ffffff"/><rect y="14" width="60" height="12" fill="#ce1126"/><rect y="26" width="60" height="6" fill="#ffffff"/><rect y="32" width="60" height="8" fill="#002b7f"/>`);
}

function latvia() {
  return svg(`<rect width="60" height="16" fill="#9e3039"/><rect y="16" width="60" height="8" fill="#ffffff"/><rect y="24" width="60" height="16" fill="#9e3039"/>`);
}

function georgia() {
  return svg(`<rect width="60" height="40" fill="#ffffff"/><rect x="26" width="8" height="40" fill="#ff0000"/><rect y="16" width="60" height="8" fill="#ff0000"/>`);
}

function tunisia() {
  return svg(`<rect width="60" height="40" fill="#e70013"/><circle cx="30" cy="20" r="10" fill="#ffffff"/><circle cx="32" cy="20" r="7" fill="#e70013"/><circle cx="34.5" cy="20" r="5.4" fill="#ffffff"/>`);
}

function namibia() {
  return svg(`<rect width="60" height="40" fill="#003580"/><path d="M0 40 L60 0 L60 12 L12 40 Z" fill="#ffffff"/><path d="M0 40 L60 0 L60 8 L8 40 Z" fill="#d21034"/><path d="M0 28 L32 0 L0 0 Z" fill="#009543"/><circle cx="12" cy="10" r="4" fill="#ffce00"/>`);
}

const COUNTRY_ALIASES: Record<string, string> = {
  usa: "United States",
  us: "United States",
  "u.s.": "United States",
  "u.s.a.": "United States",
  america: "United States",
  "united states of america": "United States",
  uk: "United Kingdom",
  "u.k.": "United Kingdom",
  britain: "United Kingdom",
  "great britain": "United Kingdom",
  england: "United Kingdom",
  scotland: "United Kingdom",
  wales: "United Kingdom",
  "northern ireland": "United Kingdom",
  "republic of ireland": "Ireland",
  eire: "Ireland",
  holland: "Netherlands",
  "the netherlands": "Netherlands",
  czechia: "Czech Republic",
  "russian federation": "Russia",
  ussr: "Russia",
  "soviet union": "Russia",
  "south korea": "South Korea",
  korea: "South Korea",
  "north korea": "North Korea",
  "ivory coast": "Ivory Coast",
  "cote d'ivoire": "Ivory Coast",
  "trinidad": "Trinidad and Tobago",
  "trinidad & tobago": "Trinidad and Tobago",
  "puerto rico": "Puerto Rico",
  pr: "Puerto Rico",
  uae: "United Arab Emirates",
  "viet nam": "Vietnam",
  burma: "Myanmar",
  persia: "Iran",
  "hong kong": "Hong Kong",
  "cape verde": "Cape Verde",
  "cabo verde": "Cape Verde",
};

export function normalizeCountry(country: string | null | undefined) {
  if (!country) return null;
  const trimmed = country.trim();
  if (!trimmed) return null;
  if (FLAGS[trimmed]) return trimmed;
  const folded = trimmed.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ");
  const dotted = trimmed.toLowerCase().replace(/\s+/g, " ");
  return COUNTRY_ALIASES[dotted] ?? COUNTRY_ALIASES[folded] ?? COUNTRY_ALIASES[folded.replace(/\./g, "")] ?? trimmed;
}

export function flagBackground(country: string | null | undefined) {
  const normalized = normalizeCountry(country);
  if (!normalized) return null;
  return FLAGS[normalized] ?? FLAGS[country ?? ""] ?? null;
}
