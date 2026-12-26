import { sql } from "./db";
import type { PlaceCue, RelatedPlace, SupplyChain } from "./types";

const BRIDGE_NOTE = "Approximate Bridge St block — verify exact storefront";

type SeedRow = {
  id: string;
  title: string;
  media_type: string;
  culture_kind: string;
  capture_year: number;
  date_label: string;
  lat: number;
  lon: number;
  description: string;
  excerpt: string;
  source_url: string;
  contributor_name: string;
  contributor_handle: string;
  collection_name: string;
  category: string;
  verification_status: string;
  evidence_notes: string;
  related_places: RelatedPlace[];
  youtube_id?: string;
  youtube_start?: number;
  gutenberg_url?: string;
  place_cues?: PlaceCue[];
  supply?: SupplyChain;
  route_coords?: [number, number][];
};

function place(name: string, lat: number, lng: number, confidence: RelatedPlace["confidence"], snippet: string, note?: string): RelatedPlace {
  return { name, lat, lng, snippet, confidence, ...(note ? { note } : {}) };
}

const storefront = (name: string) =>
  place(name, 41.05592, -80.58828, "needs-check", BRIDGE_NOTE, BRIDGE_NOTE);

const SEEDS: SeedRow[] = [
  {
    id: "story-struthers-30s-1",
    title: "Struthers in the 30’s, Part I",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1935,
    date_label: "1930s",
    lat: 41.05525,
    lon: -80.58844,
    description: "Walking into downtown Struthers via Lowellville Road past Perry Street, Old St. Nicholas Church on the hill, Yellow Creek Bridge, and Yellow Creek Park.",
    excerpt: "Walking into downtown Struthers via Lowellville Road past Perry Street, Old St. Nicholas Church on the hill, Yellow Creek Bridge, and Yellow Creek Park.",
    source_url: "https://ajvanwriter.substack.com/p/struthers-in-the-30s-part-i",
    contributor_name: "Alice Jane Venglarcik / AJ Van",
    contributor_handle: "https://ajvanwriter.substack.com",
    collection_name: "Struthers in the 30’s",
    category: "urban_architecture",
    verification_status: "community_verified",
    evidence_notes: "Story anchors supplied for the archive. High-confidence street and landmark pins are separate from medium park and mill-area pins.",
    related_places: [
      place("Lowellville Rd", 41.05525, -80.58844, "high", "Walk into downtown Struthers."),
      place("Perry St", 41.05381, -80.5864, "high", "Perry Street stop."),
      place("Old St. Nicholas Church on the hill", 41.05397, -80.58746, "high", "Church on the hill."),
      place("Yellow Creek Bridge", 41.05504, -80.58836, "high", "Bridge over Yellow Creek."),
      place("Yellow Creek Park", 41.04733, -80.589, "medium", "Park stop, medium confidence."),
      place("Lowellville Sharon Steel area", 41.03594, -80.53623, "medium", "Sharon Steel area, medium confidence."),
    ],
  },
  {
    id: "story-struthers-30s-2",
    title: "Struthers in the 30’s, Part II",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1935,
    date_label: "1930s",
    lat: 41.05592,
    lon: -80.58828,
    description: "Walking the east side of Bridge Street past A & E Garage, A & P, Penner's Furniture, Tigue-Kelly A-Mus-U theater, across the railroad tracks to the Sheet & Tube Company Store, Dollar Bank, Lyon's Hardware, Scott's 5 & 10, Friedman's, and the Ritz Theater.",
    excerpt: "Walking the east side of Bridge Street past the 1930s storefronts, then across the railroad tracks.",
    source_url: "https://ajvanwriter.substack.com/p/struthers-in-the-30s-part-ii",
    contributor_name: "Alice Jane Venglarcik / AJ Van",
    contributor_handle: "https://ajvanwriter.substack.com",
    collection_name: "Struthers in the 30’s",
    category: "urban_architecture",
    verification_status: "candidate",
    evidence_notes: BRIDGE_NOTE,
    related_places: [
      place("Bridge Street east side", 41.05592, -80.58828, "high", "East side of Bridge Street."),
      place("Railroad tracks on Bridge Street", 41.05622, -80.58822, "high", "Tracks crossing Bridge Street."),
      storefront("A & E Garage"),
      storefront("A & P"),
      storefront("Penner's Furniture"),
      storefront("Tigue-Kelly A-Mus-U theater"),
      storefront("Sheet & Tube Company Store"),
      storefront("Dollar Bank"),
      storefront("Lyon's Hardware"),
      storefront("Scott's 5 & 10"),
      storefront("Friedman's"),
      storefront("Ritz Theater"),
    ],
  },
  {
    id: "story-struthers-30s-3",
    title: "Struthers in the 30’s, Part III",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1935,
    date_label: "1930s",
    lat: 41.05592,
    lon: -80.58828,
    description: "Walking the west side of Bridge Street past the Rinehart mansion, City Hall, Creed's Grocery, Smigelski's shop, Joe Catone's Texaco, Elm Street, Morris Goodstein's Dry Goods, and Isaly's.",
    excerpt: "Walking the west side of Bridge Street past City Hall, Elm Street, and the 1930s storefronts.",
    source_url: "https://ajvanwriter.substack.com/p/struthers-in-the-30s-part-iii",
    contributor_name: "Alice Jane Venglarcik / AJ Van",
    contributor_handle: "https://ajvanwriter.substack.com",
    collection_name: "Struthers in the 30’s",
    category: "urban_architecture",
    verification_status: "candidate",
    evidence_notes: BRIDGE_NOTE,
    related_places: [
      place("Bridge Street west side", 41.05592, -80.58828, "high", "West side of Bridge Street."),
      place("City Hall", 41.05614, -80.59152, "medium", "City Hall, medium confidence."),
      place("Elm Street", 41.05646, -80.59116, "medium", "Elm Street, medium confidence."),
      storefront("Rinehart mansion"),
      storefront("Creed's Grocery"),
      storefront("Smigelski's shop"),
      storefront("Joe Catone's Texaco"),
      storefront("Morris Goodstein's Dry Goods"),
      storefront("Isaly's"),
    ],
  },
  {
    id: "story-struthers-30s-4",
    title: "Struthers in the 30’s, Part IV",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1935,
    date_label: "1930s",
    lat: 41.05622,
    lon: -80.58822,
    description: "Maxwell's Rexall Drug Store, Butler's Grocery, the old train depot beyond Bernard Lumber across the tracks where the community Christmas tree stood, and kids from Old St. Nicholas.",
    excerpt: "Drug store, grocery, the old train depot beyond Bernard Lumber, and kids from Old St. Nicholas.",
    source_url: "https://ajvanwriter.substack.com/p/struthers-in-the-30s-part-iv",
    contributor_name: "Alice Jane Venglarcik / AJ Van",
    contributor_handle: "https://ajvanwriter.substack.com",
    collection_name: "Struthers in the 30’s",
    category: "urban_architecture",
    verification_status: "candidate",
    evidence_notes: "Depot area is a medium-confidence track pin. Storefront names stay on the Bridge Street block until verified.",
    related_places: [
      place("Railroad tracks by the depot", 41.05622, -80.58822, "medium", "Depot beyond the tracks, medium confidence."),
      place("Old St. Nicholas Church on the hill", 41.05397, -80.58746, "high", "Kids from Old St. Nicholas."),
      storefront("Maxwell's Rexall Drug Store"),
      storefront("Butler's Grocery"),
      storefront("Bernard Lumber"),
    ],
  },
  {
    id: "story-struthers-30s-5",
    title: "Struthers in the 30’s, Part V",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1935,
    date_label: "1930s",
    lat: 41.05592,
    lon: -80.58828,
    description: "1930s trolley buses with a dime four-hour pass to Youngstown, Ann Mueller's restaurant, Walsh & Roberts, Home Savings and Loan, and the High School.",
    excerpt: "Trolley buses to Youngstown, downtown restaurants and banks, and the High School.",
    source_url: "https://ajvanwriter.substack.com/p/struthers-in-the-30s-part-v",
    contributor_name: "Alice Jane Venglarcik / AJ Van",
    contributor_handle: "https://ajvanwriter.substack.com",
    collection_name: "Struthers in the 30’s",
    category: "urban_architecture",
    verification_status: "candidate",
    evidence_notes: "High School pin is needs-check.",
    related_places: [
      place("Youngstown", 41.10358, -80.65202, "high", "Dime four-hour pass to Youngstown."),
      place("Downtown Struthers", 41.05592, -80.58828, "medium", "Downtown Struthers, medium confidence."),
      place("High School", 41.05232, -80.5998, "needs-check", "High School location needs a check.", "Approximate High School pin — verify exact building"),
      storefront("Ann Mueller's restaurant"),
      storefront("Walsh & Roberts"),
      storefront("Home Savings and Loan"),
    ],
  },
  {
    id: "story-crying-my-sound",
    title: "CRYING, MY SOUND",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1970,
    date_label: "1970",
    lat: 41.05436,
    lon: -80.59177,
    description: "Grandmother's unpublished Vietnam-era story, set in Struthers, Ohio.",
    excerpt: "Grandmother's unpublished Vietnam-era story.",
    source_url: "https://x.com/LTKAK/status/2094675526514573670",
    contributor_name: "Timothy King",
    contributor_handle: "@LTKAK",
    collection_name: "LTKAK X Articles",
    category: "home_movies_family",
    verification_status: "community_verified",
    evidence_notes: "Struthers pin supplied as high confidence.",
    related_places: [place("Struthers, OH", 41.05436, -80.59177, "high", "Story setting.")],
  },
  {
    id: "story-memories-cant-wait",
    title: "Memories Can't Wait (Part 1: Requiem for a Nightmare)",
    media_type: "story",
    culture_kind: "story",
    capture_year: 2001,
    date_label: "2001",
    lat: 41.05436,
    lon: -80.59177,
    description: "Multi-stop essay spanning Deadhorse, Prudhoe Bay, Anchorage, Chicago, Struthers, the World Trade Center, and Cloudcroft.",
    excerpt: "Multi-stop essay from the North Slope to Cloudcroft.",
    source_url: "https://x.com/LTKAK/status/2097749182601887898",
    contributor_name: "Timothy King",
    contributor_handle: "@LTKAK",
    collection_name: "LTKAK X Articles",
    category: "home_movies_family",
    verification_status: "community_verified",
    evidence_notes: "World Trade Center pin is medium confidence.",
    related_places: [
      place("Deadhorse, AK", 70.19995, -148.46182, "high", "Deadhorse."),
      place("Prudhoe Bay, AK", 70.32668, -148.94325, "high", "Prudhoe Bay."),
      place("Anchorage, AK", 61.21631, -149.89485, "high", "Anchorage."),
      place("Chicago, IL", 41.87556, -87.62442, "high", "Chicago."),
      place("Struthers, OH", 41.05436, -80.59177, "high", "Struthers."),
      place("World Trade Center, NY", 40.7119, -74.01253, "medium", "World Trade Center, medium confidence."),
      place("Cloudcroft, NM", 32.95766, -105.74272, "high", "Cloudcroft."),
    ],
    route_coords: [
      [-148.46182, 70.19995],
      [-148.94325, 70.32668],
      [-149.89485, 61.21631],
      [-87.62442, 41.87556],
      [-80.59177, 41.05436],
      [-74.01253, 40.7119],
      [-105.74272, 32.95766],
    ],
  },
  {
    id: "story-art-brut",
    title: "Thoughts on my old friend...Art Brut.",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1990,
    date_label: "1990",
    lat: 41.10358,
    lon: -80.65202,
    description: "Essay tied to Youngstown, Ohio and Baton Rouge, Louisiana.",
    excerpt: "Youngstown and Baton Rouge.",
    source_url: "https://x.com/LTKAK/status/2099535398221521183",
    contributor_name: "Timothy King",
    contributor_handle: "@LTKAK",
    collection_name: "LTKAK X Articles",
    category: "home_movies_family",
    verification_status: "community_verified",
    evidence_notes: "Both city pins supplied as high confidence.",
    related_places: [
      place("Youngstown, OH", 41.10358, -80.65202, "high", "Youngstown."),
      place("Baton Rouge, LA", 30.44942, -91.18697, "high", "Baton Rouge."),
    ],
  },
  {
    id: "story-songs-that-made-you",
    title: "The Songs that Made You",
    media_type: "story",
    culture_kind: "story",
    capture_year: 1980,
    date_label: "1980",
    lat: 40.98301,
    lon: -80.78264,
    description: "Gen X music essay set in Mahoning County, Ohio. Use Places in Songs and the timeline slider to follow the era.",
    excerpt: "Gen X music essay set in Mahoning County, Ohio.",
    source_url: "https://x.com/LTKAK/status/2122910284188946752",
    contributor_name: "Timothy King",
    contributor_handle: "@LTKAK",
    collection_name: "LTKAK X Articles",
    category: "home_movies_family",
    verification_status: "candidate",
    evidence_notes: "Mahoning County pin is medium confidence.",
    related_places: [place("Mahoning County, OH", 40.98301, -80.78264, "medium", "County-level setting.")],
  },
];

