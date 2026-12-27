import { sql } from "./db";

type Pass5Seed = {
  id: string;
  world: string;
  title: string;
  capture_date: string;
  date_precision: string;
  capture_year: number;
  date_label: string;
  lat: number;
  lon: number;
  heading?: number;
  elevation_m?: number;
  description: string;
  provenance: string;
  source_url: string;
  image_url: string;
  collection_name: string;
  contributor_name: string;
  license: "public_domain" | "cc_by_4_owner" | "external_embed_only";
  category: string;
  portal_world?: string;
  portal_lat?: number;
  portal_lon?: number;
  route?: [number, number][];
  matterport_url?: string;
  fov_deg?: number;
};

const TRESTLE = "Mexican Canyon Trestle Milky Way";
const SKY_LAT = 40;
const SKY_LON = -55;

const TRESTLE_PHOTOS: Pass5Seed[] = [
  photo("2027", "8:27 PM MT", 32.964428, -105.7481, 101.7, "looking east"),
  photo("2028", "8:28 PM MT", 32.964325, -105.748306, 273.8, "looking west"),
  photo("2029a", "8:29 PM MT", 32.964317, -105.748306, 273.5, "looking west"),
  photo("2029b", "8:29 PM MT", 32.964314, -105.7483, 273.7, "looking west"),
  photo("2030", "8:30 PM MT", 32.964303, -105.748306, 93.8, "looking east"),
];

function photo(stamp: string, time: string, lat: number, lon: number, heading: number, look: string): Pass5Seed {
  const file = `trestle-milky-way-2023-10-12-${stamp}.jpg`;
  return {
    id: `trestle-earth-${stamp}`,
    world: "earth",
    title: `Mexican Canyon Trestle Milky Way, ${time}`,
    capture_date: "2023-10-12",
    date_precision: "day",
    capture_year: 2023,
    date_label: `October 12, 2023, ${time}`,
    lat,
    lon,
    heading,
    elevation_m: 2569,
    fov_deg: 68,
    description: `Timothy King photographed the Milky Way from the Mexican Canyon Trestle overlook above Cloudcroft, New Mexico, about 8,430 feet, ${look}. iPhone 14 Pro Max, 4032×2268. The matching Sky pin sits in the Cygnus / Great Rift region.`,
    provenance: "Photograph by Timothy King / LTK GIS Consulting, October 12, 2023. Camera position and heading from the original iPhone EXIF.",
    source_url: "https://ltkgis.com",
    image_url: `/media/trestle-milky-way/${file}`,
    collection_name: TRESTLE,
    contributor_name: "Timothy King / LTK GIS Consulting",
    license: "cc_by_4_owner",
    category: "landmarks_roads",
    portal_world: "sky",
    portal_lat: SKY_LAT,
    portal_lon: SKY_LON,
  };
}

const SKY_PHOTOS: Pass5Seed[] = TRESTLE_PHOTOS.map((item) => ({
  ...item,
  id: item.id.replace("trestle-earth-", "trestle-sky-"),
  world: "sky",
  title: `${item.title} · Cygnus / Great Rift`,
  lat: SKY_LAT,
  lon: SKY_LON,
  heading: undefined,
  description: `${item.description} This Sky pin marks the Milky Way in Cygnus and the Great Rift, near RA 305°, Dec +40°.`,
  portal_world: "earth",
  portal_lat: item.lat,
  portal_lon: item.lon,
}));

