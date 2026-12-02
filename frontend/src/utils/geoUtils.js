import karnatakaBoundary from '../data/karnatakaBoundary.json';
/**
 * geoUtils.js
 * 
 * Geographic calculation utilities for WalkTime AI.
 * Includes Haversine distance calculation, formatting, and Karnataka boundary checking.
 */

// Earth radius in kilometers
const EARTH_RADIUS_KM = 6371;

/**
 * Calculates great-circle distance between two GPS points using the Haversine formula.
 * @param {number} lat1 Latitude of point 1
 * @param {number} lon1 Longitude of point 1
 * @param {number} lat2 Latitude of point 2
 * @param {number} lon2 Longitude of point 2
 * @returns {number} Distance in kilometers
 */
export function haversineDistance(lat1, lon1, lat2, lon2) {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) {
    return Infinity;
  }

  const toRad = (angle) => (angle * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const radLat1 = toRad(lat1);
  const radLat2 = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(radLat1) * Math.cos(radLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Formats a distance in kilometers into a human-readable string.
 * e.g., 0.35 km -> "350 m", 4.21 km -> "4.2 km"
 * @param {number} km Distance in kilometers
 * @returns {string} Formatted distance
 */
export function formatDistance(km) {
  if (km === null || km === undefined || !isFinite(km)) return 'Unknown';
  if (km < 0.05) return 'At location';
  if (km < 1) {
    const meters = Math.round(km * 1000);
    return `${meters} m`;
  }
  return `${km.toFixed(1)} km`;
}

/**
 * Approximate geographical bounding box for Karnataka state:
 * Latitude: 11.5°N to 18.5°N
 * Longitude: 74.0°E to 78.6°E
 * @param {number} lat 
 * @param {number} lon 
 * @returns {boolean} True if coordinates fall within Karnataka boundaries
 */
// The bundled state outline is coarse (~30 points), so points within this
// distance of its edge also count as inside (e.g. Bidar sits ~24 km outside it).
const BORDER_TOLERANCE_KM = 25;

function distanceToSegmentKm(lat, lon, [x1, y1], [x2, y2]) {
  // Equirectangular projection is accurate enough at this scale.
  const k = Math.cos((lat * Math.PI) / 180);
  const px = lon * k, ax = x1 * k, bx = x2 * k;
  const dx = bx - ax, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq ? ((px - ax) * dx + (lat - y1) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, lat - y1 - t * dy) * 111.2;
}

export function isInsideKarnataka(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') return false;
  const { coordinates } = karnatakaBoundary;

  // Ray-casting point-in-polygon against the state outline ([lon, lat] pairs).
  let inside = false;
  for (let i = 0, j = coordinates.length - 1; i < coordinates.length; j = i++) {
    const [xi, yi] = coordinates[i];
    const [xj, yj] = coordinates[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  if (inside) return true;

  return coordinates.some(
    (point, i) =>
      distanceToSegmentKm(lat, lon, point, coordinates[(i + 1) % coordinates.length]) <=
      BORDER_TOLERANCE_KM
  );
}

/**
 * Predefined simulation locations for development and testing.
 */
export const SIMULATED_LOCATIONS = [
  {
    id: 'real-gps',
    label: 'My current location',
    isReal: true,
  },
  {
    id: 'sim-hampi',
    label: 'Hampi',
    lat: 15.3350,
    lon: 76.4600,
    name: 'Hampi, Vijayanagara',
    inKarnataka: true,
  },
  {
    id: 'sim-hampi-near',
    label: 'Near Hampi (2.5 km away)',
    lat: 15.3450,
    lon: 76.4400,
    name: 'Near Hampi Sacred Complex',
    inKarnataka: true,
  },
  {
    id: 'sim-badami',
    label: 'Badami',
    lat: 15.9189,
    lon: 75.6841,
    name: 'Badami, Bagalkote',
    inKarnataka: true,
  },
  {
    id: 'sim-belur',
    label: 'Belur',
    lat: 13.1625,
    lon: 75.8596,
    name: 'Belur, Hassan',
    inKarnataka: true,
  },
  {
    id: 'sim-mysore',
    label: 'Mysuru',
    lat: 12.3052,
    lon: 76.6552,
    name: 'Mysuru City',
    inKarnataka: true,
  },
  {
    id: 'sim-gol-gumbaz',
    label: 'Vijayapura',
    lat: 16.8312,
    lon: 75.7363,
    name: 'Vijayapura',
    inKarnataka: true,
  },
  {
    id: 'sim-chennai',
    label: 'Chennai (outside Karnataka)',
    lat: 13.0827,
    lon: 80.2707,
    name: 'Chennai (Outside Karnataka)',
    inKarnataka: false,
  },
  {
    id: 'sim-mumbai',
    label: 'Mumbai (outside Karnataka)',
    lat: 19.0760,
    lon: 72.8777,
    name: 'Mumbai (Outside Karnataka)',
    inKarnataka: false,
  },
];
