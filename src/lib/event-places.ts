export type PlacePoint = { lat: number; lon: number };

const PLACES: Record<string, PlacePoint> = {
  "10th Street, Alamogordo": { lat: 32.8998, lon: -105.9486 },
  "200 Fox, Cloudcroft": { lat: 32.9573, lon: -105.7425 },
  "56 Cottage Row, High Rolls": { lat: 32.9475, lon: -105.831 },
  "Alameda Park Zoo, Alamogordo": { lat: 32.9054, lon: -105.9542 },
  "Black Bear Coffee Shop, Cloudcroft": { lat: 32.9576, lon: -105.7418 },
  "Burro Avenue & OCEC Courtyard, Cloudcroft": { lat: 32.9572, lon: -105.7412 },
  "Burro Avenue, Cloudcroft": { lat: 32.9573, lon: -105.7425 },
  "CAS Gallery, Old Red Brick Schoolhouse, Cloudcroft": { lat: 32.9558, lon: -105.7372 },
  "CLOC Pavilion, Zenith Park, Cloudcroft": { lat: 32.9616, lon: -105.7344 },
  "Carlsbad Caverns National Park (visitor center check-in)": { lat: 32.1479, lon: -104.4436 },
  "Cloudcroft (starts downtown)": { lat: 32.9573, lon: -105.7425 },
  "Cloudcroft Art Workshops": { lat: 32.9573, lon: -105.7425 },
  "Cloudcroft Brewing Co., 1301 Burro Ave": { lat: 32.9564, lon: -105.7482 },
  "Cloudcroft High School Commons": { lat: 32.9486, lon: -105.7276 },
  "Cloudcroft High School Gym": { lat: 32.9484, lon: -105.7272 },
  "Cloudcroft Middle School": { lat: 32.9502, lon: -105.7294 },
  "Cloudcroft Pavilion, Zenith Park": { lat: 32.9616, lon: -105.7344 },
  "Cloudcroft United Methodist Church": { lat: 32.9562, lon: -105.7398 },
  "Dog Canyon / Oliver Lee to Cloudcroft, Alamogordo area": { lat: 32.7534, lon: -105.9152 },
  "Elevation Park, Cloudcroft": { lat: 32.9584, lon: -105.7336 },
  "Flickinger Center, 1110 New York Ave, Alamogordo": { lat: 32.9031, lon: -105.9472 },
  "High Altitude shop / Elevation Park, Cloudcroft": { lat: 32.9584, lon: -105.7336 },
  "High Country Lounge & Grill, Timberon": { lat: 32.6284, lon: -105.6928 },
  "Hwy 54/70 and St. Francis Dr, Tularosa": { lat: 33.0736, lon: -106.0184 },
  "Ice rink / Zenith Park, Cloudcroft": { lat: 32.9618, lon: -105.735 },
  "Instant Karma, Cloudcroft": { lat: 32.9571, lon: -105.7434 },
  "James Sewell Ice Rink, Zenith Park, Cloudcroft": { lat: 32.9618, lon: -105.735 },
  "James Vigil Park, Tularosa": { lat: 33.0752, lon: -106.0172 },
  "Lincoln National Forest, Cloudcroft area": { lat: 32.968, lon: -105.752 },
  "Little League Field, Tularosa": { lat: 33.0724, lon: -106.0148 },
  "Mayhill Community Center": { lat: 32.8912, lon: -105.4784 },
  "Mesilla Plaza, Las Cruces": { lat: 32.2724, lon: -106.7972 },
  "NM Museum of Space History, Alamogordo": { lat: 32.9034, lon: -105.9332 },
  "NMSU campus, Las Cruces": { lat: 32.2806, lon: -106.7478 },
  "Nichols Ranch and Orchards, La Luz": { lat: 32.9774, lon: -105.9396 },
  "Noisy Water Winery, 505 Burro Ave, Cloudcroft": { lat: 32.9578, lon: -105.7394 },
  "Old Red Brick Schoolhouse Community Room, Cloudcroft": { lat: 32.9558, lon: -105.7372 },
  "Old Red Brick Schoolhouse, 90 Swallow Place, Cloudcroft": { lat: 32.9558, lon: -105.7372 },
  "Old Red Brick Schoolhouse, Cloudcroft": { lat: 32.9558, lon: -105.7372 },
  "Oliver Lee Memorial State Park, Alamogordo area": { lat: 32.7456, lon: -105.9162 },
  "Otero County Fairgrounds, Alamogordo": { lat: 32.8682, lon: -105.9904 },
  "Piñon Community Center": { lat: 32.6162, lon: -105.3918 },
  "Plaza de Las Cruces": { lat: 32.3106, lon: -106.7784 },
  "Public courts, Zenith Park, Cloudcroft": { lat: 32.9612, lon: -105.7356 },
  Ruidoso: { lat: 33.3317, lon: -105.6731 },
  "Ruidoso Winter Park": { lat: 33.4048, lon: -105.6886 },
  "Sacramento Mountains Historical Museum, Cloudcroft": { lat: 32.9564, lon: -105.7406 },
  "Samantha Odom Art Gallery, Burro Ave, Cloudcroft": { lat: 32.9574, lon: -105.7408 },
  "Sisbarro Community Park, NMSU, Las Cruces": { lat: 32.2784, lon: -106.7416 },
  "Ski Cloudcroft, Hwy 82": { lat: 32.9782, lon: -105.7484 },
  "Small Missile Range Gate, US 70 (MM 174–175)": { lat: 32.7748, lon: -106.1462 },
  "Spencer Theater, Ruidoso": { lat: 33.3884, lon: -105.6716 },
  "Sudderth Drive, Ruidoso": { lat: 33.3314, lon: -105.6548 },
  "Sunset Stroll parking area, 8 miles up Dunes Drive": { lat: 32.8116, lon: -106.2274 },
  "Swallow Place & Burro Avenue, Cloudcroft": { lat: 32.9562, lon: -105.7384 },
  "The Lodge at Cloudcroft": { lat: 32.9526, lon: -105.7342 },
  "VLA Visitor Center, Very Large Array, west of Magdalena, NM": { lat: 34.0787, lon: -107.618 },
  "Weed Community Center": { lat: 32.8042, lon: -105.5034 },
  "White Sands Missile Range": { lat: 32.3856, lon: -106.4784 },
  "White Sands National Park / Ed Brabson Balloon Park": { lat: 32.7797, lon: -106.1714 },
  "Wingfield Park / Midtown, Ruidoso": { lat: 33.3318, lon: -105.6384 },
  "Zenith Park Pavilion, Cloudcroft": { lat: 32.9616, lon: -105.7344 },
  "Zenith Park, Cloudcroft": { lat: 32.9618, lon: -105.7348 },
};

