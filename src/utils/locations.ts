export interface Location {
  name: string;
  lat: number;
  lng: number;
  alt: number;
}

export const LOCATIONS: Location[] = [
  {
    name: 'Tokyo – Shibuya Crossing',
    lat: 35.6595,
    lng: 139.7004,
    alt: 0,
  },
  {
    name: 'New York – Times Square',
    lat: 40.758,
    lng: -73.9855,
    alt: 0,
  },
  {
    name: 'Paris – Eiffel Tower',
    lat: 48.8584,
    lng: 2.2945,
    alt: 0,
  },
  {
    name: 'San Francisco – Golden Gate',
    lat: 37.8199,
    lng: -122.4783,
    alt: 0,
  },
  {
    name: 'London – Tower Bridge',
    lat: 51.5055,
    lng: -0.0754,
    alt: 0,
  },
  {
    name: 'Dubai – Burj Khalifa',
    lat: 25.1972,
    lng: 55.2744,
    alt: 0,
  },
  {
    name: 'Rome – Colosseum',
    lat: 41.8902,
    lng: 12.4922,
    alt: 0,
  },
  {
    name: 'Sydney – Opera House',
    lat: -33.8568,
    lng: 151.2153,
    alt: 0,
  },
];

export const DEFAULT_LOCATION = LOCATIONS[0];

export interface GeocodeResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export async function searchLocation(query: string): Promise<Location[]> {
  if (!query.trim()) return [];

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
      {
        headers: {
          'User-Agent': 'anyDrive/1.0 (contact@anydrive.app)',
        },
      }
    );

    if (!res.ok) return [];
    const data: GeocodeResult[] = await res.json();

    return data.map((item) => ({
      name: item.display_name.split(',')[0] + (item.display_name.split(',')[1] ? `, ${item.display_name.split(',')[1]}` : ''),
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      alt: 0,
    }));
  } catch (err) {
    console.error('Geocoding error:', err);
    return [];
  }
}
