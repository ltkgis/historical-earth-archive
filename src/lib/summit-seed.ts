export const SUMMIT_COLLECTION_ID = "summit-inn-cloudcroft";
export const SUMMIT_COLLECTION_NAME = "Summit Inn / Cloudcroft Collection";
export const SUMMIT_COLLECTION_LABEL = "Summit Inn / Cloudcroft Collection";

export type SummitSeedItem = {
  id: string;
  title: string;
  description: string;
  capture_date: string;
  date_label: string;
  date_precision: string;
  capture_year: number | null;
  lat: number;
  lon: number;
  bearing_deg: number;
  street_view_url: string;
  image_url: string;
  source_notes: string;
  source_file: string;
};

export const SUMMIT_SEED: SummitSeedItem[] = [
  {
    id: "SI-HIST-01",
    title: "Rooms 1-5 Construction, Trestle-Timber Walls (1950s)",
    description:
      "Camera south of the building looking north-northwest at the long trestle-timber wall during construction.",
    capture_date: "1950s",
    date_label: "1950s",
    date_precision: "decade",
    capture_year: 1955,
    lat: 32.956336,
    lon: -105.744263,
    bearing_deg: 7,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956336,-105.744263&heading=7",
    image_url: "/photos/summit-inn/Rooms1-5_Construction_Building_1950s.jpg",
    source_notes:
      "Thanks to Stephen Ronquillo-Fiddler for this photo (per the Back Hallway Mattertag). Walls of Rooms 1-5 built of old railroad trestle timbers. Side named 'S' (south) in the KeystoneCabins filename; camera side inferred from that label.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/Old_Costruction Photos/Rooms1-5_Construction_Building_1950s.JPEG (byte-identical to KeystoneCabins/Keystone_S_Rooms_1_2_Trestles.JPG). Same photo as the Back Hallway Renovation Matterport tag iW7WvrSEgnO 'Built from Cloudcroft's Railroad History!'.",
  },
  {
    id: "SI-HIST-02",
    title: "East Side Looking at Room 5 and Garage",
    description:
      "Camera east of the building looking west at the east side (Room 5 and garage); late-1950s/early-1960s cars parked along the wall.",
    capture_date: "c. 1967 (undated)",
    date_label: "c. 1967 (undated)",
    date_precision: "circa_decade",
    capture_year: 1967,
    lat: 32.956657,
    lon: -105.744039,
    bearing_deg: 231,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956657,-105.744039&heading=231",
    image_url: "/photos/summit-inn/undated_Historical_East_side_looking_at_Room_5_and_garage_IMG_9786.jpg",
    source_notes: "Undated; year estimated from the cars and clothing. Direction from the filename (east side).",
    source_file:
      "LTK GIS Microsoft 365 OneDrive: Projects/2026/SummitInn/GIS/00_CLIENT_INFO/FROM_CLIENT/Photos/Historical/undated_Historical_East_side_looking_at_Room_5_and_garage_IMG_9786.JPG",
  },
  {
    id: "SI-HIST-03",
    title: "Back Cabins in Snow",
    description:
      "Two wood-sided cabins behind the inn, snow on the ground. Camera assumed south of the cabins looking north; low confidence.",
    capture_date: "undated (1950s-1960s)",
    date_label: "undated (1950s-1960s)",
    date_precision: "unknown",
    capture_year: 1960,
    lat: 32.956416,
    lon: -105.744335,
    bearing_deg: 180,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956416,-105.744335&heading=180",
    image_url: "/photos/summit-inn/undated_Historical_Back_cabins_IMG_9783.jpg",
    source_notes:
      "Low-resolution copy (640x480). Which cabins and camera direction are not confirmed; needs Timothy's check.",
    source_file:
      "LTK GIS Microsoft 365 OneDrive: Projects/2026/SummitInn/GIS/00_CLIENT_INFO/FROM_CLIENT/Photos/Historical/undated_Historical_Back_cabins_IMG_9783.JPG",
  },
  {
    id: "SI-HIST-04",
    title: "Original Keystone Building",
    description:
      "Snow-covered original Keystone structure with handwritten caption 'Mid Winter Cloudcroft NM'. Camera position and direction unknown.",
    capture_date: "c. 1910",
    date_label: "c. 1910",
    date_precision: "circa_year",
    capture_year: 1910,
    lat: 32.956862,
    lon: -105.744296,
    bearing_deg: 188,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956862,-105.744296&heading=188",
    image_url: "/photos/summit-inn/Original_Keystone_Home_1910_old_writing_similar_to_Lodge.jpg",
    source_notes:
      "Tag description: Photo of original structure at Keystone, shown on the Rails to Trails map to the right of this location as Keystone. Match is by description, not a byte check against the tag image.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/Original_Keystone_Home_1910_old_writing_similar to Lodge.JPG (IMG_9779). Matched to Matterport J1JgEZyras1 tag cKfsWucAhM9 by its description ('Writing looks similar to photos of the Original Lodge').",
  },
  {
    id: "SI-HIST-05",
    title: "Front of Keystone Cabins (Date Unknown)",
    description:
      "Black-and-white view of the 'CABINS / KEYSTONE' office facade with front steps. Camera in front of the facade.",
    capture_date: "date unknown",
    date_label: "date unknown",
    date_precision: "unknown",
    capture_year: null,
    lat: 32.956793,
    lon: -105.744278,
    bearing_deg: 180,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956793,-105.744278&heading=180",
    image_url: "/photos/summit-inn/Keystone_Cabin_Front_Facade_BW.jpg",
    source_notes:
      "Which compass side the signed office facade faces is not confirmed; placed on the Chipmunk Ave (north) side as the assumed front, bearing 180 looking south. Needs Timothy's check.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/Keystone_Cabin_Front_Facade_BW.JPG (IMG_9778). Probable match to Matterport J1JgEZyras1 tag gc6P6peq78k.",
  },
  {
    id: "SI-HIST-06",
    title: "View of NE Corner of Keystone Cabins",
    description:
      "Looking west at the NE corner of Keystone Cabins, with Bill Pittman holding Steven Ronquillo-Fiddler (right) and Steven's mother (left).",
    capture_date: "c. 1965",
    date_label: "c. 1965",
    date_precision: "circa_decade",
    capture_year: 1965,
    lat: 32.95667,
    lon: -105.744132,
    bearing_deg: 270,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.95667,-105.744132&heading=270",
    image_url: "/photos/summit-inn/Keystone_NE_Corner_BPittman_SRFiddler_Mother.jpg",
    source_notes:
      "Bearing 270 from the tag description ('View looking West'). Photo from the Stephen Ronquillo-Fiddler 2023-08 batch.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/Keystone_NE_Corner_BPittman_SRFiddler_Mother.JPG (IMG_9772). Matched to Matterport J1JgEZyras1 tag ns3Msl6OMdV by the people named in the tag description.",
  },
  {
    id: "SI-HIST-07",
    title: "View of Downtown Cloudcroft from Keystone Cabins (NE corner, looking north)",
    description:
      "Two children beside the NE corner wall; background looks north across the road toward buildings and a hydrant.",
    capture_date: "c. early 1960s",
    date_label: "c. early 1960s",
    date_precision: "circa_decade",
    capture_year: 1962,
    lat: 32.956619,
    lon: -105.744209,
    bearing_deg: 350,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956619,-105.744209&heading=350",
    image_url: "/photos/summit-inn/Keystone_NE_Corner_SRF_Brother_Looking_N.jpg",
    source_notes:
      "Candidate only: the two downtown tags have no descriptions, so which photo belongs to which tag is unconfirmed. Bearing 0 from the filename ('Looking N').",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/Keystone NE Corner SRF_Brother_Looking N.JPG (IMG_9789). Candidate match to one of the two Matterport tags titled 'View of Downtown Cloudcroft from Keystone Cabins' (zHNNsfIq6BC or 3pt1vRTzKPY).",
  },
  {
    id: "SI-HIST-08",
    title: "View of Downtown Cloudcroft from Keystone Cabins (fire hydrant, looking north)",
    description:
      "Boy at a red fire hydrant; dirt road and low commercial buildings beyond, looking north.",
    capture_date: "c. 1970s",
    date_label: "c. 1970s",
    date_precision: "circa_decade",
    capture_year: 1973,
    lat: 32.956692,
    lon: -105.744217,
    bearing_deg: 345,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956692,-105.744217&heading=345",
    image_url: "/photos/summit-inn/SRF_Keystone_Fire_Hydrant_Looking_N.jpg",
    source_notes:
      "Candidate only; tag pairing unconfirmed. Year guessed from clothing, low confidence. 'SRF' in filename = Stephen Ronquillo-Fiddler.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/SRF_Keystone_Fire_Hydrant_Looking_N.JPEG. Candidate match to one of the two Matterport tags titled 'View of Downtown Cloudcroft from Keystone Cabins' (zHNNsfIq6BC or 3pt1vRTzKPY).",
  },
  {
    id: "SI-HIST-09",
    title: "Keystone Cabins NE Corner from Parking Lot (color)",
    description:
      "Color view of the 'CABINS / KEYSTONE' facade and the NE corner, taken from the parking lot.",
    capture_date: "undated",
    date_label: "undated",
    date_precision: "unknown",
    capture_year: null,
    lat: 32.956752,
    lon: -105.744191,
    bearing_deg: 212,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956752,-105.744191&heading=212",
    image_url: "/photos/summit-inn/Keystone_Cabins_NE_Corner_from_ParkingLot.jpg",
    source_notes: "Extra exterior, not tied to a specific tag. Camera assumed NE of the corner looking SW.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/Keystone Cabins NE Corner from ParkingLot.JPG (IMG_9773).",
  },
  {
    id: "SI-HIST-10",
    title: "Keystone West Side Door",
    description:
      "Woman and toddler on the lawn in front of a horizontal-sided wall with a door; filename says west side.",
    capture_date: "c. 1960",
    date_label: "c. 1960",
    date_precision: "circa_decade",
    capture_year: 1960,
    lat: 32.956603,
    lon: -105.744514,
    bearing_deg: 109,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956603,-105.744514&heading=109",
    image_url: "/photos/summit-inn/Keystone_West_Side_Door.jpg",
    source_notes: "Extra exterior. Camera assumed west of the west wall looking east, from the filename.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/Keystone_West_Side_Door.JPG (IMG_9770).",
  },
  {
    id: "SI-HIST-11",
    title: "Keystone Front Porch, Bill Pittman and Daughter",
    description: "Bill Pittman and daughter on the porch under the 'VACANCY' sign, beside the OFFICE sign.",
    capture_date: "c. 1970s",
    date_label: "c. 1970s",
    date_precision: "circa_decade",
    capture_year: 1970,
    lat: 32.956746,
    lon: -105.744327,
    bearing_deg: 180,
    street_view_url:
      "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=32.956746,-105.744327&heading=180",
    image_url: "/photos/summit-inn/Keystone_Front_Porch_BillPittman_Daughter.jpg",
    source_notes: "Extra exterior. Same signed office porch as the front facade; placed on the assumed north front, looking south.",
    source_file:
      "Summit Inn Microsoft 365 OneDrive: GatheringPlaceProperties/Photos/KeystoneCabins/Keystone_Front_Porch_BillPittman_Daughter.JPG (IMG_9771).",
  },
];
