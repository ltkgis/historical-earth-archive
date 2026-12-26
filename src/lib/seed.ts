import { sql } from "./db";
import {
  SUMMIT_COLLECTION_ID,
  SUMMIT_COLLECTION_NAME,
  SUMMIT_SEED,
} from "./summit-seed";

type SeedItem = {
  id: string;
  title: string;
  media_type: string;
  capture_date: string;
  capture_date_end?: string;
  date_precision: string;
  capture_year: number;
  lat: number;
  lon: number;
  spatial_accuracy_m: number;
  camera_heading_deg?: number;
  original_format: string;
  alteration_flag: string;
  verification_status: string;
  provenance: string;
  source_url: string;
  image_url: string;
  embed_url?: string;
  subject_tags: string[];
  category: string;
  contributor_name: string;
  collection_name: string;
};

const SEED: SeedItem[] = [
  {
    id: "seed-muir-1941",
    title: "Muir and Riggs Glaciers, Muir Inlet, Alaska",
    media_type: "photo",
    capture_date: "1941-08-13",
    date_precision: "day",
    capture_year: 1941,
    lat: 59.0783,
    lon: -136.3606,
    spatial_accuracy_m: 40,
    camera_heading_deg: 45,
    original_format: "print",
    alteration_flag: "unedited_scan",
    verification_status: "exact_georeferenced",
    provenance:
      "William O. Field photograph from Photo Station 4 on White Thunder Ridge. U.S. Geological Survey repeat photography, public domain. NSIDC Glacier Photograph Collection muir1941081301.",
    source_url: "https://www.usgs.gov/media/images/muir-and-riggs-glaciers-muir-inlet-alaska-1941",
    image_url: "/seed/muir.jpg",
    subject_tags: ["glacier", "coastline"],
    category: "glaciers_snowpack",
    contributor_name: "U.S. Geological Survey",
    collection_name: "USGS Repeat Photography",
  },
  {
    id: "seed-grinnell-1938",
    title: "Grinnell Glacier from the summit of Mount Gould",
    media_type: "photo",
    capture_date: "1938",
    date_precision: "year",
    capture_year: 1938,
    lat: 48.7661,
    lon: -113.7047,
    spatial_accuracy_m: 80,
    camera_heading_deg: 200,
    original_format: "print",
    alteration_flag: "unedited_scan",
    verification_status: "exact_georeferenced",
    provenance:
      "T. J. Hileman photograph, Glacier National Park Archives, HPF 3134. USGS Repeat Photography Project. Public domain.",
    source_url: "https://www.usgs.gov/media/images/grinnell-glacier-1938",
    image_url: "/seed/grinnell.jpg",
    subject_tags: ["glacier", "geology"],
    category: "glaciers_snowpack",
    contributor_name: "U.S. Geological Survey",
    collection_name: "USGS Repeat Photography",
  },
  {
    id: "seed-yosemite-1865",
    title: "Yosemite Valley, California",
    media_type: "photo",
    capture_date: "1865",
    date_precision: "circa",
    capture_year: 1865,
    lat: 37.72667,
    lon: -119.71664,
    spatial_accuracy_m: 120,
    camera_heading_deg: 80,
    original_format: "glass_plate",
    alteration_flag: "unedited_scan",
    verification_status: "exact_georeferenced",
    provenance:
      "Carleton Watkins albumen print, circa 1865. Library of Congress ppmsca.09983. Public domain. Camera location recorded on Wikimedia Commons.",
    source_url: "https://commons.wikimedia.org/wiki/File:Carleton_Watkins,_Yosemite_Valley,_California,_ca._1865.jpg",
    image_url: "/seed/yosemite.jpg",
    subject_tags: ["geology", "forest", "river"],
    category: "forest_ecology",
    contributor_name: "Library of Congress",
    collection_name: "Watkins Yosemite survey views",
  },
  {
    id: "seed-yellowstone-1878",
    title: "Grand Canyon of the Yellowstone from the brink of the Lower Falls",
    media_type: "photo",
    capture_date: "1878",
    date_precision: "circa",
    capture_year: 1878,
    lat: 44.718,
    lon: -110.4965,
    spatial_accuracy_m: 250,
    camera_heading_deg: 20,
    original_format: "glass_plate",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance:
      "William Henry Jackson, Hayden Survey. National Archives NAID 517647. U.S. federal government work, public domain.",
    source_url:
      "https://commons.wikimedia.org/wiki/File:Grand_Canyon_of_the_Yellowstone,_from_the_brink_of_the_lower_falls._Yellowstone_National_Park._-_NARA_-_517647.jpg",
    image_url: "/seed/yellowstone.jpg",
    subject_tags: ["geology", "river"],
    category: "coastlines_hydrology",
    contributor_name: "National Archives",
    collection_name: "Hayden Survey photographs",
  },
  {
    id: "seed-grand-canyon-1871",
    title: "Grand Canyon, looking below the mouth of Diamond River",
    media_type: "photo",
    capture_date: "1871",
    date_precision: "year",
    capture_year: 1871,
    lat: 35.773,
    lon: -113.372,
    spatial_accuracy_m: 2500,
    original_format: "glass_plate",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance:
      "Timothy H. O'Sullivan / Wheeler Survey view of the Colorado River below Diamond Creek, 1871. Library of Congress LCCN 2007684800. Public domain.",
    source_url:
      "https://commons.wikimedia.org/wiki/File:Grand_Canyon,_looking_below_mouth_of_Diamond_River,_Colorado_River,_1871_LCCN2007684800.jpg",
    image_url: "/seed/grandcanyon.jpg",
    subject_tags: ["geology", "river"],
    category: "coastlines_hydrology",
    contributor_name: "Library of Congress",
    collection_name: "Wheeler Survey western photographs",
  },
  {
    id: "seed-canyon-de-chelly-1873",
    title: "White House ruins, Canyon de Chelly",
    media_type: "photo",
    capture_date: "1873",
    date_precision: "year",
    capture_year: 1873,
    lat: 36.1347,
    lon: -109.47,
    spatial_accuracy_m: 180,
    original_format: "glass_plate",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance:
      "Timothy H. O'Sullivan, 1873. Public domain Wheeler Survey photograph of the White House ruin in Canyon de Chelly, Arizona.",
    source_url:
      "https://commons.wikimedia.org/wiki/File:Timothy_O'Sullivan,_Anasazi_ruins_(the_%22White_House%22),_Canyon_de_Chelly,_Arizona,_1873.jpg",
    image_url: "/seed/canyon_de_chelly.jpg",
    subject_tags: ["geology", "monument"],
    category: "landmarks_roads",
    contributor_name: "Library of Congress",
    collection_name: "Wheeler Survey western photographs",
  },
  {
    id: "seed-liberty-1900",
    title: "Statue of Liberty, New York Harbor",
    media_type: "photo",
    capture_date: "1900",
    date_precision: "circa",
    capture_year: 1900,
    lat: 40.6892,
    lon: -74.0445,
    spatial_accuracy_m: 400,
    original_format: "print",
    alteration_flag: "restored",
    verification_status: "community_verified",
    provenance:
      "Detroit Photographic Company photochrom 0707, circa 1897–1905. Public domain. Color is the original photochrom process print.",
    source_url: "https://commons.wikimedia.org/wiki/File:Detroit_Photographic_Company_(0707)_-_Statue_of_Liberty.jpg",
    image_url: "/seed/liberty.jpg",
    subject_tags: ["monument", "coastline"],
    category: "landmarks_roads",
    contributor_name: "Library of Congress",
    collection_name: "Detroit Publishing Company",
  },
  {
    id: "seed-niagara-1859",
    title: "Niagara Falls from Prospect Point",
    media_type: "photo",
    capture_date: "1859",
    date_precision: "year",
    capture_year: 1859,
    lat: 43.0789,
    lon: -79.0784,
    spatial_accuracy_m: 200,
    camera_heading_deg: 250,
    original_format: "glass_plate",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance: "William England photograph, 1859. Public domain. Wikimedia Commons.",
    source_url: "https://commons.wikimedia.org/wiki/File:71_William_England_-_Niagara_Falls_from_Prospect_Point.jpg",
    image_url: "/seed/niagara.jpg",
    subject_tags: ["river", "geology"],
    category: "coastlines_hydrology",
    contributor_name: "Wikimedia Commons public-domain holdings",
    collection_name: "William England Niagara views",
  },
  {
    id: "seed-market-street-1906",
    title: "A Trip Down Market Street, San Francisco",
    media_type: "film_clip",
    capture_date: "1906-04-14",
    date_precision: "day",
    capture_year: 1906,
    lat: 37.7849,
    lon: -122.4075,
    spatial_accuracy_m: 250,
    camera_heading_deg: 45,
    original_format: "35mm",
    alteration_flag: "unedited_scan",
    verification_status: "community_verified",
    provenance:
      "Miles Brothers phantom-ride film, April 1906, four days before the earthquake and fire. Published before 1931; public domain in the United States. Internet Archive / Prelinger Archives.",
    source_url: "https://archive.org/details/TripDown1905",
    image_url: "/seed/market_street.jpg",
    embed_url: "https://archive.org/embed/TripDown1905",
    subject_tags: ["urban"],
    category: "home_movies_family",
    contributor_name: "Internet Archive / Prelinger Archives",
    collection_name: "Early San Francisco films",
  },
  {
    id: "seed-dustbowl-1938",
    title: "Dust Bowl farm, Coldwater District, north of Dalhart, Texas",
    media_type: "photo",
    capture_date: "1938-06",
    date_precision: "month",
    capture_year: 1938,
    lat: 36.15,
    lon: -102.52,
    spatial_accuracy_m: 20000,
    original_format: "film_still",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance:
      "Dorothea Lange for the Farm Security Administration, June 1938. U.S. federal government work, public domain. Library of Congress FSA/OWI.",
    source_url: "https://commons.wikimedia.org/wiki/File:Dust_Bowl_farm._Coldwater_District,_north_of_Dalhart,_Texas.jpg",
    image_url: "/seed/dustbowl.jpg",
    subject_tags: ["agriculture"],
    category: "forest_ecology",
    contributor_name: "Library of Congress",
    collection_name: "FSA/OWI photographs",
  },
  {
    id: "seed-fishermans-wharf-1891",
    title: "Fisherman's Wharf, San Francisco",
    media_type: "photo",
    capture_date: "1891",
    date_precision: "circa",
    capture_year: 1891,
    lat: 37.8085,
    lon: -122.4158,
    spatial_accuracy_m: 220,
    original_format: "glass_plate",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance: "National Archives photograph, circa 1891. NARA 513106. Public domain.",
    source_url:
      "https://commons.wikimedia.org/wiki/File:Photograph_of_Fisherman%27s_Wharf_in_San_Francisco,_California,_ca._1891_-_ca._1891_-_NARA_-_513106.jpg",
    image_url: "/seed/fishermans_wharf.jpg",
    subject_tags: ["coastline", "urban"],
    category: "coastlines_hydrology",
    contributor_name: "National Archives",
    collection_name: "NARA San Francisco waterfront",
  },
  {
    id: "seed-paris-1865",
    title: "Rue Saint-Jacques, Paris",
    media_type: "photo",
    capture_date: "1865",
    capture_date_end: "1867",
    date_precision: "circa",
    capture_year: 1865,
    lat: 48.8508,
    lon: 2.3436,
    spatial_accuracy_m: 300,
    original_format: "glass_plate",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance:
      "Charles Marville, Rue Saint-Jacques, 1864–before February 1867. National Gallery of Art 125705, CC0 / public domain. Marville died in 1879.",
    source_url:
      "https://commons.wikimedia.org/wiki/File:Charles_Marville,_Rue_Saint-Jacques,_1864-before_February_1867,_NGA_125705.jpg",
    image_url: "/seed/paris.jpg",
    subject_tags: ["urban"],
    category: "urban_architecture",
    contributor_name: "National Gallery of Art",
    collection_name: "Marville Paris photographs",
  },
  {
    id: "seed-adirondacks-1888",
    title: "Under the hemlocks, Raquette Lake",
    media_type: "photo",
    capture_date: "1888",
    date_precision: "circa",
    capture_year: 1888,
    lat: 43.816,
    lon: -74.655,
    spatial_accuracy_m: 900,
    original_format: "print",
    alteration_flag: "unedited_scan",
    verification_status: "candidate",
    provenance:
      "Seneca Ray Stoddard, circa 1888. Library of Congress cph.3b15460 / LCCN 2004667826. Published before 1931; public domain.",
    source_url: "https://commons.wikimedia.org/wiki/File:Under_the_hemlocks,_Raquette_Lake_LCCN2004667826.jpg",
    image_url: "/seed/adirondacks.jpg",
    subject_tags: ["forest", "river"],
    category: "forest_ecology",
    contributor_name: "Library of Congress",
    collection_name: "Stoddard Adirondack views",
  },
  {
    id: "seed-sf-cityhall-1906",
    title: "San Francisco City Hall after the 1906 earthquake",
    media_type: "photo",
    capture_date: "1906",
    date_precision: "year",
    capture_year: 1906,
    lat: 37.7796,
    lon: -122.4165,
    spatial_accuracy_m: 90,
    original_format: "print",
    alteration_flag: "unedited_scan",
    verification_status: "community_verified",
    provenance:
      "1906 photograph of the ruined 1899 San Francisco City Hall. Public domain. Wikimedia Commons file City Hall after 1906 San Francisco Earthquake.jpg, Brigham Young University Harold B. Lee Library.",
    source_url: "https://commons.wikimedia.org/wiki/File:City_Hall_after_1906_San_Francisco_Earthquake.jpg",
    image_url: "/seed/sf_cityhall.jpg",
    subject_tags: ["urban", "monument"],
    category: "urban_architecture",
    contributor_name: "Wikimedia Commons public-domain holdings",
    collection_name: "1906 San Francisco earthquake photographs",
  },
];

