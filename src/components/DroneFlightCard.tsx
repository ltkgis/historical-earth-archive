"use client";

import { DRONE_CREDIT, type DroneFlight } from "@/lib/airdata";

export function DroneFlightCard({
  flight,
  onZoom,
  onClose,
}: {
  flight: DroneFlight;
  onZoom: () => void;
  onClose: () => void;
}) {
  return (
    <div className="drone-card" role="dialog" aria-label="Drone flight">
      <button type="button" className="panel-collapse" onClick={onClose}>Close</button>
      <h2>{flight.date}</h2>
      <p><strong>Date</strong> {flight.date}</p>
      <p><strong>Region</strong> {flight.region}</p>
      <p><strong>Drone</strong> {flight.drone}</p>
      <p><strong>Duration</strong> {flight.duration_label}</p>
      <p><strong>Max Altitude</strong> {flight.max_alt_ft} ft above takeoff</p>
      <p><strong>Track Distance</strong> {flight.distance_mi} mi</p>
      <button type="button" className="primary" onClick={onZoom}>Zoom to Flight Track</button>
      <p className="help">{DRONE_CREDIT}</p>
    </div>
  );
}