const SONGS: SeedRow[] = [
  {
    id: "song-youngstown",
    title: "Youngstown — Bruce Springsteen",
    media_type: "song",
    culture_kind: "song",
    capture_year: 1995,
    date_label: "1995",
    lat: 41.0998,
    lon: -80.6495,
    description: "Place cue for Youngstown, Ohio. Official YouTube embed only; no audio file and no lyrics are stored here.",
    excerpt: "Place cue for Youngstown, Ohio.",
    source_url: "https://www.youtube.com/watch?v=w038TQyWRN8",
    contributor_name: "Historical Earth Archive",
    contributor_handle: "",
    collection_name: "Places in Songs",
    category: "landmarks_roads",
    verification_status: "community_verified",
    evidence_notes: "Official BruceSpringsteenVEVO embed. Cue time is approximate.",
    related_places: [place("Youngstown, OH", 41.0998, -80.6495, "high", "Youngstown")],
    youtube_id: "w038TQyWRN8",
    place_cues: [{ at: 18, label: "Youngstown, OH", lat: 41.0998, lng: -80.6495 }],
  },
  {
    id: "song-el-paso",
    title: "El Paso — Marty Robbins",
    media_type: "song",
    culture_kind: "song",
    capture_year: 1959,
    date_label: "1959",
    lat: 31.7619,
    lon: -106.485,
    description: "Place cue for El Paso, Texas. Official YouTube embed only.",
    excerpt: "Place cue for El Paso, Texas.",
    source_url: "https://www.youtube.com/watch?v=zWm5WErkffQ",
    contributor_name: "Historical Earth Archive",
    contributor_handle: "",
    collection_name: "Places in Songs",
    category: "landmarks_roads",
    verification_status: "community_verified",
    evidence_notes: "Official MartyRobbinsVEVO embed. Cue time is approximate.",
    related_places: [place("El Paso, TX", 31.7619, -106.485, "high", "El Paso")],
    youtube_id: "zWm5WErkffQ",
    place_cues: [{ at: 12, label: "El Paso, TX", lat: 31.7619, lng: -106.485 }],
  },
  {
    id: "song-route-66",
    title: "Route 66 — Nat King Cole",
    media_type: "song",
    culture_kind: "song",
    capture_year: 1946,
    date_label: "1946",
    lat: 41.8781,
    lon: -87.6298,
    description: "Multi-stop Route 66 place cues from Chicago toward Santa Monica. Official YouTube audio embed only.",
    excerpt: "Chicago to Santa Monica place cues.",
    source_url: "https://www.youtube.com/watch?v=scvAkKgzrtw",
    contributor_name: "Historical Earth Archive",
    contributor_handle: "",
    collection_name: "Places in Songs",
    category: "landmarks_roads",
    verification_status: "candidate",
    evidence_notes: "YouTube artist audio embed. Cue times are approximate place markers, not a lyric sheet.",
    related_places: [
      place("Chicago, IL", 41.8781, -87.6298, "high", "Route start."),
      place("St. Louis, MO", 38.627, -90.1994, "high", "Route stop."),
      place("Oklahoma City, OK", 35.4676, -97.5164, "high", "Route stop."),
      place("Amarillo, TX", 35.222, -101.8313, "high", "Route stop."),
      place("Flagstaff, AZ", 35.1983, -111.6513, "high", "Route stop."),
      place("Santa Monica, CA", 34.0195, -118.4912, "high", "Route end."),
    ],
    youtube_id: "scvAkKgzrtw",
    place_cues: [
      { at: 8, label: "Chicago, IL", lat: 41.8781, lng: -87.6298 },
      { at: 32, label: "St. Louis, MO", lat: 38.627, lng: -90.1994 },
      { at: 44, label: "Oklahoma City, OK", lat: 35.4676, lng: -97.5164 },
      { at: 56, label: "Amarillo, TX", lat: 35.222, lng: -101.8313 },
      { at: 68, label: "Flagstaff, AZ", lat: 35.1983, lng: -111.6513 },
      { at: 84, label: "Santa Monica, CA", lat: 34.0195, lng: -118.4912 },
    ],
    route_coords: [[-87.6298, 41.8781], [-90.1994, 38.627], [-97.5164, 35.4676], [-101.8313, 35.222], [-111.6513, 35.1983], [-118.4912, 34.0195]],
  },
  {
    id: "song-edmund-fitzgerald",
    title: "The Wreck of the Edmund Fitzgerald — Gordon Lightfoot",
    media_type: "song",
    culture_kind: "song",
    capture_year: 1976,
    date_label: "1976",
    lat: 47.3,
    lon: -86.5,
    description: "Place cues for Lake Superior and Whitefish Bay. Official YouTube embed only.",
    excerpt: "Lake Superior and Whitefish Bay.",
    source_url: "https://www.youtube.com/watch?v=FuzTkGyxkYI",
    contributor_name: "Historical Earth Archive",
    contributor_handle: "",
    collection_name: "Places in Songs",
    category: "coastlines_hydrology",
    verification_status: "community_verified",
    evidence_notes: "Official Gordon Lightfoot embed. Cue times are approximate.",
    related_places: [
      place("Lake Superior", 47.7, -87.5, "high", "Lake Superior."),
      place("Whitefish Bay", 46.76, -84.96, "medium", "Whitefish Bay, medium confidence."),
    ],
    youtube_id: "FuzTkGyxkYI",
    place_cues: [
      { at: 20, label: "Lake Superior", lat: 47.7, lng: -87.5 },
      { at: 210, label: "Whitefish Bay", lat: 46.76, lng: -84.96 },
    ],
  },
];