const PLANETARY: Pass5Seed[] = [
  nasa("mars-viking2", "mars", "Viking 2, Utopia Planitia", "1976-09-03", "September 3, 1976", 47.97, 134.26, "Viking 2 landed on Utopia Planitia on September 3, 1976, and returned surface panoramas of the northern plains.", "NASA Viking 2 lander panorama, 1976. Public domain.", "https://commons.wikimedia.org/wiki/File:Panorama-VikingLander2-1-1976.jpg", "/seed/worlds/viking2.jpg"),
  nasa("mars-pathfinder", "mars", "Mars Pathfinder and Sojourner, Ares Vallis", "1997-07-04", "July 4, 1997", 19.13, -33.22, "Mars Pathfinder landed in Ares Vallis on July 4, 1997, and deployed the Sojourner rover.", "NASA/JPL Mars Pathfinder and Sojourner, PIA01122. Public domain.", "https://commons.wikimedia.org/wiki/File:Sojourner_on_Mars_PIA01122.jpg", "/seed/worlds/pathfinder.jpg"),
  nasa("mars-spirit", "mars", "Spirit, Gusev Crater", "2004-01-04", "January 4, 2004", -14.57, 175.47, "Spirit, the MER-A rover, landed in Gusev Crater on January 4, 2004.", "NASA/JPL-Caltech Mars Exploration Rover Spirit. Public domain.", "https://commons.wikimedia.org/wiki/File:Mars_Spirit.jpg", "/seed/worlds/spirit.jpg"),
  nasa("mars-phoenix", "mars", "Phoenix, Vastitas Borealis", "2008-05-25", "May 25, 2008", 68.22, -125.75, "Phoenix landed in the northern plains of Vastitas Borealis on May 25, 2008, and studied ice-rich soil.", "NASA/JPL-Caltech/University of Arizona Phoenix landing image. Public domain.", "https://commons.wikimedia.org/wiki/File:Phoenix_landing.jpg", "/seed/worlds/phoenix.jpg"),
  nasa("mars-insight", "mars", "InSight, Elysium Planitia", "2018-11-26", "November 26, 2018", 4.5, 135.62, "InSight landed on Elysium Planitia on November 26, 2018, and studied the deep interior of Mars.", "NASA/JPL-Caltech InSight first selfie, PIA22876. Public domain.", "https://commons.wikimedia.org/wiki/File:PIA22876-InSight-FirstSelfie-20181211.jpg", "/seed/worlds/insight.jpg"),
  {
    ...nasa("mars-opportunity", "mars", "Opportunity, Meridiani Planum", "2004-01-25", "January 25, 2004", -1.95, -5.53, "Opportunity landed at Meridiani Planum on January 25, 2004. The simplified traverse runs from the landing site toward later crater stops.", "NASA/JPL-Caltech Opportunity panorama. Public domain.", "https://commons.wikimedia.org/wiki/File:PIA03621-Opportunity_Rover-Olympia_Panorama.jpg", "/seed/worlds/opportunity.jpg"),
    route: [[-5.5266, -1.9462], [-5.51, -1.95], [-5.49, -1.97], [-5.46, -2.0]],
  },
  {
    ...nasa("mars-curiosity-track", "mars", "Curiosity traverse, Gale Crater", "2012-08-06", "August 6, 2012 onward", -4.5895, 137.4417, "Simplified Curiosity traverse from the Bradbury landing site toward Mount Sharp. Waypoints are generalized from the public NASA mission path.", "NASA/JPL-Caltech Curiosity mission. Public domain.", "https://commons.wikimedia.org/wiki/File:Curiosity_Self-Portrait_at_%27Big_Sky%27_Drilling_Site.jpg", "/seed/worlds/curiosity.jpg"),
    route: [[137.4417, -4.5895], [137.42, -4.62], [137.4, -4.66], [137.38, -4.7]],
  },
  {
    ...nasa("mars-perseverance-track", "mars", "Perseverance and Ingenuity traverse, Jezero", "2021-02-18", "February 18, 2021 onward", 18.4447, 77.4508, "Simplified Perseverance traverse from the Octavia E. Butler landing site in Jezero Crater, with Ingenuity flight milestones along the same public mission path.", "NASA/JPL-Caltech Perseverance and Ingenuity. Public domain.", "https://commons.wikimedia.org/wiki/File:Perseverance_Landing_Skycrane.jpg", "/seed/worlds/perseverance.jpg"),
    route: [[77.4508, 18.4447], [77.43, 18.44], [77.41, 18.43], [77.39, 18.42]],
  },
  apollo("apollo12", "Apollo 12, Ocean of Storms", "1969-11-19", "November 19, 1969", -3.0124, -23.4216, "/seed/worlds/apollo12.jpg", [[-23.4216, -3.0124], [-23.43, -3.016], [-23.45, -3.02]]),
  apollo("apollo14", "Apollo 14, Fra Mauro", "1971-02-05", "February 5, 1971", -3.6453, -17.4714, "/seed/worlds/apollo14.jpg", [[-17.4714, -3.6453], [-17.48, -3.66], [-17.49, -3.67]]),
  apollo("apollo15", "Apollo 15, Hadley–Apennine", "1971-07-30", "July 30, 1971", 26.1322, 3.6339, "/seed/worlds/apollo15.jpg", [[3.6339, 26.1322], [3.65, 26.14], [3.66, 26.12], [3.64, 26.1]]),
  apollo("apollo16", "Apollo 16, Descartes", "1972-04-21", "April 21, 1972", -8.973, 15.5002, "/seed/worlds/apollo16.jpg", [[15.5002, -8.973], [15.51, -8.98], [15.49, -8.99]]),
  {
    ...nasa("moon-apollo11-eva", "moon", "Apollo 11 EVA traverse", "1969-07-21", "July 21, 1969", 0.6741, 23.473, "Simplified Apollo 11 EVA path around Tranquility Base. The landing pin already in the archive marks the same site.", "NASA Apollo 11. Public domain.", "https://commons.wikimedia.org/wiki/File:Aldrin_Apollo_11.jpg", "/seed/worlds/apollo11.jpg"),
    route: [[23.473, 0.6741], [23.474, 0.6744], [23.472, 0.6736]],
  },
  {
    ...nasa("moon-apollo17-eva", "moon", "Apollo 17 LRV traverse", "1972-12-11", "December 11–14, 1972", 20.1908, 30.7717, "Simplified Apollo 17 lunar rover traverse at Taurus-Littrow.", "NASA Apollo 17. Public domain.", "https://commons.wikimedia.org/wiki/File:Astronaut_Harrison_%27Jack%27_Schmitt,_American_Flag,_and_Earth_(Apollo_17_EVA-1).jpg", "/seed/worlds/apollo17.jpg"),
    route: [[30.7717, 20.1908], [30.76, 20.18], [30.75, 20.17], [30.77, 20.16]],
  },
  venera("venera9", "Venera 9", "1975-10-22", "October 22, 1975", 31.01, -68.36, "Venera 9 returned the first photograph from the surface of Venus."),
  venera("venera10", "Venera 10", "1975-10-25", "October 25, 1975", 15.42, -68.49, "Venera 10 landed three days after Venera 9 and photographed a rockier Venus plain."),
  venera("venera13", "Venera 13", "1982-03-01", "March 1, 1982", -7.5, -57.0, "Venera 13 returned color panoramas and soil measurements from Venus."),
  venera("venera14", "Venera 14", "1982-03-05", "March 5, 1982", -13.25, -50.0, "Venera 14 landed four days after Venera 13 and photographed the Venus surface."),
  nasa("titan-huygens", "titan", "Huygens landing site", "2005-01-14", "January 14, 2005", -10.573, 167.665, "The Huygens probe landed on Titan on January 14, 2005, and returned the first surface pictures from the moon.", "ESA/NASA/JPL/University of Arizona Huygens image. Public domain NASA/ESA mission image.", "https://commons.wikimedia.org/wiki/File:Huygens_surface_color.jpg", "/seed/worlds/huygens.jpg"),
  nasa("europa-galileo", "europa", "Europa ice crust", "1997", "Galileo mission", 9, -87, "Galileo mapped Europa's fractured ice crust. Conamara Chaos is one of the best-known disrupted ice regions.", "NASA/JPL Galileo image of Europa. Public domain.", "https://commons.wikimedia.org/wiki/File:Europa-moon.jpg", "/seed/worlds/europa.jpg"),
  nasa("vesta-dawn", "vesta", "Vesta, Rheasilvia", "2011", "Dawn, 2011", -42, 0, "Dawn orbited Vesta in 2011 and mapped the giant south-polar basin Rheasilvia.", "NASA/JPL-Caltech/UCLA/MPS/DLR/IDA Dawn image of Vesta. Public domain.", "https://commons.wikimedia.org/wiki/File:Vesta_full_mosaic.jpg", "/seed/worlds/vesta.jpg"),
  nasa("bennu-osiris", "bennu", "Bennu, Nightingale", "2020-10-20", "October 20, 2020", 56, 43, "OSIRIS-REx collected a sample from Nightingale crater on Bennu on October 20, 2020.", "NASA/Goddard/University of Arizona OSIRIS-REx mosaic of Bennu. Public domain.", "https://commons.wikimedia.org/wiki/File:Bennu_mosaic_OSIRIS-REx.jpg", "/seed/worlds/bennu.jpg"),
  nasa("ryugu-hayabusa2", "ryugu", "Ryugu, Hayabusa2", "2019", "Hayabusa2", 0, 0, "Hayabusa2 surveyed Ryugu and collected samples from the carbonaceous asteroid.", "JAXA Hayabusa2 image of Ryugu. Used here as a mission portrait.", "https://commons.wikimedia.org/wiki/File:Ryugu_colored.jpg", "/seed/worlds/ryugu.jpg"),
  {
    id: "matterport-demo",
    world: "earth",
    title: "Matterport public demo walkthrough",
    capture_date: "2024",
    date_precision: "year",
    capture_year: 2024,
    date_label: "Matterport public demo",
    lat: 32.9575,
    lon: -105.7425,
    description: "A public Matterport demo space, embedded so a pin can open a live 3D walkthrough with dollhouse and floorplan views. This is Matterport's published demo, not a Summit Inn scan.",
    provenance: "Matterport public demo space 9gF1g2aTcYU.",
    source_url: "https://my.matterport.com/show/?m=9gF1g2aTcYU",
    image_url: "/media/trestle-milky-way/trestle-milky-way-2023-10-12-2027-thumb.jpg",
    collection_name: "Matterport 3D walkthroughs",
    contributor_name: "LTK GIS Consulting",
    license: "external_embed_only",
    category: "urban_architecture",
    matterport_url: "https://my.matterport.com/show/?m=9gF1g2aTcYU",
  },
];

