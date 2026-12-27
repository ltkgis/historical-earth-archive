import { sql } from "./db";

type EventSeed = {
  id: string;
  title: string;
  starts_at: string;
  ends_at?: string;
  lat: number;
  lon: number;
  venue: string;
  category: string;
  description: string;
  url: string;
};

const EVENTS: EventSeed[] = [
  {
    id: "evt-oliver-lee-first-day-hike-2027",
    title: "First Day Hike at Oliver Lee Memorial State Park",
    starts_at: "2027-01-01T17:00:00.000Z",
    ends_at: "2027-01-01T18:00:00.000Z",
    lat: 32.7453,
    lon: -105.916,
    venue: "Oliver Lee Memorial State Park",
    category: "outdoors",
    description: "A guided one-mile hike to Lawson Springs at the base of the Sacramento Mountains. Fees are waived. Listed by Discover Cloudcroft from the park program.",
    url: "https://discovercloudcroft.com/events/top-events.html",
  },
  {
    id: "evt-noisy-water-sip-paint-2027-01-11",
    title: "Sip & Paint at Noisy Water Winery",
    starts_at: "2027-01-12T01:00:00.000Z",
    ends_at: "2027-01-12T03:00:00.000Z",
    lat: 32.9574,
    lon: -105.742,
    venue: "Noisy Water Winery, Cloudcroft tasting room",
    category: "arts",
    description: "Instructor-led paint night in Cloudcroft, 6:00–8:00 PM Mountain Time. Listed on the Discover Cloudcroft January calendar.",
    url: "https://discovercloudcroft.com/events/top-events.html",
  },
  {
    id: "evt-noisy-water-trivia-2027-01-12",
    title: "Trivia Night in Cloudcroft",
    starts_at: "2027-01-13T01:30:00.000Z",
    ends_at: "2027-01-13T03:00:00.000Z",
    lat: 32.9576,
    lon: -105.7416,
    venue: "Noisy Water Winery, Cloudcroft tasting room",
    category: "community",
    description: "Trivia night, 6:30–8:00 PM Mountain Time, from the January Cloudcroft winery calendar.",
    url: "https://discovercloudcroft.com/events/top-events.html",
  },
  {
    id: "evt-christ-art-show-2026",
    title: "Samantha Odom Art Gallery CHRIST Art Show",
    starts_at: "2026-11-28T17:00:00.000Z",
    ends_at: "2027-01-12T00:00:00.000Z",
    lat: 32.9581,
    lon: -105.7412,
    venue: "Samantha Odom Art Gallery, Cloudcroft",
    category: "arts",
    description: "Juried show running November 28, 2026 through January 11, 2027. Listed by Discover Cloudcroft.",
    url: "https://discovercloudcroft.com/events/top-events.html",
  },
  {
    id: "evt-yoga-clouds-2027-01-17",
    title: "Yoga in the Clouds",
    starts_at: "2027-01-18T01:00:00.000Z",
    ends_at: "2027-01-18T02:00:00.000Z",
    lat: 32.9574,
    lon: -105.742,
    venue: "Noisy Water Winery, Cloudcroft tasting room",
    category: "community",
    description: "Yoga with Beth Merrell, 6:00–7:00 PM Mountain Time, listed on the January Cloudcroft calendar.",
    url: "https://discovercloudcroft.com/events/top-events.html",
  },
  {
    id: "evt-youth-hockey-2027-01-23",
    title: "Youth Hockey Weekend at the James Sewell Ice Rink",
    starts_at: "2027-01-23T16:00:00.000Z",
    ends_at: "2027-01-25T00:00:00.000Z",
    lat: 32.9566,
    lon: -105.7404,
    venue: "James Sewell Ice Rink, Zenith Park",
    category: "community",
    description: "Youth hockey weekend at the village rink in Zenith Park, Cloudcroft. Listed by Discover Cloudcroft.",
    url: "https://discovercloudcroft.com/events/top-events.html",
  },
];

export async function ensurePass6Seed() {
  for (const event of EVENTS) {
    await sql(
      `insert into community_events
        (id, title, starts_at, ends_at, lat, lon, venue, category, description, url, source)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       on conflict (id) do nothing`,
      [
        event.id,
        event.title,
        event.starts_at,
        event.ends_at ?? null,
        event.lat,
        event.lon,
        event.venue,
        event.category,
        event.description,
        event.url,
        "Discover Cloudcroft / Cloudcroft community calendar",
      ],
    );
  }
}