const SCREENS: SeedRow[] = [
  screen("screen-bugs-albuquerque", "Bugs Bunny — left turn at Albuquerque", 1953, 35.0844, -106.6504, "Albuquerque, NM", "https://www.youtube.com/watch?v=6KlHNCZ1tvU", "6KlHNCZ1tvU", 953, "Official TCM compilation. The Albuquerque gag is in Bully for Bugs, about 15:53."),
  screen("screen-route-66-tv", "Route 66 TV series", 1960, 41.8781, -87.6298, "Chicago, IL", "https://en.wikipedia.org/wiki/Route_66_(TV_series)", "", 0, "Setting and filming route from Chicago toward the Southwest. No unofficial clip is embedded."),
  screen("screen-andy-griffith", "The Andy Griffith Show — Mount Airy", 1960, 36.4993, -80.6073, "Mount Airy, NC", "https://www.youtube.com/@TheAndyGriffithShowTV", "", 0, "Mayberry is fictional; Mount Airy is Andy Griffith's hometown and the town's public stand-in. Official channel linked."),
  screen("screen-cheers", "Cheers — Boston", 1982, 42.3554, -71.0617, "Boston, MA", "https://www.youtube.com/watch?v=aGCoa_bKZ4o", "aGCoa_bKZ4o", 0, "Official Paramount Plus clip. Setting pin is the Beacon Hill bar exterior area."),
  screen("screen-breaking-bad", "Breaking Bad — Albuquerque", 2008, 35.0844, -106.6504, "Albuquerque, NM", "https://www.youtube.com/watch?v=VaOt6tXyf2Y", "VaOt6tXyf2Y", 0, "Official Breaking Bad & Beyond trailer. Filming city pin."),
];

