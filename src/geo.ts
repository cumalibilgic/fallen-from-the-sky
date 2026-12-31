import { Vector3 } from "three";

export const EARTH_RADIUS_KM = 6371;
const RAD = Math.PI / 180;

/** Unit-sphere position. Longitude 0 faces +Z, 90 E faces +X, north is +Y. */
export function toVector(lat: number, lon: number, radius = 1, out = new Vector3()): Vector3 {
  const c = Math.cos(lat * RAD) * radius;
  return out.set(c * Math.sin(lon * RAD), Math.sin(lat * RAD) * radius, c * Math.cos(lon * RAD));
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const a =
    Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Horizontal direction at a surface point; bearing is clockwise from north, in degrees. */
export function bearingVector(up: Vector3, bearing: number): Vector3 {
  const pole = Math.abs(up.y) > 0.9999 ? new Vector3(0, 0, -Math.sign(up.y)) : new Vector3(0, 1, 0);
  const east = pole.cross(up).normalize();
  const north = up.clone().cross(east);
  return north.multiplyScalar(Math.cos(bearing * RAD)).addScaledVector(east, Math.sin(bearing * RAD));
}