function nasa(
  id: string,
  world: string,
  title: string,
  capture_date: string,
  date_label: string,
  lat: number,
  lon: number,
  description: string,
  provenance: string,
  source_url: string,
  image_url: string,
): Pass5Seed {
  return {
    id: `world-${id}`,
    world,
    title,
    capture_date,
    date_precision: capture_date.length === 4 ? "year" : "day",
    capture_year: Number(capture_date.slice(0, 4)),
    date_label,
    lat,
    lon,
    description,
    provenance,
    source_url,
    image_url,
    collection_name: "Solar System and Deep Sky primary sources",
    contributor_name: "NASA / public archive",
    license: "public_domain",
    category: "landmarks_roads",
  };
}

function apollo(id: string, title: string, date: string, label: string, lat: number, lon: number, image: string, route: [number, number][]): Pass5Seed {
  return {
    ...nasa(`moon-${id}`, "moon", title, date, label, lat, lon, `${title} landing site with a simplified EVA or rover traverse from the public NASA mission record.`, `NASA ${title}. Public domain.`, "https://www.nasa.gov/mission/apollo/", image),
    route,
  };
}

function venera(id: string, title: string, date: string, label: string, lat: number, lon: number, description: string): Pass5Seed {
  return nasa(
    `venus-${id}`,
    "venus",
    `${title} landing site`,
    date,
    label,
    lat,
    lon,
    `${description} The pin portrait is the Magellan radar view of Maxwell Montes, because a freely redistributable Venera surface frame was not bundled; the mission note records the lander.`,
    "Soviet Venera mission note. Pin portrait: NASA/JPL Magellan radar image of Maxwell Montes, public domain.",
    "https://nssdc.gsfc.nasa.gov/planetary/venera.html",
    "/seed/worlds/venera13.jpg",
  );
}