function screen(id: string, title: string, year: number, lat: number, lon: number, placeName: string, source: string, youtube: string, start: number, notes: string): SeedRow {
  return {
    id,
    title,
    media_type: "screen",
    culture_kind: "screen",
    capture_year: year,
    date_label: String(year),
    lat,
    lon,
    description: notes,
    excerpt: notes,
    source_url: source,
    contributor_name: "Historical Earth Archive",
    contributor_handle: "",
    collection_name: "Classic TV, Film & Cartoons",
    category: "landmarks_roads",
    verification_status: "candidate",
    evidence_notes: notes,
    related_places: [place(placeName, lat, lon, "medium", placeName)],
    youtube_id: youtube || undefined,
    youtube_start: start || undefined,
  };
}

const NOVELS: SeedRow[] = [
  novel("novel-huck-finn", "Adventures of Huckleberry Finn", 1884, 39.7084, -91.3585, "https://www.gutenberg.org/ebooks/76", [
    place("Hannibal, MO", 39.7084, -91.3585, "high", "River town associated with the novel."),
    place("St. Louis, MO", 38.627, -90.1994, "medium", "Mississippi River stop."),
    place("Cairo, IL", 37.0053, -89.1765, "medium", "Ohio-Mississippi confluence area."),
  ]),
  novel("novel-call-of-the-wild", "The Call of the Wild", 1903, 59.548, -135.346, "https://www.gutenberg.org/ebooks/215", [
    place("Dyea, AK", 59.503, -135.346, "medium", "Trail approach."),
    place("White Pass", 59.62, -135.14, "medium", "Mountain pass."),
    place("Dawson City, YT", 64.0601, -139.4333, "high", "Klondike destination."),
  ]),
  novel("novel-around-the-world", "Around the World in 80 Days", 1873, 51.5074, -0.1278, "https://www.gutenberg.org/ebooks/103", [
    place("London", 51.5074, -0.1278, "high", "Journey start."),
    place("Suez", 29.9668, 32.5498, "medium", "Suez stop."),
    place("Mumbai", 18.9388, 72.8354, "medium", "Bombay stop."),
    place("Hong Kong", 22.3193, 114.1694, "medium", "Hong Kong stop."),
    place("Yokohama", 35.4437, 139.638, "medium", "Yokohama stop."),
    place("San Francisco", 37.7749, -122.4194, "high", "San Francisco stop."),
    place("New York", 40.7128, -74.006, "high", "New York stop."),
  ]),
];