export async function backfillCategories(): Promise<void> {
  for (const item of SEED) {
    await sql(
      `update media_items
       set category = coalesce(category, $2),
           evidence_notes = coalesce(evidence_notes, $3)
       where id = $1`,
      [item.id, item.category, item.provenance],
    );
  }
}

export async function ensureSummitCollection(): Promise<void> {
  await sql(
    `insert into collections (id, name, description)
     values ($1, $2, $3)
     on conflict (id) do update set name = excluded.name, description = excluded.description`,
    [
      SUMMIT_COLLECTION_ID,
      SUMMIT_COLLECTION_NAME,
      "Owner-verified historical exterior photographs of Summit Inn / Keystone Cabins, 103 Chipmunk Ave, Cloudcroft, NM.",
    ],
  );

  for (const item of SUMMIT_SEED) {
    await sql(
      `insert into media_items (
        id, collection_id, title, media_type, capture_date, capture_date_end, date_precision, capture_year,
        lat, lon, spatial_accuracy_m, camera_heading_deg, original_format, alteration_flag, verification_status,
        license, rights_attestation, provenance, source_url, image_url, embed_url, subject_tags,
        contributor_name, contributor_handle, collection_name, moderation_status,
        category, evidence_notes, confidence, description, street_view_url, date_label
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,
        $9,$10,$11,$12,$13,$14,$15,
        $16,$17,$18,$19,$20,$21,$22::jsonb,
        $23,$24,$25,$26,
        $27,$28,$29,$30,$31,$32
      ) on conflict (id) do update set
        collection_id = excluded.collection_id,
        title = excluded.title,
        capture_date = excluded.capture_date,
        date_precision = excluded.date_precision,
        capture_year = excluded.capture_year,
        lat = excluded.lat,
        lon = excluded.lon,
        spatial_accuracy_m = excluded.spatial_accuracy_m,
        camera_heading_deg = excluded.camera_heading_deg,
        verification_status = excluded.verification_status,
        license = excluded.license,
        provenance = excluded.provenance,
        image_url = excluded.image_url,
        contributor_name = excluded.contributor_name,
        collection_name = excluded.collection_name,
        moderation_status = excluded.moderation_status,
        category = excluded.category,
        evidence_notes = excluded.evidence_notes,
        confidence = excluded.confidence,
        description = excluded.description,
        street_view_url = excluded.street_view_url,
        date_label = excluded.date_label`,
      [
        item.id,
        SUMMIT_COLLECTION_ID,
        item.title,
        "photo",
        item.capture_date,
        null,
        item.date_precision,
        item.capture_year,
        item.lat,
        item.lon,
        8,
        item.bearing_deg,
        "print",
        "unedited_scan",
        "exact_georeferenced",
        "cc_by_4_owner",
        true,
        item.source_file,
        null,
        item.image_url,
        null,
        JSON.stringify(["urban"]),
        "Timothy King (Summit Inn / LTK GIS Consulting)",
        null,
        SUMMIT_COLLECTION_NAME,
        "approved",
        "civic_property_land_use",
        item.source_notes,
        0.95,
        item.description,
        item.street_view_url,
        item.date_label,
      ],
    );
    await sql(
      `insert into verifications (id, media_item_id, action, note)
       values ($1, $2, $3, $4)
       on conflict (id) do nothing`,
      [
        `seed-ver-${item.id}`,
        item.id,
        "confirm",
        "Owner-verified camera viewpoint for the Summit Inn / Cloudcroft Collection.",
      ],
    );
  }
}