async function upsert(item: Pass5Seed, collectionId: string) {
  await sql(
    `insert into media_items (
      id, collection_id, title, media_type, capture_date, date_precision, capture_year, date_label,
      lat, lon, spatial_accuracy_m, camera_heading_deg, elevation_m, fov_deg, original_format, alteration_flag,
      verification_status, license, rights_attestation, provenance, source_url, image_url, route_json, subject_tags,
      contributor_name, collection_name, moderation_status, category, description, evidence_notes,
      world, portal_world, portal_lat, portal_lon, matterport_url
    ) values (
      $1,$2,$3,'photo',$4,$5,$6,$7,
      $8,$9,25,$10,$11,$12,'print','unedited_scan',
      'exact_georeferenced',$13,true,$14,$15,$16,$17::jsonb,$18::jsonb,
      $19,$20,'approved',$21,$22,$14,
      $23,$24,$25,$26,$27
    ) on conflict (id) do update set
      title = excluded.title,
      lat = excluded.lat,
      lon = excluded.lon,
      camera_heading_deg = excluded.camera_heading_deg,
      image_url = excluded.image_url,
      route_json = excluded.route_json,
      description = excluded.description,
      provenance = excluded.provenance,
      world = excluded.world,
      portal_world = excluded.portal_world,
      portal_lat = excluded.portal_lat,
      portal_lon = excluded.portal_lon,
      matterport_url = excluded.matterport_url,
      collection_name = excluded.collection_name,
      moderation_status = 'approved'`,
    [
      item.id,
      collectionId,
      item.title,
      item.capture_date,
      item.date_precision,
      item.capture_year,
      item.date_label,
      item.lat,
      item.lon,
      item.heading ?? null,
      item.elevation_m ?? null,
      item.fov_deg ?? null,
      item.license,
      item.provenance,
      item.source_url,
      item.image_url,
      item.route ? JSON.stringify(item.route) : null,
      JSON.stringify(["monument"]),
      item.contributor_name,
      item.collection_name,
      item.category,
      item.description,
      item.world,
      item.portal_world ?? null,
      item.portal_lat ?? null,
      item.portal_lon ?? null,
      item.matterport_url ?? null,
    ],
  );
}