const TOWNS: { match: RegExp; point: PlacePoint }[] = [
  { match: /cloudcroft/i, point: { lat: 32.9573, lon: -105.7425 } },
  { match: /high rolls/i, point: { lat: 32.9475, lon: -105.828 } },
  { match: /alamogordo|la luz/i, point: { lat: 32.8995, lon: -105.9603 } },
  { match: /tularosa/i, point: { lat: 33.0737, lon: -106.0186 } },
  { match: /ruidoso|alto/i, point: { lat: 33.3317, lon: -105.6731 } },
  { match: /las cruces|mesilla/i, point: { lat: 32.312, lon: -106.778 } },
  { match: /white sands/i, point: { lat: 32.7797, lon: -106.1714 } },
  { match: /timberon/i, point: { lat: 32.6284, lon: -105.6928 } },
  { match: /mayhill/i, point: { lat: 32.8912, lon: -105.4784 } },
  { match: /weed/i, point: { lat: 32.8042, lon: -105.5034 } },
  { match: /piñon|pinon/i, point: { lat: 32.6162, lon: -105.3918 } },
  { match: /carlsbad/i, point: { lat: 32.1479, lon: -104.4436 } },
  { match: /magdalena|very large array|\bvla\b/i, point: { lat: 34.0787, lon: -107.618 } },
];

export function isBlockedPlace(text: string) {
  return /gathering place west/i.test(text);
}

export function locatePlace(place: string): PlacePoint | null {
  if (!place || isBlockedPlace(place)) return null;
  const exact = PLACES[place];
  if (exact) return exact;
  const town = TOWNS.find((entry) => entry.match.test(place));
  return town?.point ?? { lat: 32.9573, lon: -105.7425 };
}
