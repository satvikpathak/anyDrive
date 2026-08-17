import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TilesRenderer as TilesRendererClass } from '3d-tiles-renderer/three';
import { GoogleCloudAuthPlugin, ReorientationPlugin } from '3d-tiles-renderer/plugins';
import type { Location } from '../utils/locations';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string;
const GOOGLE_TILES_URL = 'https://tile.googleapis.com/v1/3dtiles/root.json';

export interface TilesHandle {
  group: THREE.Object3D | null;
}

interface GoogleTilesProps {
  location: Location;
  onReady?: () => void;
}

/**
 * GoogleTiles component loads and renders Google Photorealistic 3D Tiles.
 * Uses official ReorientationPlugin to re-center the WGS84 ECEF globe so target lat/lon sits at (0,0,0) right-side up.
 */
const GoogleTiles = forwardRef<TilesHandle, GoogleTilesProps>(({ location, onReady }, ref) => {
  const { camera, gl, scene } = useThree();
  const tilesRef = useRef<TilesRendererClass | null>(null);

  useImperativeHandle(ref, () => ({
    get group() {
      return tilesRef.current?.group || null;
    },
  }));

  useEffect(() => {
    if (tilesRef.current) {
      scene.remove(tilesRef.current.group);
      tilesRef.current.dispose();
      tilesRef.current = null;
    }

    const tiles = new TilesRendererClass(GOOGLE_TILES_URL);

    // 1. Google Cloud Auth Plugin
    const authPlugin = new GoogleCloudAuthPlugin({
      apiToken: API_KEY,
      autoRefreshToken: true,
      useRecommendedSettings: true,
    });
    tiles.registerPlugin(authPlugin);

    // 2. Reorientation Plugin to transform ECEF Lat/Lon to Local Origin (0,0,0)
    const reorientPlugin = new ReorientationPlugin();
    tiles.registerPlugin(reorientPlugin);

    const latRad = location.lat * (Math.PI / 180);
    const lngRad = location.lng * (Math.PI / 180);
    reorientPlugin.transformLatLonHeightToOrigin(latRad, lngRad, 0);

    tiles.setCamera(camera);
    tiles.setResolutionFromRenderer(camera, gl);

    scene.add(tiles.group);
    tilesRef.current = tiles;

    if (onReady) {
      const timer = setTimeout(onReady, 300);
      return () => {
        clearTimeout(timer);
        if (tiles.group.parent) scene.remove(tiles.group);
        tiles.dispose();
      };
    }

    return () => {
      if (tiles.group.parent) scene.remove(tiles.group);
      tiles.dispose();
    };
  }, [location.lat, location.lng, camera, gl, scene, onReady]);

  useFrame(() => {
    if (tilesRef.current) {
      tilesRef.current.setCamera(camera);
      tilesRef.current.setResolutionFromRenderer(camera, gl);
      tilesRef.current.update();
    }
  });

  return null;
});

GoogleTiles.displayName = 'GoogleTiles';
export default GoogleTiles;