export async function ensurePass5Seed(): Promise<void> {
  await sql(
    `insert into collections (id, name, description) values ($1, $2, $3)
     on conflict (id) do update set name = excluded.name, description = excluded.description`,
    ["trestle-milky-way", TRESTLE, "Timothy King photographs of the Milky Way from the Mexican Canyon Trestle overlook, Cloudcroft, October 12, 2023."],
  );
  await sql(
    `insert into collections (id, name, description) values ($1, $2, $3)
     on conflict (id) do update set name = excluded.name, description = excluded.description`,
    ["matterport-walkthroughs", "Matterport 3D walkthroughs", "Pins that open a validated my.matterport.com walkthrough."],
  );
  await sql(
    `insert into collections (id, name, description) values ($1, $2, $3)
     on conflict (id) do update set name = excluded.name, description = excluded.description`,
    ["solar-system-sky", "Solar System and Deep Sky primary sources", "Verified public-domain NASA, ESA, and historical astronomy pins for the Moon, planets, and deep sky."],
  );
  for (const item of TRESTLE_PHOTOS) await upsert(item, "trestle-milky-way");
  for (const item of SKY_PHOTOS) await upsert(item, "trestle-milky-way");
  for (const item of PLANETARY) {
    await upsert(item, item.collection_name === "Matterport 3D walkthroughs" ? "matterport-walkthroughs" : "solar-system-sky");
  }
}
