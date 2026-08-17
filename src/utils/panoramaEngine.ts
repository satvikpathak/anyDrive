import type { RoutePoint } from './routeEngine';

export interface PanoramaBufferItem {
  pointIndex: number;
  lat: number;
  lng: number;
  heading: number;
  panoId?: string;
  location?: google.maps.LatLng;
  isReady: boolean;
}

/**
 * Street View Service Panorama Pre-buffer Engine.
 * Pre-fetches upcoming 10-15 route waypoints using StreetViewService
 * to guarantee 0ms lag during route driving.
 */
export class PanoramaBufferEngine {
  private service: google.maps.StreetViewService | null = null;
  private cache: Map<number, PanoramaBufferItem> = new Map();
  private points: RoutePoint[] = [];

  public init(points: RoutePoint[]) {
    if (window.google && window.google.maps) {
      this.service = new window.google.maps.StreetViewService();
    }
    this.points = points;
    this.cache.clear();
  }

  /**
   * Pre-fetch upcoming buffer window around current index.
   */
  public prebuffer(currentIndex: number, bufferAhead = 15) {
    if (!this.service || this.points.length === 0) return;

    const startIdx = Math.max(0, currentIndex - 2);
    const endIdx = Math.min(this.points.length - 1, currentIndex + bufferAhead);

    for (let i = startIdx; i <= endIdx; i++) {
      if (!this.cache.has(i)) {
        this.fetchPanorama(i);
      }
    }
  }

  private fetchPanorama(index: number) {
    if (!this.service || index < 0 || index >= this.points.length) return;

    const pt = this.points[index];
    const item: PanoramaBufferItem = {
      pointIndex: index,
      lat: pt.lat,
      lng: pt.lng,
      heading: pt.heading,
      isReady: false,
    };

    this.cache.set(index, item);

    this.service.getPanorama(
      {
        location: { lat: pt.lat, lng: pt.lng },
        radius: 40,
        source: window.google.maps.StreetViewSource.OUTDOOR,
      },
      (data, status) => {
        if (status === window.google.maps.StreetViewStatus.OK && data && data.location) {
          item.panoId = data.location.pano;
          item.location = data.location.latLng || undefined;
          item.isReady = true;

          // Preload static Street View image into browser cache
          if (data.location.pano) {
            const img = new Image();
            const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string;
            img.src = `https://maps.googleapis.com/maps/api/streetview?size=640x360&pano=${data.location.pano}&key=${API_KEY}`;
          }
        }
      }
    );
  }

  public getItem(index: number): PanoramaBufferItem | undefined {
    return this.cache.get(index);
  }

  public clear() {
    this.cache.clear();
    this.points = [];
  }
}