export async function seedIfEmpty(): Promise<void> {
  const rows = await sql<{ n: string }>("select count(*)::text as n from media_items");
  if (Number(rows[0]?.n ?? 0) > 0) return;

  await sql(
    `insert into collections (id, name, description)
     values ($1, $2, $3)
     on conflict (id) do nothing`,
    [
      "seed-public-domain",
      "Verified public-domain seed",
      "Institutional public-domain photographs and one public-domain film used to open the archive.",
    ],
  );

  for (const item of SEED) {
    await sql(
      `insert into media_items (
        id, collection_id, title, media_type, capture_date, capture_date_end, date_precision, capture_year,
        lat, lon, spatial_accuracy_m, camera_heading_deg, original_format, alteration_flag, verification_status,
        license, rights_attestation, provenance, source_url, image_url, embed_url, subject_tags,
        contributor_name, contributor_handle, collection_name, moderation_status,
        category, evidence_notes
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,
        $9,$10,$11,$12,$13,$14,$15,
        $16,$17,$18,$19,$20,$21,$22::jsonb,
        $23,$24,$25,$26,
        $27,$28
      ) on conflict (id) do nothing`,
      [
        item.id,
        "seed-public-domain",
        item.title,
        item.media_type,
        item.capture_date,
        item.capture_date_end ?? null,
        item.date_precision,
        item.capture_year,
        item.lat,
        item.lon,
        item.spatial_accuracy_m,
        item.camera_heading_deg ?? null,
        item.original_format === "film_still" ? "print" : item.original_format,
        item.alteration_flag,
        item.verification_status,
        "public_domain",
        true,
        item.provenance,
        item.source_url,
        item.image_url,
        item.embed_url ?? null,
        JSON.stringify(item.subject_tags),
        item.contributor_name,
        null,
        item.collection_name,
        "approved",
        item.category,
        item.provenance,
      ],
    );
    await sql(
      `insert into verifications (id, media_item_id, action, note)
       values ($1, $2, $3, $4)
       on conflict (id) do nothing`,
      [
        `seed-ver-${item.id}`,
        item.id,
        "confirm",
        "Seed record curated from a verified public-domain institutional source.",
      ],
    );
  }
}