function novel(id: string, title: string, year: number, lat: number, lon: number, gutenberg: string, places: RelatedPlace[]): SeedRow {
  return {
    id,
    title,
    media_type: "novel",
    culture_kind: "novel",
    capture_year: year,
    date_label: String(year),
    lat,
    lon,
    description: `${title}. Public-domain text via Project Gutenberg. Chapter stops are geographic anchors, not a substitute for the book.`,
    excerpt: "Geolocated book journey with a free Project Gutenberg link.",
    source_url: gutenberg,
    contributor_name: "Historical Earth Archive",
    contributor_handle: "",
    collection_name: "Classic Novels",
    category: "landmarks_roads",
    verification_status: "candidate",
    evidence_notes: "Stops follow the published journey. Some city pins are medium confidence.",
    related_places: places,
    gutenberg_url: gutenberg,
    route_coords: places.map((item) => [item.lng, item.lat]),
  };
}

function node(name: string, role: string, lat: number, lng: number): SupplyChain["parts"][number] {
  return { name, role, lat, lng, illustrative: true };
}

const SUPPLY: SeedRow[] = [
  supply("supply-bel-air-1957", "1957 Chevrolet Bel Air", 1957, 43.0125, -83.6875, {
    note: "Illustrative supplier nodes. Exact 1957 factory contracts are generalized to the Rust Belt cluster.",
    assembly: [
      node("Flint, MI assembly", "Final assembly", 43.0125, -83.6875),
      node("Janesville, WI assembly", "Final assembly", 42.6828, -89.0187),
    ],
    parts: [
      node("Youngstown, OH steel", "Steel", 41.0998, -80.6495),
      node("Cleveland, OH steel", "Steel", 41.4993, -81.6944),
      node("Flint, MI V8", "Engine", 43.0125, -83.6875),
      node("Akron, OH tires", "Tires", 41.0814, -81.519),
      node("Toledo, OH glass", "Glass", 41.6528, -83.5379),
      node("Detroit, MI trim and chrome", "Trim", 42.3314, -83.0458),
    ],
  }),
  supply("supply-chevy-2010", "2010 Chevrolet", 2010, 41.165, -80.86, {
    note: "Illustrative supplier nodes for a globalized 2010 Chevrolet supply chain. Exact contracts are generalized.",
    assembly: [
      node("Lordstown, OH assembly", "Final assembly", 41.165, -80.86),
      node("Detroit-Hamtramck, MI assembly", "Final assembly", 42.395, -83.056),
    ],
    parts: [
      node("Mexico supplier region", "Parts", 25.6866, -100.3161),
      node("Canada supplier region", "Parts", 42.3149, -83.0364),
      node("Japan supplier region", "Electronics", 35.1815, 136.9066),
      node("South Korea supplier region", "Parts", 35.1796, 129.0756),
      node("Germany supplier region", "Parts", 48.7758, 9.1829),
      node("China supplier region", "Parts", 31.2304, 121.4737),
      node("US supplier region", "Parts", 41.4993, -81.6944),
    ],
  }),
  supply("supply-cybertruck", "Tesla Cybertruck", 2023, 30.22, -97.62, {
    note: "Illustrative North American supplier nodes. Exact Cybertruck contracts are generalized.",
    assembly: [node("Gigafactory Texas, Austin", "Final assembly", 30.22, -97.62)],
    parts: [
      node("Giga Nevada batteries", "Batteries", 39.538, -119.44),
      node("Fremont, CA", "Manufacturing", 37.494, -121.944),
      node("Lathrop, CA", "Manufacturing", 37.8227, -121.276),
      node("Monterrey, Mexico", "North America supply", 25.6866, -100.3161),
      node("US stainless steel suppliers", "Steel", 40.4406, -79.9959),
    ],
  }),
];

