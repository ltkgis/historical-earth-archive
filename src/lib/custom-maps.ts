export type MapMode = "regions" | "pins" | "choropleth";

export type RegionCategory = {
  id: string;
  label: string;
  color: string;
};

export type LifePin = {
  id: string;
  title: string;
  date: string;
  note: string;
  photo: string;
  lat: number;
  lng: number;
};

export type CustomMapPayload = {
  geography: "states" | "counties" | "countries";
  categories: RegionCategory[];
  painted: Record<string, string>;
  pins: LifePin[];
  route: boolean;
  preset: string;
  ramp: [string, string];
  citation: string;
};

export type CustomMapRecord = {
  id: string;
  title: string;
  subtitle: string | null;
  mode: MapMode;
  contributor_name: string;
  payload: CustomMapPayload;
  created_at: string;
};

export const DEFAULT_CATEGORIES: RegionCategory[] = [
  { id: "lived", label: "Lived", color: "#8d4328" },
  { id: "worked", label: "Worked", color: "#1d5f9a" },
  { id: "visited", label: "Visited", color: "#0f7a4d" },
  { id: "bucket", label: "Bucket List", color: "#b7791f" },
];

export function emptyPayload(): CustomMapPayload {
  return {
    geography: "states",
    categories: DEFAULT_CATEGORIES,
    painted: {},
    pins: [],
    route: true,
    preset: "population",
    ramp: ["#f6f0e4", "#8d4328"],
    citation: "U.S. Census Bureau Vintage 2024 population estimates",
  };
}
