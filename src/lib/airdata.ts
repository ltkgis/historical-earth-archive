export type DroneFlight = {
  id: string;
  date: string;
  year: number;
  region: string;
  drone: string;
  duration_label: string;
  max_alt_ft: number;
  distance_mi: number;
};

export type DroneFilters = {
  region: string;
  year: string;
  drone: string;
};

export const DRONE_CREDIT = "LTK GIS Consulting — AirData UAV Flight Archive";

export function flightFromProps(props: Record<string, unknown> | null | undefined): DroneFlight | null {
  if (!props || typeof props.id !== "string") return null;
  return {
    id: props.id,
    date: String(props.date ?? ""),
    year: Number(props.year ?? String(props.date ?? "").slice(0, 4)),
    region: String(props.region ?? ""),
    drone: String(props.drone ?? ""),
    duration_label: String(props.duration_label ?? ""),
    max_alt_ft: Number(props.max_alt_ft ?? 0),
    distance_mi: Number(props.distance_mi ?? 0),
  };
}

export function flightMatches(flight: DroneFlight, filters: DroneFilters, yearStart: number, yearEnd: number) {
  if (flight.year < yearStart || flight.year > yearEnd) return false;
  if (filters.region && flight.region !== filters.region) return false;
  if (filters.year && String(flight.year) !== filters.year) return false;
  if (filters.drone && flight.drone !== filters.drone) return false;
  return true;
}

export function uniqueSorted(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