function supply(id: string, title: string, year: number, lat: number, lon: number, chain: SupplyChain): SeedRow {
  return {
    id,
    title,
    media_type: "supply",
    culture_kind: "supply",
    capture_year: year,
    date_label: String(year),
    lat,
    lon,
    description: chain.note,
    excerpt: chain.note,
    source_url: "",
    contributor_name: "Historical Earth Archive",
    contributor_handle: "",
    collection_name: "Where Things Are Made",
    category: "civic_property_land_use",
    verification_status: "candidate",
    evidence_notes: chain.note,
    related_places: [...chain.parts, ...chain.assembly].map((item) => place(item.name, item.lat, item.lng, "medium", item.role)),
    supply: chain,
  };
}

export async function ensurePass4Seed(): Promise<void> {
  for (const item of [...SEEDS, ...SONGS, ...SCREENS, ...NOVELS, ...SUPPLY]) {
    await sql(
      `insert into media_items (
        id, title, media_type, capture_date, date_precision, capture_year, date_label,
        lat, lon, alteration_flag, verification_status, license, rights_attestation,
        provenance, source_url, description, excerpt, related_places_json, route_json,
        contributor_name, contributor_handle, collection_name, moderation_status,
        category, evidence_notes, world, culture_kind, youtube_id, youtube_start,
        gutenberg_url, place_cues_json, supply_json
      ) values (
        $1,$2,$3,$4,'year',$5,$6,
        $7,$8,'unedited_scan',$9,'external_embed_only', true,
        $10,$11,$12,$13,$14::jsonb,$15::jsonb,
        $16,$17,$18,'approved',
        $19,$20,'earth',$21,$22,$23,
        $24,$25::jsonb,$26::jsonb
      ) on conflict (id) do update set
        title = excluded.title,
        description = excluded.description,
        excerpt = excluded.excerpt,
        related_places_json = excluded.related_places_json,
        route_json = excluded.route_json,
        culture_kind = excluded.culture_kind,
        youtube_id = excluded.youtube_id,
        youtube_start = excluded.youtube_start,
        gutenberg_url = excluded.gutenberg_url,
        place_cues_json = excluded.place_cues_json,
        supply_json = excluded.supply_json,
        evidence_notes = excluded.evidence_notes,
        moderation_status = 'approved'`,
      [
        item.id,
        item.title,
        item.media_type,
        String(item.capture_year),
        item.capture_year,
        item.date_label,
        item.lat,
        item.lon,
        item.verification_status,
        item.evidence_notes,
        item.source_url || null,
        item.description,
        item.excerpt,
        JSON.stringify(item.related_places),
        item.route_coords ? JSON.stringify(item.route_coords) : null,
        item.contributor_name,
        item.contributor_handle || null,
        item.collection_name,
        item.category,
        item.evidence_notes,
        item.culture_kind,
        item.youtube_id ?? null,
        item.youtube_start ?? null,
        item.gutenberg_url ?? null,
        JSON.stringify(item.place_cues ?? []),
        item.supply ? JSON.stringify(item.supply) : null,
      ],
    );
  }

  await sql(
    `update media_items set
      then_image_url = $2,
      now_image_url = $3,
      then_label = $4,
      now_label = $5
     where id = $1`,
    [
      "SI-HIST-05",
      "/photos/summit-inn/Keystone_Cabin_Front_Facade_BW.jpg",
      "/photos/summit-inn/Keystone_Cabins_NE_Corner_from_ParkingLot.jpg",
      "Then: black-and-white Keystone facade, date unknown",
      "Now: later color view of the same CABINS / KEYSTONE facade, date unknown",
    ],
  );
}
