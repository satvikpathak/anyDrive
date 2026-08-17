export interface RoutePoint {
  lat: number;
  lng: number;
  heading: number;
  distanceFromStart: number;
}

export interface RouteResult {
  originName: string;
  destinationName: string;
  totalDistanceMeters: number;
  totalDurationText: string;
  points: RoutePoint[];
}

export const PRESET_ROUTES = [
  {
    name: 'Tokyo: Shibuya Crossing to Tokyo Tower',
    origin: 'Shibuya Crossing, Tokyo',
    originCoords: { lat: 35.6595, lng: 139.7005 }, // Outdoor Shibuya Crossing road
    destCoords: { lat: 35.6586, lng: 139.7454 },
    destination: 'Tokyo Tower, Tokyo',
  },
  {
    name: 'New York: Times Square to Central Park',
    origin: 'Times Square, New York',
    originCoords: { lat: 40.758, lng: -73.9855 }, // Outdoor 7th Ave road
    destCoords: { lat: 40.7648, lng: -73.9734 },
    destination: 'Central Park South, New York',
  },
  {
    name: 'Paris: Eiffel Tower to Arc de Triomphe',
    origin: 'Eiffel Tower, Paris',
    originCoords: { lat: 48.8584, lng: 2.2945 }, // Outdoor Quai Branly road
    destCoords: { lat: 48.8738, lng: 2.295 },
    destination: 'Arc de Triomphe, Paris',
  },
  {
    name: 'San Francisco: Lombard St to Fisherman Wharf',
    origin: 'Lombard Street, San Francisco',
    originCoords: { lat: 37.8021, lng: -122.4187 },
    destCoords: { lat: 37.808, lng: -122.4177 },
    destination: 'Fishermans Wharf, San Francisco',
  },
  {
    name: 'London: Westminster Abbey to Tower Bridge',
    origin: 'Westminster Abbey, London',
    originCoords: { lat: 51.4994, lng: -0.1273 },
    destCoords: { lat: 51.5055, lng: -0.0754 },
    destination: 'Tower Bridge, London',
  },
];

/**
 * Geocode text location using Nominatim API.
 */
async function geocode(locationName: string): Promise<{ lat: number; lng: number }> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationName)}&limit=1`,
    { headers: { 'User-Agent': 'anyDrive/1.0' } }
  );
  const data = await res.json();
  if (data && data[0]) {
    return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  }
  throw new Error(`Location not found: ${locationName}`);
}

/**
 * Calculates route using OSRM Routing Engine with dense waypoint interpolation every stepDistanceMeters (~8 meters for ultra smooth drive).
 */
export async function calculateRoute(
  origin: string,
  destination: string,
  stepDistanceMeters: number = 8
): Promise<RouteResult> {
  let p1Coords: { lat: number; lng: number };
  let p2Coords: { lat: number; lng: number };

  const preset = PRESET_ROUTES.find((p) => p.origin.includes(origin) || p.name.includes(origin));
  if (preset) {
    p1Coords = preset.originCoords;
    p2Coords = preset.destCoords;
  } else {
    p1Coords = await geocode(origin);
    p2Coords = await geocode(destination);
  }

  // Query OSRM free driving route
  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${p1Coords.lng},${p1Coords.lat};${p2Coords.lng},${p2Coords.lat}?overview=full&geometries=geojson`;
  const res = await fetch(osrmUrl);
  if (!res.ok) throw new Error('OSRM routing failed');

  const data = await res.json();
  const rawCoords: [number, number][] = data.routes[0].geometry.coordinates;

  const points: RoutePoint[] = [];
  let accumulatedDist = 0;

  for (let i = 0; i < rawCoords.length - 1; i++) {
    const lng1 = rawCoords[i][0];
    const lat1 = rawCoords[i][1];
    const lng2 = rawCoords[i + 1][0];
    const lat2 = rawCoords[i + 1][1];

    const segDist = haversineDistance(lat1, lng1, lat2, lng2);
    const heading = computeBearing(lat1, lng1, lat2, lng2);

    const steps = Math.max(1, Math.floor(segDist / stepDistanceMeters));
    for (let s = 0; s < steps; s++) {
      const frac = s / steps;
      points.push({
        lat: lat1 + (lat2 - lat1) * frac,
        lng: lng1 + (lng2 - lng1) * frac,
        heading,
        distanceFromStart: accumulatedDist + frac * segDist,
      });
    }

    accumulatedDist += segDist;
  }

  return {
    originName: origin,
    destinationName: destination,
    totalDistanceMeters: accumulatedDist,
    totalDurationText: `${Math.round(data.routes[0].duration / 60)} mins`,
    points,
  };
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.cos(((lon2 - lon1) * Math.PI) / 180);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
